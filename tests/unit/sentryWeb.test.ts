import { beforeEach, describe, expect, it, vi } from "vitest";

const sentry = vi.hoisted(() => ({
  init: vi.fn(),
  captureException: vi.fn(),
}));

vi.mock("@sentry/react", () => sentry);

const CORREO_FALSO = ["persona", "ejemplo.test"].join("@");
const DSN_FALSO = `https://clave${CORREO_FALSO}/1`;

interface EventoPrueba {
  user?: unknown;
  request?: unknown;
  extra?: unknown;
  message?: string;
  exception?: { values?: Array<{ value?: string }> };
  breadcrumbs?: Array<{ message?: string; data?: unknown }>;
}

interface OpcionesInit {
  dsn?: string;
  tracesSampleRate?: number;
  dataCollection?: Record<string, unknown>;
  beforeSend?: (evento: EventoPrueba) => EventoPrueba;
}

describe("Sentry en la web", () => {
  beforeEach(() => {
    vi.resetModules();
    sentry.init.mockReset();
    sentry.captureException.mockReset();
  });

  it("no inicializa si no existe VITE_SENTRY_DSN", async () => {
    const { inicializarSentryWeb } = await import("../../web/lib/sentry");

    inicializarSentryWeb(undefined);

    expect(sentry.init).not.toHaveBeenCalled();
  });

  it("inicializa sin recoger datos personales y limpia eventos en beforeSend", async () => {
    const { inicializarSentryWeb } = await import("../../web/lib/sentry");

    inicializarSentryWeb(DSN_FALSO);

    expect(sentry.init).toHaveBeenCalledTimes(1);
    const opciones = sentry.init.mock.calls[0]?.[0] as OpcionesInit;
    expect(opciones.dsn).toBe(DSN_FALSO);
    expect(opciones.tracesSampleRate).toBe(1);
    expect(opciones.dataCollection).toMatchObject({
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      stackFrameVariables: false,
      frameContextLines: 0,
    });

    const evento: EventoPrueba = {
      user: { id: "usuario-1" },
      request: { data: { correo: CORREO_FALSO } },
      extra: { cuerpo: { correo: CORREO_FALSO } },
      message: `fallo con ${CORREO_FALSO}`,
      exception: { values: [{ value: `error con ${CORREO_FALSO}` }] },
      breadcrumbs: [
        { message: `clic con ${CORREO_FALSO}`, data: { correo: CORREO_FALSO } },
      ],
    };

    const resultado = opciones.beforeSend?.(evento);

    expect(resultado).toBe(evento);
    expect(resultado?.user).toBeUndefined();
    expect(resultado?.request).toBeUndefined();
    expect(resultado?.extra).toBeUndefined();
    expect(resultado?.message).not.toContain(CORREO_FALSO);
    expect(resultado?.exception?.values?.[0]?.value).not.toContain(
      CORREO_FALSO,
    );
    expect(resultado?.breadcrumbs?.[0]?.message).not.toContain(CORREO_FALSO);
    expect(resultado?.breadcrumbs?.[0]?.data).toBeUndefined();
  });

  it("reporta errores de la web sanitizados y con tag de acción", async () => {
    const { inicializarSentryWeb, reportarErrorWeb } = await import(
      "../../web/lib/sentry"
    );
    inicializarSentryWeb(undefined);

    reportarErrorWeb(new Error(`fallo al guardar ${CORREO_FALSO}`), "guardar_usuario");

    expect(sentry.captureException).toHaveBeenCalledTimes(1);
    const [errorReportado, opciones] = sentry.captureException.mock.calls[0] as [
      Error,
      unknown,
    ];
    expect(errorReportado).toBeInstanceOf(Error);
    expect(errorReportado.message).not.toContain(CORREO_FALSO);
    expect(JSON.stringify({ mensaje: errorReportado.message, opciones })).not.toContain(
      CORREO_FALSO,
    );
    expect(opciones).toEqual({ tags: { accion: "guardar_usuario" } });
  });
});
