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


/* ==================== Vista previa por enlace ==================== */
/* Vista previa por enlace. El visitante nunca toca estas tablas: entra por la función «vista-informe». */
create table public.informes_compartidos (
  user_id uuid not null default auth.uid(),
  informe_id text not null,
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{32}$'),
  pin_hash text check (pin_hash ~ '^[0-9a-f]{64}$'),
  vence timestamptz not null,
  datos jsonb not null check (octet_length(datos::text) < 5000000),
  empresa jsonb not null default '{}'::jsonb check (octet_length(empresa::text) < 20000),
  mod bigint not null default 0,
  aperturas int not null default 0,
  ultima timestamptz,
  intentos int not null default 0,
  bloqueado timestamptz,
  creado timestamptz not null default now(),
  primary key (user_id, informe_id),
  foreign key (user_id, informe_id) references public.informes (user_id, id) on delete cascade
);
create table public.informes_observaciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  informe_id text not null,
  tipo text not null check (tipo in ('observacion', 'visto')),
  seccion text not null default 'general' check (seccion ~ '^[a-z]{1,30}$'),
  autor text not null check (char_length(autor) between 2 and 120),
  texto text not null default '' check (char_length(texto) <= 1500),
  mod bigint not null default 0,
  resuelta boolean not null default false,
  creado timestamptz not null default now(),
  check (tipo = 'visto' or texto <> ''),
  foreign key (user_id, informe_id) references public.informes (user_id, id) on delete cascade
);
create index on public.informes_observaciones (user_id, informe_id, creado);

alter table public.informes_compartidos enable row level security;
alter table public.informes_observaciones enable row level security;
revoke all on public.informes_compartidos, public.informes_observaciones from anon, authenticated;
grant select, delete on public.informes_compartidos, public.informes_observaciones to authenticated;
grant insert (informe_id, token, pin_hash, vence, datos, empresa, mod) on public.informes_compartidos to authenticated;
grant update (pin_hash, vence, datos, empresa, mod) on public.informes_compartidos to authenticated;
grant update (resuelta) on public.informes_observaciones to authenticated;
create policy "compartidos: solo dueño" on public.informes_compartidos for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "observaciones: solo dueño" on public.informes_observaciones for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

/* Al eliminar un informe se borran también su enlace y sus observaciones */
create function public.informes_sin_enlace() returns trigger language plpgsql set search_path = '' as $$
begin
  delete from public.informes_compartidos where user_id = new.user_id and informe_id = new.id;
  delete from public.informes_observaciones where user_id = new.user_id and informe_id = new.id;
  return null;
end $$;
create trigger informes_sin_enlace after update of eliminado on public.informes for each row when (new.eliminado) execute function public.informes_sin_enlace();
revoke all on function public.informes_sin_enlace() from public, anon, authenticated;

/* Entrada del visitante: valida enlace, vencimiento y PIN bajo un mismo bloqueo, para que no se puedan probar varios PIN a la vez */
create function public.informe_vista(p_token text, p_pin text, p_accion text, p_mod bigint, p_obs jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare c public.informes_compartidos; n int; obs jsonb;
begin
  select * into c from public.informes_compartidos where token = p_token for update;
  if not found or c.vence < now() then return '{"e":"no"}'; end if;
  if c.pin_hash is not null then
    if c.bloqueado > now() then return '{"e":"bloqueado"}'; end if;
    if coalesce(p_pin, '') = '' then return '{"e":"pin"}'; end if;
    if encode(sha256(convert_to(c.token || ':' || p_pin, 'UTF8')), 'hex') <> c.pin_hash then
      update public.informes_compartidos set intentos = case when c.intentos >= 4 then 0 else c.intentos + 1 end, bloqueado = case when c.intentos >= 4 then now() + interval '15 minutes' end where token = p_token;
      return case when c.intentos >= 4 then '{"e":"bloqueado"}'::jsonb else '{"e":"mal"}'::jsonb end;
    end if;
    if c.intentos > 0 then update public.informes_compartidos set intentos = 0, bloqueado = null where token = p_token; end if;
  end if;
  if p_accion = 'comentar' then
    select count(*) into n from public.informes_observaciones where user_id = c.user_id and informe_id = c.informe_id;
    if n >= 300 then return '{"e":"lleno"}'; end if;
    select count(*) into n from public.informes_observaciones where user_id = c.user_id and informe_id = c.informe_id and creado > now() - interval '1 minute';
    if n >= 8 then return '{"e":"espera"}'; end if;
    insert into public.informes_observaciones (user_id, informe_id, tipo, seccion, autor, texto, mod)
      values (c.user_id, c.informe_id, p_obs->>'tipo', coalesce(p_obs->>'seccion', 'general'), trim(p_obs->>'autor'), trim(coalesce(p_obs->>'texto', '')), coalesce((p_obs->>'mod')::bigint, 0));
  elsif p_accion = 'abrir' then
    update public.informes_compartidos set aperturas = aperturas + 1, ultima = now() where token = p_token;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'tipo', o.tipo, 'seccion', o.seccion, 'autor', o.autor, 'texto', o.texto, 'mod', o.mod, 'resuelta', o.resuelta, 'creado', o.creado) order by o.creado), '[]') into obs
    from public.informes_observaciones o where o.user_id = c.user_id and o.informe_id = c.informe_id;
  return jsonb_build_object('mod', c.mod, 'vence', c.vence, 'obs', obs)
    || case when p_accion = 'abrir' or (p_accion = 'traer' and p_mod is distinct from c.mod) then jsonb_build_object('datos', c.datos, 'empresa', c.empresa, 'carpeta', c.user_id || '/' || c.informe_id) else '{}'::jsonb end;
end $$;
revoke all on function public.informe_vista(text, text, text, bigint, jsonb) from public, anon, authenticated;
grant execute on function public.informe_vista(text, text, text, bigint, jsonb) to service_role;

/* ==================== Firma de recibido ==================== */
/* Firma de recibido desde el enlace. «huella» identifica el contenido exacto que se revisó o firmó. */
alter table public.informes_compartidos add column firma boolean not null default false, add column huella text not null default '' check (huella ~ '^([0-9a-f]{64})?$');
alter table public.informes_observaciones add column cargo text not null default '' check (char_length(cargo) <= 120), add column img text check (char_length(img) < 200000 and img ~ '^data:image/png;base64,iVBORw0KGgo'), add column huella text not null default '' check (huella ~ '^([0-9a-f]{64})?$');
alter table public.informes_observaciones drop constraint informes_observaciones_tipo_check, drop constraint informes_observaciones_check;
alter table public.informes_observaciones add constraint informes_observaciones_tipo_check check (tipo in ('observacion', 'visto', 'firma')),
  add constraint informes_observaciones_check check ((tipo <> 'observacion' or texto <> '') and ((tipo = 'firma') = (img is not null)));
grant insert (firma, huella), update (firma, huella) on public.informes_compartidos to authenticated;

create or replace function public.informe_vista(p_token text, p_pin text, p_accion text, p_mod bigint, p_obs jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare c public.informes_compartidos; n int; obs jsonb; abierta boolean;
begin
  select * into c from public.informes_compartidos where token = p_token for update;
  if not found or c.vence < now() then return '{"e":"no"}'; end if;
  if c.pin_hash is not null then
    if c.bloqueado > now() then return '{"e":"bloqueado"}'; end if;
    if coalesce(p_pin, '') = '' then return '{"e":"pin"}'; end if;
    if encode(sha256(convert_to(c.token || ':' || p_pin, 'UTF8')), 'hex') <> c.pin_hash then
      update public.informes_compartidos set intentos = case when c.intentos >= 4 then 0 else c.intentos + 1 end, bloqueado = case when c.intentos >= 4 then now() + interval '15 minutes' end where token = p_token;
      return case when c.intentos >= 4 then '{"e":"bloqueado"}'::jsonb else '{"e":"mal"}'::jsonb end;
    end if;
    if c.intentos > 0 then update public.informes_compartidos set intentos = 0, bloqueado = null where token = p_token; end if;
  end if;
  /* Solo se firma un informe final, y si el autor lo pidió */
  abierta := c.firma and c.huella <> '' and coalesce(c.datos->>'estado', '') = 'Final';
  if p_accion in ('comentar', 'firmar') then
    if p_accion = 'firmar' then
      if not abierta then return '{"e":"sinfirma"}'; end if;
      if coalesce(p_obs->>'huella', '') <> c.huella then return '{"e":"cambio"}'; end if;
      if exists (select 1 from public.informes_observaciones where user_id = c.user_id and informe_id = c.informe_id and tipo = 'firma' and huella = c.huella) then return '{"e":"firmado"}'; end if;
    end if;
    select count(*) into n from public.informes_observaciones where user_id = c.user_id and informe_id = c.informe_id;
    if n >= 300 then return '{"e":"lleno"}'; end if;
    select count(*) into n from public.informes_observaciones where user_id = c.user_id and informe_id = c.informe_id and creado > now() - interval '1 minute';
    if n >= 8 then return '{"e":"espera"}'; end if;
    insert into public.informes_observaciones (user_id, informe_id, tipo, seccion, autor, cargo, texto, img, mod, huella)
      values (c.user_id, c.informe_id, case when p_accion = 'firmar' then 'firma' when p_obs->>'tipo' = 'visto' then 'visto' else 'observacion' end, coalesce(p_obs->>'seccion', 'general'), trim(p_obs->>'autor'), trim(coalesce(p_obs->>'cargo', '')), trim(coalesce(p_obs->>'texto', '')),
        case when p_accion = 'firmar' then p_obs->>'img' end, coalesce((p_obs->>'mod')::bigint, 0), coalesce(p_obs->>'huella', ''));
  elsif p_accion = 'abrir' then
    update public.informes_compartidos set aperturas = aperturas + 1, ultima = now() where token = p_token;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'tipo', o.tipo, 'seccion', o.seccion, 'autor', o.autor, 'cargo', o.cargo, 'texto', o.texto, 'mod', o.mod, 'huella', o.huella, 'resuelta', o.resuelta, 'creado', o.creado) order by o.creado), '[]') into obs
    from public.informes_observaciones o where o.user_id = c.user_id and o.informe_id = c.informe_id;
  return jsonb_build_object('mod', c.mod, 'vence', c.vence, 'obs', obs, 'firma', abierta, 'huella', c.huella)
    || case when p_accion = 'abrir' or (p_accion = 'traer' and p_mod is distinct from c.mod) then jsonb_build_object('datos', c.datos, 'empresa', c.empresa, 'carpeta', c.user_id || '/' || c.informe_id) else '{}'::jsonb end;
end $$;
revoke all on function public.informe_vista(text, text, text, bigint, jsonb) from public, anon, authenticated;
grant execute on function public.informe_vista(text, text, text, bigint, jsonb) to service_role;
