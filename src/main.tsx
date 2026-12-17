import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./lib/pwaInstall";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Service Worker nur im Production-Build und über http(s) registrieren.
// In der Desktop-App (app://-Protokoll) übernimmt Electron die lokalen Dateien.
const canUseServiceWorker =
  import.meta.env.PROD &&
  "serviceWorker" in navigator &&
  /^https?:$/.test(window.location.protocol);

if (canUseServiceWorker) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* Offline-Cache optional – App funktioniert auch ohne SW */
    });
  });
}
