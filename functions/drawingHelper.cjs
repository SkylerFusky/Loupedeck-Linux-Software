const fs = require('fs');
const baseDeviceClass = require('./baseDeviceClass.cjs');
const yaml = require('js-yaml');
let colourCycle;

module.exports = class DrawingHelper {

  ////////////////////////////////////
  // Screen Drawing
  ////////////////////////////////////

  async drawHomeLogo(device) {
    const canvas = require('canvas');

    await canvas.loadImage('./assets/avatar_2.png').then((image) => {
      device.drawScreen("center", (ctx) => {
        ctx.fillStyle = "white";
        ctx.drawImage(image, 30, 0, 300, 300);
      });
    });

    // wait 1 second
    await new Promise((res) => setTimeout(res, 1000));
  }

  getXYFromID(id) {
    // complete a switch statement to return the x and y coordinates for each button on a screen of 960x540 pixels (4x3 grid) where each button is 90x90 pixels

    // console.log("Getting XY for ID: ", id);
    switch (Number(id)) {
      // Row 1
      case 1:
        return { x: 0, y: 0 };
      case 2:
        return { x: 90, y: 0 };
      case 3:
        return { x: 180, y: 0 };
      case 4:
        return { x: 270, y: 0 };
      // Row 2
      case 5:
        return { x: 0, y: 90 };
      case 6:
        return { x: 90, y: 90 };
      case 7:
        return { x: 180, y: 90 };
      case 8:
        return { x: 270, y: 90 };
      // Row 3
      case 9:
        return { x: 0, y: 180 };
      case 10:
        return { x: 90, y: 180 };
      case 11:
        return { x: 180, y: 180 };
      case 12:
        return { x: 270, y: 180 };

      // Default
      default:
        return { x: 0, y: 0 };
    }
  }

  getXYForSideScreens(id) {
    // These Cases are for the side screens
    //# knobTL, knobCL, knobBL, knobTR, knobCR, knobBR
    switch (id) {
      case "knobTL":
        return { x: 0, y: 0 };
      case "knobCL":
        return { x: 0, y: 100 };
      case "knobBL":
        return { x: 0, y: 200 };
      case "knobTR":
        return { x: 0, y: 0 };
      case "knobCR":
        return { x: 0, y: 100 };
      case "knobBR":
        return { x: 0, y: 200 };
      default:
        return { x: 0, y: 0 };
    }
  }

  async clearScreens(device) {
    await device.drawScreen("left", (ctx) => {
      ctx.fillStyle = "black";
      ctx.fillRect(0, 0, 960, 540);
    });

    await device.drawScreen("center", (ctx) => {
      ctx.fillStyle = "black";
      ctx.fillRect(0, 0, 960, 540);
    });

    await device.drawScreen("right", (ctx) => {
      ctx.fillStyle = "black";
      ctx.fillRect(0, 0, 960, 540);
    });
  }

  async clearMainScreen(device) {
    await device.drawScreen("center", (ctx) => {
      ctx.fillStyle = "black";
      ctx.fillRect(0, 0, 960, 540);
    });
  }

  async drawSideScreens(device) {

    let pageData = baseDeviceClass.pageData;

    if (!pageData) {
      await device.drawScreen("left", (ctx) => {
        this.drawRainbowBorders(ctx);
      });

      await device.drawScreen("right", (ctx) => {
        this.drawRainbowBorders(ctx);
      });

      return;
    }

    //  knobTL, knobCL, knobBL
    let leftKnobs = pageData.KNOBS.filter(k => k.id === "knobTL" || k.id === "knobCL" || k.id === "knobBL");
    await device.drawScreen("left", (ctx) => {
      this.drawRainbowBorders(ctx);
      for (let k of leftKnobs) {
        let { x, y } = this.getXYForSideScreens(k.id);

        ctx.fillStyle = "white";
        ctx.font = "12px Arial";
        ctx.fillText(k.text, x + 10, y + 30);
      }
    });

    // knobTR, knobCR, knobBR
    let rightKnobs = pageData.KNOBS.filter(k => k.id === "knobTR" || k.id === "knobCR" || k.id === "knobBR");
    await device.drawScreen("right", (ctx) => {
      this.drawRainbowBorders(ctx);
      for (let k of rightKnobs) {
        let { x, y } = this.getXYForSideScreens(k.id);

        ctx.fillStyle = "white";
        ctx.font = "12px Arial";
        ctx.fillText(k.text, x + 10, y + 30);
      }
    });
  }

  async drawPage(device) {
    await this.drawSideScreens(device);

    let pageData = baseDeviceClass.pageData;

    if (!pageData) {
      await this.clearMainScreen(device);
    } else {
      await device.drawScreen("center", (ctx) => {
        for (let entry of pageData.SCREEN) {
          let { x, y } = this.getXYFromID(entry.id);

          ctx.fillStyle = entry.colour;
          ctx.fillRect(x, y, 90, 90);

          if (entry.text) {
            ctx.fillStyle = "black";
            ctx.font = "12px Arial";
            ctx.fillText(entry.text, x + 10, y + 30);
          }
        }
      });
    }
  }

  async setPageData() {
    // Check if we have a database service available
    try {
      const DatabaseService = require('../backend/database.cjs');
      const db = new DatabaseService();
      await db.init();

      const pageData = await db.getPageData(baseDeviceClass.pageNumber);
      baseDeviceClass.pageData = pageData;
      console.log(`Loaded page ${baseDeviceClass.pageNumber} from database`);
    } catch (e) {
      // Fallback to YAML if database is not available
      console.log("Database not available, falling back to YAML");
      try {
        let retVal = yaml.load(fs.readFileSync(`./pages/${baseDeviceClass.pageNumber}.yaml`, 'utf8'));
        baseDeviceClass.pageData = retVal;
      } catch (yamlError) {
        console.log("YAML file not found, clearing screens");
        await this.clearScreens(baseDeviceClass.device);
      }
    }
  }

  ////////////////////////////////////
  // Button Colours
  ////////////////////////////////////

  async goToPage(pageNumber) {
    this.stopCycle(baseDeviceClass.device);
    baseDeviceClass.pageNumber = pageNumber;
    this.cycleColors(baseDeviceClass.device);
    await this.setPageData();
    await this.drawPage(baseDeviceClass.device);
  }

  // Start the rainbow Cycle on the current page button
  cycleColors(device) {
    colourCycle = setInterval(() => {
      var r = Math.floor(Math.random() * 255);
      var g = Math.floor(Math.random() * 255);
      var b = Math.floor(Math.random() * 255);

      device.setButtonColor(baseDeviceClass.pageNumber, r, g, b);
    }, 100);
  }

  // Stop the rainbow Cycle
  stopCycle(device) {
    device.setButtonColor(baseDeviceClass.pageNumber, 0, 0, 0);
    clearInterval(colourCycle);
  }

  ////////////////////////////////////
  // Screen Drawing
  ////////////////////////////////////

  drawRainbowBorders(ctx) {
    // Create gradient
    const grd = ctx.createLinearGradient(0, 0, ctx.canvas.width, ctx.canvas.height);
    grd.addColorStop(0, "red");
    grd.addColorStop(0.142, "orange");
    grd.addColorStop(0.285, "yellow");
    grd.addColorStop(0.428, "green");
    grd.addColorStop(0.571, "blue");
    grd.addColorStop(0.714, "indigo");
    grd.addColorStop(1, "violet");

    // Fill with gradient
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  }

}