import { beforeEach, describe, expect, it, vi } from "vitest";

import type { UsuariosRepository } from "../../src/repositorios/usuariosRepository";
import type { Usuario } from "../../src/usuarios/tipos";
import {
  crearRepositorioEnMemoria,
  type RepositorioEnMemoria,
} from "../support/repositorioUsuariosEnMemoria";

const estado = vi.hoisted(() => ({
  repo: null as unknown as UsuariosRepository,
}));

const sentry = vi.hoisted(() => ({
  init: vi.fn(),
  captureException: vi.fn(),
  flush: vi.fn(),
}));

vi.mock("../../src/repositorios/contenedor", () => ({
  obtenerRepositorioUsuarios: () => estado.repo,
}));

vi.mock("@sentry/node", () => sentry);

import {
  GET as listarUsuarios,
  POST as crearUsuario,
} from "../../api/users/index";
import {
  DELETE as eliminarUsuario,
  GET as obtenerUsuario,
  PATCH as actualizarUsuario,
} from "../../api/users/[id]";

function peticion(
  metodo: string,
  ruta: string,
  cuerpo?: unknown,
): Request {
  const headers: Record<string, string> = {};
  let body: string | undefined;
  if (cuerpo !== undefined) {
    headers["content-type"] = "application/json";
    body = typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo);
  }
  return new Request(`http://localhost${ruta}`, { method: metodo, headers, body });
}

const UUID_VALIDO = "00000000-0000-4000-8000-000000000001";

describe("API /api/users", () => {
  let repo: RepositorioEnMemoria;

  beforeEach(() => {
    repo = crearRepositorioEnMemoria();
    estado.repo = repo;
    sentry.init.mockReset();
    sentry.captureException.mockReset();
    sentry.flush.mockReset().mockResolvedValue(true);
  });

  it("GET /api/users responde 200 solo con no eliminados e incluye no_activo", async () => {
    repo.agregar({ correo: "activo@ejemplo.test" });
    repo.agregar({ correo: "inactivo@ejemplo.test", estatus: "no_activo" });
    repo.agregar({
      correo: "eliminado@ejemplo.test",
      eliminado_en: "2026-01-01T00:00:00.000Z",
    });

    const respuesta = await listarUsuarios(peticion("GET", "/api/users"));

    expect(respuesta.status).toBe(200);
    const usuarios = (await respuesta.json()) as Usuario[];
    expect(usuarios).toHaveLength(2);
    expect(usuarios.map((usuario) => usuario.correo)).toEqual(
      expect.arrayContaining(["activo@ejemplo.test", "inactivo@ejemplo.test"]),
    );
    expect(usuarios.map((usuario) => usuario.estatus)).toContain("no_activo");
    expect(usuarios.map((usuario) => usuario.correo)).not.toContain(
      "eliminado@ejemplo.test",
    );
  });

  it("GET /api/users ignora un campo de orden desconocido", async () => {
    repo.agregar({ correo: "zoe@ejemplo.test", nombre: "Zoe" });
    repo.agregar({ correo: "ana@ejemplo.test", nombre: "Ana" });

    const respuesta = await listarUsuarios(
      peticion("GET", "/api/users?orden=apellido"),
    );

    expect(respuesta.status).toBe(200);
    const usuarios = (await respuesta.json()) as Usuario[];
    expect(usuarios).toHaveLength(2);
  });

  it("POST /api/users responde 201 y crea el usuario normalizado", async () => {
    const respuesta = await crearUsuario(
      peticion("POST", "/api/users", {
        correo: "  Nueva.Persona@Ejemplo.TEST ",
        nombre: " Nueva Persona ",
        pais: " Colombia ",
      }),
    );

    expect(respuesta.status).toBe(201);
    const usuario = (await respuesta.json()) as Usuario;
    expect(usuario).toMatchObject({
      correo: "nueva.persona@ejemplo.test",
      nombre: "Nueva Persona",
      pais: "Colombia",
      estatus: "activo",
      eliminado_en: null,
    });
    expect(usuario.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(repo.usuarios).toHaveLength(1);
  });

  it("POST /api/users responde 400 ante validación inválida o JSON mal formado", async () => {
    const invalido = await crearUsuario(
      peticion("POST", "/api/users", {
        correo: "sin-formato",
        nombre: "",
        pais: "",
      }),
    );
    expect(invalido.status).toBe(400);
    const cuerpoInvalido = (await invalido.json()) as {
      error: string;
      campos: Record<string, string>;
    };
    expect(cuerpoInvalido.error).toBeTypeOf("string");
    expect(cuerpoInvalido.campos).toMatchObject({
      correo: expect.any(String),
      nombre: expect.any(String),
      pais: expect.any(String),
    });

    const estatusInvalido = await crearUsuario(
      peticion("POST", "/api/users", {
        correo: "valido@ejemplo.test",
        nombre: "Usuario",
        pais: "México",
        estatus: "invalido",
      }),
    );
    expect(estatusInvalido.status).toBe(400);

    const jsonRoto = await crearUsuario(
      peticion("POST", "/api/users", "{ no-es-json"),
    );
    expect(jsonRoto.status).toBe(400);
    expect(repo.usuarios).toHaveLength(0);
  });

  it("POST /api/users responde 409 con correo repetido activo o de registro eliminado", async () => {
    repo.agregar({ correo: "activo@ejemplo.test" });
    repo.agregar({
      correo: "oculto@ejemplo.test",
      eliminado_en: "2026-01-01T00:00:00.000Z",
    });

    const repetidoActivo = await crearUsuario(
      peticion("POST", "/api/users", {
        correo: "activo@ejemplo.test",
        nombre: "Otro Usuario",
        pais: "Chile",
      }),
    );
    expect(repetidoActivo.status).toBe(409);

    const repetidoOculto = await crearUsuario(
      peticion("POST", "/api/users", {
        correo: "oculto@ejemplo.test",
        nombre: "Otro Usuario",
        pais: "Chile",
      }),
    );
    expect(repetidoOculto.status).toBe(409);
    expect(repo.usuarios).toHaveLength(2);
  });

  it("GET /api/users/:id responde 200 para un usuario no eliminado, incluso no_activo", async () => {
    const usuario = repo.agregar({
      id: UUID_VALIDO,
      correo: "detalle@ejemplo.test",
      estatus: "no_activo",
    });

    const respuesta = await obtenerUsuario(
      peticion("GET", `/api/users/${usuario.id}`),
    );

    expect(respuesta.status).toBe(200);
    expect((await respuesta.json()) as Usuario).toMatchObject({
      id: usuario.id,
      correo: "detalle@ejemplo.test",
      estatus: "no_activo",
    });
  });

  it("GET /api/users/:id responde 404 si no existe, está eliminado o el id es inválido", async () => {
    const eliminado = repo.agregar({
      correo: "eliminado@ejemplo.test",
      eliminado_en: "2026-01-01T00:00:00.000Z",
    });

    const inexistente = await obtenerUsuario(
      peticion("GET", "/api/users/00000000-0000-4000-8000-000000000099"),
    );
    expect(inexistente.status).toBe(404);

    const oculto = await obtenerUsuario(
      peticion("GET", `/api/users/${eliminado.id}`),
    );
    expect(oculto.status).toBe(404);

    const idInvalido = await obtenerUsuario(
      peticion("GET", "/api/users/no-es-uuid"),
    );
    expect(idInvalido.status).toBe(404);
  });

  it("PATCH /api/users/:id responde 200 y actualiza campos parciales", async () => {
    const usuario = repo.agregar({
      id: UUID_VALIDO,
      correo: "original@ejemplo.test",
    });

    const respuesta = await actualizarUsuario(
      peticion("PATCH", `/api/users/${usuario.id}`, {
        nombre: "Nombre Nuevo",
        estatus: "no_activo",
      }),
    );

    expect(respuesta.status).toBe(200);
    expect((await respuesta.json()) as Usuario).toMatchObject({
      id: usuario.id,
      correo: "original@ejemplo.test",
      nombre: "Nombre Nuevo",
      estatus: "no_activo",
    });
  });

  it("PATCH /api/users/:id responde 400 con cuerpo inválido o vacío", async () => {
    const usuario = repo.agregar({ id: UUID_VALIDO });

    const correoInvalido = await actualizarUsuario(
      peticion("PATCH", `/api/users/${usuario.id}`, { correo: "mal" }),
    );
    expect(correoInvalido.status).toBe(400);

    const vacio = await actualizarUsuario(
      peticion("PATCH", `/api/users/${usuario.id}`, {}),
    );
    expect(vacio.status).toBe(400);

    const jsonRoto = await actualizarUsuario(
      peticion("PATCH", `/api/users/${usuario.id}`, "{ roto"),
    );
    expect(jsonRoto.status).toBe(400);
  });

  it("PATCH /api/users/:id responde 404 si no existe o está eliminado", async () => {
    const eliminado = repo.agregar({
      eliminado_en: "2026-01-01T00:00:00.000Z",
    });

    const inexistente = await actualizarUsuario(
      peticion(
        "PATCH",
        "/api/users/00000000-0000-4000-8000-000000000099",
        { nombre: "Nadie" },
      ),
    );
    expect(inexistente.status).toBe(404);

    const oculto = await actualizarUsuario(
      peticion("PATCH", `/api/users/${eliminado.id}`, { nombre: "Nadie" }),
    );
    expect(oculto.status).toBe(404);

    const idInvalido = await actualizarUsuario(
      peticion("PATCH", "/api/users/no-es-uuid", { nombre: "Nadie" }),
    );
    expect(idInvalido.status).toBe(404);
  });

  it("PATCH /api/users/:id responde 409 si el correo pertenece a otro registro activo o eliminado", async () => {
    const usuario = repo.agregar({ id: UUID_VALIDO, correo: "uno@ejemplo.test" });
    repo.agregar({ correo: "dos@ejemplo.test" });
    repo.agregar({
      correo: "oculto@ejemplo.test",
      eliminado_en: "2026-01-01T00:00:00.000Z",
    });

    const contraActivo = await actualizarUsuario(
      peticion("PATCH", `/api/users/${usuario.id}`, {
        correo: "dos@ejemplo.test",
      }),
    );
    expect(contraActivo.status).toBe(409);

    const contraOculto = await actualizarUsuario(
      peticion("PATCH", `/api/users/${usuario.id}`, {
        correo: "oculto@ejemplo.test",
      }),
    );
    expect(contraOculto.status).toBe(409);
  });

  it("DELETE /api/users/:id responde 204, conserva la fila y oculta el usuario", async () => {
    const usuario = repo.agregar({
      id: UUID_VALIDO,
      correo: "borrar@ejemplo.test",
    });

    const respuesta = await eliminarUsuario(
      peticion("DELETE", `/api/users/${usuario.id}`),
    );

    expect(respuesta.status).toBe(204);
    expect(await respuesta.text()).toBe("");
    expect(repo.usuarios).toHaveLength(1);
    expect(repo.usuarios[0].id).toBe(usuario.id);
    expect(repo.usuarios[0].eliminado_en).not.toBeNull();

    const listado = await listarUsuarios(peticion("GET", "/api/users"));
    expect((await listado.json()) as Usuario[]).toHaveLength(0);

    const detalle = await obtenerUsuario(
      peticion("GET", `/api/users/${usuario.id}`),
    );
    expect(detalle.status).toBe(404);
  });

  it("DELETE /api/users/:id responde 404 si no existe, ya fue eliminado o el id es inválido", async () => {
    const eliminado = repo.agregar({
      eliminado_en: "2026-01-01T00:00:00.000Z",
    });

    const inexistente = await eliminarUsuario(
      peticion("DELETE", "/api/users/00000000-0000-4000-8000-000000000099"),
    );
    expect(inexistente.status).toBe(404);

    const yaEliminado = await eliminarUsuario(
      peticion("DELETE", `/api/users/${eliminado.id}`),
    );
    expect(yaEliminado.status).toBe(404);

    const invalido = await eliminarUsuario(
      peticion("DELETE", "/api/users/no-es-uuid"),
    );
    expect(invalido.status).toBe(404);
  });

  it("responde 500 genérico en todos los handlers si el repositorio falla inesperadamente", async () => {
    const fallo = async (): Promise<never> => {
      throw new Error("fallo inesperado");
    };
    const usuario = repo.agregar({ id: UUID_VALIDO, correo: "usuario@ejemplo.test" });

    repo.listarActivos = fallo;
    const casos: Array<{ nombre: string; ejecutar: () => Promise<Response> }> = [
      {
        nombre: "GET /api/users",
        ejecutar: () => listarUsuarios(peticion("GET", "/api/users")),
      },
      {
        nombre: "POST /api/users",
        ejecutar: () => {
          repo.buscarPorCorreo = fallo;
          return crearUsuario(
            peticion("POST", "/api/users", {
              correo: "usuario@ejemplo.test",
              nombre: "Usuario",
              pais: "México",
            }),
          );
        },
      },
      {
        nombre: "GET /api/users/:id",
        ejecutar: () => {
          repo.obtenerActivoPorId = fallo;
          return obtenerUsuario(peticion("GET", `/api/users/${usuario.id}`));
        },
      },
      {
        nombre: "PATCH /api/users/:id",
        ejecutar: () =>
          actualizarUsuario(
            peticion("PATCH", `/api/users/${usuario.id}`, {
              nombre: "Otro",
            }),
          ),
      },
      {
        nombre: "DELETE /api/users/:id",
        ejecutar: () => {
          repo.eliminarLogicamente = fallo;
          return eliminarUsuario(peticion("DELETE", `/api/users/${usuario.id}`));
        },
      },
    ];

    for (const caso of casos) {
      sentry.captureException.mockClear();
      sentry.flush.mockClear();
      const respuesta = await caso.ejecutar();
      expect(respuesta.status, caso.nombre).toBe(500);
      expect(await respuesta.json()).toEqual({
        error: "Error interno del servidor",
      });
      expect(sentry.captureException, caso.nombre).toHaveBeenCalledTimes(1);
      expect(sentry.flush, caso.nombre).toHaveBeenCalledWith(2000);
    }
  });

  it("responde 500 genérico, reporta a Sentry sin correos ni cuerpo y hace flush antes de responder", async () => {
    repo.buscarPorCorreo = async () => {
      throw new Error("fallo interno con ana@ejemplo.test");
    };

    let resolverFlush: (valor: boolean) => void = () => {};
    sentry.flush.mockReturnValueOnce(
      new Promise<boolean>((resolve) => {
        resolverFlush = resolve;
      }),
    );

    let respondio = false;
    const promesaRespuesta = crearUsuario(
      peticion("POST", "/api/users", {
        correo: "ana@ejemplo.test",
        nombre: "Ana Secreta",
        pais: "México",
      }),
    ).then((respuesta) => {
      respondio = true;
      return respuesta;
    });

    await vi.waitFor(() => {
      expect(sentry.captureException).toHaveBeenCalledTimes(1);
    });
    expect(respondio).toBe(false);
    expect(sentry.flush).toHaveBeenCalledWith(2000);

    resolverFlush(true);
    const respuesta = await promesaRespuesta;

    expect(respuesta.status).toBe(500);
    const cuerpo = await respuesta.json();
    expect(cuerpo).toEqual({ error: "Error interno del servidor" });
    expect(JSON.stringify(cuerpo)).not.toContain("ana@ejemplo.test");

    const [errorReportado, opcionesReporte] =
      sentry.captureException.mock.calls[0] as [Error, unknown];
    expect(errorReportado.message).not.toContain("ana@ejemplo.test");
    const reporteSerializado = JSON.stringify({
      mensaje: errorReportado.message,
      opcionesReporte,
    });
    expect(reporteSerializado).not.toContain("ana@ejemplo.test");
    expect(reporteSerializado).not.toContain("Ana Secreta");
    expect(reporteSerializado).not.toContain('"nombre"');
  });
});
