# Csv to Excel

Convert CSV files to Excel (`.xlsx`) entirely on your device: upload or drop a file, preview the parsed grid, adjust the delimiter if needed, then download. Parsing and export use [Papa Parse](https://www.papaparse.com/) and [ExcelJS](https://github.com/exceljs/exceljs).

## Web (Vercel)

Deploy the Vite app as usual. Optionally set **`VITE_DESKTOP_DOWNLOAD_URL`** in the host environment to the stable Windows installer URL (see [Desktop app](#desktop-app-tauri)) so the site shows a **Desktop app** button.

Copy [`.env.example`](.env.example) to `.env.local` for local web dev if you want to test that link.

## Desktop app (Tauri)

The same UI is wrapped with [Tauri 2](https://v2.tauri.app/): **Rust + system WebView** (WebView2 on Windows). Requires [Rust](https://rustup.rs/) and **Visual Studio Build Tools** (MSVC + Windows SDK) on Windows to compile locally. If `tauri build` fails with **`link.exe` not found**, install [Build Tools for Visual Studio](https://visualstudio.microsoft.com/visual-cpp-build-tools/) and select the **“Desktop development with C++”** workload (includes the MSVC linker), then open a **new** terminal and run `npm run tauri build` again.

```bash
npm install
npm run tauri:dev
```

Build the Windows installer (NSIS):

```bash
npm run tauri build
```

### CLI / “open with” conversion

If you start the app with one or more **existing file paths** (e.g. drag a `.csv` onto the `.exe`, or `Csv to Excel.exe path\to\file.csv`), it converts each file to **`{name}.xlsx`** next to the source and exits—no UI. Double-click with no arguments opens the normal window.

### GitHub Actions release

Pushing a tag matching `v*` (e.g. `v0.1.0`) runs [`.github/workflows/release-desktop.yml`](.github/workflows/release-desktop.yml), which uploads **`csv-to-excel-windows-x64-setup.exe`** as a release asset with a **stable name** so this URL stays valid:

`https://github.com/<OWNER>/<REPO>/releases/latest/download/csv-to-excel-windows-x64-setup.exe`

Set `VITE_DESKTOP_DOWNLOAD_URL` on Vercel to that URL (with your org/repo filled in).

`workflow_dispatch` on the same workflow builds the installer and attaches it as a **workflow artifact** (no release unless the run is on a `v*` tag push).

## Development (web only)

```bash
npm install
npm run dev
```

Dev server listens on **port 1420** (aligned with `tauri dev`).

## Icons

Raster icons (`favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) are generated from the same layout as `public/favicon.svg`. To regenerate after editing the SVG layout, install [Pillow](https://pypi.org/project/pillow/) and run:

```bash
python scripts/generate-icons.py
```

Tauri tray/app icons live under `src-tauri/icons/` (regenerate with `npx tauri icon public/icon-512.png`).
