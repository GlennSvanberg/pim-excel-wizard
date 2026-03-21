# CSV to Excel

A small tool to turn **CSV** files into **Excel workbooks** (`.xlsx`). You get a **preview grid**, optional **delimiter override**, then **download**—with parsing and export running **on your machine**, not on a server.

**Stack:** [Vite](https://vitejs.dev/) + [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/), [Papa Parse](https://www.papaparse.com/) for CSV, [ExcelJS](https://github.com/exceljs/exceljs) for `.xlsx`. The **web** build is a static SPA (e.g. [Vercel](https://vercel.com/)). The **desktop** build is the **same UI** inside [Tauri 2](https://v2.tauri.app/) (Rust shell + the OS webview—**WebView2** on Windows).

---

## What you can do

| Mode | What happens |
|------|----------------|
| **Web** | Open the site, drop or pick a CSV, tweak delimiter if needed, download `.xlsx`. Data stays in the browser. |
| **Desktop (window)** | Install/run the Windows app: same flow as the web app, fully offline after install. |
| **Desktop (open with path)** | Start the app with **one or more file paths** (e.g. drag a `.csv` onto a shortcut, or run `Csv to Excel.exe C:\path\file.csv`). Each file becomes **`basename.xlsx`** in the **same folder**. If **every** path converts successfully, each workbook opens in the **default app** for `.xlsx` (often Excel) and the converter **window closes**—no UI flash. If **any** path fails (or opening the file fails), the **normal UI** opens with preview and a banner (including errors). |
| **“Desktop app” button (web only)** | If you set `VITE_DESKTOP_DOWNLOAD_URL`, the site shows a link to your **Windows installer**; that link is **hidden** inside the packaged desktop app. |

---

## Requirements

- **Node.js** 18+ (22 recommended for CI parity)
- **npm**
- **Desktop builds (local):** [Rust](https://rustup.rs/) + **Visual Studio Build Tools** with **“Desktop development with C++”** (MSVC + Windows SDK). If `cargo` / `tauri build` fails with **`link.exe` not found**, install the C++ workload and use a **new** terminal. See [Build Tools for Visual Studio](https://visualstudio.microsoft.com/visual-cpp-build-tools/).

---

## Run locally

```bash
npm install
```

### Web only (browser)

```bash
npm run dev
```

Open **http://localhost:1420** (port is shared with Tauri dev so one config fits both).

Optional: copy [`.env.example`](.env.example) to **`.env.local`** and set `VITE_DESKTOP_DOWNLOAD_URL` to test the **Desktop app** button (e.g. your GitHub `releases/latest` URL or any `http://` URL that serves the installer).

### Desktop shell (webview + hot reload)

```bash
npm run tauri:dev
```

Starts Vite and opens the Tauri window. The **Desktop app** CTA is **not** shown here (you are already in the desktop app).

### Production web preview

```bash
npm run build
npm run preview
```

---

## Build

### Static site (`dist/`)

```bash
npm run build
```

Output: **`dist/`** — deploy this folder (Vercel, Netlify, any static host).

### Windows installer (NSIS)

```bash
npm run tauri build
```

1. Runs `npm run build` (Vite).
2. Compiles the Rust project and bundles the app.
3. Produces an **NSIS setup** under:

   `src-tauri/target/release/bundle/nsis/`

   (filename includes product name and version.)

That installer is what users run; it is **not** a single file you copy without running—it's a normal Windows setup. After install, shortcuts point to the real executable.

During setup, a **Shortcut behavior** page asks what should happen when you launch the app **with file path arguments** (e.g. drag a `.csv` onto the shortcut or **Open with**):

- **Convert and open in Excel** (default): writes `.xlsx` beside each CSV and opens those workbooks with the OS default app when every conversion succeeds, then exits; if anything fails, the **UI** opens with preview and a banner.
- **Open the converter**: opens the app with a preview of the first file that loads successfully (no automatic save or open in Excel). Silent or passive installs default to **Convert and open in Excel**.

---

## Environment variables

| Variable | Where | Purpose |
|----------|--------|---------|
| `VITE_DESKTOP_DOWNLOAD_URL` | `.env.local` (dev), Vercel **Environment Variables** (prod) | Full URL to the **stable** Windows installer asset. If unset, the web UI does not show **Desktop app**. |

Example for this repo after a release exists:

```text
VITE_DESKTOP_DOWNLOAD_URL=https://github.com/GlennSvanberg/pim-excel-wizard/releases/latest/download/csv-to-excel-windows-x64-setup.exe
```

`releases/latest` always resolves to the latest **non-prerelease** GitHub Release; the asset name **`csv-to-excel-windows-x64-setup.exe`** is produced by CI so the URL stays stable across versions.

---

## Releases and CI

[`.github/workflows/release-desktop.yml`](.github/workflows/release-desktop.yml) runs on **`windows-latest`** when you **push a tag** matching **`v*`** (e.g. `v0.1.0`).

1. Checks out the repo, runs `npm ci`, builds with `npm run tauri build`.
2. Copies the NSIS `*-setup.exe` to **`csv-to-excel-windows-x64-setup.exe`**.
3. Creates a **GitHub Release** for that tag and uploads that file.
4. Also uploads the same file as a **workflow artifact** (handy for debugging).

**Manual dispatch** (`workflow_dispatch`) builds and uploads an **artifact** only; it does **not** create a release unless you adjust the workflow.

To cut a new desktop release:

```bash
git tag v0.2.0
git push origin v0.2.0
```

Then watch **Actions** on GitHub until the run is green.

---

## Project layout (high level)

| Path | Role |
|------|------|
| `src/` | React app (pages, components, styles) |
| `src/lib/csv-parser.ts` | CSV → grid data (shared web + desktop) |
| `src/lib/excel-generator.ts` | Grid data → `.xlsx` buffer / browser download |
| `src/desktop/launch-bootstrap.ts` | Tauri-only: argv paths → convert → write `.xlsx` beside CSV → open in default app and exit on full success; otherwise hydrate UI + banner |
| `src-tauri/` | Tauri Rust project, icons, `tauri.conf.json`, capabilities |
| `src-tauri/windows/installer.nsi` | Vendored NSIS template (Tauri upstream + custom **Shortcut behavior** wizard page); diff against upstream when upgrading the CLI |
| `public/` | Static assets, PWA icons, favicon |
| `.github/workflows/` | Desktop release workflow |

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server (port **1420**) |
| `npm run build` | Production Vite build → `dist/` |
| `npm run preview` | Serve `dist/` locally |
| `npm run lint` | ESLint |
| `npm run test` | Vitest |
| `npm run tauri:dev` | Tauri + Vite dev |
| `npm run tauri build` | Full Windows desktop build (NSIS) |

---

## Icons

- **Site / PWA:** `public/favicon.svg` drives raster icons. Regenerate with Pillow: `python scripts/generate-icons.py` (see script / project notes).
- **Tauri:** `src-tauri/icons/` — regenerate from a square PNG, e.g. `npx tauri icon public/icon-512.png`.

---

## Privacy

CSV is parsed and Excel is generated **on the user’s device**. The **web** app does not send file contents through your backend for conversion (static hosting only serves the UI). The **desktop** app uses the same conversion code; CLI mode reads/writes files via Tauri’s filesystem APIs.
