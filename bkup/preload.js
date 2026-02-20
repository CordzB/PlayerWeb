const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  selectFolder: () => ipcRenderer.invoke("select-folder"),
  getVideos: () => ipcRenderer.invoke("get-videos"),
  getVideoPath: (video) => ipcRenderer.invoke("get-video-path", video)
});