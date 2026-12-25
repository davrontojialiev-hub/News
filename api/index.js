'use strict';

const crypto = require('node:crypto');
const db = require('../db');

const RSS_FEEDS = [
  { name: 'Lenta.ru', url: 'https://lenta.ru/rss/news' },
  { name: 'BBC Russian', url: 'https://feeds.bbci.co.uk/russian/rss.xml' }
];

const DEFAULT_F = { cat: 'all', q: '', time: 'all', imp: 'all', unread: false, fav: false, sort: 'new' };
const DEFAULT_VIEWS = [
  { id: 'v-urgent', name: 'Срочные • сутки', f: { ...DEFAULT_F, time: '24h', imp: 'breaking' } },
  { id: 'v-fav',    name: 'Избранное',       f: { ...DEFAULT_F, fav: true } },
  { id: 'v-unread', name: 'Непрочитанное',   f: { ...DEFAULT_F, unread: true } }
];
const DEFAULT_PREFS = { sound: true, auto: true, interval: 60, density: 'cozy' };

let initPromise = null;
function ensureReady() {
  if (!initPromise) {
    initPromise = db.initDb(DEFAULT_VIEWS, DEFAULT_PREFS).catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function fetchRssFromServer() {
  const attempts = RSS_FEEDS.map(async (feed) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6500);
    try {
      const r = await fetch(feed.url, {
        signal: ctrl.signal,
        headers: { 'User-Agent': 'Pulse24-RSS/1.0' }
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const xml = await r.text();
      if (!xml.includes('<item')) throw new Error('Empty RSS');
      return { name: feed.name, xml };
    } finally {
      clearTimeout(timer);
    }
  });
  return Promise.any(attempts);
}

module.exports = async (req, res) => {
  try {
    await ensureReady();
    const parsed = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsed.pathname;

    if (req.method === 'GET' && pathname === '/api/health') {
      const itemsCount = await db.getItemsCount();
      return sendJson(res, 200, { ok: true, db: db.isTurso ? 'turso' : 'sqlite-local', itemsCount });
    }

    if (req.method === 'GET' && pathname === '/api/state') {
      return sendJson(res, 200, await db.getState());
    }

    if (req.method === 'POST' && pathname === '/api/items') {
      const body = await readBody(req);
      const list = Array.isArray(body.items) ? body.items : [body];
      for (const it of list) {
        if (!it || typeof it.t !== 'string' || typeof it.cat !== 'string' || typeof it.s !== 'string') {
          return sendJson(res, 400, { error: 'Invalid item payload' });
        }
        if (!it.id) it.id = crypto.randomUUID();
      }
      await db.addItemsBatch(list);
      return sendJson(res, 201, { ok: true, count: list.length });
    }

    if (req.method === 'POST' && pathname === '/api/items/bulk') {
      const body = await readBody(req);
      const { action, ids } = body;
      if (!['read', 'fav', 'delete'].includes(action) || !Array.isArray(ids)) {
        return sendJson(res, 400, { error: 'Invalid bulk request' });
      }
      const changes = await db.bulkAction(action, ids);
      return sendJson(res, 200, { ok: true, changes });
    }

    if (req.method === 'POST' && pathname === '/api/items/restore') {
      const body = await readBody(req);
      if (!Array.isArray(body.items)) {
        return sendJson(res, 400, { error: 'Invalid restore payload' });
      }
      await db.restoreItems(body.items, body.order);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname.startsWith('/api/items/')) {
      const id = decodeURIComponent(pathname.slice('/api/items/'.length));
      if (!id) return sendJson(res, 400, { error: 'Missing item id' });
      if (req.method === 'PUT') {
        const body = await readBody(req);
        const updated = await db.updateItem(id, body);
        if (!updated) return sendJson(res, 404, { error: 'Item not found' });
        return sendJson(res, 200, updated);
      }
      if (req.method === 'DELETE') {
        const ok = await db.deleteItem(id);
        return sendJson(res, ok ? 200 : 404, { ok });
      }
    }

    if (req.method === 'PUT' && pathname === '/api/order') {
      const body = await readBody(req);
      if (!Array.isArray(body.order)) return sendJson(res, 400, { error: 'Invalid order array' });
      await db.updateOrder(body.order);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/reset-demo') {
      const body = await readBody(req);
      if (!Array.isArray(body.items)) return sendJson(res, 400, { error: 'Invalid items array' });
      await db.replaceAllItems(body.items, body.order || body.items.map((x) => x.id));
      return sendJson(res, 200, { ok: true, count: body.items.length });
    }

    if (req.method === 'POST' && pathname === '/api/views') {
      const body = await readBody(req);
      if (!body || !body.id || !body.name) return sendJson(res, 400, { error: 'Invalid view payload' });
      await db.saveView(body, typeof body.idx === 'number' ? body.idx : null);
      return sendJson(res, 201, { ok: true });
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/views/')) {
      const id = decodeURIComponent(pathname.slice('/api/views/'.length));
      const ok = await db.deleteView(id);
      return sendJson(res, ok ? 200 : 404, { ok });
    }

    if (req.method === 'PUT' && pathname === '/api/prefs') {
      const body = await readBody(req);
      await db.savePrefs(body);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'GET' && pathname === '/api/rss') {
      try {
        const result = await fetchRssFromServer();
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('X-Feed-Name', encodeURIComponent(result.name));
        res.setHeader('Cache-Control', 'no-store');
        res.end(result.xml);
      } catch (_) {
        sendJson(res, 502, { error: 'RSS feeds unavailable' });
      }
      return;
    }

    sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    sendJson(res, 500, { error: err.message || 'Internal error' });
  }
};
