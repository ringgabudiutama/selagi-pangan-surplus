
import { sisaHari, startOfDay, DAY, pad, sum, parseYmd } from './util.js';

export const KOMISI = 0.12;
export const CO2_PER_KG = 2.5; // estimasi kg CO2e per kg pangan terselamatkan

export const KATEGORI = [
  { id: 'mie', nama: 'Mie Instan', img: 'mie_goreng' },
  { id: 'cup', nama: 'Mie Cup & Bubur', img: 'mie_cup_soto' },
  { id: 'minuman', nama: 'Minuman', img: 'teh' },
  { id: 'susu', nama: 'Susu & Dairy', img: 'susu_coklat' },
  { id: 'kaleng', nama: 'Kaleng & Frozen', img: 'sarden' },
  { id: 'roti', nama: 'Roti & Snack', img: 'roti' },
];
export const namaKategori = (id) => (KATEGORI.find((k) => k.id === id) || { nama: 'Lainnya' }).nama;

export const GAMBAR_PRODUK = [
  'mie_goreng', 'mie_pedas', 'mie_kuah_ayam', 'mie_kuah_soto', 'mie_rendang', 'mie_cup_soto', 'mie_cup_kari', 'bubur',
  'susu_coklat', 'susu_full', 'yogurt', 'teh', 'jus', 'kopi', 'roti', 'wafer', 'biskuit', 'keripik', 'cokelat', 'sereal',
  'oatmeal', 'sosis', 'nugget', 'sarden', 'kornet',
];

/** Diskon bertingkat menurut sisa masa simpan (sesuai proposal). */
export const TIER = [
  { min: 8, max: 14, dari: 20, sampai: 30, rek: 25, label: 'H-14 s.d. H-8' },
  { min: 4, max: 7, dari: 30, sampai: 50, rek: 40, label: 'H-7 s.d. H-4' },
  { min: 0, max: 3, dari: 50, sampai: 70, rek: 60, label: 'H-3 s.d. H-1' },
];
export function tierUntuk(sisa) {
  if (sisa < 0) return null;
  return TIER.find((t) => sisa >= t.min && sisa <= t.max) || null;
}

/** Status Smart Inventory satu produk. */
export function statusProduk(p, now = Date.now()) {
  const sisa = sisaHari(p.ed, now);
  const keb = Number(p.kebutuhan) || 1;
  if (sisa < 0 && p.stok > 0) return { kode: 'kedaluwarsa', label: 'Tidak layak jual', sisa, tone: 'bad' };
  if (p.stok <= 0) return { kode: 'habis', label: 'Stok habis', sisa, tone: 'mute', restock: keb * 14 };
  if (sisa <= 7) return { kode: 'segera', label: 'Segera kedaluwarsa', sisa, tone: 'warn' };
  const laku = keb * Math.max(sisa, 0);
  if (p.stok > laku) return { kode: 'berlebih', label: 'Stok berlebih', sisa, tone: 'info', lebih: p.stok - laku };
  if (p.stok <= keb * 5) return { kode: 'menipis', label: 'Stok menipis', sisa, tone: 'warn', hariStok: Math.floor(p.stok / keb), restock: Math.max(1, keb * 14 - p.stok) };
  return { kode: 'aman', label: 'Stok aman', sisa, tone: 'ok' };
}

export const STATUS_INV = [
  { kode: 'aman', label: 'Aman', warna: '#5aa36b' },
  { kode: 'menipis', label: 'Menipis', warna: '#e8a33b' },
  { kode: 'berlebih', label: 'Berlebih', warna: '#4f86a8' },
  { kode: 'segera', label: 'Segera kedaluwarsa', warna: '#d98a1f' },
  { kode: 'kedaluwarsa', label: 'Tidak layak', warna: '#d9544f' },
  { kode: 'habis', label: 'Habis', warna: '#a9b4ac' },
];

/** Skor kesehatan stok 0-100: seberapa banyak produk yang aman dari risiko terbuang/kehabisan. */
export function skorKesehatan(items) {
  if (!items.length) return 100;
  const w = { aman: 1, menipis: 0.8, berlebih: 0.6, segeraTayang: 0.8, segera: 0.35, habis: 0.5, kedaluwarsa: 0 };
  const t = items.reduce((a, x) => a + (x.st.kode === 'segera' && x.tayang ? w.segeraTayang : w[x.st.kode] ?? 1), 0);
  return Math.round((t / items.length) * 100);
}

/** Daftar tindakan yang disarankan Smart Inventory, urut dari yang paling mendesak. */
export function daftarTindakan(items) {
  const out = [];
  for (const x of items) {
    const { p, st, tayang } = x;
    if (st.kode === 'kedaluwarsa') out.push({ x, urut: 0, kode: 'buang', ikon: 'alert', tone: 'bad', judul: p.nama + ' tidak layak jual', isi: 'Lewat ' + Math.abs(st.sisa) + ' hari dari tanggal di kemasan. Otomatis disembunyikan dari pembeli. Tarik ' + p.stok + ' ' + (p.satuan || 'unit') + ' dari rak lalu catat sebagai terbuang.', tombol: 'Catat terbuang' });
    else if (st.kode === 'segera' && !tayang && p.stok - (p.dipesan || 0) > 0) { const r = rekomendasi(p); out.push({ x, urut: 1 + st.sisa / 10, kode: 'tayang', ikon: 'clock', tone: 'warn', judul: p.nama + ' ' + labelSisa(st.sisa).toLowerCase(), isi: (p.stok - (p.dipesan || 0)) + ' unit belum ditawarkan. Rekomendasi diskon ' + r.diskon + '% jadi ' + 'Rp' + r.harga.toLocaleString('id-ID') + '.', tombol: 'Tayangkan −' + r.diskon + '%' }); }
    else if (st.kode === 'berlebih') out.push({ x, urut: 3, kode: 'bundle', ikon: 'layers', tone: 'info', judul: 'Stok ' + p.nama + ' berlebih', isi: 'Diperkirakan sisa ±' + st.lebih + ' unit tidak laku sebelum kedaluwarsa. Gabungkan ke paket hemat atau beri diskon ringan.', tombol: 'Buat bundle' });
    else if (st.kode === 'menipis') out.push({ x, urut: 4, kode: 'restock', ikon: 'trend', tone: 'warn', judul: 'Stok ' + p.nama + ' menipis', isi: 'Cukup untuk ±' + st.hariStok + ' hari penjualan. Saran restock ' + st.restock + ' ' + (p.satuan || 'unit') + '.', tombol: 'Tambah stok' });
    else if (st.kode === 'habis') out.push({ x, urut: 5, kode: 'restock', ikon: 'box', tone: 'mute', judul: p.nama + ' habis', isi: 'Produk ini kosong di rak. Saran restock ' + st.restock + ' ' + (p.satuan || 'unit') + ' (kebutuhan 2 minggu).', tombol: 'Tambah stok' });
  }
  return out.sort((a, b) => a.urut - b.urut);
}

export function labelSisa(sisa) {
  if (sisa < 0) return 'Lewat ' + Math.abs(sisa) + ' hari';
  if (sisa === 0) return 'Hari ini';
  if (sisa === 1) return 'Besok';
  return sisa + ' hari lagi';
}

/** Rekomendasi diskon & harga jual. */
export function rekomendasi(p, now = Date.now()) {
  const st = statusProduk(p, now);
  const tier = tierUntuk(st.sisa);
  let diskon = tier ? tier.rek : st.kode === 'berlebih' ? 20 : 15;
  if (tier && st.kode !== 'segera' && st.sisa > 7 && p.stok > (p.kebutuhan || 1) * st.sisa) diskon += 5;
  if (tier && st.sisa <= 1) diskon = Math.min(70, diskon + 5);
  const harga = hargaBulat(p.hargaNormal * (1 - diskon / 100));
  return { diskon, harga, tier, status: st, alasan: alasanRek(st, tier) };
}
function alasanRek(st, tier) {
  if (st.kode === 'kedaluwarsa') return 'Sudah lewat tanggal, tidak boleh dijual.';
  if (tier) return 'Sisa ' + st.sisa + ' hari, masuk rentang ' + tier.label + ' (diskon ' + tier.dari + '–' + tier.sampai + '%).';
  if (st.kode === 'berlebih') return 'Stok melebihi perkiraan penjualan sampai tanggal kedaluwarsa.';
  return 'Masa simpan masih panjang. Diskon ringan cukup.';
}
export const hargaBulat = (h) => Math.max(500, Math.round(h / 100) * 100);
export const diterimaToko = (harga) => Math.round(harga * (1 - KOMISI));
export const persenModal = (harga, modal) => (modal > 0 ? Math.round((diterimaToko(harga) / modal) * 100) : 0);

/** Listing: status turunan (aktif/berakhir/draf/habis). */
export function statusListing(l, produk, now = Date.now()) {
  if (l.status === 'draf') return 'draf';
  if (l.status === 'nonaktif') return 'nonaktif';
  if (!produk) return 'berakhir';
  if (sisaHari(produk.ed, now) < 0) return 'berakhir';
  if (l.berakhir && now > l.berakhir) return 'berakhir';
  if (l.status === 'berakhir') return 'berakhir';
  if (sisaListing(l, produk) <= 0) return 'habis';
  return 'aktif';
}
export const stokBebas = (p) => (p ? Math.max(0, (p.stok || 0) - (p.dipesan || 0)) : 0);
export const sisaListing = (l, produk) => Math.max(0, Math.min((l.kuota || 0) - (l.terjual || 0), stokBebas(produk)));

export function sisaBundle(b, produkMap) {
  let s = (b.kuota || 0) - (b.terjual || 0);
  for (const it of b.items || []) {
    const p = produkMap[it.produkId];
    if (!p) return 0;
    s = Math.min(s, Math.floor(stokBebas(p) / it.qty));
  }
  return Math.max(0, s);
}
export function statusBundle(b, produkMap, now = Date.now()) {
  if (b.status === 'draf') return 'draf';
  if (b.status === 'nonaktif') return 'nonaktif';
  if (b.berakhir && now > b.berakhir) return 'berakhir';
  for (const it of b.items || []) { const p = produkMap[it.produkId]; if (!p || sisaHari(p.ed, now) < 0) return 'berakhir'; }
  if (sisaBundle(b, produkMap) <= 0) return 'habis';
  return 'aktif';
}
export const hargaNormalBundle = (b, produkMap) => sum(b.items || [], (it) => (produkMap[it.produkId]?.hargaNormal || 0) * it.qty);
export const edBundle = (b, produkMap) => (b.items || []).map((it) => produkMap[it.produkId]?.ed).filter(Boolean).sort()[0];

/** Toko buka? */
export function tokoBuka(t, now = Date.now()) {
  if (!t || t.tutupSementara) return false;
  const d = new Date(now);
  const hari = d.getDay();
  if (t.hariLibur && t.hariLibur.includes(hari)) return false;
  const m = d.getHours() * 60 + d.getMinutes();
  const [bh, bm] = (t.buka || '07:00').split(':').map(Number);
  const [th, tm] = (t.tutup || '21:00').split(':').map(Number);
  return m >= bh * 60 + bm && m < th * 60 + tm;
}

/** Slot pickup hari ini & besok, per durasi menit. */
export function slotPickup(t, now = Date.now()) {
  const out = [];
  const durasi = Number(t.durasiSlot) || 60;
  for (let h = 0; h < 2; h++) {
    const hari0 = startOfDay(now) + h * DAY;
    const d = new Date(hari0);
    if (t.hariLibur && t.hariLibur.includes(d.getDay())) continue;
    const [bh, bm] = (t.buka || '07:00').split(':').map(Number);
    const [th, tm] = (t.tutup || '21:00').split(':').map(Number);
    let mulai = bh * 60 + bm;
    const akhir = th * 60 + tm;
    const list = [];
    while (mulai + durasi <= akhir) {
      const s = hari0 + mulai * 60000, e = hari0 + (mulai + durasi) * 60000;
      list.push({ mulai: s, selesai: e, label: pad(Math.floor(mulai / 60)) + '.' + pad(mulai % 60) + '–' + pad(Math.floor((mulai + durasi) / 60)) + '.' + pad((mulai + durasi) % 60), lewat: e - 15 * 60000 < now });
      mulai += durasi;
    }
    out.push({ hari: hari0, slots: list });
  }
  return out;
}

/** Status pesanan → label & tone. */
export const STATUS_PESANAN = {
  menunggu_bayar: { label: 'Menunggu pembayaran', tone: 'warn' },
  menunggu_konfirmasi: { label: 'Menunggu konfirmasi', tone: 'warn' },
  disiapkan: { label: 'Disiapkan', tone: 'info' },
  siap: { label: 'Siap diambil', tone: 'ok' },
  selesai: { label: 'Selesai', tone: 'ok' },
  dibatalkan: { label: 'Dibatalkan', tone: 'bad' },
  ditolak: { label: 'Ditolak toko', tone: 'bad' },
  gagal_bayar: { label: 'Pembayaran gagal', tone: 'bad' },
  kedaluwarsa_bayar: { label: 'Batas bayar habis', tone: 'bad' },
};
export const BATAS_BAYAR_MS = 15 * 60000;
export function statusEfektif(o, now = Date.now()) {
  if (o.status === 'menunggu_bayar' && now - o.dibuat > BATAS_BAYAR_MS) return 'kedaluwarsa_bayar';
  return o.status;
}
export const berlangsung = (s) => ['menunggu_bayar', 'menunggu_konfirmasi', 'disiapkan', 'siap'].includes(s);

/** Dampak dari pesanan selesai. */
export function hitungDampak(orders) {
  const done = orders.filter((o) => o.status === 'selesai');
  let hemat = 0, gram = 0, item = 0;
  for (const o of done) for (const it of o.items) {
    hemat += ((it.hargaNormal || it.harga) - it.harga) * it.qty;
    gram += (it.berat || 0) * it.qty;
    item += it.qty * (it.isi || 1);
  }
  const kg = gram / 1000;
  return { hemat, kg, co2: kg * CO2_PER_KG, pickup: done.length, item };
}

export const parseTgl = parseYmd;
