-- ============================================================
-- FINTRACK — ASSISTENTE IA
-- Execute no Supabase SQL Editor antes de usar a Edge Function.
-- ============================================================
create table if not exists public.ai_conversas (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    pergunta text not null check (char_length(pergunta) between 1 and 2000),
    resposta text not null,
    created_at timestamptz not null default now()
);

alter table public.ai_conversas enable row level security;

drop policy if exists "Usuário lê próprias conversas IA" on public.ai_conversas;
drop policy if exists "Usuário cria próprias conversas IA" on public.ai_conversas;
drop policy if exists "Usuário exclui próprias conversas IA" on public.ai_conversas;

create policy "Usuário lê próprias conversas IA"
on public.ai_conversas for select
using (auth.uid() = user_id);

create policy "Usuário cria próprias conversas IA"
on public.ai_conversas for insert
with check (auth.uid() = user_id);

create policy "Usuário exclui próprias conversas IA"
on public.ai_conversas for delete
using (auth.uid() = user_id);

create index if not exists ai_conversas_user_created_idx
on public.ai_conversas(user_id, created_at desc);
