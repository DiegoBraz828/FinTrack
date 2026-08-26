-- ============================================================
-- FINTRACK - BASE SEGURA PARA CONTAS / OPEN FINANCE
-- Execute no Supabase SQL Editor antes de ativar conexões reais.
-- ============================================================

create extension if not exists pgcrypto;

-- Conexões com agregadores/Open Finance.
create table if not exists public.conexoes_bancarias (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    provedor text not null,
    instituicao_id text,
    instituicao_nome text,
    status text not null default 'pendente'
        check (status in ('pendente','ativa','expirada','revogada','erro')),
    consentimento_criado_em timestamptz,
    consentimento_expira_em timestamptz,
    ultima_sincronizacao timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- Contas bancárias descobertas por uma conexão.
create table if not exists public.contas_bancarias (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    conexao_id uuid not null references public.conexoes_bancarias(id) on delete cascade,
    conta_externa_id text not null,
    nome text,
    tipo text,
    moeda text not null default 'BRL',
    saldo numeric(18,2) not null default 0,
    saldo_atualizado_em timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (conexao_id, conta_externa_id)
);

-- Auditoria de sincronizações; não armazene tokens aqui.
create table if not exists public.sincronizacoes_bancarias (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    conexao_id uuid not null references public.conexoes_bancarias(id) on delete cascade,
    status text not null check (status in ('iniciada','sucesso','erro')),
    iniciado_em timestamptz not null default now(),
    finalizado_em timestamptz,
    itens_importados integer not null default 0,
    mensagem_erro text
);

-- Campos mínimos para identificar a origem de uma transação bancária.
alter table if exists public.transacoes
    add column if not exists conta_bancaria_id uuid null references public.contas_bancarias(id) on delete set null;

alter table if exists public.transacoes
    add column if not exists origem text not null default 'manual';



-- Identificador do Item criado pela Pluggy. Nunca armazena tokens.
alter table public.conexoes_bancarias
    add column if not exists item_id text;

create unique index if not exists conexoes_bancarias_user_item_idx
    on public.conexoes_bancarias(user_id, item_id)
    where item_id is not null;

create index if not exists conexoes_bancarias_user_idx
    on public.conexoes_bancarias(user_id, created_at desc);

create index if not exists contas_bancarias_user_idx
    on public.contas_bancarias(user_id, created_at desc);

create index if not exists sincronizacoes_bancarias_user_idx
    on public.sincronizacoes_bancarias(user_id, iniciado_em desc);

create index if not exists transacoes_conta_bancaria_idx
    on public.transacoes(conta_bancaria_id);

-- ============================================================
-- RLS
-- ============================================================

alter table public.conexoes_bancarias enable row level security;
alter table public.contas_bancarias enable row level security;
alter table public.sincronizacoes_bancarias enable row level security;

-- Remove políticas desta base para permitir execução idempotente.
drop policy if exists "conexoes_select_proprias" on public.conexoes_bancarias;
drop policy if exists "conexoes_insert_proprias" on public.conexoes_bancarias;
drop policy if exists "conexoes_update_proprias" on public.conexoes_bancarias;
drop policy if exists "conexoes_delete_proprias" on public.conexoes_bancarias;

create policy "conexoes_select_proprias"
on public.conexoes_bancarias for select to authenticated
using ((select auth.uid()) = user_id);

create policy "conexoes_insert_proprias"
on public.conexoes_bancarias for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "conexoes_update_proprias"
on public.conexoes_bancarias for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "conexoes_delete_proprias"
on public.conexoes_bancarias for delete to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "contas_bancarias_select_proprias" on public.contas_bancarias;
drop policy if exists "contas_bancarias_insert_proprias" on public.contas_bancarias;
drop policy if exists "contas_bancarias_update_proprias" on public.contas_bancarias;
drop policy if exists "contas_bancarias_delete_proprias" on public.contas_bancarias;

create policy "contas_bancarias_select_proprias"
on public.contas_bancarias for select to authenticated
using ((select auth.uid()) = user_id);

create policy "contas_bancarias_insert_proprias"
on public.contas_bancarias for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "contas_bancarias_update_proprias"
on public.contas_bancarias for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "contas_bancarias_delete_proprias"
on public.contas_bancarias for delete to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "sincronizacoes_bancarias_select_proprias" on public.sincronizacoes_bancarias;
drop policy if exists "sincronizacoes_bancarias_insert_proprias" on public.sincronizacoes_bancarias;

create policy "sincronizacoes_bancarias_select_proprias"
on public.sincronizacoes_bancarias for select to authenticated
using ((select auth.uid()) = user_id);

create policy "sincronizacoes_bancarias_insert_proprias"
on public.sincronizacoes_bancarias for insert to authenticated
with check ((select auth.uid()) = user_id);

-- Se transacoes já tem RLS/policies, mantenha-as. Este bloco só cria
-- políticas adicionais se não existirem.
do $$
begin
    if to_regclass('public.transacoes') is not null then
        alter table public.transacoes enable row level security;
        drop policy if exists "transacoes_conta_select_propria" on public.transacoes;
        create policy "transacoes_conta_select_propria"
        on public.transacoes for select to authenticated
        using ((select auth.uid()) = user_id);
    end if;
end $$;

-- IMPORTANTE: tokens/segredos de Open Finance NÃO devem ser armazenados
-- em nenhuma das tabelas acima. Use Supabase Edge Function Secrets ou
-- um cofre de segredos do provedor.

-- Estado OAuth de curta duração. O valor bruto nunca é armazenado.
create table if not exists public.bank_oauth_states (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    state_hash text not null unique,
    provider text not null,
    redirect_uri text not null,
    expires_at timestamptz not null,
    consumed_at timestamptz,
    created_at timestamptz not null default now()
);

alter table public.bank_oauth_states enable row level security;
drop policy if exists "bank_oauth_states_select_proprios" on public.bank_oauth_states;
drop policy if exists "bank_oauth_states_insert_proprios" on public.bank_oauth_states;
create policy "bank_oauth_states_select_proprios"
on public.bank_oauth_states for select to authenticated
using ((select auth.uid()) = user_id);
create policy "bank_oauth_states_insert_proprios"
on public.bank_oauth_states for insert to authenticated
with check ((select auth.uid()) = user_id);

create index if not exists bank_oauth_states_expiry_idx
on public.bank_oauth_states(expires_at);
