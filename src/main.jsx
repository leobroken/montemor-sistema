import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

function mostrarErroFatal(titulo, detalhe) {
  const root = document.getElementById("root");
  if (root) {
    root.innerHTML = `
      <div style="padding:24px;font-family:sans-serif;color:#991b1b;">
        <h3>${titulo}</h3>
        <pre style="white-space:pre-wrap;">${detalhe}</pre>
      </div>
    `;
  }
}

window.addEventListener("error", (event) => {
  mostrarErroFatal(
    "Erro global de script",
    event.error?.stack || event.message || String(event)
  );
});

window.addEventListener("unhandledrejection", (event) => {
  mostrarErroFatal(
    "Promessa rejeitada sem tratamento",
    event.reason?.stack || event.reason?.message || String(event.reason)
  );
});

import("./App.jsx")
  .then(({ default: App }) => {
    createRoot(document.getElementById("root")).render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  })
  .catch((err) => {
    mostrarErroFatal(
      "Falha ao importar o App.jsx",
      err?.stack || err?.message || String(err)
    );
  });
