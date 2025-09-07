#!/usr/bin/env node

const { spawn, exec } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting Loupedeck Controller...');

// Function to start the application
async function startApp() {
  // Check if we have a built AppImage
  const appImagePath = path.join(__dirname, '..', 'dist', 'Loupedeck Controller-4.2.0.AppImage');
  
  if (fs.existsSync(appImagePath)) {
    console.log('📱 Starting self-contained AppImage...');
    console.log('✅ All stability fixes are built-in');
    
    // Launch AppImage (all stability fixes are now built-in)
    const child = spawn(appImagePath, [], {
      stdio: 'inherit'
    });

    child.on('error', (error) => {
      console.error('❌ Failed to start AppImage:', error.message);
      process.exit(1);
    });

  } else {
    console.log('📱 Starting in development mode...');
    
    // Start in development mode
    const electronPath = path.join(__dirname, '..', 'node_modules', '.bin', 'electron');
    const mainPath = path.join(__dirname, '..');
    
    const child = spawn(electronPath, [mainPath], {
      stdio: 'inherit'
    });

    child.on('error', (error) => {
      console.error('❌ Failed to start Electron:', error.message);
      console.log('💡 Try running: npm install');
      process.exit(1);
    });
  }
}

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down...');
  process.exit(0);
});

// Start the application
startApp().catch((error) => {
  console.error('❌ Failed to start application:', error);
  process.exit(1);
});
