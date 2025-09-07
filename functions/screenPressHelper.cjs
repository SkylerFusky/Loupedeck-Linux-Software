const baseDeviceClass = require('./baseDeviceClass.cjs')
const robot = require('@jitsi/robotjs');

module.exports = class ScreenPressHelper extends baseDeviceClass {
  async touchStart(touch) {

    // console.log("Interaction detected on Page: ", baseDeviceClass.pageNumber)

    if (touch.target.screen === "left") {
      // touch.target.screen // touuch.x // touch.y
    }

    if (touch.target.screen === "center") {
      // touch.target.key // touuch.x // touch.y
      console.log(`Touch #${touch.target.key} started: x: ${touch.x}, y: ${touch.y}`)
    }

    if (touch.target.screen === "right") {
      // touch.target.screen // touuch.x // touch.y
    }

  }

  async touchEnd(touch) {
    // Do Nothing

    // console.log(`Touch #${touch.id} ended: x: ${touch.x}, y: ${touch.y}`)
  }

  async touchMove(touch) {
    // Do Nothing

    // console.log(`Touch #${touch.id} moved: x: ${touch.x}, y: ${touch.y}`)
  }

}