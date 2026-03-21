import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

void (async () => {
  if (import.meta.env.TAURI_ENV_PLATFORM) {
    const { runHeadlessCliConvert } = await import("./desktop/headless");
    if (await runHeadlessCliConvert()) return;
  }

  createRoot(document.getElementById("root")!).render(<App />);
})();
