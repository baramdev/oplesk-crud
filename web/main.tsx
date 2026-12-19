import { ErrorBoundary } from "@sentry/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App";
import { inicializarSentryWeb } from "./lib/sentry";
import "./estilos.css";

inicializarSentryWeb();

const contenedor = document.getElementById("root");

if (!contenedor) {
  throw new Error("No se encontró el elemento root");
}

createRoot(contenedor).render(
  <StrictMode>
    <ErrorBoundary
      fallback={
        <div className="pagina">
          <p className="alerta" role="alert">
            Ha ocurrido un error inesperado. Recarga la página para continuar.
          </p>
        </div>
      }
    >
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
