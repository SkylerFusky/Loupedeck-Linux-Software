const baseDeviceClass = require('./baseDeviceClass.cjs');

module.exports = class KnobCtlHelper extends baseDeviceClass {

  async knobRotate(id, delta) {
    if (id === "knobTR") {
      // Do Nothing --
    }
  }

  async knobPress(id) {
    if (id === "knobTR") {
      // Do Nothing --
    }
  }
}