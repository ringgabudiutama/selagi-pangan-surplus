// Operasi bisnis SELAGI di atas store.
import * as S from './store.js';
import { uid, pin6, hashPw, sum, startOfDay, ymd, normHp } from './util.js';
import { sisaListing, statusListing, sisaBundle, statusBundle, hargaNormalBundle, KOMISI, statusEfektif, BATAS_BAYAR_MS, rekomendasi } from './smart.js';

const now = () => Date.now();

// ---------- Notifikasi ----------
export function kirimNotif(ke, judul, isi, link) {
  S.simpan('notif', { id: uid('n-'), ke, judul, isi, link: link || null, t: now(), dibaca: false });
}
export function bacaSemuaNotif(ke) {
  for (const n of S.semua('notif')) if (n.ke === ke && !n.dibaca) S.ubah('notif', n.id, { dibaca: true });
}

// ---------- Akun ----------
const cariEmail = (col, email) => S.semua(col).find((u) => (u.email || '').toLowerCase() === email.trim().toLowerCase());

export async function daftarKonsumen({ nama, email, hp, sandi, lokasi }) {
  if (cariEmail('pengguna', email)) throw new Error('Email ini sudah terdaftar. Silakan masuk.');
  const u = { id: uid('u-'), nama: nama.trim(), email: email.trim().toLowerCase(), hp: normHp(hp), hash: await hashPw(email, sandi), lokasi: lokasi || 'polinema', favorit: [], dibuat: now() };
  S.simpan('pengguna', u);
  kirimNotif('u:' + u.id, 'Selamat datang di SELAGI, ' + u.nama.split(' ')[0] + '!', 'Mulai selamatkan makanan layak di sekitarmu dengan harga hemat.', { layar: 'beranda' });
  S.setSesi({ peran: 'konsumen', id: u.id });
  return u;
}
export async function masukKonsumen(email, sandi) {
  const u = cariEmail('pengguna', email);
  if (!u || u.hash !== (await hashPw(email, sandi))) throw new Error('Email atau kata sandi salah.');
  S.setSesi({ peran: 'konsumen', id: u.id });
  return u;
}
export async function daftarToko(d) {
  if (cariEmail('toko', d.email)) throw new Error('Email toko ini sudah terdaftar. Silakan masuk.');
  const t = {
    id: uid('t-'), nama: d.namaToko.trim(), jenis: d.jenis, pemilik: d.pemilik.trim(), email: d.email.trim().toLowerCase(), hash: await hashPw(d.email, d.sandi), hp: normHp(d.hp),
    alamat: d.alamat.trim(), lat: d.lat, lng: d.lng, buka: d.buka, tutup: d.tutup, durasiSlot: Number(d.durasiSlot) || 60, hariLibur: d.hariLibur || [], ikon: d.ikon || 'toko_hijau', foto: d.foto || null,
    status: 'aktif', tutupSementara: false, dibuat: now(),
  };
  S.simpan('toko', t);
  kirimNotif('t:' + t.id, 'Toko ' + t.nama + ' sudah aktif', 'Tambahkan produk dan tanggal kedaluwarsanya. Smart Inventory akan memberi rekomendasi diskon.', { layar: 'inventori' });
  S.setSesi({ peran: 'mitra', id: t.id });
  return t;
}
export async function masukToko(email, sandi) {
  const t = cariEmail('toko', email);
  if (!t || t.hash !== (await hashPw(email, sandi))) throw new Error('Email atau kata sandi toko salah.');
  S.setSesi({ peran: 'mitra', id: t.id });
  return t;
}
export const keluar = () => S.setSesi(null);
export async function gantiSandi(col, id, lama, baru) {
  const x = S.ambil(col, id);
  if (x.hash !== (await hashPw(x.email, lama))) throw new Error('Kata sandi lama tidak sesuai.');
  S.ubah(col, id, { hash: await hashPw(x.email, baru) });
}
export function toggleFavorit(userId, tokoId) {
  S.ubah('pengguna', userId, (u) => ({ favorit: (u.favorit || []).includes(tokoId) ? u.favorit.filter((x) => x !== tokoId) : [...(u.favorit || []), tokoId] }));
}

// ---------- Keranjang (per perangkat & per akun) ----------
const kKer = (userId) => 'keranjang:' + userId;
export const getKeranjang = (userId) => S.getPref(kKer(userId), { tokoId: null, items: [] });
export function setKeranjang(userId, k) { S.setPref(kKer(userId), k); S.sentuh(); }
export function tambahKeKeranjang(userId, tokoId, jenis, refId, qty, ganti = false) {
  let k = getKeranjang(userId);
  if (k.tokoId && k.tokoId !== tokoId && k.items.length) {
    if (!ganti) return { konflik: true, tokoLama: k.tokoId };
    k = { tokoId, items: [] };
  }
  k.tokoId = tokoId;
  const ada = k.items.find((i) => i.jenis === jenis && i.refId === refId);
  if (ada) ada.qty += qty; else k.items.push({ jenis, refId, qty });
  setKeranjang(userId, k);
  return { ok: true };
}

/** Ubah keranjang menjadi baris pesanan + cek ketersediaan. */
export function rincianKeranjang(k) {
  const pm = S.peta('produk');
  const rows = [];
  for (const i of k.items || []) {
    if (i.jenis === 'produk') {
      const l = S.ambil('listing', i.refId); const p = l && pm[l.produkId];
      const st = l ? statusListing(l, p) : 'berakhir';
      const sisa = l && p ? sisaListing(l, p) : 0;
      rows.push({ ...i, ok: st === 'aktif' && sisa >= i.qty, sisa, status: st, nama: p?.nama || 'Produk tidak tersedia', gambar: p?.gambar, harga: l?.harga || 0, hargaNormal: p?.hargaNormal || 0, berat: p?.berat || 0, modal: p?.modal || 0, produkId: p?.id, ed: p?.ed });
    } else {
      const b = S.ambil('bundle', i.refId);
      const st = b ? statusBundle(b, pm) : 'berakhir';
      const sisa = b ? sisaBundle(b, pm) : 0;
      rows.push({ ...i, ok: st === 'aktif' && sisa >= i.qty, sisa, status: st, nama: b?.nama || 'Paket tidak tersedia', gambar: b?.gambar, harga: b?.harga || 0, hargaNormal: b ? hargaNormalBundle(b, pm) : 0, berat: b ? sum(b.items, (it) => (pm[it.produkId]?.berat || 0) * it.qty) : 0, modal: b ? sum(b.items, (it) => (pm[it.produkId]?.modal || 0) * it.qty) : 0, komponen: b?.items || [], isi: b ? sum(b.items, (it) => it.qty) : 1 });
    }
  }
  return rows;
}

// ---------- Pesanan ----------
function nomorPesanan() {
  const ada = S.semua('pesanan').map((o) => Number(String(o.kode).replace(/\D/g, '')) || 0);
  return 'SLG-' + (Math.max(24821, ...ada) + 1 + Math.floor(Math.random() * 3));
}
export function buatPesanan(user, k, slot, metode, catatan) {
  const rows = rincianKeranjang(k);
  if (!rows.length) throw new Error('Keranjang masih kosong.');
  const bad = rows.find((r) => !r.ok);
  if (bad) throw new Error(bad.nama + ' tinggal ' + bad.sisa + '. Ubah jumlahnya dulu.');
  if (!slot) throw new Error('Pilih waktu pickup dulu.');
  const items = rows.map((r) => ({ jenis: r.jenis, refId: r.refId, produkId: r.produkId || null, nama: r.nama, gambar: r.gambar, qty: r.qty, harga: r.harga, hargaNormal: r.hargaNormal, berat: r.berat, modal: r.modal, komponen: r.komponen || null, isi: r.isi || 1 }));
  const subtotal = sum(items, (i) => i.harga * i.qty);
  const kode = nomorPesanan();
  const o = { id: 'o-' + kode.slice(4) + uid().slice(-3), kode, userId: user.id, namaPembeli: user.nama, hpPembeli: user.hp, tokoId: k.tokoId, items, subtotal, biayaLayanan: 0, total: subtotal, metode, status: 'menunggu_bayar', slot, catatan: catatan || '', pin: pin6(), dibuat: now(), riwayat: [{ s: 'menunggu_bayar', t: now() }], komisi: Math.round(subtotal * KOMISI), ulasan: null };
  S.simpan('pesanan', o);
  return o;
}

function reservasi(o, arah) {
  for (const it of o.items) {
    if (it.jenis === 'produk') {
      S.ubah('listing', it.refId, (l) => ({ terjual: Math.max(0, (l.terjual || 0) + arah * it.qty) }));
      S.ubah('produk', it.produkId, (p) => ({ dipesan: Math.max(0, (p.dipesan || 0) + arah * it.qty) }));
    } else {
      S.ubah('bundle', it.refId, (b) => ({ terjual: Math.max(0, (b.terjual || 0) + arah * it.qty) }));
      for (const c of it.komponen || []) S.ubah('produk', c.produkId, (p) => ({ dipesan: Math.max(0, (p.dipesan || 0) + arah * c.qty * it.qty) }));
    }
  }
}
function setStatus(id, status, extra = {}) {
  return S.ubah('pesanan', id, (o) => ({ status, ...extra, riwayat: [...(o.riwayat || []), { s: status, t: now() }] }));
}
const ringkasItem = (o) => o.items.map((i) => i.qty + '× ' + i.nama).join(', ');

export function bayarBerhasil(id) {
  const o = S.ambil('pesanan', id);
  if (!o || o.status !== 'menunggu_bayar') return o;
  if (now() - o.dibuat > BATAS_BAYAR_MS) throw new Error('Batas waktu pembayaran sudah habis. Silakan buat pesanan lagi.');
  // Cek ulang stok sebelum dicatat.
  const rows = rincianKeranjang({ items: o.items.map((i) => ({ jenis: i.jenis, refId: i.refId, qty: i.qty })) });
  const bad = rows.find((r) => !r.ok);
  if (bad) { setStatus(id, 'gagal_bayar', { alasan: 'Stok ' + bad.nama + ' sudah habis dipesan orang lain.' }); throw new Error('Maaf, stok ' + bad.nama + ' baru saja habis. Dana tidak ditagihkan.'); }
  reservasi(o, +1);
  const baru = setStatus(id, 'menunggu_konfirmasi', { dibayar: now() });
  const t = S.ambil('toko', o.tokoId);
  kirimNotif('t:' + o.tokoId, 'Pesanan baru ' + o.kode, o.namaPembeli + ' memesan ' + ringkasItem(o) + '. Pickup ' + new Date(o.slot.mulai).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + '.', { layar: 'pesanan', id });
  kirimNotif('u:' + o.userId, 'Pembayaran ' + o.kode + ' berhasil', 'Menunggu konfirmasi ' + (t?.nama || 'toko') + '.', { layar: 'pesanan', id });
  return baru;
}
export function bayarGagal(id, alasan) {
  const o = S.ambil('pesanan', id);
  if (!o || o.status !== 'menunggu_bayar') return o;
  return setStatus(id, 'gagal_bayar', { alasan: alasan || 'Pembayaran ditolak penyedia pembayaran.' });
}
export function batalkanPembeli(id, alasan) {
  const o = S.ambil('pesanan', id);
  const st = statusEfektif(o);
  if (st === 'menunggu_bayar') return setStatus(id, 'dibatalkan', { alasan, dibatalkanOleh: 'pembeli' });
  if (st !== 'menunggu_konfirmasi') throw new Error('Pesanan yang sudah diproses toko tidak bisa dibatalkan. Hubungi toko.');
  reservasi(o, -1);
  setStatus(id, 'dibatalkan', { alasan, dibatalkanOleh: 'pembeli', refund: o.total });
  kirimNotif('t:' + o.tokoId, o.kode + ' dibatalkan pembeli', 'Alasan: ' + alasan + '. Stok sudah dikembalikan ke katalog.', { layar: 'pesanan', id });
}
export function tokoTerima(id) {
  const o = setStatus(id, 'disiapkan');
  kirimNotif('u:' + o.userId, o.kode + ' sedang disiapkan', 'Toko sudah menerima pesananmu dan sedang menyiapkan produk.', { layar: 'pesanan', id });
}
export function tokoTolak(id, alasan) {
  const o = S.ambil('pesanan', id);
  reservasi(o, -1);
  setStatus(id, 'ditolak', { alasan, refund: o.total });
  kirimNotif('u:' + o.userId, o.kode + ' ditolak toko', 'Alasan: ' + alasan + '. Dana ' + o.total.toLocaleString('id-ID') + ' dikembalikan ke metode pembayaranmu.', { layar: 'pesanan', id });
}
export function tokoSiap(id) {
  const o = setStatus(id, 'siap');
  const t = S.ambil('toko', o.tokoId);
  kirimNotif('u:' + o.userId, o.kode + ' siap diambil', 'Tunjukkan kode QR atau PIN di ' + (t?.nama || 'toko') + '.', { layar: 'pesanan', id });
}
export function cariPin(tokoId, pin) {
  return S.semua('pesanan').find((o) => o.tokoId === tokoId && o.status === 'siap' && o.pin === String(pin).trim()) || null;
}
export function cariQr(tokoId, teks) {
  const m = /^SELAGI:([^:]+):(\d{6})$/.exec(String(teks).trim());
  if (!m) return { error: 'QR ini bukan kode pickup SELAGI.' };
  const o = S.ambil('pesanan', m[1]);
  if (!o || o.pin !== m[2]) return { error: 'Kode pickup tidak ditemukan.' };
  if (o.tokoId !== tokoId) return { error: 'Pesanan ini untuk toko lain.' };
  if (o.status === 'selesai') return { error: 'Pesanan ' + o.kode + ' sudah diserahkan sebelumnya.' };
  if (o.status !== 'siap') return { error: 'Pesanan ' + o.kode + ' belum ditandai siap diambil.' };
  return { order: o };
}
export function selesaikan(id) {
  const o = S.ambil('pesanan', id);
  if (!o || o.status !== 'siap') throw new Error('Pesanan tidak dalam status siap diambil.');
  for (const it of o.items) {
    const parts = it.jenis === 'produk' ? [{ produkId: it.produkId, qty: it.qty }] : (it.komponen || []).map((c) => ({ produkId: c.produkId, qty: c.qty * it.qty }));
    for (const c of parts) S.ubah('produk', c.produkId, (p) => ({ stok: Math.max(0, p.stok - c.qty), dipesan: Math.max(0, (p.dipesan || 0) - c.qty), diubah: now() }));
  }
  const baru = setStatus(id, 'selesai');
  const hemat = sum(o.items, (i) => (i.hargaNormal - i.harga) * i.qty);
  kirimNotif('u:' + o.userId, 'Pesanan ' + o.kode + ' selesai', 'Kamu hemat ' + hemat.toLocaleString('id-ID') + ' rupiah dan menyelamatkan ' + (sum(o.items, (i) => i.berat * i.qty) / 1000).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' kg makanan. Beri ulasan, yuk!', { layar: 'pesanan', id });
  return baru;
}
export function beriUlasan(id, bintang, teks) {
  const o = S.ubah('pesanan', id, { ulasan: { bintang, teks, t: now() } });
  kirimNotif('t:' + o.tokoId, 'Ulasan baru ★' + bintang, o.namaPembeli + ': "' + (teks || 'Tanpa komentar') + '"', { layar: 'laporan' });
}
export function kirimLaporan(userId, pesananId, kategori, isi) {
  const r = { id: uid('r-'), userId, pesananId: pesananId || null, kategori, isi, status: 'diterima', t: now() };
  S.simpan('laporan', r);
  kirimNotif('u:' + userId, 'Laporan diterima', 'Tim SELAGI akan membalas dalam 1×24 jam. Nomor laporan ' + r.id.toUpperCase() + '.', { layar: 'bantuan' });
  return r;
}

// ---------- Mitra: produk & stok ----------
export function simpanProduk(tokoId, d, id) {
  const base = id ? S.ambil('produk', id) : { id: uid('p-'), tokoId, dipesan: 0, dibuat: now() };
  return S.simpan('produk', { ...base, ...d, diubah: now() });
}
export function hapusProduk(id) {
  for (const l of S.semua('listing')) if (l.produkId === id) S.hapus('listing', l.id);
  S.hapus('produk', id);
}
export function ubahStok(id, delta) {
  return S.ubah('produk', id, (p) => ({ stok: Math.max(p.dipesan || 0, p.stok + delta), diubah: now() }));
}
export function catatTerbuang(tokoId, produkId, qty, alasan) {
  const p = S.ambil('produk', produkId);
  const q = Math.min(qty, Math.max(0, p.stok - (p.dipesan || 0)));
  S.ubah('produk', produkId, { stok: p.stok - q, diubah: now() });
  S.simpan('terbuang', { id: uid('w-'), tokoId, produkId, nama: p.nama, qty: q, modal: p.modal, berat: p.berat, alasan, t: now() });
  return q;
}

// ---------- Mitra: katalog surplus & bundle ----------
export function simpanListing(tokoId, d, id) {
  const base = id ? S.ambil('listing', id) : { id: uid('l-'), tokoId, terjual: 0, dibuat: now(), mulai: now() };
  return S.simpan('listing', { ...base, ...d });
}
export function setStatusListing(id, status) { return S.ubah('listing', id, { status, ...(status === 'aktif' ? { mulai: now() } : {}) }); }
export function simpanBundle(tokoId, d, id) {
  const base = id ? S.ambil('bundle', id) : { id: uid('b-'), tokoId, terjual: 0, dibuat: now() };
  return S.simpan('bundle', { ...base, ...d });
}
export function sarankanListingSemua(tokoId) {
  // Tayangkan semua produk "segera kedaluwarsa" yang belum ada di katalog dengan harga rekomendasi.
  const pm = S.semua('produk').filter((p) => p.tokoId === tokoId);
  let n = 0;
  for (const p of pm) {
    const rek = rekomendasi(p);
    if (rek.status.kode !== 'segera' || rek.status.sisa < 0) continue;
    if (S.semua('listing').some((l) => l.produkId === p.id && ['aktif', 'draf'].includes(statusListing(l, p)))) continue;
    simpanListing(tokoId, { produkId: p.id, harga: rek.harga, diskon: rek.diskon, kuota: Math.max(1, p.stok - (p.dipesan || 0)), status: 'aktif', berakhir: startOfDay(Date.now()) + (Math.max(0, rek.status.sisa) + 1) * 86400000 - 60000 });
    n++;
  }
  return n;
}
export const komisi = KOMISI;
export const hariIni = () => ymd(now());
