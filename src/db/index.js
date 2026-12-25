const fs = require('fs');
const path = require('path');
const { SQLITE_SCHEMA, POSTGRES_SCHEMA } = require('./schema');

const isPostgres = Boolean(process.env.DATABASE_URL);
let sqliteDb = null;
let pgPool = null;
let initPromise = null;

function convertPlaceholders(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

function getSqlite() {
  if (sqliteDb) return sqliteDb;
  const { DatabaseSync } = require('node:sqlite');
  const dbPath = process.env.SQLITE_PATH
    ? path.resolve(process.cwd(), process.env.SQLITE_PATH)
    : path.resolve(process.cwd(), 'data', 'aself_craft.sqlite');

  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  sqliteDb = new DatabaseSync(dbPath);
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  return sqliteDb;
}

function getPgPool() {
  if (pgPool) return pgPool;
  const { Pool } = require('pg');
  pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes('localhost')
      ? false
      : { rejectUnauthorized: false }
  });
  return pgPool;
}

async function rawAll(sql, params = []) {
  if (isPostgres) {
    const pool = getPgPool();
    const res = await pool.query(convertPlaceholders(sql), params);
    return res.rows;
  }
  const db = getSqlite();
  const stmt = db.prepare(sql);
  return stmt.all(...params);
}

async function rawGet(sql, params = []) {
  if (isPostgres) {
    const pool = getPgPool();
    const res = await pool.query(convertPlaceholders(sql), params);
    return res.rows[0] || null;
  }
  const db = getSqlite();
  const stmt = db.prepare(sql);
  return stmt.get(...params) || null;
}

async function rawRun(sql, params = []) {
  if (isPostgres) {
    const pool = getPgPool();
    let pgSql = convertPlaceholders(sql).trim();
    const isInsert = /^INSERT\s+INTO/i.test(pgSql);
    if (isInsert && !/RETURNING\s+/i.test(pgSql)) {
      pgSql += ' RETURNING id';
    }
    const res = await pool.query(pgSql, params);
    return {
      lastInsertRowid: res.rows[0]?.id ?? null,
      changes: res.rowCount ?? 0
    };
  }
  const db = getSqlite();
  const stmt = db.prepare(sql);
  const info = stmt.run(...params);
  return {
    lastInsertRowid: Number(info.lastInsertRowid),
    changes: Number(info.changes)
  };
}

async function initDb() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    if (isPostgres) {
      const pool = getPgPool();
      await pool.query(POSTGRES_SCHEMA);
    } else {
      const db = getSqlite();
      db.exec(SQLITE_SCHEMA);
    }
    const { seedDatabase } = require('./seed');
    await seedDatabase({ all: rawAll, get: rawGet, run: rawRun });
  })();
  return initPromise;
}

async function all(sql, params = []) {
  await initDb();
  return rawAll(sql, params);
}

async function get(sql, params = []) {
  await initDb();
  return rawGet(sql, params);
}

async function run(sql, params = []) {
  await initDb();
  return rawRun(sql, params);
}

module.exports = {
  isPostgres,
  initDb,
  all,
  get,
  run
};
