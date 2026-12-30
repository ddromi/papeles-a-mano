-- Base de la cuenta en la nube (Supabase). Todo llega cifrado; cada cuenta ve solo lo suyo.
create table public.papeles(
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  k text not null, marca text not null default '', ct text, tipo text,
  borrado boolean not null default false, act timestamptz not null default now(),
  primary key(user_id,k));
alter table public.papeles enable row level security;
revoke all on public.papeles from anon, authenticated;
grant select, insert, update, delete on public.papeles to authenticated;
insert into storage.buckets(id,name,public,file_size_limit) values('papeles','papeles',false,52428800);
create function public.borrar_cuenta() returns void language sql security definer set search_path='' as
  $$ delete from auth.users where id=(select auth.uid()) $$;
revoke all on function public.borrar_cuenta() from public, anon;
grant execute on function public.borrar_cuenta() to authenticated;

-- Al cerrar una cuenta se frena toda subida: el permiso de otro aparato puede durar hasta una hora
create schema privado;
create table privado.cerradas(id uuid primary key references auth.users on delete cascade);
alter table privado.cerradas enable row level security;
create function privado.cuenta_viva() returns boolean language sql stable security definer set search_path='' as
  $$ select exists(select 1 from auth.users u where u.id=(select auth.uid())) and not exists(select 1 from privado.cerradas c where c.id=(select auth.uid())) $$;
revoke all on function privado.cuenta_viva() from public;
grant usage on schema privado to authenticated;
grant execute on function privado.cuenta_viva() to authenticated;
create function public.cerrar_cuenta() returns void language sql security definer set search_path='' as
  $$ insert into privado.cerradas select id from auth.users where id=(select auth.uid()) on conflict do nothing $$;
revoke all on function public.cerrar_cuenta() from public, anon;
grant execute on function public.cerrar_cuenta() to authenticated;

create policy "ver lo propio" on public.papeles for select to authenticated using ((select auth.uid())=user_id);
create policy "borrar lo propio" on public.papeles for delete to authenticated using ((select auth.uid())=user_id);
create policy "agregar lo propio" on public.papeles for insert to authenticated with check ((select auth.uid())=user_id and (select privado.cuenta_viva()));
create policy "cambiar lo propio" on public.papeles for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id and (select privado.cuenta_viva()));
create policy "papeles: ver" on storage.objects for select to authenticated using (bucket_id='papeles' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "papeles: borrar" on storage.objects for delete to authenticated using (bucket_id='papeles' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "papeles: agregar" on storage.objects for insert to authenticated with check (bucket_id='papeles' and (storage.foldername(name))[1]=(select auth.uid())::text and (select privado.cuenta_viva()));
create policy "papeles: cambiar" on storage.objects for update to authenticated using (bucket_id='papeles' and (storage.foldername(name))[1]=(select auth.uid())::text) with check (bucket_id='papeles' and (storage.foldername(name))[1]=(select auth.uid())::text and (select privado.cuenta_viva()));

-- Solo pueden crear cuenta los mails de esta lista. Cargarla en la base, nunca en este archivo.
create table privado.permitidos(mail text primary key);
alter table privado.permitidos enable row level security;
create function privado.revisar_alta() returns trigger language plpgsql security definer set search_path='' as
  $$ begin if not exists(select 1 from privado.permitidos where mail=lower(new.email)) then raise exception 'Ese mail no está habilitado'; end if; return new; end $$;
create trigger revisar_alta before insert on auth.users for each row execute function privado.revisar_alta();

-- Compartir para ver: quien tiene el enlace lee por función, con el identificador exacto. No puede listar ni cambiar nada.
create table public.vistas(
  id text primary key check(length(id)>=22),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ct text not null check(length(ct)<2000000), vence timestamptz not null, act timestamptz not null default now(), pub text);
-- Un aparato con la app vieja no pisa lo publicado por uno más nuevo. pub es "versión-momento" y cambia en cada publicación
create function privado.vista_al_dia() returns trigger language plpgsql set search_path='' as $$
begin
  if old.pub is not null and new.ct is distinct from old.ct and (new.pub is not distinct from old.pub or split_part(new.pub,'-',1)::int < split_part(old.pub,'-',1)::int) then
    raise exception 'version vieja: hay que actualizar la app en este aparato';
  end if;
  return new;
end $$;
revoke all on function privado.vista_al_dia() from public;
create trigger vistas_al_dia before update on public.vistas for each row execute function privado.vista_al_dia();
create index vistas_user on public.vistas(user_id);
create table public.vistas_hojas(
  vista text not null references public.vistas on delete cascade,
  h text not null, ct text not null check(length(ct)<12000000), primary key(vista,h));
alter table public.vistas enable row level security;
alter table public.vistas_hojas enable row level security;
revoke all on public.vistas, public.vistas_hojas from anon, authenticated;
grant select, insert, update, delete on public.vistas, public.vistas_hojas to authenticated;
create policy "vistas: ver" on public.vistas for select to authenticated using ((select auth.uid())=user_id);
create policy "vistas: borrar" on public.vistas for delete to authenticated using ((select auth.uid())=user_id);
create policy "vistas: agregar" on public.vistas for insert to authenticated with check ((select auth.uid())=user_id and (select privado.cuenta_viva()));
create policy "vistas: cambiar" on public.vistas for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id and (select privado.cuenta_viva()));
create policy "hojas: ver" on public.vistas_hojas for select to authenticated using (exists(select 1 from public.vistas v where v.id=vista and v.user_id=(select auth.uid())));
create policy "hojas: borrar" on public.vistas_hojas for delete to authenticated using (exists(select 1 from public.vistas v where v.id=vista and v.user_id=(select auth.uid())));
create policy "hojas: agregar" on public.vistas_hojas for insert to authenticated with check ((select privado.cuenta_viva()) and exists(select 1 from public.vistas v where v.id=vista and v.user_id=(select auth.uid())));
create policy "hojas: cambiar" on public.vistas_hojas for update to authenticated using (exists(select 1 from public.vistas v where v.id=vista and v.user_id=(select auth.uid()))) with check ((select privado.cuenta_viva()) and exists(select 1 from public.vistas v where v.id=vista and v.user_id=(select auth.uid())));
-- Un permiso por teléfono. La invitación queda atada al PIN que elige la primera persona que la abre: con el mismo enlace y ese PIN vuelve a entrar. Acá solo hay huellas.
create table public.vistas_llaves(
  id uuid primary key, vista text not null references public.vistas on delete cascade,
  cod text not null unique check(length(cod)=64), vence timestamptz not null, ap text, usado timestamptz, mal int not null default 0);
create index vistas_llaves_vista on public.vistas_llaves(vista);
alter table public.vistas_llaves enable row level security;
revoke all on public.vistas_llaves from anon, authenticated;
grant select, delete on public.vistas_llaves to authenticated;
grant insert(id,vista,cod,vence) on public.vistas_llaves to authenticated;
create policy "llaves: ver" on public.vistas_llaves for select to authenticated using (exists(select 1 from public.vistas v where v.id=vista and v.user_id=(select auth.uid())));
create policy "llaves: borrar" on public.vistas_llaves for delete to authenticated using (exists(select 1 from public.vistas v where v.id=vista and v.user_id=(select auth.uid())));
create policy "llaves: agregar" on public.vistas_llaves for insert to authenticated with check ((select privado.cuenta_viva()) and exists(select 1 from public.vistas v where v.id=vista and v.user_id=(select auth.uid())));
create function privado.huella(x text) returns text language sql immutable set search_path='' as $$ select encode(sha256(convert_to(x,'UTF8')),'hex') $$;
create function public.canjear(v text, codigo text, aparato text) returns boolean language plpgsql volatile security definer set search_path='' as $$
declare l public.vistas_llaves;
begin
  if length(aparato)<30 then return false; end if;
  select * into l from public.vistas_llaves where vista=v and cod=privado.huella(codigo) for update;
  if not found then return false; end if;
  if l.ap is null then
    if l.vence<=now() then return false; end if;
    update public.vistas_llaves set ap=privado.huella(aparato), usado=now() where id=l.id;
    return true;
  end if;
  if l.mal>=10 then return false; end if;
  if l.ap=privado.huella(aparato) then update public.vistas_llaves set mal=0 where id=l.id; return true; end if;
  update public.vistas_llaves set mal=mal+1 where id=l.id;
  return false;
end $$;
create function public.estado_codigo(v text, codigo text) returns text language sql stable security definer set search_path='' as
  $$ select coalesce((select case when l.ap is null then case when l.vence>now() then 'nuevo' else 'no' end when l.mal>=10 then 'bloqueado' else 'usado' end from public.vistas_llaves l join public.vistas x on x.id=l.vista where l.vista=v and l.cod=privado.huella(codigo) and x.vence>now()),'no') $$;
create function public.ver_vista(v text, aparato text) returns json language sql stable security definer set search_path='' as
  $$ select json_build_object('ct',x.ct,'act',x.act) from public.vistas x where x.id=v and x.vence>now() and exists(select 1 from public.vistas_llaves l where l.vista=v and l.ap=privado.huella(aparato)) $$;
create function public.ver_hoja(v text, hoja text, aparato text) returns text language sql stable security definer set search_path='' as
  $$ select p.ct from public.vistas_hojas p join public.vistas x on x.id=p.vista where p.vista=v and p.h=hoja and x.vence>now() and exists(select 1 from public.vistas_llaves l where l.vista=v and l.ap=privado.huella(aparato)) $$;
revoke all on function privado.huella(text), public.canjear(text,text,text), public.estado_codigo(text,text), public.ver_vista(text,text), public.ver_hoja(text,text,text) from public;
grant execute on function public.canjear(text,text,text), public.estado_codigo(text,text), public.ver_vista(text,text), public.ver_hoja(text,text,text) to anon, authenticated;
