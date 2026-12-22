import { useEffect, useState, type FormEvent } from "react";

import type {
  DatosUsuario,
  EstatusUsuario,
  Usuario,
} from "../api/usuarios";

const DATOS_VACIOS: DatosUsuario = {
  correo: "",
  nombre: "",
  pais: "",
  estatus: "activo",
};

interface Props {
  usuarioEditando: Usuario | null;
  guardando: boolean;
  error: string | null;
  onGuardar: (datos: DatosUsuario) => Promise<boolean>;
  onCancelarEdicion: () => void;
}

export function FormularioUsuario({
  usuarioEditando,
  guardando,
  error,
  onGuardar,
  onCancelarEdicion,
}: Props) {
  const [datos, setDatos] = useState<DatosUsuario>(DATOS_VACIOS);

  useEffect(() => {
    if (usuarioEditando) {
      setDatos({
        correo: usuarioEditando.correo,
        nombre: usuarioEditando.nombre,
        pais: usuarioEditando.pais,
        estatus: usuarioEditando.estatus,
      });
    } else {
      setDatos(DATOS_VACIOS);
    }
  }, [usuarioEditando]);

  function actualizarCampo(campo: keyof DatosUsuario, valor: string): void {
    setDatos((previos) => ({ ...previos, [campo]: valor }));
  }

  async function enviar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    const exito = await onGuardar(datos);
    if (exito && !usuarioEditando) {
      setDatos(DATOS_VACIOS);
    }
  }

  return (
    <section
      className={usuarioEditando ? "tarjeta ficha editando" : "tarjeta ficha"}
      aria-labelledby="titulo-formulario"
    >
      <h2 id="titulo-formulario">
        {usuarioEditando ? "Editando ficha" : "Nueva ficha"}
      </h2>
      <form className="formulario" onSubmit={(evento) => void enviar(evento)}>
        <label htmlFor="correo">
          Correo
          <input
            id="correo"
            name="correo"
            type="email"
            required
            autoComplete="off"
            placeholder="nombre@dominio.com"
            value={datos.correo}
            disabled={guardando}
            onChange={(evento) =>
              actualizarCampo("correo", evento.target.value)
            }
          />
        </label>

        <label htmlFor="nombre">
          Nombre
          <input
            id="nombre"
            name="nombre"
            type="text"
            required
            autoComplete="off"
            placeholder="Nombre y apellidos"
            value={datos.nombre}
            disabled={guardando}
            onChange={(evento) =>
              actualizarCampo("nombre", evento.target.value)
            }
          />
        </label>

        <label htmlFor="pais">
          País
          <input
            id="pais"
            name="pais"
            type="text"
            required
            autoComplete="off"
            placeholder="Colombia"
            value={datos.pais}
            disabled={guardando}
            onChange={(evento) => actualizarCampo("pais", evento.target.value)}
          />
        </label>

        <label htmlFor="estatus">
          Estado
          <select
            id="estatus"
            name="estatus"
            value={datos.estatus}
            disabled={guardando}
            onChange={(evento) =>
              actualizarCampo(
                "estatus",
                evento.target.value as EstatusUsuario,
              )
            }
          >
            <option value="activo">Activo</option>
            <option value="no_activo">No activo</option>
          </select>
        </label>

        {error ? (
          <p className="alerta" role="alert">
            {error}
          </p>
        ) : null}

        <div className="acciones-formulario">
          <button className="boton primario" type="submit" disabled={guardando}>
            {guardando
              ? "Guardando…"
              : usuarioEditando
                ? "Guardar cambios"
                : "Añadir al padrón"}
          </button>
          {usuarioEditando ? (
            <button
              className="boton secundario"
              type="button"
              disabled={guardando}
              onClick={onCancelarEdicion}
            >
              Descartar cambios
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
