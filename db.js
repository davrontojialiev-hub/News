'use strict';

const path = require('node:path');
const { createClient } = require('@libsql/client');

const MAX_ITEMS = 500;
const LOCAL_DB_URL = 'file:' + path.join(__dirname, 'pulse24.db');
const isTurso = Boolean(process.env.TURSO_DATABASE_URL);

const client = createClient({
  url: process.env.TURSO_DATABASE_URL || LOCAL_DB_URL,
  authToken: process.env.TURSO_AUTH_TOKEN || undefined
});

function rowToItem(row) {
  let tags = [];
  try {
    tags = JSON.parse(row.tags);
  } catch (_) {
    tags = [];
  }
  return {
    id: row.id,
    cat: row.cat,
    imp: row.imp,
    t: row.t,
    s: row.s,
    b: row.b,
    src: row.src,
    url: row.url,
    tags: Array.isArray(tags) ? tags : [],
    createdAt: Number(row.created_at),
    manual: Boolean(row.manual),
    auto: Boolean(row.auto),
    demo: Boolean(row.demo),
    read: Boolean(row.read),
    fav: Boolean(row.fav)
  };
}

function itemInsertStmt(it, sortOrder) {
  return {
    sql: `INSERT OR REPLACE INTO items
      (id, cat, imp, t, s, b, src, url, tags, created_at, manual, auto, demo, read, fav, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      String(it.id),
      String(it.cat),
      String(it.imp || 'normal'),
      String(it.t),
      String(it.s),
      String(it.b || ''),
      String(it.src || 'Моя заметка'),
      String(it.url || ''),
      JSON.stringify(Array.isArray(it.tags) ? it.tags : []),
      Number(it.createdAt) || Date.now(),
      it.manual ? 1 : 0,
      it.auto ? 1 : 0,
      it.demo ? 1 : 0,
      it.read ? 1 : 0,
      it.fav ? 1 : 0,
      sortOrder
    ]
  };
}

async function initDb(defaultViews, defaultPrefs) {
  await client.batch([
    `CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      cat TEXT NOT NULL,
      imp TEXT NOT NULL DEFAULT 'normal',
      t TEXT NOT NULL,
      s TEXT NOT NULL,
      b TEXT NOT NULL DEFAULT '',
      src TEXT NOT NULL,
      url TEXT NOT NULL DEFAULT '',
      tags TEXT NOT NULL DEFAULT '[]',
      created_at INTEGER NOT NULL,
      manual INTEGER NOT NULL DEFAULT 0,
      auto INTEGER NOT NULL DEFAULT 0,
      demo INTEGER NOT NULL DEFAULT 0,
      read INTEGER NOT NULL DEFAULT 0,
      fav INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    )`,
    'CREATE INDEX IF NOT EXISTS idx_items_created ON items(created_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_items_order ON items(sort_order ASC)',
    `CREATE TABLE IF NOT EXISTS views (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      filters TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS prefs (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )`
  ], 'write');

  const viewCntRes = await client.execute('SELECT COUNT(*) AS cnt FROM views');
  if (Number(viewCntRes.rows[0].cnt) === 0 && Array.isArray(defaultViews)) {
    const stmts = defaultViews.map((v, i) => ({
      sql: 'INSERT OR REPLACE INTO views (id, name, filters, sort_order) VALUES (?, ?, ?, ?)',
      args: [String(v.id), String(v.name), JSON.stringify(v.f || {}), i]
    }));
    if (stmts.length) await client.batch(stmts, 'write');
  }

  const prefRes = await client.execute("SELECT value FROM prefs WHERE key = 'main'");
  if (!prefRes.rows.length && defaultPrefs) {
    await savePrefs(defaultPrefs);
  }
}

async function getItemsCount() {
  const res = await client.execute('SELECT COUNT(*) AS cnt FROM items');
  return Number(res.rows[0].cnt);
}

async function getState() {
  const [itemsRes, viewsRes, prefRes] = await Promise.all([
    client.execute('SELECT * FROM items ORDER BY sort_order ASC, created_at DESC'),
    client.execute('SELECT * FROM views ORDER BY sort_order ASC'),
    client.execute("SELECT value FROM prefs WHERE key = 'main'")
  ]);

  const items = itemsRes.rows.map(rowToItem);
  const order = items.map((x) => x.id);
  const views = viewsRes.rows.map((v) => ({
    id: v.id,
    name: v.name,
    f: JSON.parse(v.filters)
  }));
  const prefs = prefRes.rows.length
    ? JSON.parse(prefRes.rows[0].value)
    : { sound: true, auto: true, interval: 60, density: 'cozy' };

  return { items, order, views, prefs };
}

async function enforceLimit() {
  const cnt = await getItemsCount();
  if (cnt <= MAX_ITEMS) return;
  const excess = cnt - MAX_ITEMS;
  await client.execute({
    sql: `DELETE FROM items WHERE id IN (
      SELECT id FROM items WHERE manual = 0 AND fav = 0 ORDER BY created_at ASC LIMIT ?
    )`,
    args: [excess]
  });
}

async function addItemsBatch(items) {
  if (!Array.isArray(items) || !items.length) return [];
  const minRes = await client.execute('SELECT COALESCE(MIN(sort_order), 0) AS m FROM items');
  let nextOrder = Number(minRes.rows[0].m) - items.length;
  const stmts = items.map((it) => itemInsertStmt(it, nextOrder++));
  await client.batch(stmts, 'write');
  await enforceLimit();
  return items;
}

async function updateItem(id, patch) {
  const res = await client.execute({
    sql: 'SELECT * FROM items WHERE id = ?',
    args: [id]
  });
  if (!res.rows.length) return null;
  const item = { ...rowToItem(res.rows[0]), ...patch, id };
  await client.execute({
    sql: `UPDATE items SET
      cat = ?, imp = ?, t = ?, s = ?, b = ?, src = ?, url = ?, tags = ?, read = ?, fav = ?
      WHERE id = ?`,
    args: [
      String(item.cat),
      String(item.imp),
      String(item.t),
      String(item.s),
      String(item.b || ''),
      String(item.src || 'Моя заметка'),
      String(item.url || ''),
      JSON.stringify(Array.isArray(item.tags) ? item.tags : []),
      item.read ? 1 : 0,
      item.fav ? 1 : 0,
      id
    ]
  });
  return item;
}

async function deleteItem(id) {
  const res = await client.execute({
    sql: 'DELETE FROM items WHERE id = ?',
    args: [id]
  });
  return res.rowsAffected > 0;
}

async function bulkAction(action, ids) {
  if (!Array.isArray(ids) || !ids.length) return 0;
  const placeholders = ids.map(() => '?').join(',');
  if (action === 'read') {
    const res = await client.execute({
      sql: `UPDATE items SET read = 1 WHERE id IN (${placeholders})`,
      args: ids
    });
    return res.rowsAffected;
  }
  if (action === 'fav') {
    const res = await client.execute({
      sql: `UPDATE items SET fav = 1 WHERE id IN (${placeholders})`,
      args: ids
    });
    return res.rowsAffected;
  }
  if (action === 'delete') {
    const res = await client.execute({
      sql: `DELETE FROM items WHERE id IN (${placeholders})`,
      args: ids
    });
    return res.rowsAffected;
  }
  return 0;
}

async function updateOrder(orderIds) {
  if (!Array.isArray(orderIds) || !orderIds.length) return;
  const stmts = orderIds.map((id, idx) => ({
    sql: 'UPDATE items SET sort_order = ? WHERE id = ?',
    args: [idx, String(id)]
  }));
  await client.batch(stmts, 'write');
}

async function replaceAllItems(items, orderIds) {
  const orderMap = new Map();
  if (Array.isArray(orderIds)) {
    orderIds.forEach((id, idx) => orderMap.set(id, idx));
  }
  const stmts = [
    'DELETE FROM items',
    ...items.map((it, idx) => itemInsertStmt(it, orderMap.has(it.id) ? orderMap.get(it.id) : idx))
  ];
  await client.batch(stmts, 'write');
}

async function restoreItems(items, orderIds) {
  if (!Array.isArray(items) || !items.length) return;
  const stmts = items.map((it) => itemInsertStmt(it, 0));
  if (Array.isArray(orderIds)) {
    orderIds.forEach((id, idx) => {
      stmts.push({
        sql: 'UPDATE items SET sort_order = ? WHERE id = ?',
        args: [idx, String(id)]
      });
    });
  }
  await client.batch(stmts, 'write');
}

async function saveView(view, idx = null) {
  let ord = idx;
  if (ord === null) {
    const maxRes = await client.execute('SELECT COALESCE(MAX(sort_order), -1) AS m FROM views');
    ord = Number(maxRes.rows[0].m) + 1;
  }
  await client.execute({
    sql: 'INSERT OR REPLACE INTO views (id, name, filters, sort_order) VALUES (?, ?, ?, ?)',
    args: [String(view.id), String(view.name), JSON.stringify(view.f || {}), ord]
  });
  return view;
}

async function deleteView(id) {
  const res = await client.execute({
    sql: 'DELETE FROM views WHERE id = ?',
    args: [id]
  });
  return res.rowsAffected > 0;
}

async function savePrefs(prefs) {
  await client.execute({
    sql: "INSERT OR REPLACE INTO prefs (key, value) VALUES ('main', ?)",
    args: [JSON.stringify(prefs)]
  });
  return prefs;
}

module.exports = {
  isTurso,
  initDb,
  getItemsCount,
  getState,
  addItemsBatch,
  updateItem,
  deleteItem,
  bulkAction,
  updateOrder,
  replaceAllItems,
  restoreItems,
  saveView,
  deleteView,
  savePrefs
};
