#!/usr/bin/env node

const { exec } = require('child_process');

function killBackendProcesses() {
  console.log('🔍 Searching for processes using port 3001...');

  if (process.platform === 'win32') {
    // Windows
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
          console.log(`💀 Found ${pids.size} processes using port 3001, killing them...`);

          pids.forEach(pid => {
            exec(`taskkill /F /PID ${pid}`, (killError) => {
              if (!killError) {
                console.log(`✅ Killed process ${pid}`);
              } else {
                console.log(`❌ Failed to kill process ${pid}: ${killError.message}`);
              }
            });
          });
        } else {
          console.log('✅ No processes found using port 3001');
        }
      } else {
        console.log('✅ No processes found using port 3001');
      }
    });
  } else {
    // Linux/macOS
    exec('lsof -ti:3001', (error, stdout) => {
      if (stdout) {
        const pids = stdout.trim().split('\n').filter(pid => pid);

        if (pids.length > 0) {
          console.log(`💀 Found ${pids.length} processes using port 3001, killing them...`);

          pids.forEach(pid => {
            exec(`kill -9 ${pid}`, (killError) => {
              if (!killError) {
                console.log(`✅ Killed process ${pid}`);
              } else {
                console.log(`❌ Failed to kill process ${pid}: ${killError.message}`);
              }
            });
          });
        } else {
          console.log('✅ No processes found using port 3001');
        }
      } else {
        console.log('✅ No processes found using port 3001');
      }
    });
  }
}

// Also kill any node processes running the backend files
function killNodeBackends() {
  console.log('🔍 Searching for Loupedeck backend processes...');

  if (process.platform === 'win32') {
    exec('wmic process where "commandline like \'%index-with-backend%\'" get processid', (error, stdout) => {
      if (stdout) {
        const lines = stdout.split('\n');
        lines.forEach(line => {
          const pid = line.trim();
          if (pid && pid !== 'ProcessId' && !isNaN(pid)) {
            exec(`taskkill /F /PID ${pid}`, () => {
              console.log(`✅ Killed backend process ${pid}`);
            });
          }
        });
      }
    });
  } else {
    exec('pgrep -f "index-with-backend"', (error, stdout) => {
      if (stdout) {
        const pids = stdout.trim().split('\n').filter(pid => pid);
        pids.forEach(pid => {
          exec(`kill -9 ${pid}`, () => {
            console.log(`✅ Killed backend process ${pid}`);
          });
        });
      }
    });
  }
}

console.log('🧹 Cleaning up Loupedeck backend processes...');
killBackendProcesses();
killNodeBackends();

setTimeout(() => {
  console.log('🎉 Cleanup complete! You can now start the Electron app.');
}, 2000);
