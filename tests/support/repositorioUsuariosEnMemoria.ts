import { randomUUID } from "node:crypto";

import type { UsuariosRepository } from "../../src/repositorios/usuariosRepository";
import { ErrorConflicto } from "../../src/usuarios/errores";
import type {
  DatosActualizarUsuario,
  DatosCrearUsuario,
  Usuario,
} from "../../src/usuarios/tipos";

export interface RepositorioEnMemoria extends UsuariosRepository {
  usuarios: Usuario[];
  agregar(parcial?: Partial<Usuario>): Usuario;
}

export function crearRepositorioEnMemoria(): RepositorioEnMemoria {
  const usuarios: Usuario[] = [];
  const ahora = () => new Date().toISOString();

  return {
    usuarios,
    agregar(parcial = {}) {
      const usuario: Usuario = {
        id: parcial.id ?? randomUUID(),
        correo: parcial.correo ?? `usuario${usuarios.length + 1}@ejemplo.test`,
        nombre: parcial.nombre ?? "Usuario Prueba",
        pais: parcial.pais ?? "MX",
        estatus: parcial.estatus ?? "activo",
        eliminado_en: parcial.eliminado_en ?? null,
        creado_en: parcial.creado_en ?? ahora(),
        actualizado_en: parcial.actualizado_en ?? ahora(),
      };
      usuarios.push(usuario);
      return usuario;
    },
    async listarActivos() {
      return usuarios
        .filter((usuario) => usuario.eliminado_en === null)
        .map((usuario) => ({ ...usuario }));
    },
    async obtenerActivoPorId(id: string) {
      const usuario = usuarios.find(
        (candidato) => candidato.id === id && candidato.eliminado_en === null,
      );
      return usuario ? { ...usuario } : null;
    },
    async buscarPorCorreo(correo: string) {
      const buscado = correo.toLowerCase();
      const usuario = usuarios.find(
        (candidato) => candidato.correo.toLowerCase() === buscado,
      );
      return usuario ? { ...usuario } : null;
    },
    async crear(datos: DatosCrearUsuario) {
      const existente = usuarios.find(
        (usuario) => usuario.correo.toLowerCase() === datos.correo.toLowerCase(),
      );
      if (existente) {
        throw new ErrorConflicto("El correo ya está registrado");
      }
      const fecha = ahora();
      const usuario: Usuario = {
        id: randomUUID(),
        ...datos,
        eliminado_en: null,
        creado_en: fecha,
        actualizado_en: fecha,
      };
      usuarios.push(usuario);
      return { ...usuario };
    },
    async actualizar(id: string, cambios: DatosActualizarUsuario) {
      const indice = usuarios.findIndex(
        (usuario) => usuario.id === id && usuario.eliminado_en === null,
      );
      if (indice === -1) {
        return null;
      }
      usuarios[indice] = {
        ...usuarios[indice],
        ...cambios,
        actualizado_en: ahora(),
      };
      return { ...usuarios[indice] };
    },
    async eliminarLogicamente(id: string) {
      const usuario = usuarios.find(
        (candidato) => candidato.id === id && candidato.eliminado_en === null,
      );
      if (!usuario) {
        return false;
      }
      usuario.eliminado_en = ahora();
      usuario.actualizado_en = usuario.eliminado_en;
      return true;
    },
  };
}
