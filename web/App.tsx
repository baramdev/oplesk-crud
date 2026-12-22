import { useCallback, useEffect, useState } from "react";

import {
  actualizarUsuario,
  crearUsuario,
  eliminarUsuario,
  ErrorApi,
  listarUsuarios,
  type DatosUsuario,
  type Usuario,
} from "./api/usuarios";
import { FormularioUsuario } from "./componentes/FormularioUsuario";
import { ListaUsuarios } from "./componentes/ListaUsuarios";
import { reportarErrorWeb } from "./lib/sentry";

function mensajeDeError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Ocurrió un error inesperado";
}

function esErrorInesperado(error: unknown): boolean {
  return !(error instanceof ErrorApi) || error.status >= 500;
}

export default function App() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorLista, setErrorLista] = useState<string | null>(null);
  const [usuarioEditando, setUsuarioEditando] = useState<Usuario | null>(null);
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);

  const cargarUsuarios = useCallback(async () => {
    setCargando(true);
    setErrorLista(null);
    try {
      setUsuarios(await listarUsuarios());
    } catch (error) {
      if (esErrorInesperado(error)) {
        reportarErrorWeb(error, "cargar_usuarios");
      }
      setErrorLista(mensajeDeError(error));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarUsuarios();
  }, [cargarUsuarios]);

  async function manejarGuardar(datos: DatosUsuario): Promise<boolean> {
    setGuardando(true);
    setErrorFormulario(null);
    try {
      if (usuarioEditando) {
        const actualizado = await actualizarUsuario(
          usuarioEditando.id,
          datos,
        );
        setUsuarios((previos) =>
          previos.map((usuario) =>
            usuario.id === actualizado.id ? actualizado : usuario,
          ),
        );
        setUsuarioEditando(null);
      } else {
        const creado = await crearUsuario(datos);
        setUsuarios((previos) => [creado, ...previos]);
      }
      return true;
    } catch (error) {
      if (esErrorInesperado(error)) {
        reportarErrorWeb(
          error,
          usuarioEditando ? "actualizar_usuario" : "crear_usuario",
        );
      }
      setErrorFormulario(mensajeDeError(error));
      return false;
    } finally {
      setGuardando(false);
    }
  }

  function manejarEditar(usuario: Usuario): void {
    setUsuarioEditando(usuario);
    setErrorFormulario(null);
  }

  async function manejarEliminar(usuario: Usuario): Promise<void> {
    const confirmado = window.confirm(
      `¿Dar de baja a ${usuario.nombre}? La ficha deja de aparecer en el padrón, pero no se borra.`,
    );
    if (!confirmado) {
      return;
    }

    setEliminandoId(usuario.id);
    setErrorLista(null);
    try {
      await eliminarUsuario(usuario.id);
      setUsuarios((previos) =>
        previos.filter((candidato) => candidato.id !== usuario.id),
      );
      if (usuarioEditando?.id === usuario.id) {
        setUsuarioEditando(null);
        setErrorFormulario(null);
      }
    } catch (error) {
      if (esErrorInesperado(error)) {
        reportarErrorWeb(error, "eliminar_usuario");
      }
      setErrorLista(mensajeDeError(error));
    } finally {
      setEliminandoId(null);
    }
  }

  const totalActivos = usuarios.filter(
    (usuario) => usuario.estatus === "activo",
  ).length;
  const totalBajas = usuarios.length - totalActivos;

  return (
    <div className="pagina">
      <header className="cabecera">
        <div>
          <h1>Registro de usuarios</h1>
          <p className="entradilla">
            Altas, cambios y bajas. Una baja no borra la ficha: la guarda y la
            retira del padrón.
          </p>
          <p className={errorLista ? "conexion conexion-caida" : "conexion"}>
            <span className="conexion-luz" aria-hidden="true" />
            {cargando ? "Conectando" : errorLista ? "Sin conexión" : "En línea"}
          </p>
        </div>
        <div className="resumen">
          <p className="contador">
            <span className="cifra">{totalActivos}</span>
            {totalActivos === 1 ? "activo" : "activos"}
          </p>
          <p className="contador">
            <span className="cifra">{totalBajas}</span>
            {totalBajas === 1 ? "no activo" : "no activos"}
          </p>
          <button
            className="boton secundario"
            type="button"
            onClick={() => void cargarUsuarios()}
            disabled={cargando}
          >
            Actualizar
          </button>
        </div>
      </header>

      <main className="contenido">
        <div className="columna-ficha">
          <FormularioUsuario
            usuarioEditando={usuarioEditando}
            guardando={guardando}
            error={errorFormulario}
            onGuardar={manejarGuardar}
            onCancelarEdicion={() => {
              setUsuarioEditando(null);
              setErrorFormulario(null);
            }}
          />
        </div>

        <div className="columna-padron">
          {errorLista ? (
            <p className="alerta" role="alert">
              {errorLista}
            </p>
          ) : null}

          <ListaUsuarios
            usuarios={usuarios}
            cargando={cargando}
            eliminandoId={eliminandoId}
            onEditar={manejarEditar}
            onEliminar={(usuario) => void manejarEliminar(usuario)}
          />
        </div>
      </main>
    </div>
  );
}
