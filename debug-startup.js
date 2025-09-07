// Debug script to help identify startup issues in packaged app
const path = require('path');
const fs = require('fs');

console.log('=== Debug Information ===');
console.log('process.cwd():', process.cwd());
console.log('__dirname:', __dirname);
console.log('app.isPackaged:', process.env.ELECTRON_APP ? 'true (in Electron)' : 'false');
console.log('process.resourcesPath:', process.resourcesPath || 'undefined');

// Check for key files
const keyFiles = [
  'index-with-backend.cjs',
  'package.json',
  'backend/server.js',
  'electron/main.cjs'
];

console.log('\n=== File Check ===');
keyFiles.forEach(file => {
  const fullPath = path.join(process.cwd(), file);
  const exists = fs.existsSync(fullPath);
  console.log(`${file}: ${exists ? 'EXISTS' : 'MISSING'} (${fullPath})`);
});

if (process.resourcesPath) {
  console.log('\n=== Resource Path Check ===');
  keyFiles.forEach(file => {
    const fullPath = path.join(process.resourcesPath, 'app', file);
    const exists = fs.existsSync(fullPath);
    console.log(`${file}: ${exists ? 'EXISTS' : 'MISSING'} (${fullPath})`);
  });
}

console.log('\n=== Environment ===');
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('ELECTRON_APP:', process.env.ELECTRON_APP);
