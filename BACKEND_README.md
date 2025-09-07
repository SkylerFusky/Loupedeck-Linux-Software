# Loupedeck Backend System

This backend system replaces the YAML file configuration with a SQLite database and provides a REST API for managing your Loupedeck device configuration.

## Features

- 🗃️ **SQLite Database**: Replaces YAML files with a robust database system
- 🌐 **REST API**: Full CRUD operations for pages, knobs, and screen elements
- 🎛️ **Device Control**: Real-time device control through API endpoints
- 🖥️ **Web Interface**: User-friendly web interface for configuration management
- 🔄 **Live Updates**: Changes reflect on the device immediately
- 📦 **Migration**: Automatically migrates existing YAML configurations

## Quick Start

1. **Install Dependencies** (if not already done):

   ```bash
   npm install express cors sqlite3
   ```

2. **Run with Backend**:

   ```bash
   npm run backend
   ```

3. **Access Web Interface**:
   Open http://localhost:3001 in your browser

## API Endpoints

### Device Status & Control

- `GET /api/device/status` - Get device connection status
- `POST /api/device/page/:pageId` - Switch to specific page
- `POST /api/device/refresh` - Refresh current page display
- `POST /api/device/brightness/:level` - Set brightness (0-1)

### Page Management

- `GET /api/pages` - List all pages
- `GET /api/pages/:id` - Get page with knobs and elements
- `POST /api/pages` - Create new page
- `PUT /api/pages/:id` - Update page
- `DELETE /api/pages/:id` - Delete page

### Knob Management

- `POST /api/pages/:pageId/knobs` - Add knob to page
- `PUT /api/knobs/:id` - Update knob configuration
- `DELETE /api/knobs/:id` - Delete knob

### Screen Element Management

- `POST /api/pages/:pageId/elements` - Add screen element to page
- `PUT /api/elements/:id` - Update screen element
- `DELETE /api/elements/:id` - Delete screen element

## Database Schema

### Pages Table

- `id` - Page number
- `name` - Page display name
- `created_at`, `updated_at` - Timestamps

### Knobs Table

- `page_id` - Reference to page
- `knob_id` - Knob identifier (knobTL, knobCL, etc.)
- `text` - Display text
- `action_asc_type/payload` - Rotate up action
- `action_desc_type/payload` - Rotate down action
- `action_press_type/payload` - Press action

### Screen Elements Table

- `page_id` - Reference to page
- `element_id` - Screen position (1-12)
- `type` - Element type (BUTTON, TOGGLE)
- `colour` - Background color
- `text` - Display text
- `action_type/payload` - Touch action

## Action Types

- `LINK` - Open URL in default browser
- `CMD` - Execute shell command
- `KEY` - Send single key press
- `HOTKEY` - Send key combination (e.g., "ctrl+c")
- `PAGE` - Navigate to page number

## Migration

On first run, the system automatically:

1. Creates the SQLite database
2. Migrates existing YAML files to database
3. Creates default pages if no YAML files exist

Original YAML files are preserved for backup.

## File Structure

```
backend/
├── database.cjs       # Database service and migration
├── routes.cjs         # API route handlers
├── deviceManager.cjs  # Device control and action execution
└── server.cjs         # Express server setup

public/
└── index.html         # Web configuration interface

data/
└── loupedeck.db      # SQLite database (auto-created)
```

## Development

### Running in Development Mode

```bash
npm run dev:backend
```

### API Testing

Use the web interface at http://localhost:3001 or test endpoints with curl:

```bash
# Get device status
curl http://localhost:3001/api/device/status

# Get all pages
curl http://localhost:3001/api/pages

# Switch to page 1
curl -X POST http://localhost:3001/api/device/page/1
```

### Adding New Action Types

1. Update `deviceManager.cjs` in the `executeAction` method
2. Add the new action type to the web interface dropdowns
3. Update this documentation

## Troubleshooting

### Database Issues

- Database file: `/development/node/loupedeck/data/loupedeck.db`
- Delete database file to reset and re-migrate from YAML
- Check console logs for migration errors

### Device Connection

- Ensure device is connected before starting backend
- Check device permissions if connection fails
- Device status visible in web interface

### Port Conflicts

- Default port: 3001
- Change with: `PORT=3002 npm run backend`

## Backward Compatibility

The system maintains compatibility with the original YAML-based system:

- Original `index.cjs` still works with YAML files
- `index-with-backend.cjs` uses the new database system
- Both can coexist during transition period
