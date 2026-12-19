import { beforeEach, describe, expect, it } from "vitest";

import { ErrorConflicto, ErrorNoEncontrado } from "../../src/usuarios/errores";
import {
  actualizarUsuario,
  crearUsuario,
  eliminarUsuario,
  listarUsuarios,
  obtenerUsuario,
  ordenarUsuarios,
} from "../../src/usuarios/servicio";
import {
  crearRepositorioEnMemoria,
  type RepositorioEnMemoria,
} from "../support/repositorioUsuariosEnMemoria";

describe("servicio de usuarios", () => {
  let repo: RepositorioEnMemoria;

  beforeEach(() => {
    repo = crearRepositorioEnMemoria();
  });

  it("lista todos los no eliminados, incluidos los no_activo", async () => {
    const activo = repo.agregar({ correo: "activo@ejemplo.test" });
    const inactivo = repo.agregar({
      correo: "inactivo@ejemplo.test",
      estatus: "no_activo",
    });
    repo.agregar({
      correo: "oculto@ejemplo.test",
      eliminado_en: "2026-01-01T00:00:00.000Z",
    });

    const usuarios = await listarUsuarios(repo);

    expect(usuarios.map((usuario) => usuario.id)).toEqual([
      activo.id,
      inactivo.id,
    ]);
  });

  it("crea un usuario con correo normalizado y estatus activo por defecto", async () => {
    const usuario = await crearUsuario(repo, {
      correo: "Nuevo@Ejemplo.TEST",
      nombre: "Nuevo Usuario",
      pais: "Uruguay",
    });

    expect(usuario).toMatchObject({
      correo: "nuevo@ejemplo.test",
      estatus: "activo",
      eliminado_en: null,
    });
    expect(repo.usuarios).toHaveLength(1);
  });

  it("rechaza crear con correo repetido en registro activo", async () => {
    repo.agregar({ correo: "repetido@ejemplo.test" });

    await expect(
      crearUsuario(repo, {
        correo: "repetido@ejemplo.test",
        nombre: "Otro Usuario",
        pais: "Brasil",
      }),
    ).rejects.toBeInstanceOf(ErrorConflicto);
    expect(repo.usuarios).toHaveLength(1);
  });

  it("rechaza crear con correo que existía en un registro eliminado", async () => {
    repo.agregar({
      correo: "oculto@ejemplo.test",
      eliminado_en: "2026-01-01T00:00:00.000Z",
    });

    await expect(
      crearUsuario(repo, {
        correo: "oculto@ejemplo.test",
        nombre: "Usuario Nuevo",
        pais: "Paraguay",
      }),
    ).rejects.toBeInstanceOf(ErrorConflicto);
    expect(repo.usuarios).toHaveLength(1);
    expect(repo.usuarios[0].eliminado_en).not.toBeNull();
  });

  it("obtiene un usuario no eliminado y devuelve 404 lógico si no existe o está eliminado", async () => {
    const usuario = repo.agregar({
      correo: "detalle@ejemplo.test",
      estatus: "no_activo",
    });
    const eliminado = repo.agregar({
      correo: "detalle-oculto@ejemplo.test",
      eliminado_en: "2026-01-01T00:00:00.000Z",
    });

    await expect(obtenerUsuario(repo, usuario.id)).resolves.toMatchObject({
      id: usuario.id,
    });
    await expect(obtenerUsuario(repo, eliminado.id)).rejects.toBeInstanceOf(
      ErrorNoEncontrado,
    );
    await expect(
      obtenerUsuario(repo, "no-es-uuid"),
    ).rejects.toBeInstanceOf(ErrorNoEncontrado);
  });

  it("actualiza campos parciales y detecta colisiones de correo, incluidas eliminadas", async () => {
    const usuario = repo.agregar({ correo: "uno@ejemplo.test" });
    repo.agregar({ correo: "dos@ejemplo.test" });
    repo.agregar({
      correo: "tres@ejemplo.test",
      eliminado_en: "2026-01-01T00:00:00.000Z",
    });

    const actualizado = await actualizarUsuario(repo, usuario.id, {
      nombre: "Nombre Actualizado",
      estatus: "no_activo",
    });
    expect(actualizado).toMatchObject({
      nombre: "Nombre Actualizado",
      estatus: "no_activo",
      correo: "uno@ejemplo.test",
    });

    await expect(
      actualizarUsuario(repo, usuario.id, { correo: "dos@ejemplo.test" }),
    ).rejects.toBeInstanceOf(ErrorConflicto);
    await expect(
      actualizarUsuario(repo, usuario.id, { correo: "tres@ejemplo.test" }),
    ).rejects.toBeInstanceOf(ErrorConflicto);
  });

  it("permite actualizar manteniendo el mismo correo y devuelve 404 lógico si no existe", async () => {
    const usuario = repo.agregar({ correo: "mismo@ejemplo.test" });

    const actualizado = await actualizarUsuario(repo, usuario.id, {
      correo: "mismo@ejemplo.test",
      pais: "Ecuador",
    });
    expect(actualizado.pais).toBe("Ecuador");

    await expect(
      actualizarUsuario(
        repo,
        "00000000-0000-4000-8000-000000000099",
        { nombre: "Nadie" },
      ),
    ).rejects.toBeInstanceOf(ErrorNoEncontrado);
  });

  it("elimina lógicamente conservando la fila y devuelve 404 lógico si ya no está activo", async () => {
    const usuario = repo.agregar({ correo: "borrar@ejemplo.test" });

    await eliminarUsuario(repo, usuario.id);

    expect(repo.usuarios).toHaveLength(1);
    expect(repo.usuarios[0].id).toBe(usuario.id);
    expect(repo.usuarios[0].eliminado_en).not.toBeNull();

    await expect(eliminarUsuario(repo, usuario.id)).rejects.toBeInstanceOf(
      ErrorNoEncontrado,
    );
  });

  it("ordena por un campo permitido y usa creado_en si el campo no existe", () => {
    const usuarios = [
      repo.agregar({ correo: "zoe@ejemplo.test", nombre: "Zoe" }),
      repo.agregar({ correo: "ana@ejemplo.test", nombre: "Ana" }),
    ];

    expect(
      ordenarUsuarios(usuarios, "nombre").map((usuario) => usuario.nombre),
    ).toEqual(["Ana", "Zoe"]);

    expect(ordenarUsuarios(usuarios, "apellido")).toHaveLength(2);
    expect(usuarios.map((usuario) => usuario.nombre)).toEqual(["Zoe", "Ana"]);
  });
});
