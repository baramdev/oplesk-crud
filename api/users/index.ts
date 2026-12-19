import { obtenerRepositorioUsuarios } from "../../src/repositorios/contenedor.js";
import { leerCuerpoJson, manejarError, respuestaJson } from "../../src/usuarios/http.js";
import { crearUsuario, listarUsuarios, ordenarUsuarios } from "../../src/usuarios/servicio.js";

export async function GET(request: Request): Promise<Response> {
  try {
    const usuarios = await listarUsuarios(obtenerRepositorioUsuarios());
    const orden = new URL(request.url).searchParams.get("orden");
    return respuestaJson(orden ? ordenarUsuarios(usuarios, orden) : usuarios, 200);
  } catch (error) {
    return manejarError(error, { metodo: "GET", ruta: "/api/users" });
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const cuerpo = await leerCuerpoJson(request);
    const usuario = await crearUsuario(obtenerRepositorioUsuarios(), cuerpo);
    return respuestaJson(usuario, 201);
  } catch (error) {
    return manejarError(error, { metodo: "POST", ruta: "/api/users" });
  }
}
