# Visual UI/UX Layout Notes — Image Converter

## Design Direction
- **Style**: macOS-inspired Frosted Glass ("Liquid Glass") interface with translucent surfaces, subtle glass borders, soft shadows, and rounded corners.
- **Themes**: Both **Dark Mode** (default) and **Light Mode**, switchable anytime via a pill toggle in the top-right corner of the title bar.
- **Window Feel**: Clean, uncluttered single-window desktop app (`860×640` default size, resizable) with custom macOS-style title bar and native window controls.

## Layout Structure
1. **Top Title Bar**
   - Left: macOS-style window controls (Close, Minimize, Maximize).
   - Center: App icon + **Image Converter** title.
   - Right: **Light / Dark** theme switcher pill.
2. **Left Column — Files & Queue**
   - **Drag & Drop Zone**: Frosted glass dashed area where users can drop individual images, batches of images, or entire folders, plus **+ Add Files** and **📁 Add Folder** buttons.
   - **Queue Card**: Scrollable list of added images showing format badge, original filename, file size, live preview of the output filename (`→ solvurs-tours-110.webp`), conversion status pill (`Ready` / `Done` / `Error`), individual remove (`×`) button, and **Clear All**.
3. **Right Column — Conversion Settings**
   - **Convert To (Format Grid)**: 3×3 pill grid for `JPG`, `PNG`, `WEBP`, `AVIF`, `HEIC`, `BMP`, `TIFF`, `GIF`, `ICO`.
   - **Image Quality Slider**: Active for adjustable formats (`JPG`, `WEBP`, `AVIF`, `HEIC`), automatically shows *Lossless* for lossless formats (`PNG`, `BMP`, `TIFF`, `GIF`, `ICO`).
   - **Save Location**: Segmented toggle — **Same Folder** (default) or **Custom Folder** (reveals folder path + Browse button).
   - **Original Files**: Segmented toggle — **Keep Original** (default) or **Move to Recycle Bin** (shows gentle amber safety reminder).
   - **Rename Converted Files**: Checkbox toggle that reveals:
     - Mode toggle: **Custom Name** vs **Keep Original + Add**
     - **Prefix text** & optional **Suffix text**
     - **Add auto number** checkbox + **Start at** number field (e.g., `110` → `111`, `112`...)
     - **Live Preview** pill showing the exact resulting filename.
   - **Open Destination Folder**: Checkbox (`📂 Open destination folder after conversion`), ticked by default.
4. **Bottom Action Bar**
   - Left: Summary line (file count, target format, save location) + smooth conversion progress bar.
   - Right: Primary blue glass button (**Convert X Images**).

## Visual Mockup Reference
- Approved interactive HTML mockup: `mockup.html`
