export type EstatusUsuario = "activo" | "no_activo";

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

export interface DatosUsuario {
  correo: string;
  nombre: string;
  pais: string;
  estatus: EstatusUsuario;
}

export class ErrorApi extends Error {
  readonly status: number;
  readonly campos?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    campos?: Record<string, string>,
  ) {
    super(message);
    this.name = "ErrorApi";
    this.status = status;
    this.campos = campos;
  }
}

interface CuerpoError {
  error?: unknown;
  campos?: unknown;
}

async function solicitar<T>(url: string, init?: RequestInit): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(url, init);
  } catch {
    throw new Error("No se pudo conectar con el servidor");
  }

  if (respuesta.status === 204) {
    return undefined as T;
  }

  let cuerpo: unknown;
  try {
    cuerpo = await respuesta.json();
  } catch {
    cuerpo = null;
  }

  if (!respuesta.ok) {
    const datos =
      typeof cuerpo === "object" && cuerpo !== null
        ? (cuerpo as CuerpoError)
        : {};
    const mensaje =
      typeof datos.error === "string"
        ? datos.error
        : "No se pudo completar la operación";
    const campos =
      typeof datos.campos === "object" && datos.campos !== null
        ? (datos.campos as Record<string, string>)
        : undefined;
    throw new ErrorApi(mensaje, respuesta.status, campos);
  }

  return cuerpo as T;
}

export function listarUsuarios(): Promise<Usuario[]> {
  return solicitar<Usuario[]>("/api/users");
}

export function crearUsuario(datos: DatosUsuario): Promise<Usuario> {
  return solicitar<Usuario>("/api/users", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(datos),
  });
}

export function actualizarUsuario(
  id: string,
  datos: Partial<DatosUsuario>,
): Promise<Usuario> {
  return solicitar<Usuario>(`/api/users/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(datos),
  });
}

export function eliminarUsuario(id: string): Promise<void> {
  return solicitar<void>(`/api/users/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
