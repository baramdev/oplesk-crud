import * as Sentry from "@sentry/react";

import {
  DATOS_SENTRY_SIN_PII,
  redactarCorreos,
  sanitizarEventoSentry,
} from "../../src/lib/sentryPrivacidad";

let inicializado = false;

function tasaDeMuestreo(): number {
  return import.meta.env.PROD ? 0.1 : 1;
}

export function inicializarSentryWeb(
  dsn: string | undefined = import.meta.env.VITE_SENTRY_DSN,
): void {
  if (inicializado) {
    return;
  }
  inicializado = true;
  if (!dsn) {
    return;
  }

  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    tracesSampleRate: tasaDeMuestreo(),
    dataCollection: DATOS_SENTRY_SIN_PII,
    beforeSend(evento) {
      sanitizarEventoSentry(evento);
      return evento;
    },
  });
}

export function reportarErrorWeb(error: unknown, accion: string): void {
  const mensajeOriginal =
    error instanceof Error ? error.message : String(error);
  const errorSanitizado = new Error(redactarCorreos(mensajeOriginal));
  errorSanitizado.name = error instanceof Error ? error.name : "Error";

  try {
    Sentry.captureException(errorSanitizado, {
      tags: { accion },
    });
  } catch {
    return;
  }
}
