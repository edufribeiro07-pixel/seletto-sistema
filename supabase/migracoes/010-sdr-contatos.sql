-- 010: carteira de contatos do SDR (tela /sdr).
-- Tabela nova e separada de sdr_conversas: a rotina de follow-up da Selena só lê sdr_conversas, então nenhum contato daqui recebe mensagem automática.
create table if not exists sdr_contatos (
  id uuid primary key default gen_random_uuid(),
  telefone text not null unique check (telefone ~ '^[0-9]{10,15}$'),
  etapa text not null default 'incompleto' check (etapa in ('sem_resposta','incompleto','pronto','conferir','cotacao','negociacao','fechado','depois','perdido')),
  temperatura text not null default 'Frio' check (temperatura in ('Quente','Morno','Frio')),
  nota int not null default 0 check (nota between 0 and 100),
  proximo_contato date,
  ficha jsonb not null default '{}',      -- nome, cnpj, vidas, idades, plano atual, hospitais
  dados jsonb not null default '{}',      -- o que veio das conversas: origem, anúncio, cotação, objeções, última fala
  historico jsonb not null default '[]',  -- contatos e anotações da equipe
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sdr_contatos_fila on sdr_contatos (proximo_contato, nota desc);
alter table sdr_contatos enable row level security;
-- a equipe vê e atualiza; só o administrador importa e exclui
drop policy if exists "equipe le contatos" on sdr_contatos;
create policy "equipe le contatos" on sdr_contatos for select to authenticated using (true);
drop policy if exists "equipe atualiza contatos" on sdr_contatos;
create policy "equipe atualiza contatos" on sdr_contatos for update to authenticated using (true) with check (true);
drop policy if exists "admin importa contatos" on sdr_contatos;
create policy "admin importa contatos" on sdr_contatos for insert to authenticated with check (eh_admin());
drop policy if exists "admin exclui contatos" on sdr_contatos;
create policy "admin exclui contatos" on sdr_contatos for delete to authenticated using (eh_admin());
