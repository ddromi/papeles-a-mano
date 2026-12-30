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
