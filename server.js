'use strict';

try {
  if (typeof process.loadEnvFile === 'function') process.loadEnvFile();
} catch (_) {}

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const db = require('./db');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';

const STATIC_FILES = {
  '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/index.html': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/styles.css': { file: 'styles.css', type: 'text/css; charset=utf-8' },
  '/app.js': { file: 'app.js', type: 'application/javascript; charset=utf-8' }
};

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

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > 5 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (_) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

const CAT_NAMES = {
  world: 'мир', sport: 'спорт', music: 'музыка', tech: 'технологии',
  science: 'наука', culture: 'культура', economy: 'экономика', space: 'космос'
};

const CAT_RULES = [
  ['sport',   /спорт|матч|турнир|олимп|футбол|хоккей|теннис|чемпионат|гол|лига|тренер/i],
  ['music',   /музык|альбом|концерт|песн|певец|певиц|симфон|оркестр|джаз|рэп/i],
  ['space',   /космос|космонавт|лун[аыуе]|марс|спутник|ракет|орбит|астероид|телескоп/i],
  ['science', /наук|учёны|учены|исследов|вакцин|физик|биолог|генетик|нейро|экзопланет/i],
  ['tech',    /технол|нейросет|смартфон|чип|процессор|софт|приложен|кибер|гаджет|браузер|разработ/i],
  ['economy', /эконом|рубл|доллар|бирж|ставк|инфляц|рынок|рынк|банк|акци|инвестиц|экспорт/i],
  ['culture', /культур|театр|кино|фильм|выставк|музе|книг|фестивал|художник|спектакл/i]
];

const classifyCat = (text) => {
  for (const [cat, re] of CAT_RULES) {
    if (re.test(text)) return cat;
  }
  return 'world';
};

const normT = (t) => String(t || '').toLowerCase().replace(/[^a-zа-яё0-9]/gi, '').slice(0, 90);

const trunc = (s, n) => {
  const str = String(s || '').trim();
  return str.length > n ? str.slice(0, n - 1).trimEnd() + '…' : str;
};

function cleanXmlText(raw) {
  return String(raw || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRssItems(xml, feedName) {
  const out = [];
  const itemRe = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = itemRe.exec(xml)) !== null && out.length < 15) {
    const block = m[1];
    const tagVal = (tag) => {
      const r = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i').exec(block);
      return r ? cleanXmlText(r[1]) : '';
    };
    const title = tagVal('title');
    if (title.length < 6) continue;
    out.push({
      title,
      link: tagVal('link'),
      description: trunc(tagVal('description'), 300),
      pubDate: tagVal('pubDate'),
      feedName
    });
  }
  return out;
}

let rssSyncBusy = false;
async function syncRssToDb() {
  if (rssSyncBusy) return 0;
  rssSyncBusy = true;
  try {
    const results = await Promise.allSettled(
      RSS_FEEDS.map(async (feed) => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 6500);
        try {
          const r = await fetch(feed.url, {
            signal: ctrl.signal,
            headers: { 'User-Agent': 'Pulse24-RSS/1.0' }
          });
          if (!r.ok) return [];
          const xml = await r.text();
          return parseRssItems(xml, feed.name);
        } finally {
          clearTimeout(timer);
        }
      })
    );

    const allParsed = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
    if (!allParsed.length) return 0;

    const { items } = await db.getState();
    const seen = new Set(items.map((x) => normT(x.t)));
    const now = Date.now();
    const weekAgo = now - 7 * 864e5;
    const fresh = [];

    for (const r of allParsed) {
      const key = normT(r.title);
      if (!key || seen.has(key)) continue;
      let ts = Date.parse(r.pubDate);
      if (Number.isNaN(ts) || ts > now) ts = now;
      if (ts < weekAgo) continue;
      seen.add(key);

      const cat = classifyCat(r.title + ' ' + r.description);
      const imp = /срочно|молния|urgent/i.test(r.title) ? 'breaking' : 'normal';
      const url = /^https?:\/\//i.test(r.link) ? r.link : '';
      const sText = r.description || r.title;

      fresh.push({
        id: crypto.randomUUID(),
        cat,
        imp,
        t: trunc(r.title, 140),
        s: trunc(sText, 400),
        b: sText + '\n\nЗаголовок получен автоматически из открытого RSS-потока ' + r.feedName + '.',
        src: r.feedName,
        url,
        tags: [CAT_NAMES[cat] || cat, 'rss'],
        createdAt: ts,
        manual: false,
        auto: true,
        demo: false,
        read: false,
        fav: false
      });
    }

    if (fresh.length) {
      fresh.sort((a, b) => b.createdAt - a.createdAt);
      await db.addItemsBatch(fresh);
      process.stdout.write(`[RSS → ${db.isTurso ? 'Turso' : 'SQLite'}] +${fresh.length} новых материалов\n`);
    }
    return fresh.length;
  } catch (_) {
    return 0;
  } finally {
    rssSyncBusy = false;
  }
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

const server = http.createServer(async (req, res) => {
  const parsed = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsed.pathname;

  // Статические файлы
  if (req.method === 'GET' && STATIC_FILES[pathname]) {
    const info = STATIC_FILES[pathname];
    const filePath = path.join(__dirname, info.file);
    fs.readFile(filePath, (err, buf) => {
      if (err) {
        sendJson(res, 404, { error: 'Not found' });
        return;
      }
      res.writeHead(200, {
        'Content-Type': info.type,
        'Content-Length': buf.length
      });
      res.end(buf);
    });
    return;
  }

  // API
  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      const itemsCount = await db.getItemsCount();
      sendJson(res, 200, { ok: true, db: db.isTurso ? 'turso' : 'sqlite-local', itemsCount });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/state') {
      sendJson(res, 200, await db.getState());
      return;
    }

    if (req.method === 'POST' && pathname === '/api/items') {
      const body = await readJsonBody(req);
      const list = Array.isArray(body.items) ? body.items : [body];
      for (const it of list) {
        if (!it || typeof it.t !== 'string' || typeof it.cat !== 'string' || typeof it.s !== 'string') {
          sendJson(res, 400, { error: 'Invalid item payload' });
          return;
        }
        if (!it.id) it.id = crypto.randomUUID();
      }
      await db.addItemsBatch(list);
      sendJson(res, 201, { ok: true, count: list.length });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/items/bulk') {
      const body = await readJsonBody(req);
      const { action, ids } = body;
      if (!['read', 'fav', 'delete'].includes(action) || !Array.isArray(ids)) {
        sendJson(res, 400, { error: 'Invalid bulk request' });
        return;
      }
      const changes = await db.bulkAction(action, ids);
      sendJson(res, 200, { ok: true, changes });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/items/restore') {
      const body = await readJsonBody(req);
      if (!Array.isArray(body.items)) {
        sendJson(res, 400, { error: 'Invalid restore payload' });
        return;
      }
      await db.restoreItems(body.items, body.order);
      sendJson(res, 200, { ok: true });
      return;
    }

    if (pathname.startsWith('/api/items/')) {
      const id = decodeURIComponent(pathname.slice('/api/items/'.length));
      if (!id) {
        sendJson(res, 400, { error: 'Missing item id' });
        return;
      }
      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        const updated = await db.updateItem(id, body);
        if (!updated) {
          sendJson(res, 404, { error: 'Item not found' });
          return;
        }
        sendJson(res, 200, updated);
        return;
      }
      if (req.method === 'DELETE') {
        const ok = await db.deleteItem(id);
        sendJson(res, ok ? 200 : 404, { ok });
        return;
      }
    }

    if (req.method === 'PUT' && pathname === '/api/order') {
      const body = await readJsonBody(req);
      if (!Array.isArray(body.order)) {
        sendJson(res, 400, { error: 'Invalid order array' });
        return;
      }
      await db.updateOrder(body.order);
      sendJson(res, 200, { ok: true });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/reset-demo') {
      const body = await readJsonBody(req);
      if (!Array.isArray(body.items)) {
        sendJson(res, 400, { error: 'Invalid items array' });
        return;
      }
      await db.replaceAllItems(body.items, body.order || body.items.map((x) => x.id));
      sendJson(res, 200, { ok: true, count: body.items.length });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/views') {
      const body = await readJsonBody(req);
      if (!body || !body.id || !body.name) {
        sendJson(res, 400, { error: 'Invalid view payload' });
        return;
      }
      await db.saveView(body, typeof body.idx === 'number' ? body.idx : null);
      sendJson(res, 201, { ok: true });
      return;
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/views/')) {
      const id = decodeURIComponent(pathname.slice('/api/views/'.length));
      const ok = await db.deleteView(id);
      sendJson(res, ok ? 200 : 404, { ok });
      return;
    }

    if (req.method === 'PUT' && pathname === '/api/prefs') {
      const body = await readJsonBody(req);
      await db.savePrefs(body);
      sendJson(res, 200, { ok: true });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/rss') {
      try {
        const result = await fetchRssFromServer();
        res.writeHead(200, {
          'Content-Type': 'application/xml; charset=utf-8',
          'X-Feed-Name': encodeURIComponent(result.name),
          'Cache-Control': 'no-store'
        });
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
});

db.initDb(DEFAULT_VIEWS, DEFAULT_PREFS)
  .then(() => {
    server.listen(PORT, HOST, () => {
      const mode = db.isTurso ? 'Turso' : 'local SQLite';
      process.stdout.write(`ПУЛЬС•24 сервер запущен (${mode}): http://${HOST}:${PORT}\n`);
      syncRssToDb();
      setInterval(syncRssToDb, 60 * 1000);
    });
  })
  .catch((err) => {
    process.stderr.write(`Ошибка инициализации БД: ${err.message}\n`);
    process.exit(1);
  });
