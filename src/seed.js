// Data contoh SELAGI (Kota Malang). Tanggal dihitung relatif dari hari dibuat.
import { DAY, ymd, startOfDay, pin6 } from './util.js';
import { rekomendasi, KOMISI } from './smart.js';

export const SEED_VERSI = 5;

export const LOKASI = [
  { id: 'polinema', nama: 'Politeknik Negeri Malang', area: 'Lowokwaru, Malang', lat: -7.9467, lng: 112.6157 },
  { id: 'ub', nama: 'Universitas Brawijaya', area: 'Ketawanggede, Malang', lat: -7.9525, lng: 112.6144 },
  { id: 'um', nama: 'Universitas Negeri Malang', area: 'Sumbersari, Malang', lat: -7.9618, lng: 112.6181 },
  { id: 'uin', nama: 'UIN Maulana Malik Ibrahim', area: 'Dinoyo, Malang', lat: -7.9512, lng: 112.6075 },
  { id: 'soehat', nama: 'Jl. Soekarno Hatta', area: 'Lowokwaru, Malang', lat: -7.9412, lng: 112.6219 },
  { id: 'alun', nama: 'Alun-alun Kota Malang', area: 'Klojen, Malang', lat: -7.9827, lng: 112.6305 },
];

// [kunci, nama, kategori, gambar, satuan, berat(g), hargaNormal, modal, isi]
const KATALOG = [
  ['mgo', 'Mie Goreng Instan Original 85 g', 'mie', 'mie_goreng', 'bungkus', 85, 3500, 2900],
  ['mgp', 'Mie Goreng Pedas Level 3', 'mie', 'mie_pedas', 'bungkus', 90, 4000, 3300],
  ['mka', 'Mie Kuah Rasa Ayam Bawang 70 g', 'mie', 'mie_kuah_ayam', 'bungkus', 70, 3300, 2700],
  ['mks', 'Mie Kuah Rasa Soto 70 g', 'mie', 'mie_kuah_soto', 'bungkus', 70, 3300, 2700],
  ['mkr', 'Mie Kuah Rasa Rendang 75 g', 'mie', 'mie_rendang', 'bungkus', 75, 3600, 2950],
  ['mcs', 'Mie Cup Rasa Soto 75 g', 'cup', 'mie_cup_soto', 'cup', 75, 6500, 5300],
  ['mck', 'Mie Cup Rasa Kari 75 g', 'cup', 'mie_cup_kari', 'cup', 75, 6500, 5300],
  ['bub', 'Bubur Ayam Instan Cup', 'cup', 'bubur', 'cup', 45, 7000, 5800],
  ['suc', 'Susu UHT Cokelat 200 ml', 'susu', 'susu_coklat', 'kotak', 210, 6000, 4900],
  ['suf', 'Susu UHT Full Cream 1 L', 'susu', 'susu_full', 'kotak', 1030, 19000, 16000],
  ['yog', 'Yogurt Stroberi 150 ml', 'susu', 'yogurt', 'cup', 155, 9500, 7600],
  ['teh', 'Teh Melati Kotak 250 ml', 'minuman', 'teh', 'kotak', 260, 4000, 3200],
  ['jus', 'Jus Jeruk 350 ml', 'minuman', 'jus', 'botol', 360, 9000, 7200],
  ['kop', 'Kopi Susu Sachet (isi 10)', 'minuman', 'kopi', 'renceng', 250, 15000, 12500],
  ['rot', 'Roti Tawar Kemasan', 'roti', 'roti', 'bungkus', 400, 16000, 13000],
  ['waf', 'Wafer Cokelat 130 g', 'roti', 'wafer', 'bungkus', 130, 9000, 7200],
  ['bis', 'Biskuit Kelapa 300 g', 'roti', 'biskuit', 'kotak', 300, 12000, 9800],
  ['kri', 'Keripik Kentang 68 g', 'roti', 'keripik', 'bungkus', 68, 11000, 9000],
  ['cok', 'Cokelat Batang 62 g', 'roti', 'cokelat', 'batang', 62, 12500, 10000],
  ['ser', 'Sereal Cokelat 170 g', 'roti', 'sereal', 'kotak', 170, 28000, 23000],
  ['oat', 'Oatmeal Instan 800 g', 'roti', 'oatmeal', 'kaleng', 800, 42000, 36000],
  ['sos', 'Sosis Sapi 500 g', 'kaleng', 'sosis', 'pak', 500, 32000, 27000],
  ['nug', 'Nugget Ayam 500 g', 'kaleng', 'nugget', 'pak', 500, 38000, 32000],
  ['sar', 'Sarden Kaleng 155 g', 'kaleng', 'sarden', 'kaleng', 155, 11000, 9000],
  ['kor', 'Kornet Sapi 198 g', 'kaleng', 'kornet', 'kaleng', 198, 24000, 20000],
];
const K = Object.fromEntries(KATALOG.map((r) => [r[0], r]));

export const DESKRIPSI = {
  mie: 'Mie instan kemasan pabrik, segel utuh. Masak dengan air mendidih 3 menit. Simpan di tempat kering, jauh dari sinar matahari.',
  cup: 'Kemasan cup tertutup rapat. Tambahkan air panas sampai garis batas, tunggu 3 menit. Simpan di suhu ruang.',
  susu: 'Produk susu kemasan aseptik, segel utuh. Setelah dibuka simpan di lemari es dan habiskan dalam 2 hari.',
  minuman: 'Minuman kemasan pabrik dengan segel utuh. Lebih nikmat disajikan dingin. Simpan di tempat sejuk.',
  roti: 'Produk kemasan pabrik berlabel lengkap. Simpan di wadah tertutup setelah dibuka.',
  kaleng: 'Produk kemasan pabrik berlabel lengkap. Produk beku disimpan di freezer dan dibawa dengan tas berpendingin.',
};

const TOKO = [
  { id: 't-sinar', nama: 'Sinar Mart Soehat', jenis: 'Minimarket', pemilik: 'Hendra Wijaya', email: 'sinarmart@selagi.id', hash: '870b89f72b01349d9ee9c7d91bf273ac007cf56ef804a99c47763735756b1014', hp: '081234567890', alamat: 'Jl. Soekarno Hatta No. 9, Jatimulyo, Lowokwaru', lat: -7.9441, lng: 112.6172, buka: '07:00', tutup: '22:00', ikon: 'toko_hijau', durasiSlot: 60 },
  { id: 't-berkah', nama: 'Toko Berkah Dinoyo', jenis: 'Toko kelontong', pemilik: 'Siti Aminah', email: 'berkah@selagi.id', hash: '9fa4f0877d20675fea7ac1e3a5b54b02b2b87a84621a0aee6293017c5ddfba5d', hp: '085233441122', alamat: 'Jl. MT Haryono No. 120, Dinoyo, Lowokwaru', lat: -7.9396, lng: 112.6086, buka: '06:00', tutup: '21:00', ikon: 'toko_krem', durasiSlot: 60 },
  { id: 't-busri', nama: 'Kelontong Bu Sri', jenis: 'Toko kelontong', pemilik: 'Sri Lestari', email: 'busri@selagi.id', hash: '91f12a3d933da7e602dc84347a30dbce21c1fe844b31619a243fd64023fb50e6', hp: '081332115566', alamat: 'Jl. Sumbersari Gg. 2 No. 14, Sumbersari', lat: -7.9551, lng: 112.6127, buka: '06:30', tutup: '21:30', ikon: 'toko_oranye', durasiSlot: 60 },
  { id: 't-mitra', nama: 'Mitra Jaya Kertoraharjo', jenis: 'Minimarket', pemilik: 'Bambang Susilo', email: 'mitrajaya@selagi.id', hash: 'ed447d62423a80eda6a3970eccd0442baaa80f573bf29740d4f95d56b29fafc3', hp: '082145678901', alamat: 'Jl. Kertoraharjo No. 31, Ketawanggede', lat: -7.9502, lng: 112.6206, buka: '07:00', tutup: '22:00', ikon: 'toko_kuning', durasiSlot: 60 },
  { id: 't-amanah', nama: 'Toko Amanah Sigura-gura', jenis: 'Toko kelontong', pemilik: 'Ahmad Fauzi', email: 'amanah@selagi.id', hash: '900284c026b210af1d5abe8383c00c9e593821fe66d62b7c45c08d73b8996b4a', hp: '087755123456', alamat: 'Jl. Sigura-gura No. 5, Sumbersari', lat: -7.9562, lng: 112.6191, buka: '07:00', tutup: '21:00', ikon: 'toko_coklat', durasiSlot: 60 },
  { id: 't-darmo', nama: 'Warung Pak Darmo', jenis: 'Toko kelontong', pemilik: 'Sudarmo', email: 'pakdarmo@selagi.id', hash: '0cd3ef2a8530ac58db61bcc94c4ec9736fce0f9e69b47f7f73b8104d9e5ef837', hp: '081555667788', alamat: 'Jl. Kanjuruhan No. 22, Tlogomas', lat: -7.9352, lng: 112.6131, buka: '06:00', tutup: '20:00', ikon: 'toko_hijau', durasiSlot: 90 },
];

// Inventori per toko: [kunci katalog, sisa hari, stok, kebutuhan/hari, listing? (null|'aktif'|'draf'|'berakhir'), kuota]
const INVENTORI = {
  't-sinar': [
    ['mgp', 6, 40, 3, 'aktif', 24], ['mgo', 9, 48, 4, 'aktif', 20], ['mka', 5, 30, 3, 'aktif', 18], ['mcs', 3, 10, 2, 'aktif', 8],
    ['suc', 9, 36, 2, 'aktif', 16], ['rot', 2, 6, 3, 'aktif', 5], ['kop', 4, 14, 1, 'draf', 6], ['bis', 12, 20, 1, 'aktif', 10],
    ['teh', 1, 12, 3, 'aktif', 10], ['sos', 5, 8, 1, 'aktif', 6], ['oat', 40, 6, 1, null, 0], ['ser', 25, 9, 1, null, 0],
    ['yog', 3, 9, 2, 'aktif', 7], ['waf', 14, 22, 2, 'berakhir', 10], ['sar', 60, 24, 1, null, 0], ['jus', -1, 4, 1, null, 0],
    ['nug', -2, 3, 1, null, 0], ['cok', 0, 5, 1, null, 0], ['kri', 20, 0, 2, null, 0], ['kor', 45, 3, 1, null, 0], ['mks', 11, 4, 2, null, 0],
    ['suf', 16, 30, 1, null, 0], ['mck', 6, 12, 2, null, 0],
  ],
  't-berkah': [
    ['mks', 4, 26, 3, 'aktif', 15], ['mkr', 7, 18, 2, 'aktif', 12], ['mck', 2, 8, 2, 'aktif', 6], ['bub', 5, 10, 1, 'aktif', 8],
    ['teh', 6, 24, 3, 'aktif', 12], ['kri', 10, 15, 1, 'aktif', 8], ['suf', 3, 5, 1, 'aktif', 4], ['mgo', 30, 60, 5, null, 0],
  ],
  't-busri': [
    ['mgo', 3, 20, 3, 'aktif', 12], ['mka', 8, 25, 2, 'aktif', 12], ['suc', 2, 12, 2, 'aktif', 10], ['rot', 1, 4, 2, 'aktif', 4],
    ['cok', 9, 10, 1, 'aktif', 6], ['sar', 11, 12, 1, 'aktif', 6], ['kop', 20, 10, 1, null, 0],
  ],
  't-mitra': [
    ['nug', 4, 6, 1, 'aktif', 5], ['sos', 6, 10, 1, 'aktif', 6], ['kor', 13, 8, 1, 'aktif', 4], ['jus', 3, 12, 2, 'aktif', 8],
    ['yog', 2, 10, 2, 'aktif', 8], ['ser', 8, 7, 1, 'aktif', 4], ['waf', 5, 18, 2, 'aktif', 10], ['mgp', 12, 30, 2, 'aktif', 12],
  ],
  't-amanah': [
    ['mcs', 5, 14, 2, 'aktif', 10], ['mck', 9, 12, 1, 'aktif', 8], ['bub', 3, 8, 1, 'aktif', 6], ['teh', 2, 16, 3, 'aktif', 10],
    ['bis', 6, 9, 1, 'aktif', 6], ['mks', 13, 20, 2, 'aktif', 10],
  ],
  't-darmo': [
    ['mgo', 7, 30, 3, 'aktif', 14], ['kri', 4, 10, 1, 'aktif', 6], ['suc', 5, 16, 2, 'aktif', 8], ['oat', 9, 4, 1, 'aktif', 3],
    ['kop', 3, 8, 1, 'aktif', 6],
  ],
};

const BUNDLE = [
  { id: 'b-anakkos', tokoId: 't-sinar', nama: 'Paket Anak Kos Seminggu', desk: 'Stok makan seminggu untuk anak kos: mie goreng, mie kuah, dan susu cokelat.', items: [['mgo', 3], ['mka', 2], ['suc', 2]], harga: 19000, kuota: 6, gambar: 'mie_goreng' },
  { id: 'b-sarapan', tokoId: 't-sinar', nama: 'Paket Sarapan Hemat', desk: 'Roti tawar, susu cokelat, dan teh untuk sarapan praktis.', items: [['rot', 1], ['suc', 2], ['teh', 1]], harga: 16500, kuota: 3, gambar: 'roti' },
  { id: 'b-begadang', tokoId: 't-berkah', nama: 'Paket Begadang Tugas', desk: 'Mie cup, bubur instan, teh, dan keripik untuk menemani lembur tugas.', items: [['mck', 1], ['bub', 1], ['teh', 2], ['kri', 1]], harga: 21500, kuota: 4, gambar: 'mie_cup_kari' },
  { id: 'b-lauk', tokoId: 't-mitra', nama: 'Paket Lauk Praktis', desk: 'Nugget dan sosis untuk lauk cepat saji seminggu.', items: [['nug', 1], ['sos', 1]], harga: 42000, kuota: 3, gambar: 'nugget' },
];

const PEMBELI = ['Dimas Pratama', 'Salsa Aulia', 'Rizky Maulana', 'Nadia Putri', 'Fajar Nugroho', 'Aisyah Rahma', 'Bagas Saputra', 'Intan Permata', 'Yoga Prasetyo', 'Citra Ayu', 'Rendi Kurniawan', 'Laras Wulandari'];

function rng(seed) { let s = seed; return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }

export function buatSeed(now = Date.now()) {
  const r = rng(20261104);
  const today = startOfDay(now);
  const db = { pengguna: [], toko: [], produk: [], listing: [], bundle: [], pesanan: [], notif: [], laporan: [], terbuang: [], meta: [] };
  db.meta.push({ id: 'seed', versi: SEED_VERSI, dibuat: now });

  db.pengguna.push(
    { id: 'u-ringga', nama: 'Ringga Saputra', email: 'ringga@selagi.id', hash: 'fa119bd35d5300268859adc220b56ff6403621c248c7b0074517a133c3f2b84f', hp: '081233445566', lokasi: 'polinema', favorit: ['t-sinar', 't-berkah'], dibuat: now - 75 * DAY, demo: true },
    { id: 'u-dimas', nama: 'Dimas Pratama', email: 'dimas@selagi.id', hash: '5fcfd003f531cc257950cf0d8e3e2c6c005e207c02e293444ef1c663d044c0c9', hp: '085712340001', lokasi: 'ub', favorit: [], dibuat: now - 40 * DAY, demo: true },
    { id: 'u-salsa', nama: 'Salsa Aulia', email: 'salsa@selagi.id', hash: '3e733f993493cf0ca8fafd9bada31e412bcf33ae10a7d5cc951efbb7134c0056', hp: '085712340002', lokasi: 'um', favorit: [], dibuat: now - 30 * DAY, demo: true },
  );

  for (const t of TOKO) db.toko.push({ ...t, status: 'aktif', tutupSementara: false, hariLibur: [], dibuat: now - 90 * DAY, demo: true });

  const prodByKey = {};
  for (const [tokoId, rows] of Object.entries(INVENTORI)) {
    rows.forEach(([key, sisa, stok, keb, ls, kuota], i) => {
      const k = K[key];
      const pid = 'p-' + tokoId.slice(2) + '-' + key;
      const p = { id: pid, tokoId, nama: k[1], kategori: k[2], gambar: k[3], satuan: k[4], berat: k[5], hargaNormal: k[6], modal: k[7], stok, dipesan: 0, kebutuhan: keb, ed: ymd(today + sisa * DAY), jenisTanggal: k[2] === 'roti' || k[2] === 'susu' ? 'Baik digunakan sebelum' : 'Kedaluwarsa', deskripsi: DESKRIPSI[k[2]], dibuat: now - (20 + i) * DAY, diubah: now - (i % 5) * DAY };
      db.produk.push(p);
      prodByKey[tokoId + key] = p;
      if (ls) {
        const rek = rekomendasi(p, now);
        const terjual = ls === 'aktif' ? Math.min(kuota - 1, Math.floor(r() * kuota * 0.5)) : ls === 'berakhir' ? kuota : 0;
        db.listing.push({ id: 'l-' + tokoId.slice(2) + '-' + key, tokoId, produkId: pid, harga: rek.harga, diskon: rek.diskon, kuota, terjual, status: ls === 'berakhir' ? 'berakhir' : ls, mulai: now - (2 + (i % 3)) * DAY, berakhir: ls === 'berakhir' ? now - DAY : today + (Math.max(0, sisa) + 1) * DAY - 60000, dibuat: now - (3 + (i % 4)) * DAY });
      }
    });
  }

  for (const b of BUNDLE) {
    db.bundle.push({ id: b.id, tokoId: b.tokoId, nama: b.nama, desk: b.desk, gambar: b.gambar, items: b.items.map(([key, qty]) => ({ produkId: prodByKey[b.tokoId + key].id, qty })), harga: b.harga, kuota: b.kuota, terjual: Math.floor(b.kuota / 3), status: 'aktif', berakhir: null, dibuat: now - 2 * DAY });
  }

  // Riwayat pesanan selesai 30 hari terakhir (untuk laporan) dari pembeli umum.
  let no = 24500;
  const itemDari = (p, qty, harga) => ({ jenis: 'produk', refId: 'l-' + p.tokoId.slice(2) + p.id.slice(p.id.lastIndexOf('-')), produkId: p.id, nama: p.nama, gambar: p.gambar, qty, harga, hargaNormal: p.hargaNormal, berat: p.berat, modal: p.modal });
  for (const t of TOKO) {
    const prods = db.produk.filter((p) => p.tokoId === t.id);
    const perHari = t.id === 't-sinar' ? 3.4 : 1.6;
    for (let d = 30; d >= 0; d--) {
      const n = Math.max(0, Math.round(perHari * (0.55 + r() * 0.9)));
      for (let j = 0; j < n; j++) {
        const items = [];
        const m = 1 + Math.floor(r() * 3);
        for (let x = 0; x < m; x++) {
          const p = prods[Math.floor(r() * prods.length)];
          if (items.find((it) => it.produkId === p.id)) continue;
          const disk = [25, 30, 40, 50, 60][Math.floor(r() * 5)];
          items.push(itemDari(p, 1 + Math.floor(r() * 2), Math.round((p.hargaNormal * (1 - disk / 100)) / 100) * 100));
        }
        const total = items.reduce((s, it) => s + it.harga * it.qty, 0);
        const jamAmbil = today - d * DAY + (9 + Math.floor(r() * 11)) * 3600000 + Math.floor(r() * 4) * 900000;
        if (jamAmbil > now - 1800000) continue;
        const buyer = PEMBELI[Math.floor(r() * PEMBELI.length)];
        db.pesanan.push({
          id: 'o-h' + no, kode: 'SLG-' + no++, userId: 'umum', namaPembeli: buyer, hpPembeli: '0857' + Math.floor(10000000 + r() * 89999999), tokoId: t.id, items, subtotal: total, biayaLayanan: 0, total,
          metode: ['qris', 'qris', 'ewallet', 'transfer'][Math.floor(r() * 4)], status: 'selesai', slot: { mulai: jamAmbil - 1800000, selesai: jamAmbil + 1800000 }, pin: pin6(), dibuat: jamAmbil - 3 * 3600000, dibayar: jamAmbil - 3 * 3600000 + 60000,
          riwayat: [{ s: 'menunggu_konfirmasi', t: jamAmbil - 3 * 3600000 }, { s: 'disiapkan', t: jamAmbil - 2 * 3600000 }, { s: 'siap', t: jamAmbil - 3600000 }, { s: 'selesai', t: jamAmbil }],
          ulasan: r() < 0.35 ? { bintang: r() < 0.8 ? 5 : 4, teks: ['Produknya masih bagus, hemat banget!', 'Pengambilan cepat, kode langsung dicek.', 'Mantap buat akhir bulan.', 'Kemasan utuh, sesuai deskripsi.'][Math.floor(r() * 4)], t: jamAmbil + 3600000 } : null,
          komisi: Math.round(total * KOMISI),
        });
      }
    }
  }

  // Pesanan milik akun demo Ringga di Sinar Mart.
  const P = (key) => prodByKey['t-sinar' + key];
  const harga = (key) => db.listing.find((l) => l.produkId === P(key).id).harga;
  const mk = (id, status, items, extra) => {
    const total = items.reduce((s, it) => s + it.harga * it.qty, 0);
    return { id, kode: 'SLG-' + id.slice(2), userId: 'u-ringga', namaPembeli: 'Ringga Saputra', hpPembeli: '081233445566', tokoId: 't-sinar', items, subtotal: total, biayaLayanan: 0, total, metode: 'qris', status, pin: pin6(), komisi: Math.round(total * KOMISI), ulasan: null, ...extra };
  };
  const slotHariIni = (h) => ({ mulai: today + h * 3600000, selesai: today + (h + 1) * 3600000 });
  db.pesanan.push(
    mk('o-24818', 'siap', [itemDari(P('mgp'), 2, harga('mgp')), itemDari(P('suc'), 2, harga('suc'))], { slot: slotHariIni(17), dibuat: now - 3 * 3600000, dibayar: now - 3 * 3600000 + 60000, riwayat: [{ s: 'menunggu_konfirmasi', t: now - 3 * 3600000 }, { s: 'disiapkan', t: now - 2.6 * 3600000 }, { s: 'siap', t: now - 2 * 3600000 }] }),
    mk('o-24533', 'selesai', [itemDari(P('mgo'), 3, harga('mgo')), itemDari(P('teh'), 2, harga('teh'))], { slot: { mulai: today - 3 * DAY + 16 * 3600000, selesai: today - 3 * DAY + 17 * 3600000 }, dibuat: today - 3 * DAY + 11 * 3600000, dibayar: today - 3 * DAY + 11 * 3600000 + 60000, riwayat: [{ s: 'menunggu_konfirmasi', t: today - 3 * DAY + 11 * 3600000 }, { s: 'disiapkan', t: today - 3 * DAY + 12 * 3600000 }, { s: 'siap', t: today - 3 * DAY + 15 * 3600000 }, { s: 'selesai', t: today - 3 * DAY + 16.4 * 3600000 }], ulasan: { bintang: 5, teks: 'Mie dan tehnya masih bagus, hemat banget buat akhir bulan.', t: today - 3 * DAY + 18 * 3600000 } }),
    mk('o-24480', 'dibatalkan', [itemDari(P('kop'), 1, 9000)], { slot: { mulai: today - 6 * DAY + 19 * 3600000, selesai: today - 6 * DAY + 20 * 3600000 }, dibuat: today - 6 * DAY + 13 * 3600000, dibayar: today - 6 * DAY + 13 * 3600000 + 60000, alasan: 'Berubah pikiran', dibatalkanOleh: 'pembeli', riwayat: [{ s: 'menunggu_konfirmasi', t: today - 6 * DAY + 13 * 3600000 }, { s: 'dibatalkan', t: today - 6 * DAY + 13.5 * 3600000 }] }),
  );
  // Pesanan baru masuk dari pembeli lain (untuk dashboard toko).
  db.pesanan.push(
    { ...mk('o-24821', 'menunggu_konfirmasi', [itemDari(P('mka'), 3, harga('mka')), itemDari(P('rot'), 1, harga('rot'))], { slot: slotHariIni(19), dibuat: now - 25 * 60000, dibayar: now - 24 * 60000, riwayat: [{ s: 'menunggu_konfirmasi', t: now - 24 * 60000 }] }), userId: 'u-dimas', namaPembeli: 'Dimas Pratama', hpPembeli: '085712340001' },
    { ...mk('o-24820', 'disiapkan', [itemDari(P('yog'), 2, harga('yog')), itemDari(P('mcs'), 1, harga('mcs'))], { slot: slotHariIni(18), dibuat: now - 70 * 60000, dibayar: now - 69 * 60000, riwayat: [{ s: 'menunggu_konfirmasi', t: now - 69 * 60000 }, { s: 'disiapkan', t: now - 50 * 60000 }] }), userId: 'u-salsa', namaPembeli: 'Salsa Aulia', hpPembeli: '085712340002' },
  );
  // Barang yang dipesan tapi belum diambil → tercatat sebagai "dipesan" di produk.
  for (const o of db.pesanan) if (['menunggu_konfirmasi', 'disiapkan', 'siap'].includes(o.status)) for (const it of o.items) {
    const p = db.produk.find((x) => x.id === it.produkId); if (p) p.dipesan += it.qty;
  }

  db.notif.push(
    { id: 'n-1', ke: 'u:u-ringga', judul: 'Pesanan SLG-24818 siap diambil', isi: 'Tunjukkan kode QR atau PIN di Sinar Mart Soehat sebelum pukul 18.00.', link: { layar: 'pesanan', id: 'o-24818' }, t: now - 2 * 3600000, dibaca: false },
    { id: 'n-2', ke: 'u:u-ringga', judul: 'Promo di Sinar Mart Soehat', isi: 'Mie Goreng Pedas Level 3 diskon ' + db.listing.find((l) => l.id === 'l-sinar-mgp').diskon + '% selama stok ada.', link: { layar: 'toko', id: 't-sinar' }, t: now - 5 * 3600000, dibaca: false },
    { id: 'n-3', ke: 'u:u-ringga', judul: 'Pesanan SLG-24533 selesai', isi: 'Terima kasih sudah menyelamatkan makanan layak. Hematmu bertambah!', link: { layar: 'pesanan', id: 'o-24533' }, t: today - 3 * DAY + 16.5 * 3600000, dibaca: true },
    { id: 'n-4', ke: 't:t-sinar', judul: 'Pesanan baru SLG-24821', isi: 'Dimas Pratama memesan 2 produk, ambil hari ini 19.00–20.00.', link: { layar: 'pesanan', id: 'o-24821' }, t: now - 24 * 60000, dibaca: false },
    { id: 'n-5', ke: 't:t-sinar', judul: 'Roti Tawar Kemasan tinggal 2 hari', isi: 'Smart Inventory menyarankan diskon 60%. Segera tayangkan atau buat bundle.', link: { layar: 'inventori' }, t: now - 4 * 3600000, dibaca: false },
    { id: 'n-7', ke: 't:t-sinar', judul: '2 produk tidak layak jual', isi: 'Jus Jeruk 350 ml dan Nugget Ayam 500 g sudah melewati tanggal kedaluwarsa. Tarik dari rak dan catat sebagai terbuang.', link: { layar: 'inventori' }, t: now - 50 * 60000, dibaca: false },
    { id: 'n-8', ke: 't:t-sinar', judul: 'Stok Kornet Sapi menipis', isi: 'Sisa 3 kaleng, cukup ±3 hari. Saran restock 11 kaleng.', link: { layar: 'inventori' }, t: now - 7 * 3600000, dibaca: false },
    { id: 'n-9', ke: 't:t-sinar', judul: 'Cokelat Batang kedaluwarsa hari ini', isi: '5 batang belum ditawarkan. Tayangkan dengan diskon 65% sebelum toko tutup.', link: { layar: 'inventori' }, t: now - 2.5 * 3600000, dibaca: false },
    { id: 'n-6', ke: 't:t-sinar', judul: 'Ulasan baru ★5', isi: 'Ringga Saputra: "Mie dan tehnya masih bagus, hemat banget buat akhir bulan."', link: { layar: 'laporan' }, t: today - 3 * DAY + 18 * 3600000, dibaca: true },
  );

  db.terbuang.push(
    { id: 'w-1', tokoId: 't-sinar', produkId: 'p-sinar-jus', nama: 'Jus Jeruk 350 ml', qty: 2, modal: 7200, berat: 360, alasan: 'Kedaluwarsa sebelum terjual', t: now - 9 * DAY },
    { id: 'w-2', tokoId: 't-sinar', produkId: 'p-sinar-rot', nama: 'Roti Tawar Kemasan', qty: 1, modal: 13000, berat: 400, alasan: 'Kemasan rusak', t: now - 15 * DAY },
    { id: 'w-3', tokoId: 't-sinar', produkId: 'p-sinar-yog', nama: 'Yogurt Stroberi 150 ml', qty: 3, modal: 7600, berat: 155, alasan: 'Kedaluwarsa sebelum terjual', t: now - 4 * DAY },
    { id: 'w-4', tokoId: 't-sinar', produkId: 'p-sinar-mcs', nama: 'Mie Cup Rasa Soto 75 g', qty: 2, modal: 5300, berat: 75, alasan: 'Kemasan penyok/bocor', t: now - 22 * DAY },
  );
  return db;
}

export const KOLEKSI = ['pengguna', 'toko', 'produk', 'listing', 'bundle', 'pesanan', 'notif', 'laporan', 'terbuang', 'meta'];
