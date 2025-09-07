#!/bin/bash

echo "🚀 Building Loupedeck Controller Desktop Applications"
echo "=================================================="

# Check if required dependencies are installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is required but not installed"
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Generate icon if canvas is available
echo "🎨 Generating application icon..."
node electron/generate-icon.cjs

# Create a simple fallback icon if generation failed
if [ ! -f "electron/icon.png" ]; then
    echo "📝 Creating fallback icon..."
    # Create a simple colored square as fallback (requires ImageMagick)
    if command -v convert &> /dev/null; then
        convert -size 256x256 gradient:#667eea-#764ba2 electron/icon.png
        echo "✅ Fallback icon created with ImageMagick"
    else
        echo "⚠️  No icon available - builds may fail without proper icons"
        echo "   Please manually add icon.png (256x256) and icon.ico to electron/ directory"
    fi
fi

# Convert PNG to ICO for Windows if ImageMagick is available
if [ -f "electron/icon.png" ] && command -v convert &> /dev/null; then
    echo "🖼️  Converting icon for Windows..."
    convert electron/icon.png -define icon:auto-resize=256,128,64,48,32,16 electron/icon.ico
    echo "✅ Windows icon created"
fi

# Build for different platforms
echo "🏗️  Building applications..."

# Build for current platform
echo "📱 Building for current platform..."
npm run build

# Build for specific platforms if requested
if [ "$1" == "all" ]; then
    echo "🐧 Building for Linux..."
    npm run build:linux
    
    echo "🪟 Building for Windows..."
    npm run build:win
    
    echo "✅ Cross-platform builds completed"
elif [ "$1" == "linux" ]; then
    echo "🐧 Building for Linux..."
    npm run build:linux
elif [ "$1" == "windows" ]; then
    echo "🪟 Building for Windows..."
    npm run build:win
fi

echo ""
echo "🎉 Build completed!"
echo "📁 Check the 'dist' folder for your application packages"
echo ""
echo "📋 Build artifacts:"
if [ -d "dist" ]; then
    ls -la dist/
fi

echo ""
echo "🚀 To run the application:"
echo "   - Install the generated package for your platform"
echo "   - Or run: npm run electron"
echo ""
echo "📖 For more information, see DESKTOP_README.md"
