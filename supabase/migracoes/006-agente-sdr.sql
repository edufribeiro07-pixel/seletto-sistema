-- 006: agente SDR no WhatsApp (Selena própria da Seletto).
-- Só o servidor (chave service_role) lê e grava estas tabelas; a equipe vê pelo sistema.

create table if not exists sdr_conversas (
  id uuid primary key default gen_random_uuid(),
  telefone text not null unique,          -- número do cliente no formato do WhatsApp (5571...)
  perfil text,                            -- nome do perfil do WhatsApp
  anuncio text,                           -- anúncio de origem, quando veio de "clique para WhatsApp"
  status text not null default 'coletando'
    check (status in ('coletando','passado','humano','encerrado')),
  ficha jsonb not null default '{}',
  perguntados text[] not null default '{}',
  historico jsonb not null default '[]',  -- conversa com a IA, só acrescenta
  ultima_msg_cliente timestamptz,
  ultima_msg_agente timestamptz,
  cashback_enviado_em timestamptz,
  passado_em timestamptz,
  passado_motivo text,
  passado_nota text,
  encerrado_motivo text,
  processando_ate timestamptz,            -- trava simples para não responder duas vezes ao mesmo tempo
  cotacao_id uuid references cotacoes(id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists sdr_conversas_status on sdr_conversas (status, ultima_msg_cliente);

create table if not exists sdr_mensagens (
  id bigint generated always as identity primary key,
  conversa_id uuid not null references sdr_conversas(id) on delete cascade,
  wa_id text unique,                      -- id da mensagem no WhatsApp (evita processar duas vezes)
  direcao text not null check (direcao in ('cliente','agente','eduardo','sistema')),
  tipo text not null default 'text',
  texto text default '',
  midia jsonb,
  processada boolean not null default false,
  created_at timestamptz default now()
);
create index if not exists sdr_mensagens_conversa on sdr_mensagens (conversa_id, id);

alter table sdr_conversas enable row level security;
alter table sdr_mensagens enable row level security;
-- A equipe logada pode ler (para o Painel); gravação só pelo servidor.
drop policy if exists "equipe le conversas" on sdr_conversas;
create policy "equipe le conversas" on sdr_conversas for select to authenticated using (true);
drop policy if exists "equipe le mensagens" on sdr_mensagens;
create policy "equipe le mensagens" on sdr_mensagens for select to authenticated using (true);
