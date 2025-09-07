// In this program I need to find and list all the Serial Devices connected to the PC
const { SerialPort } = require('serialport')

async function listSerialDevices() {
  try {
    const devices = await SerialPort.list();
    console.log("Connected Serial Devices:");
    devices.forEach(device => {
      const { manufacturer, path, vendorId, productId, serialNumber } = device
      console.log(`- ${device.path} (${manufacturer || 'Unknown Manufacturer'} - Vendor ID: ${vendorId || 'Unknown'}, Product ID: ${productId || 'Unknown'}, Serial Number: ${serialNumber || 'N/A'})`);
    });
  } catch (error) {
    console.error("Error listing serial devices:", error);
  }
}

listSerialDevices();