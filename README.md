# ✦ Image Converter

A clean, fast, all-format desktop **Image Converter** with a **macOS-style frosted glass UI** (Dark & Light mode) for **Windows (`.exe`)**, **macOS (`.dmg`)**, and **Linux (`.deb`)**.

## Features
- **All Major Formats**: Convert between **JPG, PNG, WEBP, AVIF, HEIC/HEIF (iPhone photos), BMP, TIFF, GIF, ICO**, and **SVG** (input).
- **Drag & Drop**: Drop individual images, batches, or entire folders right into the window.
- **Same Folder by Default**: Saves converted images right next to the originals (or choose a Custom Folder).
- **Safe Original Handling**: Choose **Keep Original** (default) or **Move to Recycle Bin / Trash** after each successful conversion.
- **Smart Batch Renaming**: Add a custom prefix, optional suffix, and auto-incrementing number with any starting number (e.g. `solvurs-tours-110.webp` → `solvurs-tours-210.webp`) with a live filename preview.
- **Quality Control**: Adjustable 10%–100% quality slider for JPG, WEBP, AVIF, and HEIC.
- **Auto-Open Folder**: Optional toggle to open the destination folder automatically when conversion finishes.
- **Dark & Light Frosted Glass Themes**: Switch themes anytime with one click.

## Download
Grab the latest installer for your operating system from the **[Releases](../../releases)** page:
- **Windows**: `Image Converter Setup x.x.x.exe` (Installer) or `Image Converter x.x.x.exe` (Portable)
- **macOS**: `Image Converter-x.x.x.dmg`
- **Linux (Ubuntu/Debian)**: `glass-image-converter_x.x.x_amd64.deb`

## Run Locally (For Developers)
```bash
npm install
npm start
```

## Build Installers
```bash
npm run build:win    # Windows .exe (NSIS + Portable)
npm run build:mac    # macOS .dmg
npm run build:linux  # Linux .deb
```

## License
[MIT](LICENSE)
