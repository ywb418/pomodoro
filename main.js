const { app, BrowserWindow, globalShortcut, ipcMain } = require('electron');
const path = require('path');

// 防止多开
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 520,
    height: 820,
    minWidth: 380,
    minHeight: 600,
    resizable: true,
    frame: false,             // 无边框窗口，使用自定义标题栏
    transparent: false,
    backgroundColor: '#1a1a2e',
    icon: path.join(__dirname, 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile('index.html');

  // 开发环境打开 DevTools
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ---- 程序生命周期 ----

// ---- IPC 窗口控制 ----
ipcMain.on('window-minimize', () => mainWindow?.minimize());
ipcMain.on('window-maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow?.maximize();
  }
});
ipcMain.on('window-close', () => mainWindow?.close());
ipcMain.handle('window-is-maximized', () => mainWindow?.isMaximized());

// 窗口最大化状态变化通知渲染进程
function wireMaximizeEvents() {
  if (!mainWindow) return;
  mainWindow.on('maximize', () => mainWindow.webContents.send('window-maximized-changed', true));
  mainWindow.on('unmaximize', () => mainWindow.webContents.send('window-maximized-changed', false));
}

app.whenReady().then(() => {
  createWindow();
  wireMaximizeEvents();

  // macOS 下点击 dock 图标重新创建窗口
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // macOS 下不退出程序（符合 macOS 习惯）
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// 第二实例启动时聚焦已有窗口
app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});
