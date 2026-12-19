export const DATOS_SENTRY_SIN_PII = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  frameContextLines: 0,
};

export interface EventoSentrySanitizable {
  user?: unknown;
  request?: unknown;
  extra?: unknown;
  message?: string;
  exception?: {
    values?: Array<{ value?: string }>;
  };
  breadcrumbs?: Array<{ message?: string; data?: unknown }>;
}

export function redactarCorreos(texto: string): string {
  return texto.replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[redactado]");
}

export function sanitizarEventoSentry(evento: EventoSentrySanitizable): void {
  delete evento.user;
  delete evento.request;
  delete evento.extra;

  if (typeof evento.message === "string") {
    evento.message = redactarCorreos(evento.message);
  }

  if (evento.exception?.values) {
    evento.exception.values = evento.exception.values.map((valor) => ({
      ...valor,
      value: valor.value ? redactarCorreos(valor.value) : valor.value,
    }));
  }

  if (evento.breadcrumbs) {
    evento.breadcrumbs = evento.breadcrumbs.map((miga) => {
      const copia = { ...miga };
      delete copia.data;
      return {
        ...copia,
        message: miga.message ? redactarCorreos(miga.message) : miga.message,
      };
    });
  }
}
