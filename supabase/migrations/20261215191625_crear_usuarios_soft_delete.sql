-- Tabla de usuarios con soft delete (eliminado_en) y correo unico global.
-- La unicidad es global a proposito: un correo de un registro con
-- eliminado_en no nulo sigue reservado y no puede reutilizarse (la API
-- responde 409 Conflict). Se aplica sobre lower(correo) para evitar
-- duplicados que solo difieran en mayusculas.
create table public.usuarios (
  id uuid primary key default gen_random_uuid(),
  correo text not null,
  nombre text not null,
  pais text not null,
  estatus text not null default 'activo',
  eliminado_en timestamptz null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  constraint usuarios_correo_formato_chk
    check (correo ~* '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'),
  constraint usuarios_nombre_no_vacio_chk
    check (btrim(nombre) <> ''),
  constraint usuarios_pais_no_vacio_chk
    check (btrim(pais) <> ''),
  constraint usuarios_estatus_chk
    check (estatus in ('activo', 'no_activo'))
);

create unique index usuarios_correo_unico_idx
  on public.usuarios (lower(correo));

create index usuarios_no_eliminados_idx
  on public.usuarios (id)
  where eliminado_en is null;

comment on table public.usuarios is
  'Usuarios del CRUD. Borrado logico mediante eliminado_en; nunca borrado fisico.';
comment on column public.usuarios.correo is
  'Obligatorio, formato valido y unico globalmente, incluidos registros con eliminado_en no nulo.';
comment on column public.usuarios.estatus is
  'activo | no_activo. Un usuario no_activo si aparece en el listado general.';
comment on column public.usuarios.eliminado_en is
  'Soft delete: fecha de eliminacion logica. Con valor no nulo el registro se oculta de las consultas activas.';

create or replace function public.tocar_actualizado_en()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.actualizado_en = now();
  return new;
end;
$$;

create trigger usuarios_actualizado_en_trg
  before update on public.usuarios
  for each row
  execute function public.tocar_actualizado_en();

-- RLS activado y sin politicas para anon/authenticated: acceso denegado por
-- defecto. La API solo usa service_role desde el servidor.
alter table public.usuarios enable row level security;

revoke all on table public.usuarios from public, anon, authenticated;
revoke all on function public.tocar_actualizado_en() from public, anon, authenticated;

-- Permisos minimos para la API: lectura, alta y actualizacion (incluido el
-- soft delete). No se concede DELETE para impedir borrados fisicos.
grant select, insert, update on table public.usuarios to service_role;
grant execute on function public.tocar_actualizado_en() to service_role;
