#!/usr/bin/env node
const { discover } = require('./utils/discovery.cjs')
const BackendServer = require('./backend/server.cjs');

const buttonPressHelper = require("./functions/buttonPressHelper.cjs")
const knobCtlHelper = require("./functions/knobCtlHelper.cjs")
const screenPressHelper = require("./functions/screenPressHelper.cjs")
const baseDeviceClass = require("./functions/baseDeviceClass.cjs")

let button = new buttonPressHelper();
let knobCtl = new knobCtlHelper();
let screenPress = new screenPressHelper();
let baseDevice = new baseDeviceClass();

// Initialize backend server
const backendServer = new BackendServer();

async function main() {
  // Start the backend server
  console.log('🚀 Starting backend server...');
  await backendServer.start();

  const deviceManager = backendServer.getDeviceManager();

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
    deviceManager.setDevice(null);
  });

  loupedeck.on("connect", async ({ address }) => {
    console.info(`✅ Connected to ${loupedeck.type} at ${address}`);

    // Set device in both the old system and new device manager
    deviceManager.setDevice(loupedeck);
    await baseDevice._init(loupedeck);

    // Initialize with database data
    await deviceManager.goToPage(0);
  });

  loupedeck.on("disconnect", async (err) => {
    console.error(`❗ ${loupedeck.type} Disconnected - Resetting Screen`);
    deviceManager.setDevice(null);
  });

  loupedeck.on("down", async ({ id }) => {
    console.log(`Button/Knob pressed: ${id}`);

    if (typeof id === "number") {
      // Try to handle with device manager first (database actions)
      const handled = await deviceManager.handleButtonPress(id);
      if (!handled) {
        // Fallback to old button press system (page navigation)
        await button.buttonPress(id);
      }
    } else {
      // Try to handle knob press with device manager first
      const handled = await deviceManager.handleKnobPress(id);
      if (!handled) {
        // Fallback to old knob system
        await knobCtl.knobPress(id);
      }
    }
  });

  loupedeck.on("rotate", async ({ id, delta }) => {
    console.log(`Knob rotated: ${id}, delta: ${delta}`);

    // Try to handle with device manager first (database actions)
    const handled = await deviceManager.handleKnobRotate(id, delta);
    if (!handled) {
      // Fallback to old knob system
      await knobCtl.knobRotate(id, delta);
    }
  });

  loupedeck.on("touchstart", async ({ changedTouches: [touch] }) => {
    loupedeck.vibrate(0x03);

    // Try to handle with device manager first
    await deviceManager.handleScreenTouch(touch);

    // Also call the old touch handler for compatibility
    await screenPress.touchStart(touch);
  });

  loupedeck.on("touchend", async () => {
    loupedeck.vibrate(0x03);
    await screenPress.touchEnd();
  });

  loupedeck.on("touchmove", async ({ changedTouches: [touch] }) => {
    await screenPress.touchMove(touch);
  });

  // Graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down...');
    await backendServer.stop();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.log('\n🛑 Shutting down...');
    await backendServer.stop();
    process.exit(0);
  });
};

main().catch(async (err) => {
  console.error(`❌ An Error Occured - ${err}`);
  await backendServer.stop();
  process.exit(1);
});
