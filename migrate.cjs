#!/usr/bin/env node

const DatabaseService = require('./backend/database.cjs');
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

async function migrate() {
  console.log('🚀 Starting YAML to SQLite migration...');

  const db = new DatabaseService();
  await db.init();

  const pagesDir = path.join(__dirname, 'pages');

  if (!fs.existsSync(pagesDir)) {
    console.log('❌ No pages directory found');
    process.exit(1);
  }

  const yamlFiles = fs.readdirSync(pagesDir).filter(file => file.endsWith('.yaml'));

  if (yamlFiles.length === 0) {
    console.log('❌ No YAML files found in pages directory');
    process.exit(1);
  }

  console.log(`📁 Found ${yamlFiles.length} YAML files to migrate`);

  // Clear existing data
  await db.run('DELETE FROM screen_elements');
  await db.run('DELETE FROM knobs');
  await db.run('DELETE FROM pages');

  for (const file of yamlFiles) {
    const pageId = parseInt(path.basename(file, '.yaml'));
    const filePath = path.join(pagesDir, file);

    try {
      console.log(`📄 Migrating ${file}...`);

      const content = fs.readFileSync(filePath, 'utf8');
      const data = yaml.load(content);

      // Create page
      await db.createPage(pageId, `Page ${pageId}`);
      console.log(`  ✅ Created page ${pageId}`);

      // Migrate knobs
      if (data.KNOBS && Array.isArray(data.KNOBS)) {
        for (const knob of data.KNOBS) {
          await db.createKnob(pageId, knob);
          console.log(`    🎛️ Added knob ${knob.id}`);
        }
      }

      // Migrate screen elements
      if (data.SCREEN && Array.isArray(data.SCREEN)) {
        for (const element of data.SCREEN) {
          await db.createElement(pageId, element);
          console.log(`    🖱️ Added element ${element.id}`);
        }
      }

    } catch (err) {
      console.error(`❌ Error migrating ${file}:`, err.message);
    }
  }

  // Create backup directory
  const backupDir = path.join(__dirname, 'pages_backup');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir);
  }

  // Backup original YAML files
  console.log('💾 Backing up original YAML files...');
  for (const file of yamlFiles) {
    const srcPath = path.join(pagesDir, file);
    const destPath = path.join(backupDir, file);
    fs.copyFileSync(srcPath, destPath);
    console.log(`  📋 Backed up ${file}`);
  }

  await db.close();
  console.log('✅ Migration completed successfully!');
  console.log('📁 Original YAML files backed up to pages_backup/');
  console.log('🚀 You can now run: npm run backend');
}

migrate().catch(error => {
  console.error('❌ Migration failed:', error);
  process.exit(1);
});
