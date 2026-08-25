-- FinTrack — assinatura Free/Pro
create table if not exists public.assinaturas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  stripe_price_id text,
  plano text not null default 'free' check (plano in ('free','pro')),
  status text not null default 'active',
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists assinaturas_user_id_idx on public.assinaturas(user_id);
create index if not exists assinaturas_stripe_customer_idx on public.assinaturas(stripe_customer_id);
create index if not exists assinaturas_stripe_subscription_idx on public.assinaturas(stripe_subscription_id);

alter table public.assinaturas enable row level security;

drop policy if exists "assinaturas_select_own" on public.assinaturas;
create policy "assinaturas_select_own"
on public.assinaturas for select
using (auth.uid() = user_id);

-- Usuários não podem alterar seu próprio plano pelo navegador.
-- INSERT/UPDATE/DELETE ficam restritos ao service role usado pelas Edge Functions.

create or replace function public.ensure_free_subscription()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.assinaturas (user_id, plano, status)
  values (new.id, 'free', 'active')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_ensure_free_subscription on auth.users;
create trigger trg_ensure_free_subscription
after insert on auth.users
for each row execute function public.ensure_free_subscription();

-- Cria registros Free para contas existentes.
insert into public.assinaturas (user_id, plano, status)
select id, 'free', 'active' from auth.users
on conflict (user_id) do nothing;
