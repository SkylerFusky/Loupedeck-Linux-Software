#!/usr/bin/env node

// Simple script to create a basic icon using Canvas
const fs = require('fs');
const path = require('path');

try {
  const { createCanvas } = require('canvas');

  // Create a 256x256 icon
  const canvas = createCanvas(256, 256);
  const ctx = canvas.getContext('2d');

  // Background gradient
  const gradient = ctx.createLinearGradient(0, 0, 256, 256);
  gradient.addColorStop(0, '#667eea');
  gradient.addColorStop(1, '#764ba2');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);

  // Add rounded corners
  ctx.globalCompositeOperation = 'destination-in';
  ctx.beginPath();
  ctx.roundRect(0, 0, 256, 256, 32);
  ctx.fill();

  ctx.globalCompositeOperation = 'source-over';

  // Add icon elements (simple representation of a control panel)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';

  // Draw knobs (circles)
  for (let i = 0; i < 6; i++) {
    const x = 64 + (i % 3) * 64;
    const y = 80 + Math.floor(i / 3) * 64;

    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();

    // Knob indicator
    ctx.fillStyle = '#667eea';
    ctx.fillRect(x - 2, y - 12, 4, 8);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  }

  // Draw screen representation (rectangle)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.fillRect(64, 180, 128, 48);

  // Add grid lines to represent buttons
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(64 + i * 32, 180);
    ctx.lineTo(64 + i * 32, 228);
    ctx.stroke();
  }

  // Save as PNG
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(path.join(__dirname, 'icon.png'), buffer);

  console.log('✅ Icon generated successfully!');
  console.log('📁 Location: electron/icon.png');
  console.log('ℹ️  For Windows builds, convert to ICO format using online tools or ImageMagick');

} catch (error) {
  console.log('⚠️  Canvas not available for icon generation');
  console.log('📋 Please manually create icon files:');
  console.log('   - icon.png (256x256) for Linux');
  console.log('   - icon.ico (multiple sizes) for Windows');
  console.log('');
  console.log('💡 You can use online converters or tools like ImageMagick');
}
