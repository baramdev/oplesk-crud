import * as Sentry from "@sentry/node";

import {
  DATOS_SENTRY_SIN_PII,
  redactarCorreos,
  sanitizarEventoSentry,
} from "./sentryPrivacidad.js";

let inicializado = false;

function tasaDeMuestreo(): number {
  return process.env.VERCEL_ENV === "production" ? 0.1 : 1;
}

function asegurarInicializado(): void {
  if (inicializado) {
    return;
  }
  inicializado = true;
  if (process.env.SENTRY_DSN) {
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.VERCEL_ENV ?? "development",
      release: process.env.VERCEL_GIT_COMMIT_SHA,
      tracesSampleRate: tasaDeMuestreo(),
      dataCollection: DATOS_SENTRY_SIN_PII,
      beforeSend(evento) {
        sanitizarEventoSentry(evento);
        return evento;
      },
    });
  }
}

export function redactarCorreosApi(texto: string): string {
  return redactarCorreos(texto);
}

export async function reportarErrorInesperado(
  error: unknown,
  contexto: { metodo: string; ruta: string },
): Promise<void> {
  asegurarInicializado();

  const mensajeOriginal =
    error instanceof Error ? error.message : String(error);
  const errorSanitizado = new Error(redactarCorreos(mensajeOriginal));
  errorSanitizado.name = error instanceof Error ? error.name : "Error";
  if (error instanceof Error && error.stack) {
    errorSanitizado.stack = redactarCorreos(error.stack);
  }

  try {
    Sentry.captureException(errorSanitizado, {
      tags: {
        metodo: contexto.metodo,
        ruta: contexto.ruta,
      },
    });
    await Sentry.flush(2000);
  } catch {
    return;
  }
}
