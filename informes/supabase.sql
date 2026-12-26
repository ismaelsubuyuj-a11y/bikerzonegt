-- ============================================================
-- Informes técnicos · Conéctate
-- Ejecutar completo en Supabase > SQL Editor (proyecto calculadora-login).
-- Es seguro repetirlo. No toca las tablas de SICAP.
-- ============================================================

-- 1) Tablas
create table if not exists public.informes (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (id ~ '^[a-z0-9]{1,40}$'),
  numero text not null default '',
  cliente text not null default '',
  estado text not null default 'Borrador',
  datos jsonb not null default '{}'::jsonb check (octet_length(datos::text) < 5000000),
  rev bigint not null default 1,
  eliminado boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.informes_ajustes (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  empresa jsonb not null default '{}'::jsonb check (octet_length(empresa::text) < 20000),
  updated_at timestamptz not null default now()
);

-- 2) El servidor numera cada cambio: así se detecta si dos equipos editaron lo mismo
create or replace function public.informes_rev()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.rev := 1;
  else
    new.rev := old.rev + 1;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists informes_rev on public.informes;
create trigger informes_rev before insert or update on public.informes
  for each row execute function public.informes_rev();

-- 3) Seguridad: cada usuario solo ve y modifica lo suyo
alter table public.informes enable row level security;
alter table public.informes_ajustes enable row level security;
revoke all on public.informes, public.informes_ajustes from anon, authenticated;
grant select, insert, update on public.informes, public.informes_ajustes to authenticated;

drop policy if exists "informes: solo dueño" on public.informes;
create policy "informes: solo dueño" on public.informes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "informes_ajustes: solo dueño" on public.informes_ajustes;
create policy "informes_ajustes: solo dueño" on public.informes_ajustes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 4) Fotos, planos y firmas: almacenamiento privado, una carpeta por usuario
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('informes', 'informes', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "informes fotos: ver" on storage.objects;
create policy "informes fotos: ver" on storage.objects for select to authenticated
  using (bucket_id = 'informes' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "informes fotos: subir" on storage.objects;
create policy "informes fotos: subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'informes' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "informes fotos: borrar" on storage.objects;
create policy "informes fotos: borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'informes' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 5) Verificación: rls_enabled debe ser true en ambas tablas
select relname as tabla, relrowsecurity as rls_enabled
from pg_class
where relnamespace = 'public'::regnamespace and relname in ('informes', 'informes_ajustes');
