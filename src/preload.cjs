const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("omni", {
  save: (name, bytes) => ipcRenderer.invoke("save-result", name, bytes),
});
