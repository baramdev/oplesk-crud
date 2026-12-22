import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import App from "../../web/App";
import type { Usuario } from "../../web/api/usuarios";
import { FormularioUsuario } from "../../web/componentes/FormularioUsuario";
import { ListaUsuarios } from "../../web/componentes/ListaUsuarios";

const USUARIO_ACTIVO: Usuario = {
  id: "00000000-0000-4000-8000-000000000001",
  correo: "ana@ejemplo.test",
  nombre: "Ana Prueba",
  pais: "México",
  estatus: "activo",
  eliminado_en: null,
  creado_en: "2026-01-01T00:00:00.000Z",
  actualizado_en: "2026-01-01T00:00:00.000Z",
};

const USUARIO_INACTIVO: Usuario = {
  ...USUARIO_ACTIVO,
  id: "00000000-0000-4000-8000-000000000002",
  correo: "luis@ejemplo.test",
  nombre: "Luis Inactivo",
  estatus: "no_activo",
};

describe("componentes web", () => {
  it("muestra el formulario de creación con sus campos y error", () => {
    const html = renderToStaticMarkup(
      <FormularioUsuario
        usuarioEditando={null}
        guardando={false}
        error="El correo ya está registrado"
        onGuardar={async () => true}
        onCancelarEdicion={() => {}}
      />,
    );

    expect(html).toContain("Nueva ficha");
    expect(html).toContain("Añadir al padrón");
    expect(html).toContain('id="correo"');
    expect(html).toContain('id="nombre"');
    expect(html).toContain('id="pais"');
    expect(html).toContain('id="estatus"');
    expect(html).toContain("El correo ya está registrado");
    expect(html).not.toContain("Descartar cambios");
  });

  it("muestra el formulario de edición con opción de cancelar", () => {
    const html = renderToStaticMarkup(
      <FormularioUsuario
        usuarioEditando={USUARIO_ACTIVO}
        guardando={false}
        error={null}
        onGuardar={async () => true}
        onCancelarEdicion={vi.fn()}
      />,
    );

    expect(html).toContain("Editando ficha");
    expect(html).toContain("Guardar cambios");
    expect(html).toContain("Descartar cambios");
  });

  it("muestra estados de carga, listado vacío y usuarios con estatus", () => {
    const cargando = renderToStaticMarkup(
      <ListaUsuarios
        usuarios={[]}
        cargando
        eliminandoId={null}
        onEditar={vi.fn()}
        onEliminar={vi.fn()}
      />,
    );
    expect(cargando).toContain("Leyendo el padrón…");

    const vacio = renderToStaticMarkup(
      <ListaUsuarios
        usuarios={[]}
        cargando={false}
        eliminandoId={null}
        onEditar={vi.fn()}
        onEliminar={vi.fn()}
      />,
    );
    expect(vacio).toContain("El padrón está vacío");

    const listado = renderToStaticMarkup(
      <ListaUsuarios
        usuarios={[USUARIO_ACTIVO, USUARIO_INACTIVO]}
        cargando={false}
        eliminandoId={USUARIO_INACTIVO.id}
        onEditar={vi.fn()}
        onEliminar={vi.fn()}
      />,
    );
    expect(listado).toContain("Ana Prueba");
    expect(listado).toContain("Luis Inactivo");
    expect(listado).toContain("Activo");
    expect(listado).toContain("No activo");
    expect(listado).toContain("Editar");
    expect(listado).toContain("Dando de baja…");
    expect(listado).toContain("sello");
  });

  it("renderiza la aplicación con cabecera, formulario y estado de carga", () => {
    const html = renderToStaticMarkup(<App />);

    expect(html).toContain("Registro de usuarios");
    expect(html).toContain("Nueva ficha");
    expect(html).toContain("Leyendo el padrón…");
    expect(html).toContain("Conectando");
  });
});
