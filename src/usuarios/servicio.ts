import type { UsuariosRepository } from "../repositorios/usuariosRepository.js";
import { ErrorConflicto, ErrorNoEncontrado } from "./errores.js";
import type { Usuario } from "./tipos.js";
import {
  esUuidValido,
  validarActualizarUsuario,
  validarCrearUsuario,
} from "./validacion.js";

function asegurarIdValido(id: string): void {
  if (!esUuidValido(id)) {
    throw new ErrorNoEncontrado("Usuario no encontrado");
  }
}

export async function listarUsuarios(
  repo: UsuariosRepository,
): Promise<Usuario[]> {
  return repo.listarActivos();
}

export function ordenarUsuarios(
  usuarios: Usuario[],
  campo: string,
): Usuario[] {
  return [...usuarios].sort((a, b) =>
    (a[campo as keyof Usuario] as string).localeCompare(
      b[campo as keyof Usuario] as string,
    ),
  );
}

export async function obtenerUsuario(
  repo: UsuariosRepository,
  id: string,
): Promise<Usuario> {
  asegurarIdValido(id);
  const usuario = await repo.obtenerActivoPorId(id);
  if (!usuario) {
    throw new ErrorNoEncontrado("Usuario no encontrado");
  }
  return usuario;
}

export async function crearUsuario(
  repo: UsuariosRepository,
  entrada: unknown,
): Promise<Usuario> {
  const datos = validarCrearUsuario(entrada);
  const existente = await repo.buscarPorCorreo(datos.correo);
  if (existente) {
    throw new ErrorConflicto("El correo ya está registrado");
  }
  return repo.crear(datos);
}

export async function actualizarUsuario(
  repo: UsuariosRepository,
  id: string,
  entrada: unknown,
): Promise<Usuario> {
  asegurarIdValido(id);
  const cambios = validarActualizarUsuario(entrada);

  const actual = await repo.obtenerActivoPorId(id);
  if (!actual) {
    throw new ErrorNoEncontrado("Usuario no encontrado");
  }

  if (cambios.correo !== undefined) {
    const existente = await repo.buscarPorCorreo(cambios.correo);
    if (existente && existente.id !== id) {
      throw new ErrorConflicto("El correo ya está registrado");
    }
  }

  const actualizado = await repo.actualizar(id, cambios);
  if (!actualizado) {
    throw new ErrorNoEncontrado("Usuario no encontrado");
  }
  return actualizado;
}

export async function eliminarUsuario(
  repo: UsuariosRepository,
  id: string,
): Promise<void> {
  asegurarIdValido(id);
  const eliminado = await repo.eliminarLogicamente(id);
  if (!eliminado) {
    throw new ErrorNoEncontrado("Usuario no encontrado");
  }
}
