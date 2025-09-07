#!/bin/bash

# Loupedeck Controller - Browser Mode
# This script starts just the backend and opens the web interface in your browser

echo "🚀 Starting Loupedeck Controller in Browser Mode..."

# Kill any existing processes
echo "🧹 Cleaning up existing processes..."
pkill -f "index-with-backend.cjs" 2>/dev/null || true
sleep 2

# Check if AppImage exists and try to start backend from it
APPIMAGE_PATH="./dist/Loupedeck Controller-4.2.0.AppImage"

if [ -f "$APPIMAGE_PATH" ]; then
    echo "📱 Starting backend from AppImage..."
    
    # Extract and run just the backend
    # This is a workaround for the Electron UI issues
    echo "🔧 This will start the backend service only..."
    echo "   The web interface will open in your browser instead of Electron."
    
    # Try to start the backend directly
    node index-with-backend.cjs &
    BACKEND_PID=$!
    
    echo "⏳ Waiting for backend to start..."
    sleep 5
    
    # Check if backend is running
    if curl -s http://localhost:3001/api/device/status >/dev/null 2>&1; then
        echo "✅ Backend is running!"
        echo "🌐 Opening web interface in your default browser..."
        
        # Open in default browser
        if command -v xdg-open >/dev/null 2>&1; then
            xdg-open http://localhost:3001
        elif command -v firefox >/dev/null 2>&1; then
            firefox http://localhost:3001 &
        elif command -v google-chrome >/dev/null 2>&1; then
            google-chrome http://localhost:3001 &
        elif command -v chromium >/dev/null 2>&1; then
            chromium http://localhost:3001 &
        else
            echo "🌐 Please open http://localhost:3001 in your browser"
        fi
        
        echo ""
        echo "✅ Loupedeck Controller is now running!"
        echo "🌐 Web interface: http://localhost:3001"
        echo "🛑 Press Ctrl+C to stop"
        
        # Wait for interrupt
        trap "echo '🛑 Stopping backend...'; kill $BACKEND_PID 2>/dev/null; exit 0" INT
        wait $BACKEND_PID
        
    else
        echo "❌ Backend failed to start"
        kill $BACKEND_PID 2>/dev/null
        exit 1
    fi
    
else
    echo "❌ AppImage not found. Please run 'npm run build' first."
    exit 1
fi
