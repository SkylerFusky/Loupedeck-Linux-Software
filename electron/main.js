const { app, BrowserWindow, Menu, Tray, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const { spawn, fork } = require('child_process');
const fs = require('fs');

let mainWindow;
let tray;
let backendProcess;
let isQuitting = false;

// Keep track of backend status
let backendStatus = {
  running: false,
  port: 3001,
  deviceConnected: false,
  currentPage: 0
};

function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, 'icon.png'),
    show: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default'
  });

  // Show window when ready to prevent visual flash
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();

    // Start the backend service
    startBackendService();
  });

  // Load the app
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:3001');
    mainWindow.webContents.openDevTools();
  } else {
    // In production, load the desktop interface after backend starts
    setTimeout(() => {
      mainWindow.loadFile(path.join(__dirname, 'desktop.html'));
    }, 3000);
  }

  // Handle window close
  mainWindow.on('close', (event) => {
    if (!isQuitting && process.platform === 'darwin') {
      event.preventDefault();
      mainWindow.hide();
    } else if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      showTrayNotification('Loupedeck Controller is still running in the background');
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

function createTray() {
  const iconPath = path.join(__dirname, process.platform === 'win32' ? 'icon.ico' : 'icon.png');
  tray = new Tray(iconPath);

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show Loupedeck Controller',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.focus();
        } else {
          createWindow();
        }
      }
    },
    { type: 'separator' },
    {
      label: `Backend: ${backendStatus.running ? 'Running' : 'Stopped'}`,
      enabled: false
    },
    {
      label: `Device: ${backendStatus.deviceConnected ? 'Connected' : 'Disconnected'}`,
      enabled: false
    },
    {
      label: `Current Page: ${backendStatus.currentPage}`,
      enabled: false
    },
    { type: 'separator' },
    {
      label: 'Restart Backend',
      click: () => {
        restartBackendService();
      }
    },
    {
      label: 'Open Web Interface',
      click: () => {
        shell.openExternal(`http://localhost:${backendStatus.port}`);
      }
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);
  tray.setToolTip('Loupedeck Controller');

  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    } else {
      createWindow();
    }
  });
}

function startBackendService() {
  if (backendProcess) {
    console.log('Backend already running');
    return;
  }

  console.log('Starting Loupedeck backend service...');

  const scriptPath = path.join(__dirname, '..', 'index-with-backend.cjs');

  backendProcess = fork(scriptPath, [], {
    cwd: path.join(__dirname, '..'),
    stdio: 'pipe'
  });

  backendProcess.stdout.on('data', (data) => {
    console.log(`Backend: ${data}`);

    // Parse backend status
    const output = data.toString();
    if (output.includes('Backend server running')) {
      backendStatus.running = true;
      updateTrayMenu();
    }
    if (output.includes('Connected to')) {
      backendStatus.deviceConnected = true;
      updateTrayMenu();
      showTrayNotification('Loupedeck device connected');
    }
    if (output.includes('Disconnected')) {
      backendStatus.deviceConnected = false;
      updateTrayMenu();
      showTrayNotification('Loupedeck device disconnected');
    }
  });

  backendProcess.stderr.on('data', (data) => {
    console.error(`Backend Error: ${data}`);
  });

  backendProcess.on('close', (code) => {
    console.log(`Backend process exited with code ${code}`);
    backendStatus.running = false;
    backendProcess = null;
    updateTrayMenu();

    if (!isQuitting && code !== 0) {
      showTrayNotification('Backend service stopped unexpectedly. Restarting...');
      setTimeout(() => startBackendService(), 2000);
    }
  });

  backendProcess.on('error', (error) => {
    console.error('Failed to start backend process:', error);
    showTrayNotification('Failed to start backend service');
  });
}

function restartBackendService() {
  console.log('Restarting backend service...');

  if (backendProcess) {
    backendProcess.kill();
    backendProcess = null;
  }

  setTimeout(() => {
    startBackendService();
    if (mainWindow) {
      setTimeout(() => {
        mainWindow.reload();
      }, 3000);
    }
  }, 1000);
}

function stopBackendService() {
  if (backendProcess) {
    console.log('Stopping backend service...');
    backendProcess.kill();
    backendProcess = null;
    backendStatus.running = false;
  }
}

function updateTrayMenu() {
  if (tray) {
    createTray(); // Recreate tray with updated status
  }
}

function showTrayNotification(message) {
  if (tray) {
    tray.displayBalloon({
      title: 'Loupedeck Controller',
      content: message,
      icon: path.join(__dirname, 'icon.png')
    });
  }
}

// App event handlers
app.whenReady().then(() => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else if (mainWindow) {
      mainWindow.show();
    }
  });
});

app.on('window-all-closed', () => {
  // Keep app running on all platforms when window is closed
  // The tray will handle the quit functionality
});

app.on('before-quit', () => {
  isQuitting = true;
  stopBackendService();
});

// IPC handlers for renderer process communication
ipcMain.handle('get-backend-status', () => {
  return backendStatus;
});

ipcMain.handle('restart-backend', () => {
  restartBackendService();
  return 'Backend restart initiated';
});

ipcMain.handle('open-external', (event, url) => {
  shell.openExternal(url);
});

ipcMain.handle('show-message-box', async (event, options) => {
  const result = await dialog.showMessageBox(mainWindow, options);
  return result;
});

// Auto-updater functionality (placeholder for future implementation)
ipcMain.handle('check-for-updates', () => {
  return { hasUpdate: false, message: 'Auto-updater not implemented yet' };
});

// Handle app protocol for deep linking (optional)
app.setAsDefaultProtocolClient('loupedeck-controller');

// Security: Prevent new window creation
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (event, navigationUrl) => {
    event.preventDefault();
    shell.openExternal(navigationUrl);
  });
});

console.log('Electron main process started');
