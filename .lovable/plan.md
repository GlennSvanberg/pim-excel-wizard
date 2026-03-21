
# PIM CSV-to-Excel Transformer

## Overview
A client-side React tool that converts large CSV files into professionally formatted Excel files, targeting PIM users with complex delimiters.

## Pages & Components

### Single-Page Application (`/`)

**1. Header Section**
- App title "CSV to Excel Transformer" with a subtle enterprise aesthetic
- Privacy badge: "🔒 Data never leaves your browser"

**2. Smart Dropzone Component**
- Large drag-and-drop area with framer-motion animations (scale/glow on hover/drag)
- Accepts `.csv` and `.txt` files
- Click-to-browse fallback
- Shows file name and size after upload

**3. File Stats Bar** (appears after parsing)
- Row count, column count, detected delimiter (displayed as human-readable: "pipe |", "tab", etc.)

**4. Preview Table** (appears after parsing)
- Shadcn Table showing first 10 rows with horizontal scroll
- Column headers styled to match the Excel output preview

**5. Download Section** (appears after parsing)
- "Download Excel" button (prominent, primary style)
- Progress bar during Excel generation for large files
- Uses Web Workers or chunked processing to keep UI responsive

## Core Logic

**CSV Parsing (PapaParse)**
- `header: true`, `skipEmptyLines: true`, `dynamicTyping: false` (keep everything as strings for PIM data integrity)
- Auto-delimiter detection covering `,`, `;`, `|`, `\t`

**Excel Generation (ExcelJS)**
- Header row: bold, white font (#FFFFFF), dark blue fill (#1F3864)
- Auto-filters on all columns
- Freeze top row (`views: [{ state: 'frozen', ySplit: 1 }]`)
- Auto-size columns by scanning first 100 rows (min 10, max 50 width)
- Chunked row writing with progress updates to prevent UI freeze

## Dependencies to Install
- `papaparse` + `@types/papaparse`
- `exceljs`
- `framer-motion`
- `file-saver` + `@types/file-saver`
