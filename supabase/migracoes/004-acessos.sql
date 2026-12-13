-- 004: níveis de acesso.
-- Administrador: vê e mexe em tudo (comercial e financeiro).
-- Comercial: cotações, acompanhamento, produtos e tabelas. Não vê o financeiro (clientes, comissões, despesas, retiradas, relatórios e configurações).
-- Quem não estiver na tabela "acessos" entra como Comercial. Os usuários que já existiam quando esta migração rodou viram Administradores (como era antes).

create table if not exists acessos (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  papel text not null default 'comercial' check (papel in ('admin', 'comercial')),
  updated_at timestamptz not null default now()
);
alter table acessos enable row level security;

insert into acessos (user_id, papel) select id, 'admin' from auth.users on conflict (user_id) do nothing;

create or replace function public.eh_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from acessos where user_id = auth.uid() and papel = 'admin');
$$;

-- todos da equipe leem os nomes (para mostrar quem fez cada cotação); só o administrador muda, pelas funções abaixo
drop policy if exists "equipe le acessos" on acessos;
create policy "equipe le acessos" on acessos for select to authenticated using (true);

-- lista os logins (só administrador)
create or replace function public.listar_usuarios()
returns table (user_id uuid, email text, ultimo_acesso timestamptz, nome text, papel text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not eh_admin() then raise exception 'Só o administrador pode ver os usuários.'; end if;
  return query select u.id, u.email::text, u.last_sign_in_at, coalesce(a.nome, ''), coalesce(a.papel, 'comercial')
    from auth.users u left join acessos a on a.user_id = u.id order by u.created_at;
end $$;

-- muda o nome e o nível de um login (só administrador; não deixa ficar sem nenhum administrador)
create or replace function public.definir_acesso(alvo uuid, novo_papel text, novo_nome text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not eh_admin() then raise exception 'Só o administrador pode mudar os acessos.'; end if;
  if novo_papel not in ('admin', 'comercial') then raise exception 'Nível inválido.'; end if;
  if novo_papel = 'comercial' and not exists (select 1 from acessos where papel = 'admin' and user_id <> alvo) then
    raise exception 'Precisa ficar pelo menos um administrador.';
  end if;
  insert into acessos (user_id, papel, nome) values (alvo, novo_papel, coalesce(novo_nome, ''))
  on conflict (user_id) do update set papel = excluded.papel, nome = coalesce(novo_nome, acessos.nome), updated_at = now();
end $$;

revoke execute on function public.eh_admin(), public.listar_usuarios(), public.definir_acesso(uuid, text, text) from public, anon;
grant execute on function public.eh_admin(), public.listar_usuarios(), public.definir_acesso(uuid, text, text) to authenticated;

-- financeiro: só administrador
drop policy if exists "equipe contratos" on contratos;
drop policy if exists "admin contratos" on contratos;
create policy "admin contratos" on contratos for all to authenticated using (eh_admin()) with check (eh_admin());
drop policy if exists "equipe despesas" on despesas;
drop policy if exists "admin despesas" on despesas;
create policy "admin despesas" on despesas for all to authenticated using (eh_admin()) with check (eh_admin());
drop policy if exists "equipe config" on config;
drop policy if exists "admin config" on config;
create policy "admin config" on config for all to authenticated using (eh_admin()) with check (eh_admin());

-- função interna do Supabase que não precisa ficar exposta na API
do $$ begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'rls_auto_enable') then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
