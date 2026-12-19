import { ErrorValidacion } from "./errores.js";
import type {
  DatosActualizarUsuario,
  DatosCrearUsuario,
  EstatusUsuario,
} from "./tipos.js";

const REGEX_CORREO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const REGEX_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function esObjeto(datos: unknown): datos is Record<string, unknown> {
  return typeof datos === "object" && datos !== null && !Array.isArray(datos);
}

function normalizarTexto(valor: string): string {
  return valor.trim();
}

function normalizarCorreo(valor: string): string {
  return valor.trim().toLowerCase();
}

function validarCorreo(valor: unknown, campos: Record<string, string>): string {
  if (typeof valor !== "string" || valor.trim() === "") {
    campos.correo = "El correo es obligatorio";
    return "";
  }
  const correo = normalizarCorreo(valor);
  if (!REGEX_CORREO.test(correo)) {
    campos.correo = "El correo no tiene un formato válido";
  }
  return correo;
}

function validarTextoObligatorio(
  valor: unknown,
  campo: "nombre" | "pais",
  campos: Record<string, string>,
): string {
  if (typeof valor !== "string" || valor.trim() === "") {
    campos[campo] =
      campo === "nombre" ? "El nombre es obligatorio" : "El país es obligatorio";
    return "";
  }
  return normalizarTexto(valor);
}

function validarEstatus(
  valor: unknown,
  campos: Record<string, string>,
): EstatusUsuario {
  if (valor !== "activo" && valor !== "no_activo") {
    campos.estatus = "El estatus debe ser activo o no_activo";
    return "activo";
  }
  return valor;
}

export function validarCrearUsuario(datos: unknown): DatosCrearUsuario {
  if (!esObjeto(datos)) {
    throw new ErrorValidacion("El cuerpo debe ser un objeto JSON");
  }

  const campos: Record<string, string> = {};
  const correo = validarCorreo(datos.correo, campos);
  const nombre = validarTextoObligatorio(datos.nombre, "nombre", campos);
  const pais = validarTextoObligatorio(datos.pais, "pais", campos);
  const estatus =
    datos.estatus === undefined
      ? "activo"
      : validarEstatus(datos.estatus, campos);

  if (Object.keys(campos).length > 0) {
    throw new ErrorValidacion("Datos inválidos", campos);
  }

  return { correo, nombre, pais, estatus };
}

export function validarActualizarUsuario(
  datos: unknown,
): DatosActualizarUsuario {
  if (!esObjeto(datos)) {
    throw new ErrorValidacion("El cuerpo debe ser un objeto JSON");
  }

  const campos: Record<string, string> = {};
  const resultado: DatosActualizarUsuario = {};

  if (datos.correo !== undefined) {
    resultado.correo = validarCorreo(datos.correo, campos);
  }
  if (datos.nombre !== undefined) {
    resultado.nombre = validarTextoObligatorio(datos.nombre, "nombre", campos);
  }
  if (datos.pais !== undefined) {
    resultado.pais = validarTextoObligatorio(datos.pais, "pais", campos);
  }
  if (datos.estatus !== undefined) {
    resultado.estatus = validarEstatus(datos.estatus, campos);
  }

  if (Object.keys(campos).length > 0) {
    throw new ErrorValidacion("Datos inválidos", campos);
  }

  if (Object.keys(resultado).length === 0) {
    throw new ErrorValidacion(
      "Debes enviar al menos un campo para actualizar",
    );
  }

  return resultado;
}

export function esUuidValido(id: string): boolean {
  return REGEX_UUID.test(id);
}
