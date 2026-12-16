-- 007: custo de cada conversa da Selena (tokens do Claude e valor em dólar).
alter table sdr_conversas add column if not exists uso jsonb not null default '{}';
