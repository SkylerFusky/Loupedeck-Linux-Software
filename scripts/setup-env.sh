#!/bin/bash

# Automatic environment setup for Loupedeck Controller
# This script is called before starting Electron to ensure stability

setup_environment() {
    # Set environment variables for better Electron stability
    export ELECTRON_DISABLE_SECURITY_WARNINGS=true
    export ELECTRON_NO_ATTACH_CONSOLE=true
    export ELECTRON_ENABLE_LOGGING=true
    export ELECTRON_DISABLE_GPU=true

    # Check and fix /dev/shm permissions if needed (Linux only)
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        if [ -d "/dev/shm" ] && [ ! -w "/dev/shm" ]; then
            echo "⚠️  Fixing /dev/shm permissions for Electron stability..."
            sudo chmod 1777 /dev/shm 2>/dev/null || {
                echo "❌ Could not fix /dev/shm permissions. You may need to run:"
                echo "   sudo chmod 1777 /dev/shm"
            }
        fi

        # Create a temporary directory for shared memory if needed
        if [ ! -d "/tmp/electron-shm" ]; then
            mkdir -p /tmp/electron-shm
            chmod 1777 /tmp/electron-shm 2>/dev/null || true
        fi
    fi
}

cleanup_processes() {
    # Kill any existing backend processes
    echo "🧹 Cleaning up existing processes..."
    pkill -f "index-with-backend.cjs" 2>/dev/null || true
    pkill -f "loupedeck" 2>/dev/null || true
    
    # Wait for processes to terminate
    sleep 1
}

# Run setup
setup_environment
cleanup_processes

echo "✅ Environment prepared for Loupedeck Controller"
