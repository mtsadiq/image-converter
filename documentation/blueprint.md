# Project Blueprint — All-Format Image Converter

## 1. Plain-English Summary
**Image Converter** is a simple, beautiful desktop app with a macOS-style frosted glass design that runs on **Windows (`.exe`)**, **macOS (`.dmg`)**, and **Linux (`.deb`)**.

You can drag and drop any images or folders into the app, pick the format you want to convert them into, optionally adjust quality or batch-rename them (for example: `solvurs-tours-110` through `solvurs-tours-210`), and choose whether to keep the original files or safely move them to the Recycle Bin / Trash. By default, converted images are saved right next to the originals in the same folder, and the destination folder can open automatically when finished.

---

## 2. Core Features
- **All Major Image Formats**:
  - **Input**: JPG/JPEG, PNG, WEBP, AVIF, HEIC/HEIF (iPhone photos), BMP, TIFF, GIF, ICO, SVG.
  - **Output**: JPG, PNG, WEBP, AVIF, HEIC (via encoder or fallback), BMP, TIFF, GIF, ICO.
- **Flexible File Input**: Drag & drop files or folders, or use the **Add Files** / **Add Folder** buttons.
- **Smart Quality Control**: Adjustable 10%–100% quality slider for lossy formats; lossless handling for PNG/BMP/TIFF/GIF/ICO.
- **Save Location**: Defaults to the **same folder as each original image**, with an option to pick a single **Custom Folder**.
- **Safe Original Handling**: Choose **Keep Original** (default) or **Move to Recycle Bin / Trash** (reversible, never permanently destroys files by accident).
- **Batch Renaming**: Optional prefix text, optional suffix text, auto-incrementing number with custom **Start at** number, plus **Custom Name** or **Keep Original + Add** modes with live preview.
- **Auto-Open Folder**: Optional checkbox to automatically open the destination folder after conversion completes.

---

## 3. Technical Architecture
- **Desktop Framework**: **Electron** (allows the exact macOS-style frosted glass HTML/CSS UI to run natively across Windows, macOS, and Linux).
- **Image Processing Engine** (Node.js Main Process):
  - `sharp` for high-speed conversion of JPG, PNG, WEBP, AVIF, TIFF, GIF, and SVG input.
  - `heic-convert` for decoding iPhone `.heic` / `.heif` images reliably on Windows/macOS/Linux.
  - `jimp` / `bmp-js` for BMP read/write support.
  - `png-to-ico` for Windows `.ico` icon generation.
- **OS Integration** (Electron Native APIs):
  - `shell.trashItem()` — safely moves original files to Windows Recycle Bin / macOS Trash / Linux Trash.
  - `shell.openPath()` — opens the destination folder after conversion.
  - `dialog.showOpenDialog()` — native file & folder pickers.
- **Cross-Platform Packaging (`electron-builder`)**:
  - **Windows `.exe`**: Built locally on Windows (and on GitHub Actions) using NSIS installer & Portable `.exe`.
  - **macOS `.dmg`**: Built automatically via GitHub Actions (`macos-latest` runner).
  - **Linux `.deb`**: Built automatically via GitHub Actions (`ubuntu-latest` runner).
- **Public Distribution**: Hosted on a public GitHub repository with an automated `.github/workflows/release.yml` workflow that builds and attaches `.exe`, `.dmg`, and `.deb` to GitHub Releases.
