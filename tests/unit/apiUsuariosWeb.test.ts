import { afterEach, describe, expect, it, vi } from "vitest";

import {
  actualizarUsuario,
  crearUsuario,
  eliminarUsuario,
  ErrorApi,
  listarUsuarios,
  type Usuario,
} from "../../web/api/usuarios";

const USUARIO: Usuario = {
  id: "00000000-0000-4000-8000-000000000001",
  correo: "usuario1@ejemplo.test",
  nombre: "Usuario de Prueba",
  pais: "México",
  estatus: "activo",
  eliminado_en: null,
  creado_en: "2026-01-01T00:00:00.000Z",
  actualizado_en: "2026-01-01T00:00:00.000Z",
};

function respuestaJson(cuerpo: unknown, status: number): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("cliente web de /api/users", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lista usuarios con GET /api/users", async () => {
    const fetchFalso = vi.fn().mockResolvedValue(
      respuestaJson([USUARIO], 200),
    );
    vi.stubGlobal("fetch", fetchFalso);

    const usuarios = await listarUsuarios();

    expect(usuarios).toEqual([USUARIO]);
    expect(fetchFalso).toHaveBeenCalledWith("/api/users", undefined);
  });

  it("crea usuarios con POST y cuerpo JSON", async () => {
    const fetchFalso = vi.fn().mockResolvedValue(
      respuestaJson(USUARIO, 201),
    );
    vi.stubGlobal("fetch", fetchFalso);
    const datos = {
      correo: "usuario1@ejemplo.test",
      nombre: "Usuario de Prueba",
      pais: "México",
      estatus: "activo" as const,
    };

    const creado = await crearUsuario(datos);

    expect(creado).toEqual(USUARIO);
    const [url, init] = fetchFalso.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/users");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "content-type": "application/json" });
    expect(JSON.parse(String(init.body))).toEqual(datos);
  });

  it("actualiza usuarios con PATCH a /api/users/:id codificando el id", async () => {
    const fetchFalso = vi.fn().mockResolvedValue(
      respuestaJson({ ...USUARIO, estatus: "no_activo" }, 200),
    );
    vi.stubGlobal("fetch", fetchFalso);

    const actualizado = await actualizarUsuario(USUARIO.id, {
      estatus: "no_activo",
    });

    expect(actualizado.estatus).toBe("no_activo");
    const [url, init] = fetchFalso.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`/api/users/${USUARIO.id}`);
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(String(init.body))).toEqual({ estatus: "no_activo" });
  });

  it("elimina usuarios con DELETE y acepta 204 sin cuerpo", async () => {
    const fetchFalso = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchFalso);

    await expect(eliminarUsuario(USUARIO.id)).resolves.toBeUndefined();
    const [url, init] = fetchFalso.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`/api/users/${USUARIO.id}`);
    expect(init.method).toBe("DELETE");
  });

  it("convierte errores del API en ErrorApi con estado, mensaje y campos", async () => {
    const fetchFalso = vi.fn().mockResolvedValue(
      respuestaJson(
        {
          error: "Datos inválidos",
          campos: { correo: "El correo no tiene un formato válido" },
        },
        400,
      ),
    );
    vi.stubGlobal("fetch", fetchFalso);

    try {
      await crearUsuario({
        correo: "mal",
        nombre: "Usuario",
        pais: "México",
        estatus: "activo",
      });
      throw new Error("Se esperaba ErrorApi");
    } catch (error) {
      expect(error).toBeInstanceOf(ErrorApi);
      const errorApi = error as ErrorApi;
      expect(errorApi.status).toBe(400);
      expect(errorApi.message).toBe("Datos inválidos");
      expect(errorApi.campos?.correo).toBeDefined();
    }
  });

  it("muestra un mensaje claro si falla la conexión", async () => {
    const fetchFalso = vi.fn().mockRejectedValue(new TypeError("network"));
    vi.stubGlobal("fetch", fetchFalso);

    await expect(listarUsuarios()).rejects.toThrow(
      "No se pudo conectar con el servidor",
    );
  });
});
