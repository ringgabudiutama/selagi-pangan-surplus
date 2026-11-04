// Selektor data turunan untuk layar.
import * as S from './store.js';
import { statusListing, sisaListing, statusBundle, sisaBundle, hargaNormalBundle, edBundle, tokoBuka } from './smart.js';
import { jarakKm, sisaHari } from './util.js';
import { LOKASI } from './seed.js';

export const lokasiDari = (id) => LOKASI.find((l) => l.id === id) || LOKASI[0];

export function etalase(lokasiId, now = Date.now()) {
  const pm = S.peta('produk'), tm = S.peta('toko');
  const loc = lokasiDari(lokasiId);
  const out = [];
  for (const l of S.semua('listing')) {
    const p = pm[l.produkId], t = tm[l.tokoId];
    if (!p || !t || t.status !== 'aktif') continue;
    if (statusListing(l, p, now) !== 'aktif') continue;
    out.push({ jenis: 'produk', id: l.id, l, p, t, sisa: sisaListing(l, p), jarak: jarakKm(loc, t), hari: sisaHari(p.ed, now), harga: l.harga, normal: p.hargaNormal, diskon: Math.round((1 - l.harga / p.hargaNormal) * 100), buka: tokoBuka(t, now) });
  }
  return out;
}
export function paket(lokasiId, now = Date.now()) {
  const pm = S.peta('produk'), tm = S.peta('toko');
  const loc = lokasiDari(lokasiId);
  const out = [];
  for (const b of S.semua('bundle')) {
    const t = tm[b.tokoId]; if (!t || t.status !== 'aktif') continue;
    if (statusBundle(b, pm, now) !== 'aktif') continue;
    const normal = hargaNormalBundle(b, pm);
    out.push({ jenis: 'bundle', id: b.id, b, t, sisa: sisaBundle(b, pm), jarak: jarakKm(loc, t), harga: b.harga, normal, diskon: Math.round((1 - b.harga / normal) * 100), ed: edBundle(b, pm), hari: sisaHari(edBundle(b, pm) || '2099-01-01', now) });
  }
  return out;
}
export function ratingToko(tokoId) {
  const r = S.semua('pesanan').filter((o) => o.tokoId === tokoId && o.ulasan);
  if (!r.length) return { nilai: 0, n: 0 };
  return { nilai: r.reduce((s, o) => s + o.ulasan.bintang, 0) / r.length, n: r.length };
}
export const notifUntuk = (ke) => S.semua('notif').filter((n) => n.ke === ke).sort((a, b) => b.t - a.t);
