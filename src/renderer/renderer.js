// State
let selectedFormat = "WEBP";
let locationMode = "same";
let customFolderPath = "";
let originalMode = "keep";
let renameEnabled = false;
let renameMode = "replace"; // "replace" | "keep"
let isConverting = false;

const lossyFormats = new Set(["JPG", "WEBP", "AVIF", "HEIC"]);
let files = []; // { id, path, name, ext, sizeText, status, errorMsg }
let nextId = 1;

// DOM Elements
const dropzone = document.getElementById("dropzone");
const fileListEl = document.getElementById("fileList");
const fileCountEl = document.getElementById("fileCount");
const statusTextEl = document.getElementById("statusText");
const progressWrapEl = document.getElementById("progressWrap");
const progressFillEl = document.getElementById("progressFill");
const convertBtn = document.getElementById("convertBtn");
const qualitySlider = document.getElementById("qualitySlider");
const qualityWrap = document.getElementById("qualityWrap");
const qualityValue = document.getElementById("qualityValue");
const qualityNote = document.getElementById("qualityNote");
const customFolderRow = document.getElementById("customFolderRow");
const customFolderInput = document.getElementById("customFolderInput");
const trashHint = document.getElementById("trashHint");
const renameToggle = document.getElementById("renameToggle");
const renamePanel = document.getElementById("renamePanel");
const renamePrefix = document.getElementById("renamePrefix");
const renameSuffixText = document.getElementById("renameSuffixText");
const numberSuffixToggle = document.getElementById("numberSuffixToggle");
const startNumber = document.getElementById("startNumber");
const startNumWrap = document.getElementById("startNumWrap");
const duplicateHint = document.getElementById("duplicateHint");
const renamePreview = document.getElementById("renamePreview");
const openFolderToggle = document.getElementById("openFolderToggle");
const autoClearToggle = document.getElementById("autoClearToggle");
const btnClearAll = document.getElementById("btnClearAll");

// OS-specific Recycle Bin / Trash wording
const platform = window.converterAPI ? window.converterAPI.platform : "win32";
const isWin = platform === "win32";
const trashLabel = isWin ? "Move to Recycle Bin" : "Move to Trash";
const trashFullName = isWin ? "Windows Recycle Bin" : (platform === "darwin" ? "macOS Trash" : "System Trash");
document.getElementById("origTrash").textContent = trashLabel;
document.getElementById("trashNameHint").textContent = trashFullName;

// Window Controls
document.getElementById("btnClose").addEventListener("click", () => window.converterAPI?.closeWindow());
document.getElementById("btnMinimize").addEventListener("click", () => window.converterAPI?.minimizeWindow());
document.getElementById("btnMaximize").addEventListener("click", () => window.converterAPI?.maximizeWindow());

// Theme Toggle
document.getElementById("themeBtn").addEventListener("click", () => {
  const html = document.documentElement;
  const isDark = html.getAttribute("data-theme") === "dark";
  html.setAttribute("data-theme", isDark ? "light" : "dark");
  document.getElementById("themeIcon").textContent = isDark ? "🌙" : "☀️";
  document.getElementById("themeText").textContent = isDark ? "Dark" : "Light";
});

// Helper: compute output filename for preview (matches backend converter.js)
function getOutputFilename(originalName, index, totalCount) {
  const base = originalName.replace(/\.[^/.]+$/, "");
  const ext = selectedFormat.toLowerCase();
  if (!renameEnabled) {
    return `${base}.${ext}`;
  }
  const prefix = renamePrefix.value;
  const suffix = renameSuffixText.value;
  const useNumber = numberSuffixToggle.checked;
  const parsedStart = parseInt(startNumber.value, 10);
  const safeStart = Number.isNaN(parsedStart) ? 1 : parsedStart;

  // Prevent overwriting when multiple files use Custom Name without numbering
  const forceNumber = renameMode === "replace" && !useNumber && totalCount > 1;
  const numPart = (useNumber || forceNumber) ? String(safeStart + index) : "";

  let newBase = "";
  if (renameMode === "replace") {
    newBase = `${prefix}${numPart}${suffix}`;
    if (!newBase.trim()) newBase = base;
  } else {
    newBase = `${prefix}${base}${numPart ? "-" + numPart : ""}${suffix}`;
  }
  return `${newBase}.${ext}`;
}

function updateRenameState() {
  const useNum = numberSuffixToggle.checked;
  startNumber.disabled = !useNum;
  startNumWrap.classList.toggle("disabled", !useNum);

  const showDupWarn = renameEnabled && renameMode === "replace" && !useNum && files.length > 1;
  duplicateHint.classList.toggle("visible", showDupWarn);

  const sampleName = files.length > 0 ? files[0].name : "lsrimage9112.jpeg";
  renamePreview.textContent = getOutputFilename(sampleName, 0, Math.max(files.length, 1));
  renderFiles();
}

// Render Queue
function renderFiles() {
  fileCountEl.textContent = files.length;
  btnClearAll.disabled = files.length === 0 || isConverting;

  if (files.length === 0) {
    fileListEl.innerHTML = `<div class="empty-state">No images added yet.<br/>Drag &amp; drop files or folders above, or click <strong>+ Add Files</strong>.</div>`;
  } else {
    fileListEl.innerHTML = files.map((f, idx) => {
      const outName = getOutputFilename(f.name, idx, files.length);
      const pillClass = f.status === "Done" ? "done" : (f.status === "Error" ? "error" : "");
      const titleTip = f.errorMsg ? ` title="${escapeHtml(f.errorMsg)}"` : "";
      return `
        <div class="file-item" role="listitem">
          <div class="file-left">
            <div class="file-thumb">${escapeHtml(f.ext)}</div>
            <div class="file-info">
              <div class="file-name" title="${escapeHtml(f.name)}">${escapeHtml(f.name)}</div>
              <div class="file-meta" title="${escapeHtml(outName)}">${escapeHtml(f.sizeText)} → ${escapeHtml(outName)}</div>
            </div>
          </div>
          <div class="file-right">
            <span class="status-pill ${pillClass}"${titleTip}>${escapeHtml(f.status)}</span>
            <button class="remove-btn" type="button" data-remove-id="${f.id}" aria-label="Remove ${escapeHtml(f.name)}" title="Remove">×</button>
          </div>
        </div>
      `;
    }).join("");
  }

  updateFooter();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function updateFooter() {
  if (isConverting) return;

  if (files.length === 0) {
    convertBtn.disabled = true;
    convertBtn.textContent = "Convert Images";
    statusTextEl.textContent = "Add images or drop a folder to get started";
  } else {
    const needsCustomFolder = locationMode === "custom" && !customFolderPath;
    convertBtn.disabled = needsCustomFolder;
    convertBtn.textContent = `Convert ${files.length} Image${files.length > 1 ? "s" : ""}`;
    if (needsCustomFolder) {
      statusTextEl.textContent = "Please choose a custom destination folder first";
    } else {
      const locText = locationMode === "same" ? "Save in same folder" : "Save in custom folder";
      const origText = originalMode === "trash" ? ` · ${trashLabel}` : "";
      statusTextEl.textContent = `${files.length} image${files.length > 1 ? "s" : ""} ready · Convert to ${selectedFormat} · ${locText}${origText}`;
    }
  }
}

function addResolvedFiles(newItems) {
  const existingPaths = new Set(files.map(f => f.path));
  let added = 0;
  for (const item of newItems) {
    if (!existingPaths.has(item.path)) {
      files.push({
        id: nextId++,
        path: item.path,
        name: item.name,
        ext: item.ext,
        sizeText: item.sizeText,
        status: "Ready",
        errorMsg: ""
      });
      existingPaths.add(item.path);
      added++;
    }
  }
  if (added > 0) {
    progressWrapEl.classList.remove("visible");
    progressFillEl.style.width = "0%";
  }
  updateRenameState();
}

// File / Folder Pickers
document.getElementById("btnAddFiles").addEventListener("click", async () => {
  if (!window.converterAPI) return;
  const picked = await window.converterAPI.pickFiles();
  if (picked && picked.length > 0) addResolvedFiles(picked);
});

document.getElementById("btnAddFolder").addEventListener("click", async () => {
  if (!window.converterAPI) return;
  const picked = await window.converterAPI.pickFolderImages();
  if (picked && picked.length > 0) addResolvedFiles(picked);
});

document.getElementById("btnClearAll").addEventListener("click", () => {
  if (isConverting) return;
  files = [];
  progressWrapEl.classList.remove("visible");
  progressFillEl.style.width = "0%";
  updateRenameState();
});

fileListEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-remove-id]");
  if (!btn || isConverting) return;
  const id = Number(btn.getAttribute("data-remove-id"));
  files = files.filter(f => f.id !== id);
  updateRenameState();
});

// Drag and Drop
["dragenter", "dragover"].forEach(evt => {
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropzone.classList.add("dragover");
  });
});

["dragleave", "drop"].forEach(evt => {
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropzone.classList.remove("dragover");
  });
});

dropzone.addEventListener("drop", async (e) => {
  if (!window.converterAPI || isConverting) return;
  const droppedFiles = Array.from(e.dataTransfer.files || []);
  const paths = droppedFiles.map(f => window.converterAPI.getPathForFile(f)).filter(Boolean);
  if (paths.length > 0) {
    const resolved = await window.converterAPI.resolveDroppedPaths(paths);
    if (resolved && resolved.length > 0) addResolvedFiles(resolved);
  }
});

// Format Selection
document.querySelectorAll(".format-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".format-btn").forEach(b => {
      b.classList.remove("active");
      b.setAttribute("aria-pressed", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-pressed", "true");
    selectedFormat = btn.dataset.fmt;
    document.getElementById("selectedFormatLabel").textContent = selectedFormat;

    const isLossy = lossyFormats.has(selectedFormat);
    qualitySlider.disabled = !isLossy;
    qualityWrap.classList.toggle("disabled", !isLossy);
    qualityValue.textContent = isLossy ? `${qualitySlider.value}%` : "Lossless";

    files.forEach(f => { f.status = "Ready"; f.errorMsg = ""; });
    updateRenameState();
  });
});

// Quality Slider
qualitySlider.addEventListener("input", () => {
  const val = Number(qualitySlider.value);
  qualityValue.textContent = `${val}%`;
  if (val < 50) qualityNote.textContent = "Small size";
  else if (val < 85) qualityNote.textContent = "Balanced";
  else qualityNote.textContent = "High quality";
});

// Save Location
document.getElementById("locSame").addEventListener("click", () => {
  locationMode = "same";
  document.getElementById("locSame").classList.add("active");
  document.getElementById("locSame").setAttribute("aria-pressed", "true");
  document.getElementById("locCustom").classList.remove("active");
  document.getElementById("locCustom").setAttribute("aria-pressed", "false");
  customFolderRow.classList.remove("visible");
  updateFooter();
});

document.getElementById("locCustom").addEventListener("click", () => {
  locationMode = "custom";
  document.getElementById("locCustom").classList.add("active");
  document.getElementById("locCustom").setAttribute("aria-pressed", "true");
  document.getElementById("locSame").classList.remove("active");
  document.getElementById("locSame").setAttribute("aria-pressed", "false");
  customFolderRow.classList.add("visible");
  updateFooter();
});

document.getElementById("btnBrowseFolder").addEventListener("click", async () => {
  if (!window.converterAPI) return;
  const folder = await window.converterAPI.pickDestinationFolder();
  if (folder) {
    customFolderPath = folder;
    customFolderInput.value = folder;
    updateFooter();
  }
});

// Original Files Mode
document.getElementById("origKeep").addEventListener("click", () => {
  originalMode = "keep";
  document.getElementById("origKeep").classList.add("active");
  document.getElementById("origKeep").setAttribute("aria-pressed", "true");
  document.getElementById("origTrash").classList.remove("active");
  document.getElementById("origTrash").setAttribute("aria-pressed", "false");
  trashHint.classList.remove("visible");
  updateFooter();
});

document.getElementById("origTrash").addEventListener("click", () => {
  originalMode = "trash";
  document.getElementById("origTrash").classList.add("active");
  document.getElementById("origTrash").setAttribute("aria-pressed", "true");
  document.getElementById("origKeep").classList.remove("active");
  document.getElementById("origKeep").setAttribute("aria-pressed", "false");
  trashHint.classList.add("visible");
  updateFooter();
});

// Rename Controls
renameToggle.addEventListener("change", () => {
  renameEnabled = renameToggle.checked;
  renamePanel.classList.toggle("visible", renameEnabled);
  updateRenameState();
});

document.getElementById("renameReplace").addEventListener("click", () => {
  renameMode = "replace";
  document.getElementById("renameReplace").classList.add("active");
  document.getElementById("renameReplace").setAttribute("aria-pressed", "true");
  document.getElementById("renameKeep").classList.remove("active");
  document.getElementById("renameKeep").setAttribute("aria-pressed", "false");
  updateRenameState();
});

document.getElementById("renameKeep").addEventListener("click", () => {
  renameMode = "keep";
  document.getElementById("renameKeep").classList.add("active");
  document.getElementById("renameKeep").setAttribute("aria-pressed", "true");
  document.getElementById("renameReplace").classList.remove("active");
  document.getElementById("renameReplace").setAttribute("aria-pressed", "false");
  updateRenameState();
});

renamePrefix.addEventListener("input", updateRenameState);
renameSuffixText.addEventListener("input", updateRenameState);
numberSuffixToggle.addEventListener("change", updateRenameState);
startNumber.addEventListener("input", updateRenameState);

// Progress listener from main process
if (window.converterAPI) {
  window.converterAPI.onProgress(({ id, status, errorMsg, completed, total }) => {
    const item = files.find(f => f.id === id);
    if (item) {
      item.status = status;
      item.errorMsg = errorMsg || "";
    }
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    progressFillEl.style.width = `${pct}%`;
    statusTextEl.textContent = `Converting ${completed} of ${total}...`;
    renderFiles();
  });
}

// Convert Action
convertBtn.addEventListener("click", async () => {
  if (!window.converterAPI || files.length === 0 || isConverting) return;

  isConverting = true;
  convertBtn.disabled = true;
  convertBtn.textContent = "Converting...";
  progressWrapEl.classList.add("visible");
  progressFillEl.style.width = "0%";
  files.forEach(f => { f.status = "Queued"; f.errorMsg = ""; });
  renderFiles();

  const options = {
    files: files.map(f => ({ id: f.id, path: f.path, name: f.name })),
    format: selectedFormat,
    quality: Number(qualitySlider.value),
    locationMode,
    customFolderPath,
    deleteOriginal: originalMode === "trash",
    rename: {
      enabled: renameEnabled,
      mode: renameMode,
      prefix: renamePrefix.value,
      suffix: renameSuffixText.value,
      useNumber: numberSuffixToggle.checked,
      startNumber: parseInt(startNumber.value, 10) || 1
    },
    openFolderAfter: openFolderToggle.checked
  };

  try {
    const summary = await window.converterAPI.convertImages(options);
    progressFillEl.style.width = "100%";
    const doneMsg = summary.failed === 0
      ? `✅ Converted ${summary.succeeded} image${summary.succeeded !== 1 ? "s" : ""} to ${selectedFormat}!` +
        (options.deleteOriginal ? ` (Originals moved to ${isWin ? "Recycle Bin" : "Trash"})` : "")
      : `⚠️ Done: ${summary.succeeded} succeeded, ${summary.failed} failed (hover Error badge for details).`;

    if (autoClearToggle.checked && summary.succeeded > 0) {
      files = files.filter(f => f.status !== "Done");
    }

    isConverting = false;
    renderFiles();
    statusTextEl.textContent = doneMsg;
  } catch (err) {
    isConverting = false;
    renderFiles();
    statusTextEl.textContent = `❌ Conversion error: ${err.message || err}`;
  }
});

// Initial Render
updateRenameState();
