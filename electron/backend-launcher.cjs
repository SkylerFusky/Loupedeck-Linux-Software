// Simple launcher script for the backend in packaged environments
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

function findNodeExecutable() {
  // In packaged Electron, we can use the Node.js executable that comes with Electron
  const possiblePaths = [
    process.execPath, // The Electron executable (which includes Node.js)
    path.join(process.resourcesPath, '..', 'node'), // Some distributions
    'node' // System Node.js as fallback
  ];

  for (const nodePath of possiblePaths) {
    if (fs.existsSync(nodePath)) {
      return nodePath;
    }
  }

  return 'node'; // Fallback to system Node.js
}

function launchBackend(scriptPath, workingDir) {
  const nodeExecutable = findNodeExecutable();

  console.log('Launching backend with spawn...');
  console.log('Node executable:', nodeExecutable);
  console.log('Script path:', scriptPath);
  console.log('Working directory:', workingDir);

  const backendProcess = spawn(nodeExecutable, [scriptPath], {
    cwd: workingDir,
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, ELECTRON_APP: 'true' }
  });

  return backendProcess;
}

module.exports = { launchBackend };
