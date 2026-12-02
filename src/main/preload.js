const { contextBridge, ipcRenderer, webUtils } = require("electron");

contextBridge.exposeInMainWorld("converterAPI", {
  platform: process.platform,
  getPathForFile: (file) => webUtils.getPathForFile(file),
  closeWindow: () => ipcRenderer.send("window:close"),
  minimizeWindow: () => ipcRenderer.send("window:minimize"),
  maximizeWindow: () => ipcRenderer.send("window:maximize"),
  pickFiles: () => ipcRenderer.invoke("dialog:pickFiles"),
  pickFolderImages: () => ipcRenderer.invoke("dialog:pickFolderImages"),
  pickDestinationFolder: () => ipcRenderer.invoke("dialog:pickDestinationFolder"),
  resolveDroppedPaths: (paths) => ipcRenderer.invoke("files:resolvePaths", paths),
  convertImages: (options) => ipcRenderer.invoke("convert:run", options),
  onProgress: (callback) => {
    ipcRenderer.removeAllListeners("convert:progress");
    ipcRenderer.on("convert:progress", (_event, data) => callback(data));
  }
});
