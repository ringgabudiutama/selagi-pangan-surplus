// Lapisan data SELAGI.
// - Mode "sinkron": bila server SELAGI (server.js) tersedia, semua perangkat berbagi data yang sama
//   dan perubahan dikirim real-time lewat Server-Sent Events.
// - Mode "lokal": bila dibuka sebagai situs statis (mis. Vercel/Netlify), data disimpan di perangkat ini.
import { buatSeed, KOLEKSI, SEED_VERSI } from './seed.js';

const KUNCI = 'selagi:data:v' + SEED_VERSI;
const KUNCI_SESI = 'selagi:sesi';
const API = (import.meta.env && import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL : '').replace(/\/$/, '');

const ls = {
  get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};

const listeners = new Set();
let versi = 0;
const state = {
  mode: 'memuat', // 'lokal' | 'sinkron' | 'memuat'
  cloudInfo: '',
  data: Object.fromEntries(KOLEKSI.map((c) => [c, {}])),
  sesi: ls.get(KUNCI_SESI),
};
let server = false; // true saat tersambung ke server.js
let es = null;
const klien = Math.random().toString(36).slice(2);

function emit() { versi++; listeners.forEach((f) => f()); }
export const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const getVersi = () => versi;
export const getState = () => state;

function dariArray(seed) {
  const out = {};
  for (const c of KOLEKSI) { out[c] = {}; for (const d of seed[c] || []) out[c][d.id] = d; }
  return out;
}
function rapikan(data) { for (const c of KOLEKSI) if (!data[c]) data[c] = {}; return data; }
function simpanLokal() { if (state.mode === 'lokal') ls.set(KUNCI, state.data); }

export function muatLokal() {
  const ada = ls.get(KUNCI);
  state.data = rapikan(ada && ada.toko ? ada : dariArray(buatSeed()));
  state.mode = 'lokal';
  state.cloudInfo = 'Data tersimpan di perangkat ini.';
  simpanLokal();
  emit();
}

async function panggil(path, opt = {}) {
  const r = await fetch(API + '/api' + path, { ...opt, headers: { 'Content-Type': 'application/json', 'X-Klien': klien, ...(opt.headers || {}) } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const ct = r.headers.get('content-type') || '';
  if (!ct.includes('application/json')) throw new Error('bukan JSON');
  return r.json();
}

export async function resetData() {
  if (server) {
    try { const r = await panggil('/reset', { method: 'POST', body: '{}' }); state.data = rapikan(r.data); emit(); return; } catch {}
  }
  state.data = dariArray(buatSeed()); simpanLokal(); emit();
}

// ---- Baca ----
export const semua = (c) => Object.values(state.data[c] || {});
export const ambil = (c, id) => (id ? state.data[c]?.[id] || null : null);
export const peta = (c) => state.data[c] || {};

// ---- Tulis (optimis: state langsung berubah, lalu dikirim ke server bila ada) ----
function tulisServer(c, d, hapus) {
  if (!server) return;
  const p = hapus
    ? panggil('/doc/' + c + '/' + encodeURIComponent(d.id), { method: 'DELETE' })
    : panggil('/doc/' + c + '/' + encodeURIComponent(d.id), { method: 'PUT', body: JSON.stringify(d) });
  p.catch(() => { state.cloudInfo = 'Koneksi ke server terputus. Perubahan terakhir mungkin belum tersimpan.'; emit(); });
}
export function simpan(c, d) {
  state.data[c] = { ...state.data[c], [d.id]: d };
  simpanLokal(); tulisServer(c, d); emit();
  return d;
}
export function ubah(c, id, patch) {
  const lama = ambil(c, id); if (!lama) return null;
  const baru = { ...lama, ...(typeof patch === 'function' ? patch(lama) : patch) };
  return simpan(c, baru);
}
export function hapus(c, id) {
  const lama = ambil(c, id); if (!lama) return;
  const m = { ...state.data[c] }; delete m[id]; state.data[c] = m;
  simpanLokal(); tulisServer(c, lama, true); emit();
}

// ---- Sesi & preferensi (per perangkat) ----
export function setSesi(s) { state.sesi = s; if (s) ls.set(KUNCI_SESI, s); else ls.del(KUNCI_SESI); emit(); }
export const getPref = (k, d) => { const v = ls.get('selagi:pref:' + k); return v == null ? d : v; };
export const setPref = (k, v) => ls.set('selagi:pref:' + k, v);

// ---- Mode sinkron lewat server.js ----
export async function cobaSinkron() {
  let r;
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 5000);
    r = await panggil('/data', { signal: ctl.signal }); clearTimeout(t);
  } catch { state.cloudInfo = 'Mode lokal: data tersimpan di perangkat ini.'; emit(); return; }
  if (!r || !r.data || !r.data.toko) return;
  server = true; state.mode = 'sinkron'; state.data = rapikan(r.data);
  state.cloudInfo = 'Tersinkron real-time antar perangkat.';
  emit();
  sambungEvent();
}
function sambungEvent() {
  if (typeof EventSource === 'undefined') return;
  try { es?.close(); } catch {}
  es = new EventSource(API + '/api/events?klien=' + klien);
  es.onmessage = (ev) => {
    let m; try { m = JSON.parse(ev.data); } catch { return; }
    if (m.klien === klien && m.t !== 'reset') return; // perubahan sendiri sudah diterapkan
    if (m.t === 'set') state.data[m.c] = { ...state.data[m.c], [m.d.id]: m.d };
    else if (m.t === 'del') { const x = { ...state.data[m.c] }; delete x[m.id]; state.data[m.c] = x; }
    else if (m.t === 'reset') state.data = rapikan(m.data);
    else return;
    emit();
  };
  es.onopen = () => { if (state.cloudInfo !== 'Tersinkron real-time antar perangkat.') { state.cloudInfo = 'Tersinkron real-time antar perangkat.'; muatUlang(); } };
  es.onerror = () => { state.cloudInfo = 'Menyambung ulang ke server…'; emit(); };
}
async function muatUlang() { try { const r = await panggil('/data'); state.data = rapikan(r.data); emit(); } catch {} }

export async function isiCloudDenganContoh() { return resetData(); }
export function sentuh() { emit(); }
