const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("path");
const fs = require("fs");

let mainWindow;
let videosPath = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1500,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, "public/index.html"));
}

app.whenReady().then(createWindow);

ipcMain.handle("select-folder", async () => {
  const result = await dialog.showOpenDialog({
    properties: ["openDirectory"]
  });

  if (!result.canceled && result.filePaths.length > 0) {
    videosPath = result.filePaths[0];
    return videosPath;
  }

  return null;
});

ipcMain.handle("get-videos", async () => {
  if (!videosPath) return [];

  try {
    const files = fs.readdirSync(videosPath);

    return files.filter(file =>
      file.toLowerCase().endsWith(".mp4") ||
      file.toLowerCase().endsWith(".mkv") ||
      file.toLowerCase().endsWith(".mov")
    );
  } catch {
    return [];
  }
});

ipcMain.handle("get-video-path", async (event, video) => {
  if (!videosPath) return null;
  return path.join(videosPath, video);
});