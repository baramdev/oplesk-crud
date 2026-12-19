import type { SupabaseClient } from "@supabase/supabase-js";

import { crearClienteSupabaseAdmin } from "../lib/supabaseAdmin.js";
import { ErrorConflicto } from "../usuarios/errores.js";
import type {
  DatosActualizarUsuario,
  DatosCrearUsuario,
  Usuario,
} from "../usuarios/tipos.js";
import type { UsuariosRepository } from "./usuariosRepository.js";

function esConflictoUnico(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}

export function crearRepositorioUsuariosSupabase(
  cliente: SupabaseClient = crearClienteSupabaseAdmin(),
): UsuariosRepository {
  return {
    async listarActivos() {
      const { data, error } = await cliente
        .from("usuarios")
        .select("*")
        .is("eliminado_en", null)
        .order("creado_en", { ascending: false });
      if (error) {
        throw error;
      }
      return (data ?? []) as unknown as Usuario[];
    },

    async obtenerActivoPorId(id: string) {
      const { data, error } = await cliente
        .from("usuarios")
        .select("*")
        .eq("id", id)
        .is("eliminado_en", null)
        .maybeSingle();
      if (error) {
        throw error;
      }
      return (data ?? null) as unknown as Usuario | null;
    },

    async buscarPorCorreo(correo: string) {
      const { data, error } = await cliente
        .from("usuarios")
        .select("*")
        .eq("correo", correo.trim().toLowerCase())
        .maybeSingle();
      if (error) {
        throw error;
      }
      return (data ?? null) as unknown as Usuario | null;
    },

    async crear(datos: DatosCrearUsuario) {
      const { data, error } = await cliente
        .from("usuarios")
        .insert(datos)
        .select("*")
        .single();
      if (error) {
        if (esConflictoUnico(error)) {
          throw new ErrorConflicto("El correo ya está registrado");
        }
        throw error;
      }
      return data as unknown as Usuario;
    },

    async actualizar(id: string, cambios: DatosActualizarUsuario) {
      const { data, error } = await cliente
        .from("usuarios")
        .update(cambios)
        .eq("id", id)
        .is("eliminado_en", null)
        .select("*")
        .maybeSingle();
      if (error) {
        if (esConflictoUnico(error)) {
          throw new ErrorConflicto("El correo ya está registrado");
        }
        throw error;
      }
      return (data ?? null) as unknown as Usuario | null;
    },

    async eliminarLogicamente(id: string) {
      const { data, error } = await cliente
        .from("usuarios")
        .update({ eliminado_en: new Date().toISOString() })
        .eq("id", id)
        .is("eliminado_en", null)
        .select("id")
        .maybeSingle();
      if (error) {
        throw error;
      }
      return data !== null;
    },
  };
}
