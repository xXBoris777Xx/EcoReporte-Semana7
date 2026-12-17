-- Ejecutar en Supabase -> SQL Editor -> New query -> Run.
-- Convierte las coordenadas en opcionales para permitir publicar sin GPS.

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

notify pgrst, 'reload schema';
