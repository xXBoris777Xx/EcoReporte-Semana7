-- EcoReporte Cuenca - Semana 10
-- Ejecutar en Supabase -> SQL Editor -> New query -> Run.

create table if not exists public.reportes_publicos (
  id bigint generated always as identity primary key,
  titulo text not null check (char_length(titulo) between 5 and 80),
  categoria text not null check (
    categoria in ('basura', 'areas_verdes', 'agua', 'otro')
  ),
  barrio text not null check (char_length(barrio) between 1 and 60),
  latitud double precision check (latitud between -90 and 90),
  longitud double precision check (longitud between -180 and 180),
  resuelto boolean not null default false,
  creado_en timestamptz not null default now()
);

-- Permite publicar reportes aunque la persona no seleccione GPS.
alter table public.reportes_publicos
  alter column latitud drop not null,
  alter column longitud drop not null;

alter table public.reportes_publicos
  drop constraint if exists reportes_publicos_coordenadas_pares;

alter table public.reportes_publicos
  add constraint reportes_publicos_coordenadas_pares
  check (
    (latitud is null and longitud is null)
    or
    (latitud is not null and longitud is not null)
  );

alter table public.reportes_publicos enable row level security;

grant select, insert on public.reportes_publicos to anon;

drop policy if exists "Todos pueden ver reportes publicos"
  on public.reportes_publicos;
create policy "Todos pueden ver reportes publicos"
  on public.reportes_publicos
  for select
  to anon
  using (true);

drop policy if exists "Todos pueden publicar reportes nuevos"
  on public.reportes_publicos;
create policy "Todos pueden publicar reportes nuevos"
  on public.reportes_publicos
  for insert
  to anon
  with check (resuelto = false);

notify pgrst, 'reload schema';
