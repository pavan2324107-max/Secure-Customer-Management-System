/**
 * SQLite Connection Helper (BDF Module 2)
 * Uses Node.js built-in `node:sqlite` (DatabaseSync) for zero native build issues on Node 26.
 * Generates a standard SQLite 3 database file compatible with DB Browser for SQLite.
 */
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DB_PATH = path.join(__dirname, 'scms_module2.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');
const SEED_PATH = path.join(__dirname, 'seed.sql');

function openDatabase(dbPath = DB_PATH) {
  const db = new DatabaseSync(dbPath);
  // Enforce foreign key constraints on every connection
  db.exec('PRAGMA foreign_keys = ON;');
  return db;
}

function initializeDatabase(db) {
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  const seedSql = fs.readFileSync(SEED_PATH, 'utf8');
  db.exec(schemaSql);
  db.exec(seedSql);
}

module.exports = {
  DB_PATH,
  openDatabase,
  initializeDatabase,
};
