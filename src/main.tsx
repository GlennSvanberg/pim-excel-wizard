import { getCurrentWindow } from "@tauri-apps/api/window";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import type { DesktopLaunchBootstrap } from "./desktop/launch-bootstrap";
import { isTauriApp } from "./lib/is-tauri";

void (async () => {
  let desktopLaunch: DesktopLaunchBootstrap | undefined;
  if (isTauriApp()) {
    const { runDesktopLaunchBootstrap } = await import("./desktop/launch-bootstrap");
    desktopLaunch = await runDesktopLaunchBootstrap();
    if (desktopLaunch.status === "opened") {
      await getCurrentWindow().close();
      return;
    }
  }

  const root = document.getElementById("root")!;
  createRoot(root).render(<App desktopLaunch={desktopLaunch} />);
})();
