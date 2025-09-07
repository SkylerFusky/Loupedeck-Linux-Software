const express = require('express');
const cors = require('cors');
const path = require('path');
const ApiRoutes = require('./routes.cjs');
const DeviceManager = require('./deviceManager.cjs');

class BackendServer {
  constructor() {
    this.app = express();
    this.port = process.env.PORT || 3001;
    this.deviceManager = new DeviceManager();
    this.apiRoutes = new ApiRoutes(this.deviceManager);
  }

  async init() {
    // Initialize device manager and API routes
    await this.deviceManager.init();
    await this.apiRoutes.init();

    // Middleware
    this.app.use(cors());
    this.app.use(express.json());
    this.app.use(express.static(path.join(__dirname, '..', 'public')));

    // API routes
    this.app.use('/api', this.apiRoutes.router);

    // Serve a simple web interface at root
    this.app.get('/', (req, res) => {
      res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Loupedeck Control Panel</title>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { 
              font-family: Arial, sans-serif; 
              max-width: 1200px; 
              margin: 0 auto; 
              padding: 20px;
              background: #f5f5f5;
            }
            .header { 
              background: white; 
              padding: 20px; 
              border-radius: 8px; 
              margin-bottom: 20px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }
            .status { 
              padding: 10px; 
              border-radius: 4px; 
              margin: 10px 0; 
            }
            .connected { background: #d4edda; color: #155724; }
            .disconnected { background: #f8d7da; color: #721c24; }
            .api-docs {
              background: white;
              padding: 20px;
              border-radius: 8px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }
            .endpoint {
              background: #f8f9fa;
              padding: 10px;
              margin: 10px 0;
              border-left: 4px solid #007bff;
              border-radius: 4px;
            }
            .method {
              display: inline-block;
              padding: 2px 8px;
              border-radius: 3px;
              color: white;
              font-weight: bold;
              margin-right: 10px;
            }
            .get { background: #28a745; }
            .post { background: #007bff; }
            .put { background: #ffc107; color: #000; }
            .delete { background: #dc3545; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🎛️ Loupedeck Control Panel</h1>
            <p>Backend API server for managing your Loupedeck device configuration</p>
            <div id="status" class="status">Loading...</div>
          </div>

          <div class="api-docs">
            <h2>API Endpoints</h2>
            
            <h3>Pages</h3>
            <div class="endpoint">
              <span class="method get">GET</span>
              <code>/api/pages</code> - Get all pages
            </div>
            <div class="endpoint">
              <span class="method get">GET</span>
              <code>/api/pages/:id</code> - Get specific page with knobs and elements
            </div>
            <div class="endpoint">
              <span class="method post">POST</span>
              <code>/api/pages</code> - Create new page
            </div>
            <div class="endpoint">
              <span class="method put">PUT</span>
              <code>/api/pages/:id</code> - Update page
            </div>
            <div class="endpoint">
              <span class="method delete">DELETE</span>
              <code>/api/pages/:id</code> - Delete page
            </div>

            <h3>Knobs</h3>
            <div class="endpoint">
              <span class="method post">POST</span>
              <code>/api/pages/:pageId/knobs</code> - Add knob to page
            </div>
            <div class="endpoint">
              <span class="method put">PUT</span>
              <code>/api/knobs/:id</code> - Update knob
            </div>
            <div class="endpoint">
              <span class="method delete">DELETE</span>
              <code>/api/knobs/:id</code> - Delete knob
            </div>

            <h3>Screen Elements</h3>
            <div class="endpoint">
              <span class="method post">POST</span>
              <code>/api/pages/:pageId/elements</code> - Add element to page
            </div>
            <div class="endpoint">
              <span class="method put">PUT</span>
              <code>/api/elements/:id</code> - Update element
            </div>
            <div class="endpoint">
              <span class="method delete">DELETE</span>
              <code>/api/elements/:id</code> - Delete element
            </div>

            <h3>Device Control</h3>
            <div class="endpoint">
              <span class="method post">POST</span>
              <code>/api/device/page/:pageId</code> - Switch to page
            </div>
            <div class="endpoint">
              <span class="method post">POST</span>
              <code>/api/device/refresh</code> - Refresh current page
            </div>
            <div class="endpoint">
              <span class="method get">GET</span>
              <code>/api/device/status</code> - Get device status
            </div>
            <div class="endpoint">
              <span class="method post">POST</span>
              <code>/api/device/brightness/:level</code> - Set brightness (0-1)
            </div>
          </div>

          <script>
            async function updateStatus() {
              try {
                const response = await fetch('/api/device/status');
                const status = await response.json();
                const statusDiv = document.getElementById('status');
                
                if (status.connected) {
                  statusDiv.className = 'status connected';
                  statusDiv.innerHTML = \`✅ Connected to \${status.deviceType} - Current Page: \${status.currentPage}\`;
                } else {
                  statusDiv.className = 'status disconnected';
                  statusDiv.innerHTML = '❌ Device not connected';
                }
              } catch (error) {
                const statusDiv = document.getElementById('status');
                statusDiv.className = 'status disconnected';
                statusDiv.innerHTML = '❌ Error connecting to API';
              }
            }

            updateStatus();
            setInterval(updateStatus, 5000);
          </script>
        </body>
        </html>
      `);
    });

    // Error handling
    this.app.use((err, req, res, next) => {
      console.error(err.stack);
      res.status(500).json({ error: 'Something went wrong!' });
    });
  }

  async start() {
    await this.init();

    this.server = this.app.listen(this.port, () => {
      console.log(`🚀 Backend server running on http://localhost:${this.port}`);
      console.log(`📱 API available at http://localhost:${this.port}/api`);
    });
  }

  async stop() {
    if (this.server) {
      this.server.close();
    }
    if (this.apiRoutes && this.apiRoutes.db) {
      await this.apiRoutes.db.close();
    }
  }

  getDeviceManager() {
    return this.deviceManager;
  }
}

module.exports = BackendServer;
