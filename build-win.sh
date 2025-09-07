#!/bin/bash

echo "Building Loupedeck for Windows..."

# Stop any running builds
pkill -f "electron-builder" 2>/dev/null || true

# Clean up
rm -rf dist/win-unpacked dist/*.exe

# Backup original package.json and use Windows-specific one
cp package.json package.json.backup
cp package.win.json package.json

# Clean and reinstall with minimal dependencies
rm -rf node_modules
npm install --production

# Build for Windows
npx electron-builder --win --config.nodeGypRebuild=false --config.buildDependenciesFromSource=false

# Restore original package.json
mv package.json.backup package.json

echo "Windows build complete!"
