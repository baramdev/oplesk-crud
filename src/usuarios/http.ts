import { reportarErrorInesperado } from "../lib/sentry.js";
import {
  ErrorConflicto,
  ErrorNoEncontrado,
  ErrorValidacion,
} from "./errores.js";

const CABECERAS_JSON = {
  "content-type": "application/json; charset=utf-8",
};

export function respuestaJson(datos: unknown, status: number): Response {
  return new Response(JSON.stringify(datos), {
    status,
    headers: CABECERAS_JSON,
  });
}

export async function leerCuerpoJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ErrorValidacion(
      "El cuerpo de la petición debe ser un JSON válido",
    );
  }
}

export async function manejarError(
  error: unknown,
  contexto: { metodo: string; ruta: string },
): Promise<Response> {
  if (error instanceof ErrorValidacion) {
    const cuerpo =
      Object.keys(error.campos).length > 0
        ? { error: error.message, campos: error.campos }
        : { error: error.message };
    return respuestaJson(cuerpo, 400);
  }

  if (error instanceof ErrorNoEncontrado) {
    return respuestaJson({ error: error.message }, 404);
  }

  if (error instanceof ErrorConflicto) {
    return respuestaJson({ error: error.message }, 409);
  }

  await reportarErrorInesperado(error, contexto);
  return respuestaJson({ error: "Error interno del servidor" }, 500);
}
