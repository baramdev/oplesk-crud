import type { UsuariosRepository } from "./usuariosRepository.js";
import { crearRepositorioUsuariosSupabase } from "./usuariosSupabase.js";

let repositorio: UsuariosRepository | undefined;

export function obtenerRepositorioUsuarios(): UsuariosRepository {
  if (!repositorio) {
    repositorio = crearRepositorioUsuariosSupabase();
  }
  return repositorio;
}
