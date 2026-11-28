import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { MojoProvider } from "./state/store";
import "./theme/theme.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MojoProvider>
      <App />
    </MojoProvider>
  </StrictMode>,
);

// Offline support: only on the real site (https), never during local development.
if ("serviceWorker" in navigator && location.protocol === "https:" && import.meta.env.PROD) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
}
