
const baseDeviceClass = require('./baseDeviceClass.cjs');

module.exports = class ButtonPressHelper extends baseDeviceClass {
  async buttonPress(id) {
    console.log("Button Pressed: ", id);
    switch (id) {
      case 0:
        console.log("Button 0 Pressed");
        this.drawingHelper.goToPage(0);
        break;
      case 1:
        console.log("Button 1 Pressed");
        this.drawingHelper.goToPage(1);
        break;
      case 2:
        console.log("Button 2 Pressed");
        this.drawingHelper.goToPage(2);
        break;
      case 3:
        console.log("Button 3 Pressed");
        this.drawingHelper.goToPage(3);
        break;
      case 4:
        console.log("Button 4 Pressed");
        this.drawingHelper.goToPage(4);
        break;
      case 5:
        console.log("Button 5 Pressed");
        this.drawingHelper.goToPage(5);
        break;
      case 6:
        console.log("Button 6 Pressed");
        this.drawingHelper.goToPage(6);
        break;
      case 7:
        console.log("Button 7 Pressed");
        this.drawingHelper.goToPage(7);
        break;
    }
  }

}