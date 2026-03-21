import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import type { DesktopLaunchBootstrap } from "./desktop/launch-bootstrap";

void (async () => {
  let desktopLaunch: DesktopLaunchBootstrap | undefined;
  if (import.meta.env.TAURI_ENV_PLATFORM) {
    const { runDesktopLaunchBootstrap } = await import("./desktop/launch-bootstrap");
    desktopLaunch = await runDesktopLaunchBootstrap();
  }

  createRoot(document.getElementById("root")!).render(
    <App desktopLaunch={desktopLaunch} />,
  );
})();
