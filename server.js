// Server SELAGI: menyajikan aplikasi (folder dist) + API data bersama real-time.
// Tanpa dependensi tambahan. Jalankan: npm run build && npm start
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buatSeed, KOLEKSI, SEED_VERSI } from './src/seed.js';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(DIR, 'dist');
const FILE_DATA = process.env.DATA_FILE || path.join(DIR, 'data.json');
const PORT = Number(process.env.PORT) || 3000;

function seedBaru() {
  const s = buatSeed(Date.now()); const out = {};
  for (const c of KOLEKSI) { out[c] = {}; for (const d of s[c] || []) out[c][d.id] = d; }
  return out;
}
let data;
try { data = JSON.parse(fs.readFileSync(FILE_DATA, 'utf8')); if (!data.toko || !Object.keys(data.toko).length || data.meta?.seed?.versi !== SEED_VERSI) throw 0; }
catch { data = seedBaru(); }
for (const c of KOLEKSI) data[c] = data[c] || {};

let tSimpan = null;
const simpanFile = () => { clearTimeout(tSimpan); tSimpan = setTimeout(() => fs.writeFile(FILE_DATA, JSON.stringify(data), () => {}), 400); };
simpanFile();

const klienSSE = new Set();
function siarkan(pesan) {
  const s = 'data: ' + JSON.stringify(pesan) + '\n\n';
  for (const res of klienSSE) { try { res.write(s); } catch {} }
}
setInterval(() => { for (const res of klienSSE) { try { res.write(': ping\n\n'); } catch {} } }, 25000);

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,PUT,POST,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,X-Klien' };
const json = (res, kode, obj) => { res.writeHead(kode, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS }); res.end(JSON.stringify(obj)); };
const bacaBody = (req) => new Promise((ok, gagal) => {
  let n = 0; const parts = [];
  req.on('data', (c) => { n += c.length; if (n > 2e6) { gagal(new Error('terlalu besar')); req.destroy(); } else parts.push(c); });
  req.on('end', () => { try { ok(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')); } catch (e) { gagal(e); } });
});

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2' };
function sajikanStatis(req, res) {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = path.normalize(path.join(DIST, p));
  if (!f.startsWith(DIST)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Folder dist belum ada. Jalankan "npm run build" dulu, lalu "npm start".'); }
  const ext = path.extname(f);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': f.includes(path.sep + 'assets' + path.sep) ? 'public, max-age=31536000, immutable' : 'no-cache' });
  fs.createReadStream(f).pipe(res);
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const klien = req.headers['x-klien'] || '';
  if (!url.pathname.startsWith('/api/')) return sajikanStatis(req, res);
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end(); }
  try {
    if (url.pathname === '/api/data' && req.method === 'GET') return json(res, 200, { data });
    if (url.pathname === '/api/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no', ...CORS });
      res.write('retry: 2000\n\n'); klienSSE.add(res);
      req.on('close', () => klienSSE.delete(res));
      return;
    }
    if (url.pathname === '/api/reset' && req.method === 'POST') {
      data = seedBaru(); simpanFile(); siarkan({ t: 'reset', data, klien });
      return json(res, 200, { data });
    }
    const m = /^\/api\/doc\/([a-z]+)\/([^/]+)$/.exec(url.pathname);
    if (m) {
      const [, c, idEnc] = m; const id = decodeURIComponent(idEnc);
      if (!KOLEKSI.includes(c)) return json(res, 400, { error: 'koleksi tidak dikenal' });
      if (req.method === 'PUT') {
        const d = await bacaBody(req);
        if (!d || typeof d !== 'object' || d.id !== id) return json(res, 400, { error: 'dokumen tidak valid' });
        data[c][id] = d; simpanFile(); siarkan({ t: 'set', c, d, klien });
        return json(res, 200, { ok: true });
      }
      if (req.method === 'DELETE') {
        delete data[c][id]; simpanFile(); siarkan({ t: 'del', c, id, klien });
        return json(res, 200, { ok: true });
      }
    }
    return json(res, 404, { error: 'tidak ditemukan' });
  } catch (e) { return json(res, 400, { error: String(e.message || e) }); }
}).listen(PORT, () => console.log('SELAGI berjalan di http://localhost:' + PORT));
