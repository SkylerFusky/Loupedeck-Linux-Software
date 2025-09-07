module.exports = class baseDeviceClass {

  static pageNumber = 0;
  static pageData = {};

  static device = null;

  constructor() {
    this.drawingHelper = require('./drawingHelper.cjs');
    this.drawingHelper = new this.drawingHelper();
  }

  ////////////////////////////////////
  // Init && Disconnect
  ////////////////////////////////////

  async _init(device) {

    console.log("Device Connected: ", device.type);

    baseDeviceClass.device = device;

    device.setBrightness(1);

    await this.drawingHelper.clearScreens(device);

    await this.drawingHelper.drawHomeLogo(device);

    await this.drawingHelper.goToPage(0);

    console.log("Device Initialized Successfully!");
  }

  async _disconnect(device) {
    baseDeviceClass.device = null;
    console.log("Device Disconnected: ", device.type);
  }
} 