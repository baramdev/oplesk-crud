import { obtenerRepositorioUsuarios } from "../../src/repositorios/contenedor.js";
import { leerCuerpoJson, manejarError, respuestaJson } from "../../src/usuarios/http.js";
import {
  actualizarUsuario,
  eliminarUsuario,
  obtenerUsuario,
} from "../../src/usuarios/servicio.js";

function obtenerId(request: Request): string {
  const segmentos = new URL(request.url).pathname.split("/").filter(Boolean);
  return decodeURIComponent(segmentos.at(-1) ?? "");
}

export async function GET(request: Request): Promise<Response> {
  try {
    const usuario = await obtenerUsuario(
      obtenerRepositorioUsuarios(),
      obtenerId(request),
    );
    return respuestaJson(usuario, 200);
  } catch (error) {
    return manejarError(error, { metodo: "GET", ruta: "/api/users/[id]" });
  }
}

export async function PATCH(request: Request): Promise<Response> {
  try {
    const cuerpo = await leerCuerpoJson(request);
    const usuario = await actualizarUsuario(
      obtenerRepositorioUsuarios(),
      obtenerId(request),
      cuerpo,
    );
    return respuestaJson(usuario, 200);
  } catch (error) {
    return manejarError(error, { metodo: "PATCH", ruta: "/api/users/[id]" });
  }
}

export async function DELETE(request: Request): Promise<Response> {
  try {
    await eliminarUsuario(obtenerRepositorioUsuarios(), obtenerId(request));
    return new Response(null, { status: 204 });
  } catch (error) {
    return manejarError(error, { metodo: "DELETE", ruta: "/api/users/[id]" });
  }
}
