import type { Usuario } from "../api/usuarios";

interface Props {
  usuarios: Usuario[];
  cargando: boolean;
  eliminandoId: string | null;
  onEditar: (usuario: Usuario) => void;
  onEliminar: (usuario: Usuario) => void;
}

export function ListaUsuarios({
  usuarios,
  cargando,
  eliminandoId,
  onEditar,
  onEliminar,
}: Props) {
  if (cargando) {
    return (
      <section className="tarjeta padron" aria-labelledby="titulo-listado">
        <div className="padron-cabecera">
          <h2 id="titulo-listado">Padrón</h2>
        </div>
        <p className="estado">Leyendo el padrón…</p>
      </section>
    );
  }

  return (
    <section className="tarjeta padron" aria-labelledby="titulo-listado">
      <div className="padron-cabecera">
        <h2 id="titulo-listado">Padrón</h2>
        <p className="padron-nota">
          {usuarios.length} {usuarios.length === 1 ? "ficha" : "fichas"}
        </p>
      </div>
      {usuarios.length === 0 ? (
        <p className="estado">
          El padrón está vacío. Añade la primera ficha desde el formulario.
        </p>
      ) : (
        <div className="tabla-contenedor">
          <table className="tabla-usuarios">
            <thead>
              <tr>
                <th scope="col">Nº</th>
                <th scope="col">Nombre</th>
                <th scope="col">Correo</th>
                <th scope="col">País</th>
                <th scope="col">Estado</th>
                <th scope="col">
                  <span className="visualmente-oculto">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((usuario, indice) => {
                const enCurso = eliminandoId === usuario.id;
                return (
                  <tr key={usuario.id}>
                    <td className="celda-num">{indice + 1}</td>
                    <td className="celda-nombre">{usuario.nombre}</td>
                    <td className="celda-correo">{usuario.correo}</td>
                    <td className="celda-pais">{usuario.pais}</td>
                    <td className="celda-estado">
                      {usuario.estatus === "activo" ? (
                        <span className="estado-activo">Activo</span>
                      ) : (
                        <span className="sello">No activo</span>
                      )}
                    </td>
                    <td className="celda-acciones">
                      <div className="acciones-fila">
                        <button
                          className="boton secundario"
                          type="button"
                          onClick={() => onEditar(usuario)}
                          disabled={enCurso}
                          aria-label={`Editar a ${usuario.nombre}`}
                        >
                          Editar
                        </button>
                        <button
                          className="boton peligro"
                          type="button"
                          onClick={() => onEliminar(usuario)}
                          disabled={enCurso}
                          aria-label={`Dar de baja a ${usuario.nombre}`}
                        >
                          {enCurso ? "Dando de baja…" : "Dar de baja"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
