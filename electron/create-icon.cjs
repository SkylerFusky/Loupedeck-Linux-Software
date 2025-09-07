// Simple script to create a basic icon for the Electron app
const fs = require('fs');
const path = require('path');

// Create a simple SVG icon and convert it to PNG using a basic approach
const svgIcon = `<svg width="256" height="256" xmlns="http://www.w3.org/2000/svg">
  <rect width="256" height="256" fill="#2D2D2D" rx="32"/>
  <rect x="32" y="32" width="192" height="192" fill="#4A9EFF" rx="24"/>
  <rect x="64" y="64" width="128" height="128" fill="#FFFFFF" rx="16"/>
  <circle cx="128" cy="128" r="32" fill="#2D2D2D"/>
  <circle cx="128" cy="128" r="16" fill="#4A9EFF"/>
</svg>`;

// For now, we'll use the avatar image from assets as a fallback
const avatarPath = path.join(__dirname, '..', 'assets', 'avatar_2.png');
const iconPath = path.join(__dirname, 'icon.png');

if (fs.existsSync(avatarPath)) {
  // Copy the avatar as icon
  fs.copyFileSync(avatarPath, iconPath);
  console.log('✅ Created icon.png from avatar_2.png');
} else {
  console.log('❌ Avatar image not found, create a 256x256 PNG icon manually');
}
