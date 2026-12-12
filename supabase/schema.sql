-- Banco do sistema de cotações da Seletto. Rode uma vez no SQL Editor do Supabase.

create table if not exists produtos (
  id text primary key default gen_random_uuid()::text,
  nome text not null,
  operadora text not null,
  abrangencia text check (abrangencia in ('nacional','regional')),
  apelidos text[] default '{}',           -- nomes como aparecem no Koter
  rede jsonb default '[]',                -- hospitais principais; "⭐" destaca
  diferencial text default '',
  curto text default '',                  -- frase curta para o "meu destaque"
  cnpj_min_meses int default 0,           -- 6 = não aceita CNPJ com menos de 6 meses
  ativo boolean default true,
  conferir boolean default false,
  updated_at timestamptz default now()
);

create sequence if not exists cotacao_numero start 1001;
create table if not exists cotacoes (
  id uuid primary key default gen_random_uuid(),
  numero int not null default nextval('cotacao_numero') unique,
  created_at timestamptz default now(),
  criado_por uuid default auth.uid() references auth.users(id),
  status text not null default 'enviada' check (status in ('enviada','negociacao','aguardando_cnpj','fechada','perdida')),
  perfil jsonb default '{}',      -- cliente, tratamento, idades, plano atual, CNPJ novo...
  cfg jsonb default '{}',         -- opções da mensagem
  opcoes jsonb default '[]',      -- planos escolhidos com valores, rede e diferenciais
  destaque text,
  koter jsonb default '{}',       -- número e data da cotação no Koter
  valor_fechado numeric,
  produto_fechado text,
  observacao text default ''
);
create index if not exists cotacoes_created on cotacoes (created_at desc);

alter table produtos enable row level security;
alter table cotacoes enable row level security;
-- Só quem tem login entra. Não existe cadastro aberto: os usuários são criados no painel do Supabase.
drop policy if exists "equipe produtos" on produtos;
create policy "equipe produtos" on produtos for all to authenticated using (true) with check (true);
drop policy if exists "equipe cotacoes" on cotacoes;
create policy "equipe cotacoes" on cotacoes for all to authenticated using (true) with check (true);

-- 002: acompanhamento (último contato, próximo retorno, histórico)
alter table cotacoes add column if not exists acompanhamento jsonb default '{}';
