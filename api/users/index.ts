import { obtenerRepositorioUsuarios } from "../../src/repositorios/contenedor.js";
import { leerCuerpoJson, manejarError, respuestaJson } from "../../src/usuarios/http.js";
import { crearUsuario, listarUsuarios } from "../../src/usuarios/servicio.js";

export async function GET(_request: Request): Promise<Response> {
  try {
    const usuarios = await listarUsuarios(obtenerRepositorioUsuarios());
    return respuestaJson(usuarios, 200);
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
