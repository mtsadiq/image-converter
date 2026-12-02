# Project Task List — Image Converter

## Phase 1: Project Setup & UI Foundation
- [x] **1.1** Initialize the Electron desktop app project (`package.json`, dependencies for image conversion and packaging, and folder structure).
- [x] **1.2** Build the final macOS-style frosted glass UI (`src/renderer/index.html`, `styles.css`, `renderer.js`) with Dark/Light mode, drag-and-drop, queue preview, rename controls, and settings.

## Phase 2: Image Conversion Engine & Native OS Features
- [x] **2.1** Build the Electron main process (`src/main/main.js`) and secure bridge (`src/main/preload.js`) for native file/folder pickers, drag-and-drop paths, Recycle Bin trash, and opening destination folders.
- [x] **2.2** Build the all-format image converter engine (`src/main/converter.js`) supporting JPG, PNG, WEBP, AVIF, HEIC/HEIF, BMP, TIFF, GIF, ICO, and SVG, plus custom batch renaming (`prefix + start number + suffix`) and real-time progress updates.

## Phase 3: Testing & Windows `.exe` Build
- [x] **3.1** Run and verify the desktop app locally with real sample images across multiple formats, testing Rename, Same/Custom folder, Recycle Bin option, and Open Folder option.
- [x] **3.2** Create app icon assets and build the standalone Windows `.exe` installer/portable file locally using `electron-builder`.

## Phase 4: Cross-Platform Installers (`.exe`, `.dmg`, `.deb`) & Public GitHub Upload
- [x] **4.1** Add `README.md`, `.gitignore`, `LICENSE`, and GitHub Actions workflow (`.github/workflows/release.yml`) to automatically build Windows `.exe`, macOS `.dmg`, and Linux `.deb` installers.
- [x] **4.2** Initialize Git repository, push to a public GitHub repository, and trigger the release build so `.exe`, `.dmg`, and `.deb` are published for download.
