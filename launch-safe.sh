#!/bin/bash

# Loupedeck Controller Safe Launch Script
# This script attempts to fix common issues that cause Electron crashes

echo "🚀 Starting Loupedeck Controller with stability fixes..."

# Check and fix /dev/shm permissions if needed
if [ -d "/dev/shm" ]; then
    if [ ! -w "/dev/shm" ]; then
        echo "⚠️  /dev/shm is not writable, attempting to fix permissions..."
        sudo chmod 1777 /dev/shm 2>/dev/null || echo "❌ Could not fix /dev/shm permissions (need sudo)"
    else
        echo "✅ /dev/shm permissions are OK"
    fi
else
    echo "⚠️  /dev/shm does not exist, shared memory may not work properly"
fi

# Set environment variables for better Electron stability
export ELECTRON_DISABLE_SECURITY_WARNINGS=true
export ELECTRON_NO_ATTACH_CONSOLE=true
export ELECTRON_ENABLE_LOGGING=true

# Disable hardware acceleration via environment
export ELECTRON_DISABLE_GPU=true

# Create a temporary directory for shared memory if needed
if [ ! -d "/tmp/electron-shm" ]; then
    mkdir -p /tmp/electron-shm
    chmod 1777 /tmp/electron-shm
fi

# Kill any existing backend processes
echo "🧹 Cleaning up any existing processes..."
pkill -f "index-with-backend.cjs" 2>/dev/null || true
pkill -f "loupedeck" 2>/dev/null || true

# Wait a moment for processes to fully terminate
sleep 2

# Find and run the AppImage
APPIMAGE_PATH="./dist/Loupedeck Controller-4.2.0.AppImage"

if [ -f "$APPIMAGE_PATH" ]; then
    echo "📱 Starting Loupedeck Controller..."
    # Run with additional safety flags
    "$APPIMAGE_PATH" \
        --no-sandbox \
        --disable-gpu \
        --disable-dev-shm-usage \
        --disable-shared-memory \
        --use-gl=swiftshader \
        --disable-accelerated-2d-canvas \
        --disable-web-security \
        --ignore-gpu-blacklist \
        --disable-gpu-sandbox \
        --single-process \
        --disable-features=VizDisplayCompositor \
        --disable-ipc-flooding-protection \
        2>&1 | tee loupedeck.log
else
    echo "❌ AppImage not found at $APPIMAGE_PATH"
    echo "   Please run 'npm run build' first"
    exit 1
fi
