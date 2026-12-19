import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const RUTA_MIGRACION = fileURLToPath(
  new URL(
    "../../supabase/migrations/20261215191625_crear_usuarios_soft_delete.sql",
    import.meta.url,
  ),
);

const sql = readFileSync(RUTA_MIGRACION, "utf8");
const sqlNormalizado = sql.toLowerCase();

describe("migración de usuarios", () => {
  it("define los campos y reglas del CRUD con soft delete", () => {
    expect(sqlNormalizado).toContain("create table public.usuarios");
    expect(sqlNormalizado).toContain("id uuid primary key default gen_random_uuid()");
    expect(sqlNormalizado).toContain("eliminado_en timestamptz");
    expect(sqlNormalizado).toContain("check (estatus in ('activo', 'no_activo'))");
    expect(sqlNormalizado).toContain("on public.usuarios (lower(correo))");
    expect(sqlNormalizado).toContain("correo ~*");
  });

  it("activa RLS y concede solo permisos mínimos a service_role", () => {
    expect(sqlNormalizado).toContain(
      "alter table public.usuarios enable row level security",
    );
    expect(sqlNormalizado).toContain(
      "revoke all on table public.usuarios from public, anon, authenticated",
    );
    expect(sqlNormalizado).toContain(
      "grant select, insert, update on table public.usuarios to service_role",
    );
    expect(sqlNormalizado).not.toMatch(/grant[^;]*\bdelete\b[^;]*service_role/);
    expect(sqlNormalizado).not.toMatch(/delete\s+from\s+public\.usuarios/);
  });
});
