const { app, BrowserWindow, ipcMain, dialog, shell } = require("electron");
const fs = require("fs");
const path = require("path");
const { isSupportedImage, convertBatch } = require("./converter");

let mainWindow = null;

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function collectImagesFromPaths(inputPaths) {
  const results = [];
  const visited = new Set();

  function walk(targetPath) {
    if (!targetPath || visited.has(targetPath)) return;
    visited.add(targetPath);

    let stat;
    try {
      stat = fs.statSync(targetPath);
    } catch {
      return;
    }

    if (stat.isDirectory()) {
      let entries;
      try {
        entries = fs.readdirSync(targetPath);
      } catch {
        return;
      }
      for (const entry of entries) {
        walk(path.join(targetPath, entry));
      }
    } else if (stat.isFile() && isSupportedImage(targetPath)) {
      const ext = path.extname(targetPath).replace(".", "").toUpperCase();
      results.push({
        path: targetPath,
        name: path.basename(targetPath),
        ext: ext || "IMG",
        sizeText: formatFileSize(stat.size)
      });
    }
  }

  for (const p of inputPaths) {
    walk(p);
  }
  return results;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    minWidth: 760,
    minHeight: 560,
    frame: false,
    backgroundColor: "#0e1118",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

// Window Controls
ipcMain.on("window:close", () => mainWindow?.close());
ipcMain.on("window:minimize", () => mainWindow?.minimize());
ipcMain.on("window:maximize", () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});

// File & Folder Pickers
ipcMain.handle("dialog:pickFiles", async () => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: "Select Images to Convert",
    properties: ["openFile", "multiSelections"],
    filters: [
      {
        name: "Images",
        extensions: ["jpg", "jpeg", "png", "webp", "avif", "heic", "heif", "bmp", "tif", "tiff", "gif", "ico", "svg"]
      },
      { name: "All Files", extensions: ["*"] }
    ]
  });
  if (res.canceled || res.filePaths.length === 0) return [];
  return collectImagesFromPaths(res.filePaths);
});

ipcMain.handle("dialog:pickFolderImages", async () => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: "Select Folder with Images",
    properties: ["openDirectory"]
  });
  if (res.canceled || res.filePaths.length === 0) return [];
  return collectImagesFromPaths(res.filePaths);
});

ipcMain.handle("dialog:pickDestinationFolder", async () => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: "Choose Destination Folder",
    properties: ["openDirectory", "createDirectory"]
  });
  if (res.canceled || res.filePaths.length === 0) return null;
  return res.filePaths[0];
});

ipcMain.handle("files:resolvePaths", async (_event, paths) => {
  return collectImagesFromPaths(paths || []);
});

// Run Image Conversion
ipcMain.handle("convert:run", async (_event, options) => {
  const summary = await convertBatch(options, {
    onProgress: (data) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("convert:progress", data);
      }
    },
    trashItem: async (filePath) => {
      try {
        await shell.trashItem(filePath);
      } catch {
        // Virtual/cloud drives (e.g. Google Drive G:\) and network shares do not
        // support the local Windows Recycle Bin. Removing the file directly lets
        // Google Drive move it to Google Drive's Trash instead.
        await fs.promises.unlink(filePath);
      }
    }
  });

  if (options.openFolderAfter && summary.succeeded > 0 && summary.firstOutputDir) {
    await shell.openPath(summary.firstOutputDir);
  }

  return summary;
});
