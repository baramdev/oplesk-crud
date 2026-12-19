import { describe, expect, it } from "vitest";

import { ErrorValidacion } from "../../src/usuarios/errores";
import {
  esUuidValido,
  validarActualizarUsuario,
  validarCrearUsuario,
} from "../../src/usuarios/validacion";

function capturarErrorValidacion(accion: () => unknown): ErrorValidacion {
  try {
    accion();
  } catch (error) {
    expect(error).toBeInstanceOf(ErrorValidacion);
    return error as ErrorValidacion;
  }
  throw new Error("Se esperaba ErrorValidacion");
}

describe("validación de usuarios", () => {
  it("normaliza correo, nombre y país al crear y usa estatus activo por defecto", () => {
    const datos = validarCrearUsuario({
      correo: "  Ana.Perez@Ejemplo.TEST ",
      nombre: " Ana Pérez ",
      pais: " México ",
    });

    expect(datos).toEqual({
      correo: "ana.perez@ejemplo.test",
      nombre: "Ana Pérez",
      pais: "México",
      estatus: "activo",
    });
  });

  it("acepta el estatus no_activo", () => {
    const datos = validarCrearUsuario({
      correo: "inactivo@ejemplo.test",
      nombre: "Usuario Inactivo",
      pais: "Perú",
      estatus: "no_activo",
    });

    expect(datos.estatus).toBe("no_activo");
  });

  it("rechaza campos obligatorios vacíos y correo con formato inválido", () => {
    const error = capturarErrorValidacion(() =>
      validarCrearUsuario({
        correo: "correo-invalido",
        nombre: "   ",
        pais: "",
      }),
    );

    expect(error.campos).toMatchObject({
      correo: expect.any(String),
      nombre: expect.any(String),
      pais: expect.any(String),
    });
  });

  it.each(["sin-arroba.test", "sin-dominio@", "@ejemplo.test", "a b@ejemplo.test"])(
    "rechaza el correo inválido %s",
    (correo) => {
      const error = capturarErrorValidacion(() =>
        validarCrearUsuario({
          correo,
          nombre: "Usuario Prueba",
          pais: "Chile",
        }),
      );

      expect(error.campos.correo).toBeDefined();
    },
  );

  it("rechaza un estatus fuera de activo y no_activo", () => {
    const error = capturarErrorValidacion(() =>
      validarCrearUsuario({
        correo: "estatus@ejemplo.test",
        nombre: "Usuario Prueba",
        pais: "Argentina",
        estatus: "suspendido",
      }),
    );

    expect(error.campos.estatus).toBeDefined();
  });

  it("rechaza cuerpos que no son objetos JSON", () => {
    expect(() => validarCrearUsuario(null)).toThrow(ErrorValidacion);
    expect(() => validarCrearUsuario([])).toThrow(ErrorValidacion);
    expect(() => validarCrearUsuario("texto")).toThrow(ErrorValidacion);
    expect(() => validarActualizarUsuario(null)).toThrow(ErrorValidacion);
    expect(() => validarActualizarUsuario([])).toThrow(ErrorValidacion);
  });

  it("valida actualizaciones parciales y exige al menos un campo", () => {
    expect(
      validarActualizarUsuario({ nombre: "  Nuevo Nombre  " }),
    ).toEqual({ nombre: "Nuevo Nombre" });

    const vacio = capturarErrorValidacion(() => validarActualizarUsuario({}));
    expect(vacio.message).toMatch(/al menos un campo/i);

    const desconocido = capturarErrorValidacion(() =>
      validarActualizarUsuario({ eliminado_en: "2026-01-01" }),
    );
    expect(desconocido.message).toMatch(/al menos un campo/i);

    const invalido = capturarErrorValidacion(() =>
      validarActualizarUsuario({
        correo: "mal",
        pais: " ",
        estatus: "otro",
      }),
    );
    expect(invalido.campos).toMatchObject({
      correo: expect.any(String),
      pais: expect.any(String),
      estatus: expect.any(String),
    });
  });

  it("reconoce UUID válidos y rechaza textos arbitrarios", () => {
    expect(esUuidValido("00000000-0000-4000-8000-000000000001")).toBe(true);
    expect(esUuidValido("no-es-un-uuid")).toBe(false);
  });
});
