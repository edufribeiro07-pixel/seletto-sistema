-- Financeiro do painel Administrativo: contratos (clientes e comissões), despesas e configurações.
create table if not exists contratos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  dados jsonb not null default '{}'
);
create table if not exists despesas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  dados jsonb not null default '{}'
);
create table if not exists config (
  chave text primary key,
  valor jsonb not null default '{}'
);
alter table contratos enable row level security;
alter table despesas enable row level security;
alter table config enable row level security;
drop policy if exists "equipe contratos" on contratos;
create policy "equipe contratos" on contratos for all to authenticated using (true) with check (true);
drop policy if exists "equipe despesas" on despesas;
create policy "equipe despesas" on despesas for all to authenticated using (true) with check (true);
drop policy if exists "equipe config" on config;
create policy "equipe config" on config for all to authenticated using (true) with check (true);
