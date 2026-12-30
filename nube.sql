-- Base de la cuenta en la nube (Supabase). Todo llega cifrado; cada cuenta ve solo lo suyo.
create table public.papeles(
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  k text not null, marca text not null default '', ct text, tipo text,
  borrado boolean not null default false, act timestamptz not null default now(),
  primary key(user_id,k));
alter table public.papeles enable row level security;
revoke all on public.papeles from anon, authenticated;
grant select, insert, update, delete on public.papeles to authenticated;
create policy "solo lo propio" on public.papeles for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

insert into storage.buckets(id,name,public,file_size_limit) values('papeles','papeles',false,52428800);
create policy "papeles propios" on storage.objects for all to authenticated
  using (bucket_id='papeles' and (storage.foldername(name))[1]=(select auth.uid())::text)
  with check (bucket_id='papeles' and (storage.foldername(name))[1]=(select auth.uid())::text);

create function public.borrar_cuenta() returns void language sql security definer set search_path='' as
  $$ delete from auth.users where id=(select auth.uid()) $$;
revoke all on function public.borrar_cuenta() from public, anon;
grant execute on function public.borrar_cuenta() to authenticated;

-- Solo pueden crear cuenta los mails de esta lista. Cargarla en la base, nunca en este archivo.
create schema if not exists privado;
create table privado.permitidos(mail text primary key);
alter table privado.permitidos enable row level security;
create function privado.revisar_alta() returns trigger language plpgsql security definer set search_path='' as
  $$ begin if not exists(select 1 from privado.permitidos where mail=lower(new.email)) then raise exception 'Ese mail no está habilitado'; end if; return new; end $$;
create trigger revisar_alta before insert on auth.users for each row execute function privado.revisar_alta();
