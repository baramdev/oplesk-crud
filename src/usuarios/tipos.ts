export const ESTATUS_USUARIO = ["activo", "no_activo"] as const;

export type EstatusUsuario = (typeof ESTATUS_USUARIO)[number];

export interface Usuario {
  id: string;
  correo: string;
  nombre: string;
  pais: string;
  estatus: EstatusUsuario;
  eliminado_en: string | null;
  creado_en: string;
  actualizado_en: string;
}

export interface DatosCrearUsuario {
  correo: string;
  nombre: string;
  pais: string;
  estatus: EstatusUsuario;
}

export interface DatosActualizarUsuario {
  correo?: string;
  nombre?: string;
  pais?: string;
  estatus?: EstatusUsuario;
}
