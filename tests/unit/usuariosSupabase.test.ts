import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { crearRepositorioUsuariosSupabase } from "../../src/repositorios/usuariosSupabase";
import { ErrorConflicto } from "../../src/usuarios/errores";

interface RespuestaFalsa {
  data: unknown;
  error: { code?: string; message?: string } | null;
}

interface Operacion {
  metodo: string;
  args: unknown[];
}

function crearClienteFalso(respuestas: RespuestaFalsa[]) {
  const registros: Operacion[][] = [];
  let indiceRespuesta = 0;

  const cliente = {
    from(tabla: string) {
      expect(tabla).toBe("usuarios");
      const operaciones: Operacion[] = [];
      registros.push(operaciones);
      const respuesta = respuestas[indiceRespuesta] ?? {
        data: null,
        error: null,
      };
      indiceRespuesta += 1;

      const builder: Record<string, unknown> = {};
      for (const metodo of [
        "select",
        "insert",
        "update",
        "is",
        "eq",
        "order",
        "maybeSingle",
        "single",
        "delete",
      ]) {
        builder[metodo] = (...args: unknown[]) => {
          operaciones.push({ metodo, args });
          return builder;
        };
      }
      builder.then = (
        onFulfilled: (valor: RespuestaFalsa) => unknown,
        onRejected?: (motivo: unknown) => unknown,
      ) => Promise.resolve(respuesta).then(onFulfilled, onRejected);

      return builder;
    },
  };

  return {
    cliente: cliente as unknown as SupabaseClient,
    registros,
  };
}

function metodosDe(operaciones: Operacion[]): string[] {
  return operaciones.map((operacion) => operacion.metodo);
}

describe("repositorio Supabase de usuarios", () => {
  it("lista solo no eliminados, sin filtrar por estatus", async () => {
    const { cliente, registros } = crearClienteFalso([
      {
        data: [
          {
            id: "00000000-0000-4000-8000-000000000001",
            estatus: "no_activo",
            eliminado_en: null,
          },
        ],
        error: null,
      },
    ]);
    const repo = crearRepositorioUsuariosSupabase(cliente);

    const usuarios = await repo.listarActivos();

    expect(usuarios).toHaveLength(1);
    expect(usuarios[0].estatus).toBe("no_activo");
    const operaciones = registros[0];
    expect(operaciones).toContainEqual({
      metodo: "is",
      args: ["eliminado_en", null],
    });
    expect(
      operaciones.some(
        (operacion) =>
          operacion.metodo === "eq" && operacion.args[0] === "estatus",
      ),
    ).toBe(false);
    expect(metodosDe(operaciones)).not.toContain("delete");
  });

  it("busca detalle solo entre no eliminados", async () => {
    const { cliente, registros } = crearClienteFalso([
      { data: null, error: null },
    ]);
    const repo = crearRepositorioUsuariosSupabase(cliente);

    const resultado = await repo.obtenerActivoPorId(
      "00000000-0000-4000-8000-000000000001",
    );

    expect(resultado).toBeNull();
    expect(registros[0]).toContainEqual({
      metodo: "eq",
      args: ["id", "00000000-0000-4000-8000-000000000001"],
    });
    expect(registros[0]).toContainEqual({
      metodo: "is",
      args: ["eliminado_en", null],
    });
  });

  it("busca correo normalizado sin excluir eliminados para detectar colisiones", async () => {
    const { cliente, registros } = crearClienteFalso([
      {
        data: {
          id: "00000000-0000-4000-8000-000000000001",
          correo: "persona@ejemplo.test",
          eliminado_en: "2026-01-01T00:00:00.000Z",
        },
        error: null,
      },
    ]);
    const repo = crearRepositorioUsuariosSupabase(cliente);

    const encontrado = await repo.buscarPorCorreo("  Persona@Ejemplo.TEST ");

    expect(encontrado?.eliminado_en).not.toBeNull();
    expect(registros[0]).toContainEqual({
      metodo: "eq",
      args: ["correo", "persona@ejemplo.test"],
    });
    expect(metodosDe(registros[0])).not.toContain("is");
  });

  it("crea sin enviar id y traduce la violación de unicidad a ErrorConflicto", async () => {
    const { cliente, registros } = crearClienteFalso([
      {
        data: {
          id: "00000000-0000-4000-8000-000000000001",
          correo: "persona@ejemplo.test",
        },
        error: null,
      },
      { data: null, error: { code: "23505", message: "duplicado" } },
    ]);
    const repo = crearRepositorioUsuariosSupabase(cliente);
    const datos = {
      correo: "persona@ejemplo.test",
      nombre: "Persona Prueba",
      pais: "México",
      estatus: "activo" as const,
    };

    await repo.crear(datos);

    const insercion = registros[0].find(
      (operacion) => operacion.metodo === "insert",
    );
    expect(insercion?.args[0]).toEqual(datos);
    expect(insercion?.args[0]).not.toHaveProperty("id");

    await expect(repo.crear(datos)).rejects.toBeInstanceOf(ErrorConflicto);
  });

  it("actualiza solo registros no eliminados y traduce conflicto de correo", async () => {
    const { cliente, registros } = crearClienteFalso([
      {
        data: {
          id: "00000000-0000-4000-8000-000000000001",
          nombre: "Nuevo",
        },
        error: null,
      },
      { data: null, error: { code: "23505", message: "duplicado" } },
      { data: null, error: null },
    ]);
    const repo = crearRepositorioUsuariosSupabase(cliente);
    const id = "00000000-0000-4000-8000-000000000001";

    const actualizado = await repo.actualizar(id, { nombre: "Nuevo" });
    expect(actualizado).toMatchObject({ nombre: "Nuevo" });
    expect(registros[0]).toContainEqual({ metodo: "eq", args: ["id", id] });
    expect(registros[0]).toContainEqual({
      metodo: "is",
      args: ["eliminado_en", null],
    });

    await expect(
      repo.actualizar(id, { nombre: "Otro" }),
    ).rejects.toBeInstanceOf(ErrorConflicto);
    await expect(repo.actualizar(id, { nombre: "Sin fila" })).resolves.toBeNull();
  });

  it("propaga errores de Supabase distintos a la violación de unicidad", async () => {
    const { cliente } = crearClienteFalso([
      { data: null, error: { code: "08006", message: "conexión caída" } },
    ]);
    const repo = crearRepositorioUsuariosSupabase(cliente);

    await expect(repo.listarActivos()).rejects.toMatchObject({
      code: "08006",
    });
  });

  it("elimina lógicamente con update de eliminado_en y nunca usa delete", async () => {
    const { cliente, registros } = crearClienteFalso([
      {
        data: { id: "00000000-0000-4000-8000-000000000001" },
        error: null,
      },
      { data: null, error: null },
    ]);
    const repo = crearRepositorioUsuariosSupabase(cliente);
    const id = "00000000-0000-4000-8000-000000000001";

    await expect(repo.eliminarLogicamente(id)).resolves.toBe(true);
    const actualizacion = registros[0].find(
      (operacion) => operacion.metodo === "update",
    );
    expect(actualizacion?.args[0]).toEqual({
      eliminado_en: expect.any(String),
    });
    expect(registros[0]).toContainEqual({ metodo: "eq", args: ["id", id] });
    expect(registros[0]).toContainEqual({
      metodo: "is",
      args: ["eliminado_en", null],
    });
    expect(metodosDe(registros[0])).not.toContain("delete");

    await expect(repo.eliminarLogicamente(id)).resolves.toBe(false);
  });
});
