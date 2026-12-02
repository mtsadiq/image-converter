const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const heicConvert = require("heic-convert");
const bmp = require("bmp-js");
const pngToIco = require("png-to-ico");

const SUPPORTED_INPUT_EXTS = new Set([
  ".jpg", ".jpeg", ".png", ".webp", ".avif",
  ".heic", ".heif", ".bmp", ".tif", ".tiff",
  ".gif", ".ico", ".svg"
]);

function isSupportedImage(filePath) {
  return SUPPORTED_INPUT_EXTS.has(path.extname(filePath).toLowerCase());
}

function sanitizeFilenamePart(str) {
  return String(str || "").replace(/[<>:"/\\|?*\x00-\x1F]/g, "_");
}

function computeOutputFilename(originalName, index, totalCount, format, rename) {
  const base = path.basename(originalName, path.extname(originalName));
  const ext = format.toLowerCase();

  if (!rename || !rename.enabled) {
    return `${base}.${ext}`;
  }

  const prefix = sanitizeFilenamePart(rename.prefix || "");
  const suffix = sanitizeFilenamePart(rename.suffix || "");
  const useNumber = Boolean(rename.useNumber);
  const parsedStart = parseInt(rename.startNumber, 10);
  const safeStart = Number.isNaN(parsedStart) ? 1 : parsedStart;

  // Prevent overwriting if multiple files use Custom Name with numbering off
  const forceNumber = rename.mode === "replace" && !useNumber && totalCount > 1;
  const numPart = (useNumber || forceNumber) ? String(safeStart + index) : "";

  let newBase = "";
  if (rename.mode === "replace") {
    newBase = `${prefix}${numPart}${suffix}`;
    if (!newBase.trim()) newBase = base;
  } else {
    newBase = `${prefix}${base}${numPart ? "-" + numPart : ""}${suffix}`;
  }

  return `${newBase}.${ext}`;
}

function abgrToRgba(abgrBuf) {
  const rgba = Buffer.allocUnsafe(abgrBuf.length);
  for (let i = 0; i < abgrBuf.length; i += 4) {
    rgba[i] = abgrBuf[i + 3];     // R
    rgba[i + 1] = abgrBuf[i + 2]; // G
    rgba[i + 2] = abgrBuf[i + 1]; // B
    rgba[i + 3] = abgrBuf[i];     // A
  }
  return rgba;
}

function rgbaToAbgr(rgbaBuf) {
  const abgr = Buffer.allocUnsafe(rgbaBuf.length);
  for (let i = 0; i < rgbaBuf.length; i += 4) {
    abgr[i] = rgbaBuf[i + 3];     // A
    abgr[i + 1] = rgbaBuf[i + 2]; // B
    abgr[i + 2] = rgbaBuf[i + 1]; // G
    abgr[i + 3] = rgbaBuf[i];     // R
  }
  return abgr;
}

async function loadSharpInstance(inputPath) {
  const ext = path.extname(inputPath).toLowerCase();
  const rawBuffer = await fs.promises.readFile(inputPath);

  if (ext === ".heic" || ext === ".heif") {
    try {
      const pngBuffer = await heicConvert({
        buffer: rawBuffer,
        format: "PNG"
      });
      return sharp(Buffer.from(pngBuffer));
    } catch {
      // Fallback to sharp's native libheif decoder (e.g. AVIF-encoded HEIF)
      return sharp(rawBuffer);
    }
  }

  if (ext === ".bmp") {
    const decoded = bmp.decode(rawBuffer);
    const rgba = abgrToRgba(decoded.data);
    return sharp(rgba, {
      raw: {
        width: decoded.width,
        height: decoded.height,
        channels: 4
      }
    });
  }

  return sharp(rawBuffer, { animated: ext === ".gif" || ext === ".webp" });
}

async function encodeToBuffer(sharpInstance, targetFormat, quality) {
  const fmt = targetFormat.toUpperCase();
  const q = Math.min(100, Math.max(10, Number(quality) || 85));

  switch (fmt) {
    case "JPG":
    case "JPEG":
      return sharpInstance
        .flatten({ background: "#ffffff" })
        .jpeg({ quality: q, mozjpeg: true })
        .toBuffer();

    case "PNG":
      return sharpInstance.png({ compressionLevel: 9 }).toBuffer();

    case "WEBP":
      return sharpInstance.webp({ quality: q }).toBuffer();

    case "AVIF":
      return sharpInstance.avif({ quality: q }).toBuffer();

    case "HEIC":
      return sharpInstance.heif({ compression: "av1", quality: q }).toBuffer();

    case "TIFF":
      return sharpInstance.tiff({ compression: "lzw" }).toBuffer();

    case "GIF":
      return sharpInstance.gif().toBuffer();

    case "BMP": {
      const { data, info } = await sharpInstance
        .flatten({ background: "#ffffff" })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const abgr = rgbaToAbgr(data);
      const encoded = bmp.encode({
        data: abgr,
        width: info.width,
        height: info.height
      });
      return encoded.data;
    }

    case "ICO": {
      const pngBuf = await sharpInstance
        .resize(256, 256, {
          fit: "contain",
          background: { r: 0, g: 0, b: 0, alpha: 0 }
        })
        .png()
        .toBuffer();
      return pngToIco(pngBuf);
    }

    default:
      throw new Error(`Unsupported output format: ${targetFormat}`);
  }
}

function getUniqueOutputPath(desiredPath, inputPath, deleteOriginal) {
  const sameAsInput = path.resolve(desiredPath).toLowerCase() === path.resolve(inputPath).toLowerCase();
  if (sameAsInput && deleteOriginal) {
    return { finalPath: desiredPath, replaceInPlace: true };
  }

  let candidate = desiredPath;
  const dir = path.dirname(desiredPath);
  const ext = path.extname(desiredPath);
  const base = path.basename(desiredPath, ext);

  if (sameAsInput && !deleteOriginal) {
    candidate = path.join(dir, `${base}_converted${ext}`);
  }

  let counter = 1;
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, `${base} (${counter})${ext}`);
    counter++;
  }
  return { finalPath: candidate, replaceInPlace: false };
}

async function convertBatch(options, { onProgress, trashItem }) {
  const {
    files,
    format,
    quality,
    locationMode,
    customFolderPath,
    deleteOriginal,
    rename
  } = options;

  let succeeded = 0;
  let failed = 0;
  let firstOutputDir = null;
  const total = files.length;

  for (let i = 0; i < total; i++) {
    const file = files[i];
    try {
      const outDir = (locationMode === "custom" && customFolderPath)
        ? customFolderPath
        : path.dirname(file.path);

      await fs.promises.mkdir(outDir, { recursive: true });
      if (!firstOutputDir) firstOutputDir = outDir;

      const outName = computeOutputFilename(file.name, i, total, format, rename);
      const desiredPath = path.join(outDir, outName);
      const { finalPath, replaceInPlace } = getUniqueOutputPath(desiredPath, file.path, deleteOriginal);

      const sharpInstance = await loadSharpInstance(file.path);
      const outBuffer = await encodeToBuffer(sharpInstance, format, quality);

      if (replaceInPlace) {
        const tempPath = `${finalPath}.tmp_${Date.now()}`;
        await fs.promises.writeFile(tempPath, outBuffer);
        await trashItem(file.path);
        await fs.promises.rename(tempPath, finalPath);
      } else {
        await fs.promises.writeFile(finalPath, outBuffer);
        if (deleteOriginal) {
          await trashItem(file.path);
        }
      }

      succeeded++;
      if (onProgress) {
        onProgress({ id: file.id, status: "Done", completed: i + 1, total });
      }
    } catch (err) {
      failed++;
      if (onProgress) {
        onProgress({
          id: file.id,
          status: "Error",
          errorMsg: err.message || String(err),
          completed: i + 1,
          total
        });
      }
    }
  }

  return { succeeded, failed, firstOutputDir };
}

module.exports = {
  SUPPORTED_INPUT_EXTS,
  isSupportedImage,
  computeOutputFilename,
  convertBatch
};
