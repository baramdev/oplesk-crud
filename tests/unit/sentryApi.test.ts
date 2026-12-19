import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sentry = vi.hoisted(() => ({
  init: vi.fn(),
  captureException: vi.fn(),
  flush: vi.fn().mockResolvedValue(true),
}));

vi.mock("@sentry/node", () => sentry);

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

describe("Sentry en /api", () => {
  const dsnOriginal = process.env.SENTRY_DSN;

  beforeEach(() => {
    vi.resetModules();
    sentry.init.mockReset();
    sentry.captureException.mockReset();
    sentry.flush.mockReset().mockResolvedValue(true);
  });

  afterEach(() => {
    if (dsnOriginal === undefined) {
      delete process.env.SENTRY_DSN;
    } else {
      process.env.SENTRY_DSN = dsnOriginal;
    }
  });

  it("inicializa con DSN y desactiva toda recogida de datos personales", async () => {
    process.env.SENTRY_DSN = DSN_FALSO;
    const { reportarErrorInesperado } = await import(
      "../../src/lib/sentry"
    );

    await reportarErrorInesperado(new Error("error interno"), {
      metodo: "GET",
      ruta: "/api/users",
    });

    expect(sentry.init).toHaveBeenCalledTimes(1);
    const opciones = sentry.init.mock.calls[0]?.[0] as OpcionesInit;
    expect(opciones.dsn).toBe(DSN_FALSO);
    expect(opciones.tracesSampleRate).toBe(
      process.env.VERCEL_ENV === "production" ? 0.1 : 1,
    );
    expect(opciones.dataCollection).toMatchObject({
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
    });
  });

  it("beforeSend elimina usuario, petición, extra y redacta correos", async () => {
    process.env.SENTRY_DSN = DSN_FALSO;
    const { reportarErrorInesperado } = await import(
      "../../src/lib/sentry"
    );
    await reportarErrorInesperado(new Error("error interno"), {
      metodo: "GET",
      ruta: "/api/users",
    });
    const opciones = sentry.init.mock.calls[0]?.[0] as OpcionesInit;
    const evento: EventoPrueba = {
      user: { id: "usuario-1" },
      request: { data: { correo: CORREO_FALSO } },
      extra: { cuerpo: { correo: CORREO_FALSO } },
      message: `fallo con ${CORREO_FALSO}`,
      exception: { values: [{ value: `error con ${CORREO_FALSO}` }] },
      breadcrumbs: [
        { message: `navegó con ${CORREO_FALSO}`, data: { correo: CORREO_FALSO } },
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

  it("reporta el error sanitizado con tags y hace flush antes de terminar", async () => {
    delete process.env.SENTRY_DSN;
    const { reportarErrorInesperado } = await import(
      "../../src/lib/sentry"
    );

    await reportarErrorInesperado(
      new Error(`fallo interno con ${CORREO_FALSO}`),
      { metodo: "POST", ruta: "/api/users" },
    );

    expect(sentry.init).not.toHaveBeenCalled();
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
    expect(opciones).toEqual({
      tags: { metodo: "POST", ruta: "/api/users" },
    });
    expect(sentry.flush).toHaveBeenCalledWith(2000);
  });

  it("conserva el stack original y redacta los correos que contenga", async () => {
    delete process.env.SENTRY_DSN;
    const { reportarErrorInesperado } = await import(
      "../../src/lib/sentry"
    );

    function lanzarFallo(): never {
      throw new Error(`fallo interno con ${CORREO_FALSO}`);
    }

    let capturado: unknown;
    try {
      lanzarFallo();
    } catch (error) {
      capturado = error;
    }

    await reportarErrorInesperado(capturado, {
      metodo: "GET",
      ruta: "/api/users",
    });

    const [errorReportado] = sentry.captureException.mock.calls[0] as [
      Error,
      unknown,
    ];
    expect(errorReportado.stack).toContain("lanzarFallo");
    expect(errorReportado.stack).not.toContain(CORREO_FALSO);
  });
});
