const DatabaseService = require('./database.cjs');

class DeviceManager {
  constructor() {
    this.device = null;
    this.currentPage = 0;
    this.db = new DatabaseService();
    this.drawingHelper = null;
  }

  async init() {
    await this.db.init();
    const DrawingHelper = require('../functions/drawingHelper.cjs');
    this.drawingHelper = new DrawingHelper();
  }

  setDevice(device) {
    this.device = device;
  }

  isConnected() {
    return this.device !== null;
  }

  getCurrentPage() {
    return this.currentPage;
  }

  getDeviceType() {
    return this.device ? this.device.type : null;
  }

  async goToPage(pageId) {
    if (!this.device) {
      throw new Error('Device not connected');
    }

    this.currentPage = pageId;

    // Get page data from database instead of YAML
    const pageData = await this.db.getPageData(pageId);

    // Set the page data in the base device class for compatibility
    const baseDeviceClass = require('../functions/baseDeviceClass.cjs');
    baseDeviceClass.pageNumber = pageId;
    baseDeviceClass.pageData = pageData;

    // Use existing drawing helper to render the page
    await this.drawingHelper.drawPage(this.device);

    // Update button colors
    this.drawingHelper.stopCycle(this.device);
    this.drawingHelper.cycleColors(this.device);
  }

  async refreshCurrentPage() {
    if (!this.device) {
      throw new Error('Device not connected');
    }

    await this.goToPage(this.currentPage);
  }

  async setBrightness(level) {
    if (!this.device) {
      throw new Error('Device not connected');
    }

    this.device.setBrightness(level);
  }

  async clearScreens() {
    if (!this.device) {
      throw new Error('Device not connected');
    }

    await this.drawingHelper.clearScreens(this.device);
  }

  async executeAction(action) {
    if (!action) return;

    const robot = require('@jitsi/robotjs');
    const { spawn } = require('child_process');

    try {
      switch (action.type) {
        case 'LINK':
          // Open URL in default browser
          const { exec } = require('child_process');
          const cmd = process.platform === 'win32' ? 'start' :
            process.platform === 'darwin' ? 'open' : 'xdg-open';
          exec(`${cmd} "${action.payload}"`);
          break;

        case 'CMD':
          // Execute shell command
          spawn('bash', ['-c', action.payload], {
            stdio: 'inherit',
            detached: true
          });
          break;

        case 'KEY':
          // Send keyboard input
          robot.keyTap(action.payload);
          break;

        case 'HOTKEY':
          // Send hotkey combination
          const keys = action.payload.split('+');
          const modifiers = keys.slice(0, -1);
          const key = keys[keys.length - 1];
          robot.keyTap(key, modifiers);
          break;

        case 'PAGE':
          // Navigate to page
          await this.goToPage(parseInt(action.payload));
          break;

        default:
          console.warn(`Unknown action type: ${action.type}`);
      }
    } catch (error) {
      console.error(`Error executing action:`, error);
    }
  }

  async handleButtonPress(buttonId) {
    // Get the current page data and find the corresponding action
    const pageData = await this.db.getPageData(this.currentPage);

    if (pageData.SCREEN) {
      const element = pageData.SCREEN.find(el => el.id === buttonId.toString());
      if (element && element.action) {
        await this.executeAction(element.action);
        return true;
      }
    }

    return false;
  }

  async handleKnobPress(knobId) {
    const pageData = await this.db.getPageData(this.currentPage);

    if (pageData.KNOBS) {
      const knob = pageData.KNOBS.find(k => k.id === knobId);
      if (knob && knob.actionPRESS) {
        await this.executeAction(knob.actionPRESS);
        return true;
      }
    }

    return false;
  }

  async handleKnobRotate(knobId, delta) {
    const pageData = await this.db.getPageData(this.currentPage);

    if (pageData.KNOBS) {
      const knob = pageData.KNOBS.find(k => k.id === knobId);
      if (knob) {
        const action = delta > 0 ? knob.actionASC : knob.actionDESC;
        if (action) {
          await this.executeAction(action);
          return true;
        }
      }
    }

    return false;
  }

  async handleScreenTouch(touch) {
    if (touch.target.screen === "center" && touch.target.key) {
      // Calculate which button was pressed based on touch coordinates
      const buttonId = touch.target.key;
      await this.handleButtonPress(buttonId);
    }
  }
}

module.exports = DeviceManager;
