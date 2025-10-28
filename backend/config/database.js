import initSqlJs from 'sql.js';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = process.env.DATABASE_PATH || join(__dirname, '../database.db');

let SQL;
let db;

async function initDatabase() {
  SQL = await initSqlJs();
  
  // Load existing database or create new
  if (existsSync(dbPath)) {
    const buffer = readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Initialize tables
  db.run(`
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      userId TEXT DEFAULT 'demo-user',
      inputMode TEXT NOT NULL,
      text TEXT NOT NULL,
      voiceId TEXT NOT NULL,
      lengthSec INTEGER NOT NULL,
      imageSource TEXT NOT NULL,
      scriptStyle TEXT NOT NULL,
      captions INTEGER NOT NULL,
      captionStyle TEXT DEFAULT 'tiktok',
      watermark INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',
      progress INTEGER DEFAULT 0,
      currentStep TEXT,
      outputUrl TEXT,
      thumbnailUrl TEXT,
      durationSec INTEGER,
      title TEXT,
      hashtags TEXT,
      finalScript TEXT,
      errorCode TEXT,
      errorMessage TEXT,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL
    );
  `);
  
  // Add captionStyle column if it doesn't exist (migration)
  try {
    db.run(`ALTER TABLE jobs ADD COLUMN captionStyle TEXT DEFAULT 'tiktok'`);
  } catch (e) {
    // Column already exists, ignore
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      jobId TEXT NOT NULL,
      sceneIndex INTEGER NOT NULL,
      type TEXT NOT NULL,
      provider TEXT NOT NULL,
      sourceUrl TEXT NOT NULL,
      licenseMeta TEXT,
      selectedRank INTEGER,
      fallbackUsed INTEGER DEFAULT 0
    );
  `);

  saveDatabase();
}

function saveDatabase() {
  if (db) {
    const data = db.export();
    writeFileSync(dbPath, data);
  }
}

// Helper functions to match better-sqlite3 API
const dbWrapper = {
  prepare: (sql) => {
    return {
      run: (...params) => {
        try {
          db.run(sql, params);
          saveDatabase();
        } catch (error) {
          console.error('Database run error:', error);
          throw error;
        }
      },
      get: (...params) => {
        try {
          const stmt = db.prepare(sql);
          stmt.bind(params);
          
          if (stmt.step()) {
            const columns = stmt.getColumnNames();
            const values = stmt.get();
            const obj = {};
            columns.forEach((col, i) => {
              obj[col] = values[i];
            });
            stmt.free();
            return obj;
          }
          stmt.free();
          return null;
        } catch (error) {
          console.error('Database get error:', error);
          return null;
        }
      },
      all: (...params) => {
        try {
          const stmt = db.prepare(sql);
          stmt.bind(params);
          
          const results = [];
          const columns = stmt.getColumnNames();
          
          while (stmt.step()) {
            const values = stmt.get();
            const obj = {};
            columns.forEach((col, i) => {
              obj[col] = values[i];
            });
            results.push(obj);
          }
          stmt.free();
          return results;
        } catch (error) {
          console.error('Database all error:', error);
          return [];
        }
      },
    };
  },
  exec: (sql) => {
    try {
      db.run(sql);
      saveDatabase();
    } catch (error) {
      console.error('Database exec error:', error);
      throw error;
    }
  },
};

await initDatabase();

export default dbWrapper;
