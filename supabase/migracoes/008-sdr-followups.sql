-- 008: sequência de follow-ups (1, 3 e 7 dias) para quem parou de responder.
alter table sdr_conversas add column if not exists followups int not null default 0;
alter table sdr_conversas add column if not exists ultimo_followup_em timestamptz;
update sdr_conversas set followups = 1, ultimo_followup_em = cashback_enviado_em
  where cashback_enviado_em is not null and followups = 0;
