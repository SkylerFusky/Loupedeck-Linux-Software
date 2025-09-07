#!/usr/bin/env node

// Loupedeck Controller Startup Wrapper
// This script is packaged inside the AppImage and handles startup

const { app } = require('electron');
const os = require('os');

console.log('🚀 Loupedeck Controller AppImage starting...');
console.log(`📱 Platform: ${os.platform()} ${os.arch()}`);
console.log(`⚙️  Electron: ${process.versions.electron}`);
console.log(`🟢 Node: ${process.versions.node}`);

// Log command line arguments for debugging
if (process.argv.length > 2) {
  console.log('🏷️  Command line args:', process.argv.slice(2).join(' '));
}

// The actual Electron app will be started by main.cjs
// This wrapper just provides startup logging and environment info

console.log('✅ Startup wrapper complete, launching main application...');
