const path = require('path');
const fs = require('fs');
const yaml = require('js-yaml');
const os = require('os');

// Try to require sqlite3, but don't fail completely if there are warnings
let Database = null;
try {
  const sqlite3 = require('sqlite3').verbose();
  Database = sqlite3.Database;
  console.log('sqlite3 module loaded successfully');
} catch (error) {
  console.error('Critical error: sqlite3 not available:', error.message);
}

class DatabaseService {
  constructor() {
    this.db = null;
    this.dbAvailable = !!Database;
    // Use a writable directory in the user's home directory
    const userDataDir = path.join(os.homedir(), '.loupedeck');
    this.dbPath = path.join(userDataDir, 'loupedeck.db');
  }

  async init() {
    if (!this.dbAvailable) {
      console.error('Database functionality disabled - sqlite3 not available');
      return;
    }

    // Ensure data directory exists
    const dataDir = path.dirname(this.dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    return new Promise((resolve, reject) => {
      this.db = new Database(this.dbPath, (err) => {
        if (err) {
          console.error('Failed to connect to database:', err.message);
          this.dbAvailable = false;
          this.db = null;
          resolve(); // Don't reject, just continue without DB
        } else {
          console.log('Connected to SQLite database');
          this.createTables().then(resolve).catch(resolve); // Continue even if table creation fails
        }
      });
    });
  }

  async createTables() {
    if (!this.db) return;

    const sql = `
      CREATE TABLE IF NOT EXISTS pages (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        data TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS knobs (
        id TEXT PRIMARY KEY,
        label TEXT NOT NULL,
        page_id INTEGER NOT NULL,
        position TEXT NOT NULL,
        actions TEXT NOT NULL,
        FOREIGN KEY (page_id) REFERENCES pages (id)
      );

      CREATE TABLE IF NOT EXISTS buttons (
        id TEXT PRIMARY KEY,
        label TEXT NOT NULL,
        page_id INTEGER NOT NULL,
        position TEXT NOT NULL,
        actions TEXT NOT NULL,
        FOREIGN KEY (page_id) REFERENCES pages (id)
      );

      CREATE TABLE IF NOT EXISTS touch_buttons (
        id TEXT PRIMARY KEY,
        label TEXT NOT NULL,
        page_id INTEGER NOT NULL,
        position TEXT NOT NULL,
        actions TEXT NOT NULL,
        FOREIGN KEY (page_id) REFERENCES pages (id)
      );
    `;

    return new Promise((resolve, reject) => {
      this.db.exec(sql, (err) => {
        if (err) {
          console.error('Error creating tables:', err.message);
          reject(err);
        } else {
          console.log('Database tables created successfully');
          resolve();
        }
      });
    });
  }

  async migrateFromYaml() {
    console.log('Migrating from YAML files...');
    const pagesDir = path.join(__dirname, '..', 'pages');

    if (!fs.existsSync(pagesDir)) {
      console.log('No pages directory found, creating default pages...');
      await this.createDefaultPages();
      return;
    }

    const yamlFiles = fs.readdirSync(pagesDir).filter(file => file.endsWith('.yaml'));

    for (const file of yamlFiles) {
      const pageId = parseInt(path.basename(file, '.yaml'));
      const filePath = path.join(pagesDir, file);

      try {
        const content = fs.readFileSync(filePath, 'utf8');
        const data = yaml.load(content);

        await this.createPage(pageId, `Page ${pageId}`);

        if (data.KNOBS) {
          for (const knob of data.KNOBS) {
            await this.createKnob(pageId, knob);
          }
        }

        if (data.SCREEN) {
          for (const element of data.SCREEN) {
            await this.createElement(pageId, element);
          }
        }

        console.log(`Migrated page ${pageId}`);
      } catch (err) {
        console.error(`Error migrating ${file}:`, err);
      }
    }
  }

  async createDefaultPages() {
    // Create a few default pages
    for (let i = 0; i <= 10; i++) {
      await this.createPage(i, `Page ${i}`);
    }
  }

  run(sql, params = []) {
    if (!this.db) {
      console.warn('Database connection not available, skipping query:', sql);
      return Promise.resolve({ changes: 0, lastInsertRowid: null });
    }
    
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          console.error('Database query error:', err.message);
          resolve({ changes: 0, lastInsertRowid: null });
        } else {
          resolve({ changes: this.changes, lastInsertRowid: this.lastID });
        }
      });
    });
  }

  get(sql, params = []) {
    if (!this.db) {
      console.warn('Database connection not available, skipping query:', sql);
      return Promise.resolve(null);
    }
    
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          console.error('Database query error:', err.message);
          resolve(null);
        } else {
          resolve(row);
        }
      });
    });
  }

  all(sql, params = []) {
    if (!this.db) {
      console.warn('Database connection not available, skipping query:', sql);
      return Promise.resolve([]);
    }
    
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          console.error('Database query error:', err.message);
          resolve([]);
        } else {
          resolve(rows || []);
        }
      });
    });
  }

  // Page operations
  async createPage(id, name) {
    return this.run(
      'INSERT OR REPLACE INTO pages (id, name) VALUES (?, ?)',
      [id, name]
    );
  }

  async getPage(id) {
    const page = await this.get('SELECT * FROM pages WHERE id = ?', [id]);
    if (!page) return null;

    const knobs = await this.all('SELECT * FROM knobs WHERE page_id = ?', [id]);
    const screenElements = await this.all('SELECT * FROM screen_elements WHERE page_id = ?', [id]);

    return {
      ...page,
      knobs,
      screenElements
    };
  }

  async getAllPages() {
    return this.all('SELECT * FROM pages ORDER BY id');
  }

  async deletePage(id) {
    return this.run('DELETE FROM pages WHERE id = ?', [id]);
  }

  // Knob operations
  async createKnob(pageId, knobData) {
    return this.run(`
      INSERT INTO knobs (
        page_id, knob_id, text,
        action_asc_type, action_asc_payload,
        action_desc_type, action_desc_payload,
        action_press_type, action_press_payload
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      pageId,
      knobData.id,
      knobData.text,
      knobData.actionASC?.type,
      knobData.actionASC?.payload,
      knobData.actionDESC?.type,
      knobData.actionDESC?.payload,
      knobData.actionPRESS?.type,
      knobData.actionPRESS?.payload
    ]);
  }

  async updateKnob(id, knobData) {
    return this.run(`
      UPDATE knobs SET
        text = ?, action_asc_type = ?, action_asc_payload = ?,
        action_desc_type = ?, action_desc_payload = ?,
        action_press_type = ?, action_press_payload = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [
      knobData.text,
      knobData.actionASC?.type,
      knobData.actionASC?.payload,
      knobData.actionDESC?.type,
      knobData.actionDESC?.payload,
      knobData.actionPRESS?.type,
      knobData.actionPRESS?.payload,
      id
    ]);
  }

  async deleteKnob(id) {
    return this.run('DELETE FROM knobs WHERE id = ?', [id]);
  }

  // Screen element operations
  async createElement(pageId, elementData) {
    return this.run(`
      INSERT INTO screen_elements (
        page_id, element_id, type, colour, image, touched, text,
        action_type, action_payload
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      pageId,
      elementData.id,
      elementData.type,
      elementData.colour,
      elementData.image,
      elementData.touched,
      elementData.text,
      elementData.action?.type,
      elementData.action?.payload
    ]);
  }

  async updateElement(id, elementData) {
    return this.run(`
      UPDATE screen_elements SET
        type = ?, colour = ?, image = ?, touched = ?, text = ?,
        action_type = ?, action_payload = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [
      elementData.type,
      elementData.colour,
      elementData.image,
      elementData.touched,
      elementData.text,
      elementData.action?.type,
      elementData.action?.payload,
      id
    ]);
  }

  async deleteElement(id) {
    return this.run('DELETE FROM screen_elements WHERE id = ?', [id]);
  }

  // Get page data in the format expected by the device
  async getPageData(pageId) {
    const knobs = await this.all('SELECT * FROM knobs WHERE page_id = ?', [pageId]);
    const screenElements = await this.all('SELECT * FROM screen_elements WHERE page_id = ?', [pageId]);

    return {
      KNOBS: knobs.map(knob => ({
        id: knob.knob_id,
        text: knob.text,
        actionASC: knob.action_asc_type ? {
          type: knob.action_asc_type,
          payload: knob.action_asc_payload
        } : null,
        actionDESC: knob.action_desc_type ? {
          type: knob.action_desc_type,
          payload: knob.action_desc_payload
        } : null,
        actionPRESS: knob.action_press_type ? {
          type: knob.action_press_type,
          payload: knob.action_press_payload
        } : null
      })),
      SCREEN: screenElements.map(element => ({
        id: element.element_id,
        type: element.type,
        colour: element.colour,
        image: element.image,
        touched: element.touched,
        text: element.text,
        action: element.action_type ? {
          type: element.action_type,
          payload: element.action_payload
        } : null
      }))
    };
  }

  async close() {
    if (this.db) {
      this.db.close();
      console.log('Database connection closed');
    }
  }
}

module.exports = DatabaseService;
