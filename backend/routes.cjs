const express = require('express');
const DatabaseService = require('./database.cjs');

class ApiRoutes {
  constructor(deviceManager) {
    this.router = express.Router();
    this.db = new DatabaseService();
    this.deviceManager = deviceManager;
    this.setupRoutes();
  }

  async init() {
    await this.db.init();
  }

  setupRoutes() {
    // Page routes
    this.router.get('/pages', this.getAllPages.bind(this));
    this.router.get('/pages/:id', this.getPage.bind(this));
    this.router.post('/pages', this.createPage.bind(this));
    this.router.put('/pages/:id', this.updatePage.bind(this));
    this.router.delete('/pages/:id', this.deletePage.bind(this));

    // Knob routes
    this.router.post('/pages/:pageId/knobs', this.createKnob.bind(this));
    this.router.put('/knobs/:id', this.updateKnob.bind(this));
    this.router.delete('/knobs/:id', this.deleteKnob.bind(this));

    // Screen element routes
    this.router.post('/pages/:pageId/elements', this.createElement.bind(this));
    this.router.put('/elements/:id', this.updateElement.bind(this));
    this.router.delete('/elements/:id', this.deleteElement.bind(this));

    // Device control routes
    this.router.post('/device/page/:pageId', this.goToPage.bind(this));
    this.router.post('/device/refresh', this.refreshDevice.bind(this));
    this.router.get('/device/status', this.getDeviceStatus.bind(this));
    this.router.post('/device/brightness/:level', this.setBrightness.bind(this));
  }

  // Page endpoints
  async getAllPages(req, res) {
    try {
      const pages = await this.db.getAllPages();
      res.json(pages);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getPage(req, res) {
    try {
      const page = await this.db.getPage(parseInt(req.params.id));
      if (!page) {
        return res.status(404).json({ error: 'Page not found' });
      }
      res.json(page);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async createPage(req, res) {
    try {
      const { id, name } = req.body;
      await this.db.createPage(id, name);
      res.status(201).json({ message: 'Page created successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async updatePage(req, res) {
    try {
      const { name } = req.body;
      await this.db.run(
        'UPDATE pages SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [name, parseInt(req.params.id)]
      );
      res.json({ message: 'Page updated successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async deletePage(req, res) {
    try {
      await this.db.deletePage(parseInt(req.params.id));
      res.json({ message: 'Page deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Knob endpoints
  async createKnob(req, res) {
    try {
      const pageId = parseInt(req.params.pageId);
      await this.db.createKnob(pageId, req.body);

      // Refresh device if it's on this page
      if (this.deviceManager.getCurrentPage() === pageId) {
        await this.deviceManager.refreshCurrentPage();
      }

      res.status(201).json({ message: 'Knob created successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async updateKnob(req, res) {
    try {
      const knobId = parseInt(req.params.id);

      // Get the knob to find its page
      const knob = await this.db.get('SELECT page_id FROM knobs WHERE id = ?', [knobId]);

      await this.db.updateKnob(knobId, req.body);

      // Refresh device if it's on this page
      if (knob && this.deviceManager.getCurrentPage() === knob.page_id) {
        await this.deviceManager.refreshCurrentPage();
      }

      res.json({ message: 'Knob updated successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async deleteKnob(req, res) {
    try {
      const knobId = parseInt(req.params.id);

      // Get the knob to find its page
      const knob = await this.db.get('SELECT page_id FROM knobs WHERE id = ?', [knobId]);

      await this.db.deleteKnob(knobId);

      // Refresh device if it's on this page
      if (knob && this.deviceManager.getCurrentPage() === knob.page_id) {
        await this.deviceManager.refreshCurrentPage();
      }

      res.json({ message: 'Knob deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Screen element endpoints
  async createElement(req, res) {
    try {
      const pageId = parseInt(req.params.pageId);
      await this.db.createElement(pageId, req.body);

      // Refresh device if it's on this page
      if (this.deviceManager.getCurrentPage() === pageId) {
        await this.deviceManager.refreshCurrentPage();
      }

      res.status(201).json({ message: 'Element created successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async updateElement(req, res) {
    try {
      const elementId = parseInt(req.params.id);

      // Get the element to find its page
      const element = await this.db.get('SELECT page_id FROM screen_elements WHERE id = ?', [elementId]);

      await this.db.updateElement(elementId, req.body);

      // Refresh device if it's on this page
      if (element && this.deviceManager.getCurrentPage() === element.page_id) {
        await this.deviceManager.refreshCurrentPage();
      }

      res.json({ message: 'Element updated successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async deleteElement(req, res) {
    try {
      const elementId = parseInt(req.params.id);

      // Get the element to find its page
      const element = await this.db.get('SELECT page_id FROM screen_elements WHERE id = ?', [elementId]);

      await this.db.deleteElement(elementId);

      // Refresh device if it's on this page
      if (element && this.deviceManager.getCurrentPage() === element.page_id) {
        await this.deviceManager.refreshCurrentPage();
      }

      res.json({ message: 'Element deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Device control endpoints
  async goToPage(req, res) {
    try {
      const pageId = parseInt(req.params.pageId);
      await this.deviceManager.goToPage(pageId);
      res.json({ message: `Switched to page ${pageId}` });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async refreshDevice(req, res) {
    try {
      await this.deviceManager.refreshCurrentPage();
      res.json({ message: 'Device refreshed successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getDeviceStatus(req, res) {
    try {
      const status = {
        connected: this.deviceManager.isConnected(),
        currentPage: this.deviceManager.getCurrentPage(),
        deviceType: this.deviceManager.getDeviceType()
      };
      res.json(status);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async setBrightness(req, res) {
    try {
      const level = parseFloat(req.params.level);
      if (level < 0 || level > 1) {
        return res.status(400).json({ error: 'Brightness level must be between 0 and 1' });
      }

      await this.deviceManager.setBrightness(level);
      res.json({ message: `Brightness set to ${level}` });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = ApiRoutes;
