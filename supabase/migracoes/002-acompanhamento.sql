-- Acompanhamento das cotações: último contato, próximo retorno e histórico de contatos.
alter table cotacoes add column if not exists acompanhamento jsonb default '{}';
