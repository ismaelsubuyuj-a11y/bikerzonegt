-- Ejecutar en Supabase: Project -> SQL Editor -> New query

create extension if not exists "pgcrypto";

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  telefono text,
  banco text not null check (banco in ('BAC', 'BI')),
  monto numeric(12,2) not null,
  fecha_pago date not null,
  referencia text,
  comprobante_url text,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'confirmado', 'rechazado')),
  nota_admin text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payments_estado_idx on public.payments (estado);
create index if not exists payments_created_at_idx on public.payments (created_at desc);

-- Mantener updated_at al dia
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists payments_set_updated_at on public.payments;
create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

-- Este backend usa la Service Role Key (acceso total, desde el servidor),
-- asi que RLS puede quedar activado sin politicas publicas.
alter table public.payments enable row level security;

-- Bucket de almacenamiento para los comprobantes (crear tambien desde
-- Storage -> New bucket -> nombre: comprobantes -> Private)
