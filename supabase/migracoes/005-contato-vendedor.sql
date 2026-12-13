-- 005: contato de cada vendedor no PDF (nome completo, cargo e WhatsApp) e índice das cotações por quem criou.
-- Só acrescenta colunas e uma função; não apaga nada.
alter table acessos add column if not exists nome_completo text not null default '';
alter table acessos add column if not exists cargo text not null default '';
alter table acessos add column if not exists whatsapp text not null default '';

-- o administrador muda o contato de qualquer um; cada pessoa muda o próprio
create or replace function public.salvar_contato(alvo uuid, novo_nome_completo text, novo_cargo text, novo_whatsapp text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if alvo <> auth.uid() and not eh_admin() then raise exception 'Só o administrador pode mudar o contato de outra pessoa.'; end if;
  insert into acessos (user_id, nome_completo, cargo, whatsapp) values (alvo, coalesce(novo_nome_completo, ''), coalesce(novo_cargo, ''), coalesce(novo_whatsapp, ''))
  on conflict (user_id) do update set nome_completo = excluded.nome_completo, cargo = excluded.cargo, whatsapp = excluded.whatsapp, updated_at = now();
end $$;
revoke execute on function public.salvar_contato(uuid, text, text, text) from public, anon;
grant execute on function public.salvar_contato(uuid, text, text, text) to authenticated;

create index if not exists cotacoes_criado_por on cotacoes (criado_por);
