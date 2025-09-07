# Loupedeck Controller Desktop Application

A cross-platform desktop application that packages the Loupedeck backend service with a native interface for managing your Loupedeck device configuration.

## Features

🖥️ **Native Desktop App** - Cross-platform Electron application for Windows and Linux  
🎛️ **Integrated Service** - Backend service runs automatically within the app  
🌐 **Web Interface** - Access the full web interface from within the app  
📱 **System Tray** - Runs in the background with system tray integration  
🔄 **Auto-restart** - Automatically restarts backend service if it crashes  
🔧 **Device Control** - Direct device control from the desktop interface  
📦 **Self-contained** - Everything bundled in a single installer

## Quick Start

### For End Users

1. **Download** the installer for your platform:

   - Windows: `Loupedeck-Controller-Setup-X.X.X.exe`
   - Linux: `Loupedeck-Controller-X.X.X.AppImage`

2. **Install and Run**:

   - Windows: Run the installer and launch from Start Menu
   - Linux: Make executable and run: `chmod +x *.AppImage && ./Loupedeck-Controller-*.AppImage`

3. **Connect Your Device** and start configuring!

### For Developers

1. **Install Dependencies**:

   ```bash
   npm install
   ```

2. **Run in Development**:

   ```bash
   npm run electron:dev
   ```

3. **Build for Distribution**:

   ```bash
   # Build for current platform
   npm run build

   # Build for specific platform
   npm run build:win    # Windows
   npm run build:linux  # Linux

   # Build for all platforms
   ./build.sh all       # Linux/macOS
   build.bat all        # Windows
   ```

## Application Structure

```
electron/
├── main.js          # Main Electron process
├── preload.js       # Secure IPC communication
├── desktop.html     # Desktop-optimized interface
├── icon.png         # Linux application icon
├── icon.ico         # Windows application icon
└── generate-icon.js # Icon generation script

dist/                # Build output directory
├── win-unpacked/    # Windows build
├── linux-unpacked/  # Linux build
├── Loupedeck-Controller-Setup-X.X.X.exe    # Windows installer
└── Loupedeck-Controller-X.X.X.AppImage     # Linux AppImage
```

## Key Features

### 🎛️ Integrated Device Management

- Automatic backend service startup
- Real-time device status monitoring
- Live configuration updates
- System tray notifications for device events

### 🖥️ Native Desktop Experience

- Modern, responsive interface optimized for desktop
- System tray integration with context menu
- Background operation support
- Native dialogs and notifications

### 🔧 Advanced Controls

- Backend service restart from within the app
- Direct web interface access
- Device brightness control
- Real-time page switching

### 📦 Self-Contained Distribution

- No separate installation of Node.js required
- All dependencies bundled
- SQLite database included
- Automatic service management

## System Tray Features

Right-click the system tray icon to access:

- **Show/Hide** main window
- **Device Status** (Connected/Disconnected)
- **Current Page** information
- **Restart Backend** service
- **Open Web Interface** in browser
- **Quit** application

## Configuration Management

The desktop app provides the same configuration capabilities as the web interface:

### 📄 Page Management

- Create, edit, and delete pages
- Real-time page preview
- Instant device updates

### 🎛️ Knob Configuration

- Configure all 6 rotary encoders per page
- Set actions for rotate up/down and press
- Support for multiple action types

### 🖱️ Screen Elements

- Configure all 12 touchscreen buttons
- Set colors, text, and actions
- Visual button layout editor

### ⚡ Action Types

- **LINK** - Open URLs in default browser
- **CMD** - Execute system commands
- **KEY** - Send keyboard input
- **HOTKEY** - Send key combinations (e.g., Ctrl+C)
- **PAGE** - Navigate to specific pages

## Building from Source

### Prerequisites

- Node.js 14+
- npm or yarn
- (Optional) ImageMagick for icon generation

### Build Process

1. **Clone and Setup**:

   ```bash
   git clone <repository>
   cd loupedeck
   npm install
   ```

2. **Development**:

   ```bash
   # Run with hot reload
   npm run electron:dev

   # Run backend only
   npm run backend

   # Run original YAML-based version
   npm run dev
   ```

3. **Production Build**:

   ```bash
   # Using build scripts
   ./build.sh        # Linux/macOS
   build.bat         # Windows

   # Manual build commands
   npm run build:win
   npm run build:linux
   ```

### Build Outputs

#### Windows

- **NSIS Installer**: `Loupedeck-Controller-Setup-X.X.X.exe`
  - Complete installer with Start Menu shortcuts
  - Supports silent installation
  - Automatic uninstaller generation

#### Linux

- **AppImage**: `Loupedeck-Controller-X.X.X.AppImage`
  - Portable application bundle
  - No installation required
  - Runs on most Linux distributions

## Development Notes

### Electron Security

- Context isolation enabled
- Node integration disabled in renderer
- Secure IPC communication via preload script
- External links open in default browser

### Backend Integration

- Backend service runs as child process
- Automatic restart on crashes
- Graceful shutdown handling
- Process management via Electron main process

### Platform Considerations

#### Windows

- Service runs in background
- System tray integration
- NSIS installer with proper uninstall
- Windows-specific icon format (.ico)

#### Linux

- AppImage format for portability
- Desktop integration
- System tray support (where available)
- PNG icon format

## Troubleshooting

### Common Issues

**"Device not found"**

- Ensure Loupedeck device is connected
- Check USB permissions (Linux)
- Try restarting the backend service

**"Backend service failed to start"**

- Check port 3001 is not in use
- Verify Node.js version compatibility
- Check application logs in console

**"Cannot connect to API"**

- Backend service may be starting up
- Wait 3-5 seconds and try again
- Use "Restart Backend" button

### Logs and Debugging

- **Development**: Open DevTools in Electron app
- **Production**: Check system console/terminal output
- **Backend Logs**: Visible in Electron main process console

### File Locations

#### Windows

- **Installation**: `C:\Users\[User]\AppData\Local\Programs\loupedeck-controller\`
- **Database**: `[App Directory]\resources\app\data\loupedeck.db`
- **Logs**: Electron console or Event Viewer

#### Linux

- **AppImage**: Wherever you place the `.AppImage` file
- **Database**: `~/.config/loupedeck-controller/data/loupedeck.db` (when run as AppImage)
- **Logs**: Terminal output

## Contributing

When contributing to the desktop application:

1. Test on both Windows and Linux if possible
2. Ensure secure IPC communication patterns
3. Update build scripts if adding dependencies
4. Test both development and production builds
5. Verify system tray functionality

## License

Same as the main project - MIT License

---

**Need Help?** Check the main project documentation or open an issue on the repository.
