import type {
  DatosActualizarUsuario,
  DatosCrearUsuario,
  Usuario,
} from "../usuarios/tipos.js";

export interface UsuariosRepository {
  listarActivos(): Promise<Usuario[]>;
  obtenerActivoPorId(id: string): Promise<Usuario | null>;
  buscarPorCorreo(correo: string): Promise<Usuario | null>;
  crear(datos: DatosCrearUsuario): Promise<Usuario>;
  actualizar(
    id: string,
    cambios: DatosActualizarUsuario,
  ): Promise<Usuario | null>;
  eliminarLogicamente(id: string): Promise<boolean>;
}
