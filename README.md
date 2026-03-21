# Csv to Excel

Convert CSV files to Excel (`.xlsx`) entirely in the browser: upload or drop a file, preview the parsed grid, adjust the delimiter if needed, then download. Parsing and export use [Papa Parse](https://www.papaparse.com/) and [ExcelJS](https://github.com/exceljs/exceljs); data does not leave your device.

## Development

```bash
npm install
npm run dev
```

## Icons

Raster icons (`favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) are generated from the same layout as `public/favicon.svg`. To regenerate after editing the SVG layout, install [Pillow](https://pypi.org/project/pillow/) and run:

```bash
python scripts/generate-icons.py
```
