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
      <section className="tarjeta" aria-labelledby="titulo-listado">
        <h2 id="titulo-listado">Usuarios</h2>
        <p className="estado">Cargando usuarios…</p>
      </section>
    );
  }

  return (
    <section className="tarjeta" aria-labelledby="titulo-listado">
      <h2 id="titulo-listado">Usuarios</h2>
      {usuarios.length === 0 ? (
        <p className="estado">
          No hay usuarios registrados. Crea el primero con el formulario.
        </p>
      ) : (
        <div className="tabla-contenedor">
          <table className="tabla-usuarios">
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Correo</th>
                <th scope="col">País</th>
                <th scope="col">Estatus</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((usuario) => (
                <tr key={usuario.id}>
                  <td>{usuario.nombre}</td>
                  <td>{usuario.correo}</td>
                  <td>{usuario.pais}</td>
                  <td>
                    <span
                      className={
                        usuario.estatus === "activo"
                          ? "insignia activa"
                          : "insignia inactiva"
                      }
                    >
                      {usuario.estatus === "activo" ? "Activo" : "No activo"}
                    </span>
                  </td>
                  <td>
                    <div className="acciones-fila">
                      <button
                        className="boton secundario"
                        type="button"
                        onClick={() => onEditar(usuario)}
                        disabled={eliminandoId === usuario.id}
                      >
                        Editar
                      </button>
                      <button
                        className="boton peligro"
                        type="button"
                        onClick={() => onEliminar(usuario)}
                        disabled={eliminandoId === usuario.id}
                      >
                        {eliminandoId === usuario.id
                          ? "Eliminando…"
                          : "Eliminar"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
