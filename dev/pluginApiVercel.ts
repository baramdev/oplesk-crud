import type { IncomingMessage, ServerResponse } from "node:http";

import type { Plugin, ViteDevServer } from "vite";

type MetodoHttp = "GET" | "POST" | "PATCH" | "DELETE";

type HandlerApi = Partial<
  Record<MetodoHttp, (request: Request) => Promise<Response>>
>;

interface RutaApi {
  patron: RegExp;
  modulo: string;
}

const RUTAS: RutaApi[] = [
  { patron: /^\/api\/users\/?$/, modulo: "/api/users/index.ts" },
  { patron: /^\/api\/users\/[^/]+\/?$/, modulo: "/api/users/[id].ts" },
];

function resolverModulo(ruta: string): string | undefined {
  return RUTAS.find(({ patron }) => patron.test(ruta))?.modulo;
}

async function leerCuerpo(
  request: IncomingMessage,
): Promise<Buffer | undefined> {
  if (request.method === "GET" || request.method === "HEAD") {
    return undefined;
  }

  const partes: Buffer[] = [];
  for await (const parte of request as AsyncIterable<Buffer | string>) {
    partes.push(Buffer.isBuffer(parte) ? parte : Buffer.from(parte));
  }
  return partes.length > 0 ? Buffer.concat(partes) : undefined;
}

function crearRequest(
  request: IncomingMessage,
  cuerpo: Buffer | undefined,
): Request {
  const url = new URL(
    request.url ?? "/",
    `http://${request.headers.host ?? "localhost"}`,
  );
  const headers = new Headers();
  for (const [clave, valor] of Object.entries(request.headers)) {
    if (Array.isArray(valor)) {
      for (const item of valor) {
        headers.append(clave, item);
      }
    } else if (valor !== undefined) {
      headers.set(clave, valor);
    }
  }

  return new Request(url, {
    method: request.method ?? "GET",
    headers,
    body: cuerpo ? new Uint8Array(cuerpo) : undefined,
  });
}

async function enviarRespuesta(
  response: ServerResponse,
  respuesta: Response,
): Promise<void> {
  response.statusCode = respuesta.status;
  respuesta.headers.forEach((valor, clave) => {
    response.setHeader(clave, valor);
  });
  response.end(Buffer.from(await respuesta.arrayBuffer()));
}

export function pluginApiVercel(): Plugin {
  return {
    name: "oplesk-api-vercel-dev",
    apply: "serve",
    configureServer(servidor: ViteDevServer) {
      servidor.middlewares.use((request, response, siguiente) => {
        const ruta = (request.url ?? "/").split("?")[0];
        if (!ruta.startsWith("/api/")) {
          siguiente();
          return;
        }

        void (async () => {
          const modulo = resolverModulo(ruta);
          if (!modulo) {
            response.statusCode = 404;
            response.setHeader("content-type", "application/json");
            response.end(JSON.stringify({ error: "Ruta no encontrada" }));
            return;
          }

          const metodo = (request.method ?? "GET") as MetodoHttp;

          try {
            const handlers = (await servidor.ssrLoadModule(
              modulo,
            )) as HandlerApi;
            const handler = handlers[metodo];
            if (!handler) {
              response.statusCode = 405;
              response.setHeader(
                "allow",
                Object.keys(handlers).join(", ").toUpperCase(),
              );
              response.end();
              return;
            }

            const cuerpo = await leerCuerpo(request);
            const respuesta = await handler(crearRequest(request, cuerpo));
            await enviarRespuesta(response, respuesta);
          } catch (error) {
            servidor.config.logger.error(
              `Error en ${metodo} ${ruta}: ${error instanceof Error ? error.stack ?? error.message : String(error)}`,
            );
            servidor.ssrFixStacktrace(error as Error);
            siguiente(error as Error);
          }
        })();
      });
    },
  };
}
