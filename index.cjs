#!/usr/bin/env node
const { discover } = require('./utils/discovery.cjs')

const buttonPressHelper = require("./functions/buttonPressHelper.cjs")
const knobCtlHelper = require("./functions/knobCtlHelper.cjs")
const screenPressHelper = require("./functions/screenPressHelper.cjs")
const baseDeviceClass = require("./functions/baseDeviceClass.cjs")

let button = new buttonPressHelper();
let knobCtl = new knobCtlHelper();
let screenPress = new screenPressHelper();
let baseDevice = new baseDeviceClass();

async function main() {
  let loupedeck;
  while (!loupedeck) {
    try {
      loupedeck = await discover();
    } catch (e) {
      console.error(`${e}. Reattempting in 3 seconds...`);
      await new Promise((res) => setTimeout(res, 3000));
    }
  }

  loupedeck.on("error", async (err) => {
    console.error(`❌ An Error Occured with device ${loupedeck.type} - ${err}`);
    await baseDevice._disconnect(loupedeck);
  });

  loupedeck.on("connect", async ({ address }) => {
    console.info(`✅ Connected to ${loupedeck.type} at ${address}`);
    await baseDevice._init(loupedeck);
  });

  loupedeck.on("disconnect", async (err) => {
    console.error(`❗ ${loupedeck.type} Disconnected - Resetting Screen`);
    // await baseDevice._disconnect(loupedeck);
  });

  loupedeck.on("down", async ({ id }) => {
    if (typeof id === "number") {
      await button.buttonPress(id);
    } else {
      await knobCtl.knobPress(id);
    }
  });

  loupedeck.on("rotate", async ({ id, delta }) => {
    await knobCtl.knobRotate(id, delta);
  });

  loupedeck.on("touchstart", async ({ changedTouches: [touch] }) => {
    loupedeck.vibrate(0x03);
    await screenPress.touchStart(touch);
  });

  loupedeck.on("touchend", async () => {
    loupedeck.vibrate(0x03);
    await screenPress.touchEnd();
  });

  loupedeck.on("touchmove", async ({ changedTouches: [touch] }) => {
    await screenPress.touchMove(touch);
  });
};

main().catch((err) => {
  console.error(`❌ An Error Occured - ${err}`);
  process.exit(1);
});