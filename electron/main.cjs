const { app, BrowserWindow, Menu, Tray, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const { spawn, fork, exec } = require('child_process');
const fs = require('fs');
const net = require('net');

let mainWindow;
let tray;
let backendProcess;
let isQuitting = false;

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
      preload: path.join(__dirname, 'preload.cjs')
    },
    icon: path.join(__dirname, 'icon.png'),
    show: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default'
  });

  // Show window when ready to prevent visual flash
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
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
      label: 'Backend: Running',
      enabled: false
    },
    {
      label: 'Restart Backend',
      click: () => {
        restartBackend();
      }
    },
    {
      label: 'Open Web Interface',
      click: () => {
        shell.openExternal('http://localhost:3001');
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

// Check if port is in use
function checkPort(port) {
  return new Promise((resolve) => {
    const server = net.createServer();

    server.listen(port, () => {
      server.once('close', () => {
        resolve(false); // Port is available
      });
      server.close();
    });

    server.on('error', () => {
      resolve(true); // Port is in use
    });
  });
}

// Kill existing backend processes
async function killExistingBackends() {
  console.log('Checking for existing backend processes...');

  // Check if port 3001 is in use
  const portInUse = await checkPort(3001);

  if (portInUse) {
    console.log('Port 3001 is in use, attempting to kill existing processes...');

    return new Promise((resolve) => {
      if (process.platform === 'win32') {
        // Windows: Kill processes using port 3001
        exec('netstat -ano | findstr :3001', (error, stdout) => {
          if (stdout) {
            const lines = stdout.split('\n');
            const pids = new Set();

            lines.forEach(line => {
              const parts = line.trim().split(/\s+/);
              if (parts.length > 4 && parts[1].includes(':3001')) {
                pids.add(parts[4]);
              }
            });

            if (pids.size > 0) {
              console.log(`Found ${pids.size} processes using port 3001`);

              const killCommands = Array.from(pids).map(pid => `taskkill /F /PID ${pid}`);
              const killCommand = killCommands.join(' && ');

              exec(killCommand, (killError) => {
                if (killError) {
                  console.log('Error killing processes:', killError.message);
                } else {
                  console.log('Successfully killed existing processes');
                }
                setTimeout(resolve, 1000); // Wait a bit for processes to fully terminate
              });
            } else {
              resolve();
            }
          } else {
            resolve();
          }
        });
      } else {
        // Linux/macOS: Kill processes using port 3001
        exec('lsof -ti:3001', (error, stdout) => {
          if (stdout) {
            const pids = stdout.trim().split('\n').filter(pid => pid);

            if (pids.length > 0) {
              console.log(`Found ${pids.length} processes using port 3001`);

              const killCommand = `kill -9 ${pids.join(' ')}`;

              exec(killCommand, (killError) => {
                if (killError) {
                  console.log('Error killing processes:', killError.message);
                } else {
                  console.log('Successfully killed existing processes');
                }
                setTimeout(resolve, 1000); // Wait a bit for processes to fully terminate
              });
            } else {
              resolve();
            }
          } else {
            resolve();
          }
        });
      }
    });
  } else {
    console.log('Port 3001 is available');
    return Promise.resolve();
  }
}

async function startBackend() {
  console.log('Starting backend server...');

  // Kill any existing backends first
  await killExistingBackends();

  // Start the backend process
  return new Promise((resolve) => {
    // Try different possible backend paths
    const backendPaths = [
      path.join(__dirname, '..', 'index-with-backend.cjs'),
      path.join(process.resourcesPath, 'index-with-backend.cjs'),
      path.join(process.resourcesPath, 'app', 'index-with-backend.cjs'),
      path.join(process.resourcesPath, 'app.asar.unpacked', 'index-with-backend.cjs'),
      // For extraFiles in AppImage/Linux
      path.join(path.dirname(process.execPath), 'index-with-backend.cjs'),
      path.join(path.dirname(process.execPath), 'resources', 'index-with-backend.cjs'),
    ];

    let backendPath = null;
    for (const bPath of backendPaths) {
      if (fs.existsSync(bPath)) {
        backendPath = bPath;
        break;
      }
    }

    if (!backendPath) {
      console.error('Backend script not found in any of the expected locations');
      console.log('Searched paths:', backendPaths);
      resolve();
      return;
    }

    console.log('Using backend path:', backendPath);

    // Find the properly rebuilt node_modules
    const possibleNodeModulesPaths = [
      path.join(path.dirname(backendPath), 'node_modules'),
      path.join(process.resourcesPath, 'app.asar.unpacked', 'node_modules'),
      path.join(process.resourcesPath, 'app', 'node_modules'),
    ];

    let nodeModulesPath = null;
    for (const nmPath of possibleNodeModulesPaths) {
      if (fs.existsSync(nmPath)) {
        nodeModulesPath = nmPath;
        console.log('Found node_modules at:', nodeModulesPath);
        break;
      }
    }

    // Try spawn first, then fork as fallback
    try {
      const env = { ...process.env };
      if (nodeModulesPath) {
        env.NODE_PATH = nodeModulesPath;
      }

      backendProcess = spawn('node', [backendPath], {
        cwd: path.dirname(backendPath),
        stdio: 'pipe',
        detached: false,
        env
      });

      // If spawn fails, try fork
      if (!backendProcess.pid) {
        throw new Error('Spawn failed');
      }

      console.log('Backend process started with PID:', backendProcess.pid);

      backendProcess.stdout.on('data', (data) => {
        console.log('Backend stdout:', data.toString());
        if (data.toString().includes('Server running on')) {
          resolve();
        }
      });

      backendProcess.stderr.on('data', (data) => {
        console.error('Backend stderr:', data.toString());
      });

      backendProcess.on('close', (code) => {
        console.log('Backend process exited with code:', code);
        backendProcess = null;
      });

      backendProcess.on('error', (error) => {
        console.error('Backend process error:', error);
        backendProcess = null;
      });

      // Timeout fallback
      setTimeout(() => {
        if (backendProcess && backendProcess.pid) {
          resolve(); // Assume it started even without confirmation
        }
      }, 3000);

    } catch (spawnError) {
      console.log('Spawn failed, trying fork:', spawnError.message);

      try {
        const env = { ...process.env };
        if (nodeModulesPath) {
          env.NODE_PATH = nodeModulesPath;
        }

        backendProcess = fork(backendPath, [], {
          cwd: path.dirname(backendPath),
          silent: false,
          env
        });

        console.log('Backend process forked with PID:', backendProcess.pid);

        backendProcess.on('message', (message) => {
          console.log('Backend message:', message);
          if (message.includes && message.includes('Server running on')) {
            resolve();
          }
        });

        backendProcess.on('exit', (code) => {
          console.log('Backend process exited with code:', code);
          backendProcess = null;
        });

        backendProcess.on('error', (error) => {
          console.error('Backend process error:', error);
          backendProcess = null;
        });

        // Timeout fallback for fork
        setTimeout(() => {
          if (backendProcess && backendProcess.pid) {
            resolve(); // Assume it started
          }
        }, 3000);

      } catch (forkError) {
        console.error('Both spawn and fork failed:', forkError);
        resolve();
      }
    }
  });
}

function restartBackend() {
  console.log('Restarting backend...');

  if (backendProcess) {
    backendProcess.kill();
    backendProcess = null;
  }

  // Kill any other processes that might be using the port
  killExistingBackends().then(() => {
    setTimeout(() => {
      startBackend();
      if (mainWindow) {
        setTimeout(() => {
          mainWindow.reload();
        }, 3000);
      }
    }, 1000);
  });
}

function stopBackendService() {
  if (backendProcess) {
    console.log('Stopping backend service...');
    backendProcess.kill();
    backendProcess = null;
  }
}

function updateTrayMenu() {
  // Simple tray menu without complex status tracking
  if (tray) {
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Show App',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
          }
        }
      },
      { type: 'separator' },
      {
        label: 'Backend: Running',
        enabled: false
      },
      {
        label: 'Restart Backend',
        click: () => {
          restartBackend();
        }
      },
      {
        label: 'Open Web Interface',
        click: () => {
          shell.openExternal('http://localhost:3001');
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
app.whenReady().then(async () => {
  console.log('Loupedeck Controller starting...');
  
  await killExistingBackends();

  createWindow();
  createTray();

  // Start the backend service
  setTimeout(() => {
    startBackend();
  }, 2000);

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

app.on('before-quit', async (event) => {
  if (!isQuitting) {
    console.log('🛑 App shutting down, stopping backend service...');
    isQuitting = true;

    // Prevent the app from quitting immediately
    event.preventDefault();

    // Stop the backend service gracefully
    stopBackendService();

    // Give some time for cleanup, then quit
    setTimeout(() => {
      app.exit(0);
    }, 2000);
  }
});

// IPC handlers for renderer process communication
ipcMain.handle('get-backend-status', () => {
  return {
    running: !!backendProcess,
    port: 3001
  };
});

ipcMain.handle('restart-backend', () => {
  restartBackend();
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
