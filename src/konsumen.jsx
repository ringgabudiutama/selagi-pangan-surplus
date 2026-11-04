import React, { useEffect, useMemo, useState } from 'react';
import * as S from './store.js';
import * as A from './actions.js';
import { Ikon, Gbr, Kepala, Sheet, Konfirmasi, Pill, Stepper, Kosong, Bar, Bintang, Field, QR, useApp, useStore, useNow, img, InputSandi, PilihFoto } from './ui.jsx';
import { KATEGORI, namaKategori, labelSisa, STATUS_PESANAN, statusEfektif, berlangsung, hitungDampak, slotPickup, tokoBuka, BATAS_BAYAR_MS, statusProduk } from './smart.js';
import { rp, rpK, num, tgl, tglHari, jam, tglJam, relatif, fmtKm, menitJalan, jarakKm, sum, hpTampil, waLink, mapsLink, validHp, pad, startOfDay, DAY } from './util.js';
import { etalase, paket, lokasiDari, ratingToko, notifUntuk } from './data.js';
import { LOKASI } from './seed.js';

const useUser = () => { const { sesi } = useApp(); useStore(); return S.ambil('pengguna', sesi.id); };

// ================= Kartu produk =================
export function KartuProduk({ it, lebar }) {
  const { push } = useApp();
  const nama = it.jenis === 'produk' ? it.p.nama : it.b.nama;
  const g = it.jenis === 'produk' ? it.p.gambar : it.b.gambar;
  return (
    <button className={'kp' + (lebar ? ' lebar' : '')} onClick={() => push(it.jenis === 'produk' ? 'produk' : 'bundle', { id: it.id })}>
      <div className="gbr"><img src={img(g)} alt="" />{it.diskon > 0 ? <span className="pill diskon">-{it.diskon}%</span> : null}</div>
      <div className="bdy">
        <div className="nm dua-baris">{nama}</div>
        <div className="tk potong"><Ikon n="store" s={11} /> {it.t.nama} · {fmtKm(it.jarak)}</div>
        <div><span className="harga">{rp(it.harga)}</span> <span className="coret kecil">{rp(it.normal)}</span></div>
        <div className="bawah">
          <Pill tone={it.hari <= 3 ? 'bad' : it.hari <= 7 ? 'warn' : 'ok'} ikon="clock">{labelSisa(it.hari)}</Pill>
          <span className="kecil redup">Sisa {it.sisa}</span>
        </div>
      </div>
    </button>
  );
}

// ================= Beranda =================
export function Beranda() {
  const { push, tab, sesi } = useApp();
  const u = useUser(); const now = useNow();
  const loc = lokasiDari(u.lokasi);
  const [pilihLok, setPilihLok] = useState(false);
  const items = useMemo(() => etalase(u.lokasi, now), [S.getVersi(), u.lokasi, now]);
  const pk = useMemo(() => paket(u.lokasi, now), [S.getVersi(), u.lokasi, now]);
  const terdekat = [...items].sort((a, b) => a.jarak - b.jarak).slice(0, 8);
  const segera = [...items].filter((i) => i.hari <= 3).sort((a, b) => a.hari - b.hari).slice(0, 8);
  const dampak = hitungDampak(S.semua('pesanan').filter((o) => o.userId === u.id));
  const unread = notifUntuk('u:' + u.id).filter((n) => !n.dibaca).length;
  const ker = A.getKeranjang(u.id);
  const nKer = sum(ker.items, (i) => i.qty);
  const maks = items.reduce((m, i) => Math.max(m, i.diskon), 0);
  return (
    <div className="lebar">
      <div className="kepala">
        <img className="logo-kepala" src={img('mark')} alt="SELAGI" style={{ width: 34, height: 34, objectFit: 'contain', flex: 'none' }} />
        <button className="tumbuh" style={{ border: 0, background: 'none', textAlign: 'left', padding: 0 }} onClick={() => setPilihLok(true)}>
          <div className="kecil redup baris" style={{ gap: 4 }}><Ikon n="pin" s={13} /> Lokasi pickup</div>
          <div className="tebal baris" style={{ gap: 4 }}><span className="potong">{loc.nama}</span><Ikon n="down" s={16} /></div>
        </button>
        <button className="ikon-btn" onClick={() => push('notif')} aria-label="Notifikasi"><Ikon n="bell" s={20} />{unread ? <span className="titik">{unread}</span> : null}</button>
        <button className="ikon-btn" onClick={() => push('keranjang')} aria-label="Keranjang"><Ikon n="cart" s={20} />{nKer ? <span className="titik">{nKer}</span> : null}</button>
      </div>
      <div className="isi">
        <div>
          <h1 style={{ margin: '2px 0 2px', fontSize: 24 }}>Halo, {u.nama.split(' ')[0]}!</h1>
          <div className="redup">{items.length} makanan layak menunggu diselamatkan di sekitarmu.</div>
        </div>
        <button className="input-ikon" style={{ border: 0, padding: 0, background: 'none', textAlign: 'left' }} onClick={() => tab('explore')}>
          <Ikon n="search" s={18} /><div className="input redup" style={{ display: 'flex', alignItems: 'center' }}>Cari makanan favoritmu…</div>
        </button>
        <div className="hero-promo">
          <div className="eyebrow"><Ikon n="leaf" s={11} /> Selagi hari ini</div>
          <h3>Masih Layak, Lebih Hemat</h3>
          <p>Diskon hingga {maks}% untuk stok yang mendekati tanggal kedaluwarsa.</p>
          <button className="btn kecil" style={{ background: '#fff', color: 'var(--hijau)' }} onClick={() => push('jelajah', { urut: 'diskon' })}>Lihat promo</button>
          <div className="tumpuk">
            <div style={{ width: 70, height: 70, right: 10, top: 0 }}><img src={img('mie_goreng')} alt="" /></div>
            <div style={{ width: 52, height: 52, right: 84, top: 42 }}><img src={img('susu_coklat')} alt="" /></div>
            <div style={{ width: 58, height: 58, right: 16, top: 78 }}><img src={img('mie_cup_soto')} alt="" /></div>
          </div>
        </div>
        <button className="kartu mint baris" style={{ textAlign: 'left' }} onClick={() => tab('profil')}>
          <div className="ikon-bulat" style={{ background: '#fff' }}><Ikon n="leaf" s={18} /></div>
          <div className="tumbuh kecil"><b>{num(dampak.kg, 1)} kg makanan</b> sudah kamu selamatkan · hemat {rp(dampak.hemat)}</div>
          <Ikon n="right" s={16} />
        </button>
        <div className="judul-seksi"><h3>Kategori</h3></div>
        <div className="kategori">
          {KATEGORI.map((k) => <button key={k.id} onClick={() => push('jelajah', { kategori: k.id })}><span className="bulat"><img src={img(k.img)} alt="" /></span>{k.nama}</button>)}
        </div>
        {segera.length ? <>
          <div className="judul-seksi"><h3>Segera habis masa simpan</h3><button className="btn teks kecil" onClick={() => push('jelajah', { urut: 'segera' })}>Lihat semua</button></div>
          <div className="gulir-h">{segera.map((it) => <KartuProduk key={it.id} it={it} />)}</div>
        </> : null}
        {pk.length ? <>
          <div className="judul-seksi"><h3>Paket Hemat</h3><button className="btn teks kecil" onClick={() => push('paket')}>Lihat semua</button></div>
          <div className="gulir-h">{pk.map((it) => <KartuBundle key={it.id} it={it} />)}</div>
        </> : null}
        <div className="judul-seksi"><h3>Surplus terdekat</h3><button className="btn teks kecil" onClick={() => push('jelajah', { urut: 'jarak' })}>Lihat semua</button></div>
        {terdekat.length ? <div className="grid-produk">{terdekat.map((it) => <KartuProduk key={it.id} it={it} />)}</div> : <Kosong judul="Belum ada produk surplus" isi="Coba ganti lokasi pickup atau cek lagi nanti." />}
        <div className="judul-seksi"><h3>Toko di sekitarmu</h3></div>
        <TokoSekitar loc={loc} />
      </div>
      {pilihLok ? <PilihLokasi onClose={() => setPilihLok(false)} /> : null}
    </div>
  );
}
function TokoSekitar({ loc }) {
  const { push } = useApp(); useStore();
  const tokos = S.semua('toko').filter((t) => t.status === 'aktif').map((t) => ({ t, j: jarakKm(loc, t) })).sort((a, b) => a.j - b.j).slice(0, 6);
  return (
    <div className="menu-grup">
      {tokos.map(({ t, j }) => {
        const r = ratingToko(t.id); const buka = tokoBuka(t);
        return (
          <button key={t.id} className="menu-baris" onClick={() => push('toko', { id: t.id })}>
            <Gbr k={t.foto || t.ikon} className="gbr-kecil s" />
            <div className="tumbuh"><div className="potong">{t.nama}</div><div className="kecil redup">{fmtKm(j)} · {r.n ? '★ ' + num(r.nilai, 1) : 'Baru'} · <span style={{ color: buka ? 'var(--hijau)' : 'var(--bad)' }}>{buka ? 'Buka' : 'Tutup'}</span></div></div>
            <Ikon n="right" s={16} />
          </button>
        );
      })}
    </div>
  );
}
export function KartuBundle({ it }) {
  const { push } = useApp();
  return (
    <button className="kp lebar" onClick={() => push('bundle', { id: it.id })}>
      <div className="gbr" style={{ aspectRatio: 2.1 }}>
        <div className="baris" style={{ gap: 0, height: '100%', justifyContent: 'center' }}>
          {it.b.items.slice(0, 3).map((x, i) => { const p = S.ambil('produk', x.produkId); return <img key={i} src={img(p?.gambar)} alt="" style={{ width: 70, height: 70, marginLeft: i ? -16 : 0 }} />; })}
        </div>
        <span className="pill diskon">-{it.diskon}%</span>
      </div>
      <div className="bdy">
        <div className="baris kecil" style={{ gap: 6 }}><Pill tone="ok" ikon="gift">Paket {sum(it.b.items, (x) => x.qty)} item</Pill><span className="redup potong">{it.t.nama}</span></div>
        <div className="nm">{it.b.nama}</div>
        <div className="bawah"><div><span className="harga">{rp(it.harga)}</span> <span className="coret kecil">{rp(it.normal)}</span></div><span className="kecil redup">Sisa {it.sisa} paket</span></div>
      </div>
    </button>
  );
}

export function PilihLokasi({ onClose }) {
  const u = useUser(); const { toast } = useApp();
  return (
    <Sheet onClose={onClose}>
      <h3>Pilih lokasi pickup</h3>
      <div className="redup kecil">Toko dan jarak diurutkan dari lokasi ini.</div>
      <div className="menu-grup">
        {LOKASI.map((l) => (
          <button key={l.id} className="menu-baris" onClick={() => { S.ubah('pengguna', u.id, { lokasi: l.id }); toast('Lokasi diganti ke ' + l.nama); onClose(); }}>
            <div className="ikon-bulat"><Ikon n="pin" s={18} /></div>
            <div className="tumbuh"><div>{l.nama}</div><div className="kecil redup">{l.area}</div></div>
            {u.lokasi === l.id ? <Ikon n="checkc" s={20} style={{ color: 'var(--hijau)' }} /> : null}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

// ================= Jelajah / Explore =================
const URUT = [['rekomendasi', 'Rekomendasi'], ['jarak', 'Terdekat'], ['murah', 'Termurah'], ['diskon', 'Diskon terbesar'], ['segera', 'Segera habis']];
export function Jelajah({ kategori: k0 = 'semua', urut: u0 = 'rekomendasi', q: q0 = '', kembali }) {
  const u = useUser(); const now = useNow(); const { push } = useApp();
  const [q, setQ] = useState(q0); const [kat, setKat] = useState(k0); const [urut, setUrut] = useState(u0);
  const [filter, setFilter] = useState({ maksJarak: 0, minDiskon: 0, buka: false }); const [lihatFilter, setLihatFilter] = useState(false);
  const semua = useMemo(() => [...etalase(u.lokasi, now), ...paket(u.lokasi, now)], [S.getVersi(), u.lokasi, now]);
  const qq = q.trim().toLowerCase();
  let list = semua.filter((it) => {
    const nama = (it.jenis === 'produk' ? it.p.nama : it.b.nama).toLowerCase();
    if (qq && !nama.includes(qq) && !it.t.nama.toLowerCase().includes(qq)) return false;
    if (kat !== 'semua') { if (kat === 'paket') return it.jenis === 'bundle'; if (it.jenis !== 'produk' || it.p.kategori !== kat) return false; }
    if (filter.maksJarak && it.jarak > filter.maksJarak) return false;
    if (filter.minDiskon && it.diskon < filter.minDiskon) return false;
    if (filter.buka && !tokoBuka(it.t, now)) return false;
    return true;
  });
  const f = { jarak: (a, b) => a.jarak - b.jarak, murah: (a, b) => a.harga - b.harga, diskon: (a, b) => b.diskon - a.diskon, segera: (a, b) => a.hari - b.hari, rekomendasi: (a, b) => (b.diskon / 10 - b.jarak - b.hari / 3) - (a.diskon / 10 - a.jarak - a.hari / 3) };
  list = list.sort(f[urut]);
  const nFilter = (filter.maksJarak ? 1 : 0) + (filter.minDiskon ? 1 : 0) + (filter.buka ? 1 : 0);
  return (
    <div className="lebar">
      <div className="kepala">
        {kembali ? <button className="ikon-btn" onClick={kembali} aria-label="Kembali"><Ikon n="back" s={20} /></button> : <h2 style={{ flex: 'none' }}>Explore</h2>}
        <div className="input-ikon tumbuh"><Ikon n="search" s={18} /><input id="cari" className="input" style={{ minHeight: 42 }} placeholder="Cari produk, toko, atau kategori" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <button className="ikon-btn" style={nFilter ? { background: 'var(--hijau)', color: '#fff' } : null} onClick={() => setLihatFilter(true)} aria-label="Filter"><Ikon n="filter" s={20} /></button>
      </div>
      <div className="isi" style={{ gap: 10 }}>
        <div className="chips">
          {[['semua', 'Semua'], ...KATEGORI.map((k) => [k.id, k.nama]), ['paket', 'Paket Hemat']].map(([id, n]) => <button key={id} className={'chip' + (kat === id ? ' aktif' : '')} onClick={() => setKat(id)}>{n}</button>)}
        </div>
        <div className="chips">{URUT.map(([id, n]) => <button key={id} className={'chip' + (urut === id ? ' aktif' : '')} style={{ padding: '5px 11px', fontSize: 12 }} onClick={() => setUrut(id)}>{n}</button>)}</div>
        <div className="kecil redup">{list.length} hasil{qq ? ' untuk "' + q + '"' : ''}</div>
        {list.length ? <div className="grid-produk">{list.map((it) => it.jenis === 'produk' ? <KartuProduk key={it.id} it={it} /> : <KartuBundle key={it.id} it={it} />)}</div>
          : <Kosong ikon="search" judul="Tidak ada yang cocok" isi="Coba kata kunci lain, hapus filter, atau ganti lokasi pickup." aksi={<button className="btn garis kecil" onClick={() => { setQ(''); setKat('semua'); setFilter({ maksJarak: 0, minDiskon: 0, buka: false }); }}>Reset pencarian</button>} />}
      </div>
      {lihatFilter ? (
        <Sheet onClose={() => setLihatFilter(false)}>
          <h3>Filter</h3>
          <Field label="Jarak maksimal"><div className="chips">{[[0, 'Semua'], [1, '≤ 1 km'], [2, '≤ 2 km'], [3, '≤ 3 km']].map(([v, n]) => <button key={v} className={'chip' + (filter.maksJarak === v ? ' aktif' : '')} onClick={() => setFilter({ ...filter, maksJarak: v })}>{n}</button>)}</div></Field>
          <Field label="Diskon minimal"><div className="chips">{[[0, 'Semua'], [30, '≥ 30%'], [40, '≥ 40%'], [50, '≥ 50%']].map(([v, n]) => <button key={v} className={'chip' + (filter.minDiskon === v ? ' aktif' : '')} onClick={() => setFilter({ ...filter, minDiskon: v })}>{n}</button>)}</div></Field>
          <label className="cek"><input type="checkbox" checked={filter.buka} onChange={(e) => setFilter({ ...filter, buka: e.target.checked })} /> Hanya toko yang sedang buka</label>
          <div className="dua"><button className="btn garis" onClick={() => setFilter({ maksJarak: 0, minDiskon: 0, buka: false })}>Reset</button><button className="btn" onClick={() => setLihatFilter(false)}>Terapkan</button></div>
        </Sheet>
      ) : null}
    </div>
  );
}
export const JelajahLayar = (p) => { const { pop } = useApp(); return <Jelajah {...p} kembali={pop} />; };

// ================= Detail produk =================
export function DetailProduk({ id }) {
  const u = useUser(); const { push, pop, toast } = useApp(); const now = useNow();
  const it = etalase(u.lokasi, now).find((x) => x.id === id);
  const l = S.ambil('listing', id); const p = l && S.ambil('produk', l.produkId); const t = l && S.ambil('toko', l.tokoId);
  const [qty, setQty] = useState(1); const [konflik, setKonflik] = useState(null);
  if (!l || !p || !t) return <><Kepala judul="Produk" /><Kosong judul="Produk tidak ditemukan" /></>;
  const fav = (u.favorit || []).includes(t.id);
  const tersedia = !!it;
  const hari = it ? it.hari : 0;
  const tambah = (ganti) => {
    const r = A.tambahKeKeranjang(u.id, t.id, 'produk', l.id, qty, ganti);
    if (r.konflik) { setKonflik(r.tokoLama); return; }
    toast(qty + '× ' + p.nama + ' masuk keranjang', 'ok', { label: 'Lihat', go: () => push('keranjang') });
  };
  const diskon = Math.round((1 - l.harga / p.hargaNormal) * 100);
  return (
    <div>
      <div className="kepala" style={{ background: 'var(--soft)' }}>
        <button className="ikon-btn" onClick={pop} aria-label="Kembali"><Ikon n="back" s={20} /></button><span className="tumbuh" />
        <button className="ikon-btn" onClick={() => { A.toggleFavorit(u.id, t.id); toast(fav ? 'Toko dihapus dari favorit' : 'Toko disimpan ke favorit'); }} aria-label="Favorit toko"><Ikon n="heart" s={20} fill={fav ? 'var(--merah)' : 'none'} style={{ color: fav ? 'var(--merah)' : undefined }} /></button>
        <button className="ikon-btn" onClick={() => push('keranjang')} aria-label="Keranjang"><Ikon n="cart" s={20} /></button>
      </div>
      <div className="foto-produk" style={{ background: 'var(--soft)', display: 'grid', placeItems: 'center', padding: '4px 0 22px' }}><img src={img(p.gambar)} alt={p.nama} style={{ width: 210, height: 210, objectFit: 'contain' }} /></div>
      <div className="isi" style={{ paddingTop: 14 }}>
        <div className="baris"><span className="pill diskon">-{diskon}%</span><Pill tone="mute">{namaKategori(p.kategori)}</Pill><span className="tumbuh" /><span className="kecil redup">Diperbarui {relatif(p.diubah || l.dibuat)}</span></div>
        <h1 style={{ fontSize: 21, margin: 0 }}>{p.nama}</h1>
        <button className="baris kecil" style={{ border: 0, background: 'none', padding: 0, color: 'var(--hijau)', fontWeight: 700 }} onClick={() => push('toko', { id: t.id })}><Ikon n="store" s={15} />{t.nama} · {fmtKm(it?.jarak ?? jarakKm(lokasiDari(u.lokasi), t))}<Ikon n="right" s={14} /></button>
        <div className="baris" style={{ alignItems: 'baseline' }}><span className="harga" style={{ fontSize: 26 }}>{rp(l.harga)}</span><span className="coret">{rp(p.hargaNormal)}</span><Pill tone="ok">Hemat {rp(p.hargaNormal - l.harga)}</Pill></div>
        <div className="kartu warn baris">
          <Ikon n="cal" s={22} style={{ color: 'var(--warn)' }} />
          <div className="tumbuh"><div className="kecil tebal" style={{ color: 'var(--warn)', textTransform: 'uppercase', letterSpacing: '.04em' }}>{p.jenisTanggal || 'Baik digunakan sebelum'}</div>
            <div className="tebal">{tglHari(new Date(p.ed + 'T00:00'))}</div>
            <div className="kecil" style={{ color: 'var(--warn)' }}>{labelSisa(hari)} · listing berakhir {tglJam(l.berakhir)}</div></div>
        </div>
        <div>
          <div className="baris antara kecil"><span className="tebal">Sisa stok surplus</span><span className="redup tab-num">{it?.sisa ?? 0} dari {l.kuota} {p.satuan}</span></div>
          <Bar v={it?.sisa ?? 0} max={l.kuota} tone={(it?.sisa ?? 0) <= 3 ? 'warn' : ''} />
        </div>
        <div className="kartu">
          <div className="tebal" style={{ marginBottom: 4 }}>Info produk & keamanan pangan</div>
          <div className="redup">{p.deskripsi}</div>
          <div className="garis-h" style={{ margin: '10px 0' }} />
          <div className="baris kecil"><Ikon n="shield" s={16} style={{ color: 'var(--hijau)' }} /><span>Kemasan utuh berlabel. Cek tanggal di kemasan saat pengambilan. Produk lewat tanggal otomatis disembunyikan.</span></div>
        </div>
        <div className="kartu mint baris kecil"><Ikon n="hand" s={18} style={{ color: 'var(--hijau)' }} /><span><b>Self-pickup.</b> Ambil sendiri di toko sesuai slot yang kamu pilih. Tanpa kurir, tanpa ongkir.</span></div>
      </div>
      <div className="aksi-bawah">
        {tersedia ? <><Stepper v={qty} set={setQty} max={it.sisa} /><button className="btn tumbuh" onClick={() => tambah(false)}>Tambah · {rp(l.harga * qty)}</button></>
          : <button className="btn blok" disabled>Stok surplus sudah habis</button>}
      </div>
      {konflik ? <Konfirmasi judul="Ganti isi keranjang?" isi={'Keranjangmu berisi produk dari ' + (S.ambil('toko', konflik)?.nama || 'toko lain') + '. Satu pesanan hanya dari satu toko supaya bisa diambil sekaligus.'} ya="Ganti keranjang" onYa={() => { setKonflik(null); tambah(true); }} onTidak={() => setKonflik(null)} /> : null}
    </div>
  );
}

// ================= Detail bundle =================
export function DetailBundle({ id }) {
  const u = useUser(); const { push, toast } = useApp(); const now = useNow();
  const it = paket(u.lokasi, now).find((x) => x.id === id);
  const b = S.ambil('bundle', id); const t = b && S.ambil('toko', b.tokoId);
  const [qty, setQty] = useState(1); const [konflik, setKonflik] = useState(false);
  if (!b || !t) return <><Kepala judul="Paket" /><Kosong judul="Paket tidak ditemukan" /></>;
  const tambah = (ganti) => {
    const r = A.tambahKeKeranjang(u.id, t.id, 'bundle', b.id, qty, ganti);
    if (r.konflik) { setKonflik(true); return; }
    toast(b.nama + ' masuk keranjang', 'ok', { label: 'Lihat', go: () => push('keranjang') });
  };
  return (
    <div>
      <Kepala judul="Detail paket" putih />
      <div className="isi" style={{ paddingTop: 14 }}>
        <div className="kartu mint tumpuk-foto" style={{ display: 'flex', justifyContent: 'center', padding: 18 }}>
          {b.items.slice(0, 4).map((x, i) => { const p = S.ambil('produk', x.produkId); return <img key={i} src={img(p?.gambar)} alt="" style={{ width: 92, height: 92, marginLeft: i ? -22 : 0 }} />; })}
        </div>
        <div className="baris"><Pill tone="ok" ikon="gift">Surplus Bundle</Pill>{it ? <span className="pill diskon">-{it.diskon}%</span> : null}</div>
        <h1 style={{ fontSize: 21, margin: 0 }}>{b.nama}</h1>
        <button className="baris kecil" style={{ border: 0, background: 'none', padding: 0, color: 'var(--hijau)', fontWeight: 700 }} onClick={() => push('toko', { id: t.id })}><Ikon n="store" s={15} />{t.nama}<Ikon n="right" s={14} /></button>
        <div className="baris" style={{ alignItems: 'baseline' }}><span className="harga" style={{ fontSize: 26 }}>{rp(b.harga)}</span>{it ? <><span className="coret">{rp(it.normal)}</span><Pill tone="ok">Hemat {rp(it.normal - b.harga)}</Pill></> : null}</div>
        <div className="redup">{b.desk}</div>
        <div className="kartu">
          <div className="tebal">Isi paket</div>
          <div className="daftar">
            {b.items.map((x) => { const p = S.ambil('produk', x.produkId); if (!p) return null; return (
              <div key={x.produkId} className="item-baris"><Gbr k={p.gambar} className="gbr-kecil s" /><div className="tumbuh"><div className="tebal kecil">{x.qty}× {p.nama}</div><div className="kecil redup">{p.jenisTanggal}: {tgl(new Date(p.ed + 'T00:00'))}</div></div><span className="kecil coret">{rp(p.hargaNormal * x.qty)}</span></div>); })}
          </div>
        </div>
        {it ? <div><div className="baris antara kecil"><span className="tebal">Sisa paket</span><span className="redup">{it.sisa} dari {b.kuota}</span></div><Bar v={it.sisa} max={b.kuota} /></div> : null}
      </div>
      <div className="aksi-bawah">
        {it ? <><Stepper v={qty} set={setQty} max={it.sisa} /><button className="btn tumbuh" onClick={() => tambah(false)}>Tambah · {rp(b.harga * qty)}</button></> : <button className="btn blok" disabled>Paket sudah habis</button>}
      </div>
      {konflik ? <Konfirmasi judul="Ganti isi keranjang?" isi="Keranjangmu berisi produk dari toko lain. Satu pesanan hanya dari satu toko." ya="Ganti keranjang" onYa={() => { setKonflik(false); tambah(true); }} onTidak={() => setKonflik(false)} /> : null}
    </div>
  );
}
export function PaketHemat() {
  const u = useUser(); const now = useNow();
  const pk = paket(u.lokasi, now).sort((a, b) => a.jarak - b.jarak);
  return (<div className="lebar"><Kepala judul="Paket Hemat" sub="Surplus Bundle dari toko sekitar" /><div className="isi">
    <div className="kartu mint kecil">Paket berisi beberapa produk surplus dengan harga lebih murah daripada beli satuan. Dibuat toko lewat rekomendasi Smart Inventory.</div>
    {pk.length ? pk.map((it) => <KartuBundle key={it.id} it={it} />) : <Kosong ikon="gift" judul="Belum ada paket" />}
  </div></div>);
}

// ================= Halaman toko =================
export function HalamanToko({ id }) {
  const u = useUser(); const { toast } = useApp(); const now = useNow();
  const t = S.ambil('toko', id);
  if (!t) return <><Kepala judul="Toko" /><Kosong judul="Toko tidak ditemukan" /></>;
  const items = etalase(u.lokasi, now).filter((x) => x.t.id === id);
  const pk = paket(u.lokasi, now).filter((x) => x.t.id === id);
  const r = ratingToko(id); const buka = tokoBuka(t, now); const fav = (u.favorit || []).includes(id);
  const j = jarakKm(lokasiDari(u.lokasi), t);
  const ulasan = S.semua('pesanan').filter((o) => o.tokoId === id && o.ulasan).sort((a, b) => b.ulasan.t - a.ulasan.t).slice(0, 3);
  return (
    <div className="lebar">
      <Kepala judul={t.nama} putih kanan={<button className="ikon-btn" onClick={() => { A.toggleFavorit(u.id, id); toast(fav ? 'Dihapus dari favorit' : 'Disimpan ke favorit'); }} aria-label="Favorit"><Ikon n="heart" s={20} fill={fav ? 'var(--merah)' : 'none'} style={{ color: fav ? 'var(--merah)' : undefined }} /></button>} />
      <div className="isi" style={{ paddingTop: 14 }}>
        <div className="baris"><Gbr k={t.foto || t.ikon} className="gbr-kecil l" />
          <div className="tumbuh"><div className="tebal" style={{ fontSize: 17 }}>{t.nama}</div><div className="kecil redup">{t.jenis} · {fmtKm(j)} · ±{menitJalan(j)} mnt jalan kaki</div>
            <div className="baris kecil" style={{ gap: 6, marginTop: 2 }}>{r.n ? <><Bintang n={r.nilai} s={13} /><b>{num(r.nilai, 1)}</b><span className="redup">({r.n})</span></> : <span className="redup">Belum ada ulasan</span>}</div></div></div>
        <div className="grid3">
          <div className="stat"><span>Jam buka</span><b style={{ fontSize: 14 }}>{t.buka.replace(':', '.')}–{t.tutup.replace(':', '.')}</b></div>
          <div className="stat"><span>Status</span><b style={{ fontSize: 14, color: buka ? 'var(--hijau)' : 'var(--bad)' }}>{buka ? 'Buka' : 'Tutup'}</b></div>
          <div className="stat"><span>Surplus</span><b style={{ fontSize: 14 }}>{items.length + pk.length} item</b></div>
        </div>
        <div className="peta"><img src={img('peta')} alt="Peta lokasi toko" /></div>
        <div className="baris kecil atas"><Ikon n="pin" s={16} style={{ color: 'var(--hijau)', flex: 'none' }} /><span className="tumbuh">{t.alamat}, Malang</span></div>
        <div className="dua">
          <a className="btn garis kecil" href={mapsLink(t.lat, t.lng)} target="_blank" rel="noopener"><Ikon n="send" s={16} />Petunjuk arah</a>
          <a className="btn garis kecil" href={waLink(t.hp, 'Halo ' + t.nama + ', saya pengguna SELAGI.')} target="_blank" rel="noopener"><Ikon n="chat" s={16} />Chat toko</a>
        </div>
        {pk.length ? <><div className="judul-seksi"><h3>Paket hemat</h3></div>{pk.map((it) => <KartuBundle key={it.id} it={it} />)}</> : null}
        <div className="judul-seksi"><h3>Produk surplus</h3><span className="kecil redup">{items.length} produk</span></div>
        {items.length ? <div className="grid-produk">{items.map((it) => <KartuProduk key={it.id} it={it} />)}</div> : <Kosong judul="Belum ada produk surplus" isi="Toko ini belum menayangkan produk hari ini." />}
        {ulasan.length ? <><div className="judul-seksi"><h3>Ulasan pembeli</h3></div>
          <div className="kartu daftar">{ulasan.map((o) => <div key={o.id} style={{ padding: '10px 0' }}><div className="baris antara"><b className="kecil">{o.namaPembeli}</b><Bintang n={o.ulasan.bintang} s={12} /></div><div className="kecil">{o.ulasan.teks}</div><div className="kecil redup">{relatif(o.ulasan.t)}</div></div>)}</div></> : null}
      </div>
    </div>
  );
}

// ================= Keranjang =================
export function Keranjang() {
  const u = useUser(); const { push, toast } = useApp(); useStore();
  const k = A.getKeranjang(u.id);
  const rows = A.rincianKeranjang(k);
  const t = k.tokoId && S.ambil('toko', k.tokoId);
  const total = sum(rows, (r) => r.harga * r.qty), normal = sum(rows, (r) => r.hargaNormal * r.qty);
  const set = (i, qty) => { const items = [...k.items]; if (qty <= 0) items.splice(i, 1); else items[i] = { ...items[i], qty }; A.setKeranjang(u.id, { tokoId: items.length ? k.tokoId : null, items }); };
  const masalah = rows.find((r) => !r.ok);
  if (!rows.length) return <><Kepala judul="Keranjang" /><Kosong ikon="cart" judul="Keranjangmu masih kosong" isi="Temukan makanan layak dengan harga hemat di sekitarmu." aksi={<button className="btn" onClick={() => push('jelajah', {})}>Mulai belanja</button>} /></>;
  return (
    <div>
      <Kepala judul="Keranjang" sub={rows.length + ' item · 1 toko'} tengah />
      <div className="isi">
        {t ? <button className="kartu baris" style={{ textAlign: 'left' }} onClick={() => push('toko', { id: t.id })}><Gbr k={t.foto || t.ikon} className="gbr-kecil s" /><div className="tumbuh"><div className="tebal">{t.nama}</div><div className="kecil redup potong"><Ikon n="pin" s={12} /> {t.alamat}</div></div><Ikon n="right" s={16} /></button> : null}
        <div className="kartu daftar" style={{ paddingBlock: 0 }}>
          {rows.map((r, i) => (
            <div key={r.jenis + r.refId} className="item-baris">
              <Gbr k={r.gambar} />
              <div className="tumbuh">
                <div className="tebal kecil dua-baris">{r.nama}</div>
                {r.jenis === 'bundle' ? <Pill tone="ok" ikon="gift">Paket</Pill> : <div className="kecil redup">{r.ed ? labelSisa(Math.round((new Date(r.ed + 'T00:00') - startOfDay(Date.now())) / DAY)) : ''}</div>}
                <div><span className="harga">{rp(r.harga)}</span> <span className="coret kecil">{rp(r.hargaNormal)}</span></div>
                {!r.ok ? <div className="galat">{r.status !== 'aktif' ? 'Sudah tidak tersedia' : 'Tinggal ' + r.sisa}</div> : null}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                <button className="ikon-btn polos" style={{ width: 30, height: 30 }} onClick={() => set(i, 0)} aria-label="Hapus"><Ikon n="trash" s={18} /></button>
                <Stepper v={r.qty} set={(v) => set(i, v)} max={Math.max(1, r.sisa)} />
              </div>
            </div>
          ))}
        </div>
        <button className="btn teks kecil" style={{ alignSelf: 'flex-start' }} onClick={() => push('toko', { id: k.tokoId })}><Ikon n="plus" s={16} />Tambah produk lain dari toko ini</button>
        <div className="kartu mint baris kecil atas"><Ikon n="hand" s={18} style={{ color: 'var(--hijau)', flex: 'none' }} /><span><b>Self-pickup.</b> Pesanan diambil sendiri di toko sesuai waktu yang kamu pilih. Tidak ada ongkir.</span></div>
        <div className="kartu">
          <div className="baris antara"><span className="redup">Harga normal</span><span className="coret">{rp(normal)}</span></div>
          <div className="baris antara"><span className="redup">Hemat</span><span style={{ color: 'var(--hijau)', fontWeight: 700 }}>−{rp(normal - total)}</span></div>
          <div className="baris antara"><span className="redup">Biaya layanan</span><span>Gratis</span></div>
          <hr /><div className="baris antara"><b>Total</b><b className="harga" style={{ fontSize: 18 }}>{rp(total)}</b></div>
        </div>
      </div>
      <div className="aksi-bawah"><button className="btn blok" disabled={!!masalah} onClick={() => push('checkout')}>{masalah ? 'Perbaiki jumlah produk dulu' : 'Lanjut ke checkout · ' + rp(total)}</button></div>
    </div>
  );
}

// ================= Checkout =================
const METODE = [
  { id: 'qris', nama: 'QRIS', desk: 'Bayar pakai aplikasi bank atau e-wallet apa pun', ikon: 'qr' },
  { id: 'ewallet', nama: 'E-wallet', desk: 'GoPay, OVO, DANA, ShopeePay', ikon: 'wallet' },
  { id: 'transfer', nama: 'Transfer bank (VA)', desk: 'BCA, BRI, BNI, Mandiri', ikon: 'bank' },
];
export function Checkout() {
  const u = useUser(); const { push, ganti, toast } = useApp(); const now = useNow();
  const k = A.getKeranjang(u.id); const rows = A.rincianKeranjang(k); const t = S.ambil('toko', k.tokoId);
  const [slot, setSlot] = useState(null); const [metode, setMetode] = useState('qris'); const [catatan, setCatatan] = useState(''); const [err, setErr] = useState('');
  if (!t || !rows.length) return <><Kepala judul="Checkout" /><Kosong judul="Keranjang kosong" /></>;
  const hari = slotPickup(t, now);
  const total = sum(rows, (r) => r.harga * r.qty), normal = sum(rows, (r) => r.hargaNormal * r.qty);
  const edMin = rows.map((r) => r.ed).filter(Boolean).sort()[0];
  const bayar = () => {
    if (!slot) { setErr('Pilih waktu pickup dulu.'); document.getElementById('slot')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    try { const o = A.buatPesanan(u, k, { mulai: slot.mulai, selesai: slot.selesai }, metode, catatan); A.setKeranjang(u.id, { tokoId: null, items: [] }); ganti('bayar', { id: o.id }); }
    catch (e) { toast(e.message, 'bad'); }
  };
  return (
    <div>
      <Kepala judul="Checkout" tengah />
      <div className="isi">
        <div className="kartu">
          <div className="baris"><Gbr k={t.foto || t.ikon} className="gbr-kecil s" /><div className="tumbuh"><div className="tebal">{t.nama}</div><div className="kecil redup">{t.alamat}</div></div></div>
          <div className="garis-h" style={{ margin: '10px 0' }} />
          {rows.map((r) => <div key={r.refId} className="baris antara kecil" style={{ padding: '3px 0' }}><span className="tumbuh potong">{r.qty}× {r.nama}</span><b>{rp(r.harga * r.qty)}</b></div>)}
        </div>
        <div id="slot" className="kartu" style={err ? { borderColor: 'var(--merah)' } : null}>
          <div className="baris antara"><b>Waktu pickup</b><Pill tone="mute" ikon="clock">Slot {t.durasiSlot || 60} menit</Pill></div>
          {err ? <div className="galat" style={{ marginTop: 6 }}>{err}</div> : null}
          {hari.map((h) => (
            <div key={h.hari} style={{ marginTop: 10 }}>
              <div className="kecil tebal redup" style={{ marginBottom: 6 }}>{startOfDay(now) === h.hari ? 'Hari ini' : 'Besok'} · {tglHari(h.hari)}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {h.slots.map((s) => { const on = slot && slot.mulai === s.mulai; const lewatEd = edMin && s.mulai >= new Date(edMin + 'T00:00').getTime() + DAY; const mati = s.lewat || lewatEd; return <button key={s.mulai} disabled={mati} className={'chip' + (on ? ' aktif' : '')} style={{ padding: '7px 4px', fontSize: 12, opacity: mati ? 0.4 : 1 }} onClick={() => { setSlot(s); setErr(''); }}>{s.label}</button>; })}
              </div>
            </div>
          ))}
          <div className="hint" style={{ marginTop: 8 }}>Slot yang lewat batas kedaluwarsa produk otomatis tidak bisa dipilih.</div>
        </div>
        <div className="kartu">
          <b>Metode pembayaran</b>
          <div className="daftar" style={{ marginTop: 4 }}>
            {METODE.map((m) => <label key={m.id} className="item-baris" style={{ cursor: 'pointer' }}><div className="ikon-bulat"><Ikon n={m.ikon} s={18} /></div><div className="tumbuh"><div className="tebal">{m.nama}</div><div className="kecil redup">{m.desk}</div></div><input type="radio" name="metode" checked={metode === m.id} onChange={() => setMetode(m.id)} style={{ width: 20, height: 20, accentColor: 'var(--hijau)' }} /></label>)}
          </div>
        </div>
        <Field label="Catatan untuk toko (opsional)"><input id="catatan" className="input" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Contoh: saya ambil sepulang kuliah" maxLength={120} /></Field>
        <div className="kartu">
          <div className="baris antara"><span className="redup">Subtotal</span><span>{rp(total)}</span></div>
          <div className="baris antara"><span className="redup">Biaya layanan</span><span>Gratis</span></div>
          <div className="baris antara"><span className="redup">Kamu hemat</span><span style={{ color: 'var(--hijau)', fontWeight: 700 }}>{rp(normal - total)}</span></div>
          <hr /><div className="baris antara"><b>Total bayar</b><b className="harga" style={{ fontSize: 18 }}>{rp(total)}</b></div>
        </div>
        <div className="hint">Dana ditahan aman sampai pesanan kamu ambil. Kalau toko menolak, dana dikembalikan penuh.</div>
      </div>
      <div className="aksi-bawah"><button className="btn blok" onClick={bayar}>Bayar {rp(total)}</button></div>
    </div>
  );
}

// ================= Pembayaran (simulasi) =================
const EWALLET = ['GoPay', 'OVO', 'DANA', 'ShopeePay'];
const BANK = [['BCA', '3901'], ['BRI', '8880'], ['BNI', '8578'], ['Mandiri', '8952']];
export function Bayar({ id }) {
  const { ganti, toast, pop } = useApp(); useStore(); const now = useNow(1000);
  const o = S.ambil('pesanan', id);
  const [tahap, setTahap] = useState('tunggu'); const [ew, setEw] = useState('GoPay'); const [bank, setBank] = useState('BCA'); const [batal, setBatal] = useState(false);
  if (!o) return <><Kepala judul="Pembayaran" /><Kosong judul="Pesanan tidak ditemukan" /></>;
  const st = statusEfektif(o, now);
  const sisa = Math.max(0, BATAS_BAYAR_MS - (now - o.dibuat));
  if (st !== 'menunggu_bayar' && tahap !== 'cek') {
    if (st === 'gagal_bayar' || st === 'kedaluwarsa_bayar') return <BayarGagal o={o} st={st} />;
    if (st === 'dibatalkan') return <><Kepala judul="Pembayaran" /><Kosong ikon="x" judul="Pembayaran dibatalkan" aksi={<button className="btn" onClick={pop}>Kembali</button>} /></>;
    return <BayarBerhasil o={o} />;
  }
  const cek = (gagal) => {
    setTahap('cek');
    setTimeout(() => {
      try { if (gagal) A.bayarGagal(o.id, 'Saldo atau limit tidak mencukupi (simulasi).'); else A.bayarBerhasil(o.id); }
      catch (e) { toast(e.message, 'bad'); }
      setTahap('selesai');
    }, 1800);
  };
  if (tahap === 'cek') return (
    <div style={{ height: '100%', display: 'grid', placeItems: 'center' }}><div className="kosong"><div className="spin" /><h4>Memeriksa pembayaran…</h4><div>Jangan tutup halaman ini.</div></div></div>
  );
  const va = (BANK.find((b) => b[0] === bank) || BANK[0])[1] + o.hpPembeli.replace(/\D/g, '').slice(-8);
  const qrTeks = '00020101021226590013ID.CO.SELAGI.WWW0118' + o.kode + '520454115303360540' + String(o.total).length + o.total + '5802ID5906SELAGI6006MALANG6304' + o.id.slice(-4).toUpperCase();
  return (
    <div>
      <Kepala judul="Pembayaran" sub={o.kode} kembali={() => setBatal(true)} tengah />
      <div className="isi">
        <div className="kartu warn baris"><Ikon n="clock" s={20} style={{ color: 'var(--warn)' }} /><div className="tumbuh kecil">Selesaikan pembayaran dalam</div><b className="tab-num" style={{ color: 'var(--warn)', fontSize: 18 }}>{pad(Math.floor(sisa / 60000))}:{pad(Math.floor((sisa % 60000) / 1000))}</b></div>
        <div className="kartu" style={{ textAlign: 'center' }}><div className="redup kecil">Total pembayaran</div><div className="harga" style={{ fontSize: 28 }}>{rp(o.total)}</div></div>
        {o.metode === 'qris' ? (
          <div className="kartu" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <div className="baris" style={{ justifyContent: 'center' }}><b style={{ letterSpacing: '.1em' }}>QRIS</b><span className="kecil redup">· SELAGI Malang</span></div>
            <QR teks={qrTeks} size={200} />
            <ol className="kecil redup" style={{ textAlign: 'left', margin: 0, paddingLeft: 18 }}><li>Buka aplikasi bank atau e-wallet apa pun.</li><li>Pindai kode QR di atas.</li><li>Pastikan nominal {rp(o.total)}, lalu bayar.</li></ol>
          </div>
        ) : o.metode === 'ewallet' ? (
          <div className="kartu"><b>Pilih e-wallet</b><div className="grid2" style={{ marginTop: 8 }}>{EWALLET.map((e) => <button key={e} className={'chip' + (ew === e ? ' aktif' : '')} onClick={() => setEw(e)}>{e}</button>)}</div><div className="hint" style={{ marginTop: 8 }}>Kamu akan diminta konfirmasi di aplikasi {ew}.</div></div>
        ) : (
          <div className="kartu"><b>Pilih bank</b><div className="grid2" style={{ marginTop: 8 }}>{BANK.map(([b]) => <button key={b} className={'chip' + (bank === b ? ' aktif' : '')} onClick={() => setBank(b)}>{b}</button>)}</div>
            <div className="kartu mint" style={{ marginTop: 10 }}><div className="kecil redup">Nomor Virtual Account {bank}</div><div className="baris antara"><b className="tab-num" style={{ fontSize: 19, letterSpacing: '.04em' }}>{va}</b><button className="btn teks kecil" onClick={() => { navigator.clipboard?.writeText(va).then(() => toast('Nomor VA disalin'), () => toast('Salin manual: ' + va)); }}><Ikon n="copy" s={16} />Salin</button></div></div></div>
        )}
        <div className="kartu mint kecil baris atas"><Ikon n="info" s={18} style={{ color: 'var(--hijau)', flex: 'none' }} /><span>Ini <b>simulasi pembayaran</b> untuk demo. Tidak ada uang sungguhan yang ditarik. Pada versi produksi, status dikonfirmasi otomatis oleh payment gateway berizin Bank Indonesia.</span></div>
        <button className="btn teks kecil" style={{ alignSelf: 'center', color: 'var(--redup)' }} onClick={() => cek(true)}>Simulasikan pembayaran gagal</button>
      </div>
      <div className="aksi-bawah"><button className="btn blok" onClick={() => cek(false)}>{o.metode === 'ewallet' ? 'Bayar dengan ' + ew : 'Saya sudah bayar'}</button></div>
      {batal ? <Konfirmasi judul="Batalkan pembayaran?" isi="Pesanan ini akan dibatalkan dan produk kembali tersedia untuk pembeli lain." ya="Batalkan" tidak="Lanjut bayar" bahaya onYa={() => { A.batalkanPembeli(o.id, 'Dibatalkan saat pembayaran'); setBatal(false); pop(); }} onTidak={() => setBatal(false)} /> : null}
    </div>
  );
}
function BayarBerhasil({ o }) {
  const { ganti, resetKe } = useApp(); const t = S.ambil('toko', o.tokoId);
  return (
    <div className="isi" style={{ paddingTop: 40, alignItems: 'center', textAlign: 'center' }}>
      <div className="ikon-bulat" style={{ width: 84, height: 84, borderRadius: '50%', background: 'var(--hijau)', color: '#fff' }}><Ikon n="check" s={44} w={2.6} /></div>
      <h1 style={{ fontSize: 22, margin: 0 }}>Pembayaran berhasil!</h1>
      <div className="redup">Pesananmu sudah diteruskan ke {t?.nama}. Kamu akan diberi tahu saat pesanan siap diambil.</div>
      <div className="kartu" style={{ width: '100%', textAlign: 'left' }}>
        {[['No. pesanan', o.kode], ['Total', rp(o.total)], ['Metode', { qris: 'QRIS', ewallet: 'E-wallet', transfer: 'Transfer VA' }[o.metode]], ['Ambil', tglHari(o.slot.mulai) + ', ' + jam(o.slot.mulai) + '–' + jam(o.slot.selesai)]].map(([a, b]) => <div key={a} className="baris antara kecil" style={{ padding: '4px 0' }}><span className="redup">{a}</span><b>{b}</b></div>)}
      </div>
      <div className="kartu mint baris kecil" style={{ width: '100%', textAlign: 'left' }}><Ikon n="leaf" s={18} style={{ color: 'var(--hijau)' }} /><span>Kamu menyelamatkan <b>{num(sum(o.items, (i) => i.berat * i.qty) / 1000, 2)} kg</b> makanan dan hemat <b>{rp(sum(o.items, (i) => (i.hargaNormal - i.harga) * i.qty))}</b>.</span></div>
      <button className="btn blok" onClick={() => ganti('pesanan', { id: o.id })}>Lacak pesanan</button>
      <button className="btn garis blok" onClick={() => resetKe('beranda')}>Kembali ke beranda</button>
    </div>
  );
}
function BayarGagal({ o, st }) {
  const { resetKe, ganti } = useApp();
  return (
    <div className="isi" style={{ paddingTop: 40, alignItems: 'center', textAlign: 'center' }}>
      <div className="ikon-bulat" style={{ width: 84, height: 84, borderRadius: '50%', background: 'var(--bad-bg)', color: 'var(--bad)' }}><Ikon n="x" s={44} w={2.6} /></div>
      <h1 style={{ fontSize: 22, margin: 0 }}>{st === 'kedaluwarsa_bayar' ? 'Batas waktu bayar habis' : 'Pembayaran gagal'}</h1>
      <div className="redup">{o.alasan || 'Waktu 15 menit untuk membayar sudah lewat.'} Dana tidak ditagihkan.</div>
      <button className="btn blok" onClick={() => { const k = { tokoId: o.tokoId, items: o.items.map((i) => ({ jenis: i.jenis, refId: i.refId, qty: i.qty })) }; A.setKeranjang(o.userId, k); ganti('keranjang'); }}>Coba lagi</button>
      <button className="btn garis blok" onClick={() => resetKe('beranda')}>Kembali ke beranda</button>
    </div>
  );
}

// ================= Pesanan =================
export function PesananSaya() {
  const u = useUser(); const { push } = useApp(); const now = useNow();
  const [tabp, setTab] = useState('semua');
  const semua = S.semua('pesanan').filter((o) => o.userId === u.id).sort((a, b) => b.dibuat - a.dibuat);
  const kel = { semua: () => true, berlangsung: (o) => berlangsung(statusEfektif(o, now)), selesai: (o) => o.status === 'selesai', batal: (o) => ['dibatalkan', 'ditolak', 'gagal_bayar', 'kedaluwarsa_bayar'].includes(statusEfektif(o, now)) };
  const list = semua.filter(kel[tabp]);
  return (
    <div className="lebar">
      <div className="kepala"><h2>Pesanan Saya</h2></div>
      <div className="isi">
        <div className="chips">{[['semua', 'Semua'], ['berlangsung', 'Berlangsung'], ['selesai', 'Selesai'], ['batal', 'Dibatalkan']].map(([id, n]) => <button key={id} className={'chip' + (tabp === id ? ' aktif' : '')} onClick={() => setTab(id)}>{n}<span className="n">{semua.filter(kel[id]).length}</span></button>)}</div>
        {list.length ? list.map((o) => <KartuPesanan key={o.id} o={o} now={now} onClick={() => push(statusEfektif(o, now) === 'menunggu_bayar' ? 'bayar' : 'pesanan', { id: o.id })} />)
          : <Kosong ikon="receipt" judul="Belum ada pesanan" isi="Pesanan yang kamu buat akan muncul di sini." />}
      </div>
    </div>
  );
}
export function KartuPesanan({ o, now, onClick, sisi = 'konsumen' }) {
  const t = S.ambil('toko', o.tokoId); const st = statusEfektif(o, now); const s = STATUS_PESANAN[st] || { label: st, tone: 'mute' };
  return (
    <button className="kartu" style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8 }} onClick={onClick}>
      <div className="baris"><Gbr k={sisi === 'konsumen' ? (t?.foto || t?.ikon) : o.items[0]?.gambar} className="gbr-kecil s" /><div className="tumbuh"><div className="tebal potong">{sisi === 'konsumen' ? t?.nama : o.namaPembeli}</div><div className="kecil redup">{o.kode} · {tglJam(o.dibuat)}</div></div><Pill tone={s.tone}>{s.label}</Pill></div>
      <div className="kecil dua-baris">{o.items.map((i) => i.qty + '× ' + i.nama).join(', ')}</div>
      <div className="baris antara"><span className="kecil redup"><Ikon n="clock" s={12} /> Ambil {tglHari(o.slot.mulai).split(',')[0]}, {jam(o.slot.mulai)}–{jam(o.slot.selesai)}</span><b className="harga">{rp(o.total)}</b></div>
    </button>
  );
}

export function DetailPesanan({ id }) {
  const u = useUser(); const { push, toast, ganti } = useApp(); const now = useNow(); useStore();
  const o = S.ambil('pesanan', id);
  const [lihatPin, setLihatPin] = useState(false); const [batal, setBatal] = useState(false); const [alasan, setAlasan] = useState('Berubah pikiran');
  const [ulas, setUlas] = useState(false); const [bintang, setBintang] = useState(5); const [teks, setTeks] = useState(''); const [lapor, setLapor] = useState(false);
  if (!o) return <><Kepala judul="Pesanan" /><Kosong judul="Pesanan tidak ditemukan" /></>;
  const t = S.ambil('toko', o.tokoId); const st = statusEfektif(o, now); const s = STATUS_PESANAN[st];
  const urutan = ['menunggu_konfirmasi', 'disiapkan', 'siap', 'selesai'];
  const idx = urutan.indexOf(st);
  const waktu = (k) => (o.riwayat || []).find((r) => r.s === k)?.t;
  const desk = { menunggu_konfirmasi: 'Toko memeriksa pesananmu', disiapkan: 'Toko menyiapkan & mengemas produk', siap: 'Datang sesuai slot, tunjukkan kode', selesai: 'Pesanan sudah kamu terima' };
  const nama = { menunggu_konfirmasi: 'Menunggu konfirmasi', disiapkan: 'Disiapkan', siap: 'Siap diambil', selesai: 'Selesai' };
  const hemat = sum(o.items, (i) => (i.hargaNormal - i.harga) * i.qty);
  return (
    <div>
      <Kepala judul={o.kode} sub={tglHari(o.slot.mulai) + ' · ' + jam(o.slot.mulai) + '–' + jam(o.slot.selesai)} tengah kanan={<button className="ikon-btn" onClick={() => setLapor(true)} aria-label="Bantuan"><Ikon n="help" s={20} /></button>} />
      <div className="isi">
        <div className={'kartu ' + (s.tone === 'bad' ? 'bad' : 'hijau')} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div className="ikon-bulat" style={{ background: 'rgba(255,255,255,.18)', color: 'inherit' }}><Ikon n={s.tone === 'bad' ? 'x' : st === 'selesai' ? 'checkc' : 'box'} s={20} /></div>
          <div className="tumbuh"><div className="kecil" style={{ opacity: .8 }}>Status pesanan</div><div className="tebal" style={{ fontSize: 17 }}>{s.label}</div>
            {st === 'siap' ? <div className="kecil" style={{ opacity: .85 }}>Ambil sebelum {jam(o.slot.selesai)} WIB</div> : o.alasan && s.tone === 'bad' ? <div className="kecil">{o.alasan}{o.refund ? ' · dana ' + rp(o.refund) + ' dikembalikan' : ''}</div> : null}</div>
        </div>
        {s.tone !== 'bad' ? (
          <div className="kartu timeline">
            {urutan.map((k, i) => <div key={k} className={'tl' + (i < idx || st === 'selesai' ? ' ok' : i === idx ? ' ok now' : '')}><span className="dot">{i <= idx ? <Ikon n="check" s={13} w={3} /> : null}</span><div><b>{nama[k]}</b><small>{waktu(k) ? jam(waktu(k)) + ' WIB · ' : ''}{desk[k]}</small></div></div>)}
          </div>
        ) : null}
        {st === 'siap' ? (
          <div className="kartu" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
            <div className="baris antara" style={{ width: '100%' }}><b>Kode pickup</b><Pill tone="ok">Aktif</Pill></div>
            <QR teks={'SELAGI:' + o.id + ':' + o.pin} size={180} />
            <div className="kecil redup">atau sebutkan PIN</div>
            <div className="pin">{lihatPin ? o.pin.slice(0, 3) + ' ' + o.pin.slice(3) : '••• •••'}</div>
            <button className="btn teks kecil" onClick={() => setLihatPin(!lihatPin)}><Ikon n={lihatPin ? 'eyeoff' : 'eye'} s={16} />{lihatPin ? 'Sembunyikan' : 'Tampilkan PIN'}</button>
            <div className="hint">Tunjukkan QR atau PIN ke kasir. Jangan bagikan kode ini ke orang lain.</div>
          </div>
        ) : null}
        <div className="kartu">
          <div className="baris"><Gbr k={t?.foto || t?.ikon} className="gbr-kecil s" /><div className="tumbuh"><div className="tebal">{t?.nama}</div><div className="kecil redup">{t?.alamat}</div></div></div>
          <div className="peta" style={{ marginTop: 10 }}><img src={img('peta')} alt="Peta lokasi toko" /></div>
          <div className="dua" style={{ marginTop: 10 }}>
            <a className="btn garis kecil" href={mapsLink(t?.lat, t?.lng)} target="_blank" rel="noopener"><Ikon n="send" s={16} />Petunjuk arah</a>
            <a className="btn garis kecil" href={waLink(t?.hp || '', 'Halo ' + t?.nama + ', saya ' + o.namaPembeli + ' (pesanan ' + o.kode + ').')} target="_blank" rel="noopener"><Ikon n="chat" s={16} />Hubungi toko</a>
          </div>
          <div className="hint" style={{ marginTop: 6 }}>Nomor toko: {hpTampil(t?.hp || '')}</div>
        </div>
        <div className="kartu">
          <b>Rincian pesanan</b>
          <div className="daftar">{o.items.map((i) => <div key={i.refId} className="item-baris"><Gbr k={i.gambar} className="gbr-kecil s" /><div className="tumbuh kecil"><div className="tebal">{i.qty}× {i.nama}</div><span className="coret">{rp(i.hargaNormal * i.qty)}</span></div><b>{rp(i.harga * i.qty)}</b></div>)}</div>
          <hr /><div className="baris antara"><b>Total dibayar</b><b className="harga">{rp(o.total)}</b></div>
          <div className="baris antara kecil"><span className="redup">Hemat</span><span style={{ color: 'var(--hijau)', fontWeight: 700 }}>{rp(hemat)}</span></div>
          {o.catatan ? <div className="kecil redup" style={{ marginTop: 6 }}>Catatan: {o.catatan}</div> : null}
        </div>
        {o.ulasan ? <div className="kartu"><div className="baris antara"><b>Ulasanmu</b><Bintang n={o.ulasan.bintang} /></div><div className="kecil">{o.ulasan.teks || 'Tanpa komentar'}</div></div> : null}
      </div>
      <div className="aksi-bawah">
        {st === 'menunggu_konfirmasi' ? <button className="btn bahaya blok" onClick={() => setBatal(true)}>Batalkan pesanan</button>
          : st === 'selesai' && !o.ulasan ? <button className="btn blok" onClick={() => setUlas(true)}><Ikon n="star" s={18} />Beri ulasan</button>
          : st === 'selesai' || s.tone === 'bad' ? <button className="btn garis blok" onClick={() => { A.setKeranjang(u.id, { tokoId: o.tokoId, items: o.items.map((i) => ({ jenis: i.jenis, refId: i.refId, qty: i.qty })) }); ganti('keranjang'); }}>Pesan lagi</button>
          : <a className="btn garis blok" href={waLink(t?.hp || '', 'Halo, saya menanyakan pesanan ' + o.kode)} target="_blank" rel="noopener"><Ikon n="chat" s={18} />Hubungi toko</a>}
      </div>
      {batal ? <Konfirmasi judul="Batalkan pesanan?" isi={'Dana ' + rp(o.total) + ' dikembalikan ke metode pembayaranmu. Pesanan yang sudah diproses toko tidak bisa dibatalkan.'} ya="Ya, batalkan" tidak="Tidak" bahaya onYa={() => { try { A.batalkanPembeli(o.id, alasan); toast('Pesanan dibatalkan. Dana dikembalikan.'); } catch (e) { toast(e.message, 'bad'); } setBatal(false); }} onTidak={() => setBatal(false)}>
        <div className="chips" style={{ flexWrap: 'wrap' }}>{['Berubah pikiran', 'Salah pilih produk', 'Tidak bisa datang', 'Lainnya'].map((a) => <button key={a} className={'chip' + (alasan === a ? ' aktif' : '')} onClick={() => setAlasan(a)}>{a}</button>)}</div>
      </Konfirmasi> : null}
      {ulas ? <Sheet onClose={() => setUlas(false)}>
        <h3>Bagaimana pesananmu?</h3>
        <div className="bintang pilih" style={{ justifyContent: 'center' }}>{[1, 2, 3, 4, 5].map((i) => <button key={i} className={i <= bintang ? 'on' : ''} onClick={() => setBintang(i)} aria-label={i + ' bintang'}><Ikon n="star" s={34} fill={i <= bintang ? 'currentColor' : 'none'} /></button>)}</div>
        <textarea id="ulasan" className="input" placeholder="Ceritakan kondisi produk dan pengambilannya" value={teks} onChange={(e) => setTeks(e.target.value)} maxLength={200} />
        <button className="btn blok" onClick={() => { A.beriUlasan(o.id, bintang, teks.trim()); setUlas(false); toast('Terima kasih atas ulasanmu!'); }}>Kirim ulasan</button>
      </Sheet> : null}
      {lapor ? <FormLaporan pesananId={o.id} onClose={() => setLapor(false)} /> : null}
    </div>
  );
}

// ================= Profil =================
export function Profil() {
  const u = useUser(); const { push, keluarApp } = useApp(); const [keluar, setKeluar] = useState(false);
  const orders = S.semua('pesanan').filter((o) => o.userId === u.id);
  const d = hitungDampak(orders);
  return (
    <div>
      <div className="kepala"><h2>Profil</h2></div>
      <div className="isi">
        <div className="baris">
          {u.foto ? <img src={u.foto} alt="" style={{ width: 60, height: 60, borderRadius: '50%', objectFit: 'cover', flex: 'none' }} /> : <div className="ikon-bulat" style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--hijau)', color: '#fff', fontSize: 22, fontWeight: 700 }}>{u.nama.split(' ').map((x) => x[0]).slice(0, 2).join('')}</div>}
          <div className="tumbuh"><div className="tebal" style={{ fontSize: 18 }}>{u.nama}</div><div className="kecil redup">Member sejak {tgl(u.dibuat).split(' ').slice(1).join(' ')}</div></div>
          <button className="btn garis kecil" onClick={() => push('ubahProfil')}><Ikon n="edit" s={15} />Ubah</button>
        </div>
        <div className="menu-grup">{[['send', 'Email', u.email], ['phone', 'Nomor HP', hpTampil(u.hp)], ['pin', 'Lokasi pickup', lokasiDari(u.lokasi).nama]].map(([ik, l, v]) => <div key={l} className="menu-baris"><Ikon n={ik} s={18} style={{ color: 'var(--redup)' }} /><div className="tumbuh"><div className="kecil redup" style={{ fontWeight: 500 }}>{l}</div><div className="potong">{v}</div></div></div>)}</div>
        <div className="kartu hijau">
          <div className="baris kecil" style={{ gap: 6, color: 'var(--hijau-muda)', fontWeight: 700 }}><Ikon n="leaf" s={15} />Dampak kamu bersama SELAGI</div>
          <div className="grid3" style={{ marginTop: 10 }}>
            {[[rpK(d.hemat), 'total hemat'], [num(d.kg, 1) + ' kg', 'makanan diselamatkan'], [d.pickup, 'pickup selesai']].map(([a, b]) => <div key={b} style={{ background: 'rgba(255,255,255,.12)', borderRadius: 12, padding: 10 }}><div className="tebal tab-num" style={{ fontSize: 17 }}>{a}</div><div className="kecil" style={{ opacity: .8 }}>{b}</div></div>)}
          </div>
          <div className="kecil" style={{ marginTop: 10, opacity: .85 }}>Setara ±{num(d.co2, 1)} kg emisi CO₂e yang dicegah (estimasi).</div>
        </div>
        <div className="menu-grup">
          {[['receipt', 'Riwayat transaksi', () => push('riwayat')], ['heart', 'Toko favorit', () => push('favorit')], ['pin', 'Lokasi pickup', () => push('lokasi')], ['bell', 'Notifikasi', () => push('notif')]].map(([ik, n, f]) => <button key={n} className="menu-baris" onClick={f}><div className="ikon-bulat"><Ikon n={ik} s={18} /></div><span className="tumbuh">{n}</span><Ikon n="right" s={16} /></button>)}
        </div>
        <div className="menu-grup">
          {[['help', 'Bantuan & komplain', () => push('bantuan')], ['info', 'Tentang SELAGI', () => push('tentang')]].map(([ik, n, f]) => <button key={n} className="menu-baris" onClick={f}><div className="ikon-bulat"><Ikon n={ik} s={18} /></div><span className="tumbuh">{n}</span><Ikon n="right" s={16} /></button>)}
          <button className="menu-baris" style={{ color: 'var(--bad)' }} onClick={() => setKeluar(true)}><div className="ikon-bulat" style={{ background: 'var(--bad-bg)', color: 'var(--bad)' }}><Ikon n="logout" s={18} /></div><span className="tumbuh">Keluar</span></button>
        </div>
      </div>
      {keluar ? <Konfirmasi judul="Keluar dari akun?" isi="Keranjang tetap tersimpan di perangkat ini." ya="Keluar" bahaya onYa={keluarApp} onTidak={() => setKeluar(false)} /> : null}
    </div>
  );
}
export function UbahProfil() {
  const u = useUser(); const { pop, toast } = useApp();
  const [f, setF] = useState({ nama: u.nama, hp: u.hp, foto: u.foto || '' }); const [e, setE] = useState({});
  const [pw, setPw] = useState({ lama: '', baru: '' }); const [ePw, setEPw] = useState('');
  const simpan = () => {
    const er = {}; if (f.nama.trim().length < 3) er.nama = 'Nama minimal 3 huruf.'; if (!validHp(f.hp)) er.hp = 'Nomor HP tidak valid. Contoh: 081234567890';
    setE(er); if (Object.keys(er).length) return;
    S.ubah('pengguna', u.id, { nama: f.nama.trim(), hp: f.hp.replace(/[\s-]/g, ''), foto: f.foto || null }); toast('Profil disimpan'); pop();
  };
  return (<div><Kepala judul="Ubah profil" /><div className="isi">
    <PilihFoto nilai={f.foto} onChange={(v) => setF({ ...f, foto: v })} bulat label="Foto profil" ket="Opsional. Membantu kasir mengenali kamu saat pickup." maks={360} />
    <Field label="Nama lengkap" error={e.nama}><input id="pnama" className="input" value={f.nama} onChange={(x) => setF({ ...f, nama: x.target.value })} /></Field>
    <Field label="Email" hint="Email dipakai untuk masuk dan tidak bisa diubah."><input className="input" value={u.email} disabled /></Field>
    <Field label="Nomor HP" error={e.hp}><input id="php" className="input" inputMode="tel" value={f.hp} onChange={(x) => setF({ ...f, hp: x.target.value })} /></Field>
    <button className="btn blok" onClick={simpan}>Simpan profil</button>
    <hr /><b>Ganti kata sandi</b>
    <Field label="Kata sandi lama"><InputSandi id="pwl" value={pw.lama} onChange={(v) => setPw({ ...pw, lama: v })} placeholder="Kata sandi sekarang" /></Field>
    <Field label="Kata sandi baru" error={ePw}><InputSandi id="pwb" value={pw.baru} onChange={(v) => setPw({ ...pw, baru: v })} /></Field>
    <button className="btn garis blok" onClick={async () => { if (pw.baru.length < 6) return setEPw('Minimal 6 karakter.'); try { await A.gantiSandi('pengguna', u.id, pw.lama, pw.baru); setPw({ lama: '', baru: '' }); setEPw(''); toast('Kata sandi diganti'); } catch (x) { setEPw(x.message); } }}>Ganti kata sandi</button>
  </div></div>);
}
export function Riwayat() {
  const u = useUser(); const { push } = useApp(); const now = useNow();
  const list = S.semua('pesanan').filter((o) => o.userId === u.id && ['selesai', 'dibatalkan', 'ditolak'].includes(o.status)).sort((a, b) => b.dibuat - a.dibuat);
  const total = sum(list.filter((o) => o.status === 'selesai'), (o) => o.total);
  return (<div><Kepala judul="Riwayat transaksi" /><div className="isi">
    <div className="grid2"><div className="stat"><span>Total belanja</span><b>{rp(total)}</b></div><div className="stat"><span>Transaksi selesai</span><b>{list.filter((o) => o.status === 'selesai').length}</b></div></div>
    {list.length ? list.map((o) => <KartuPesanan key={o.id} o={o} now={now} onClick={() => push('pesanan', { id: o.id })} />) : <Kosong ikon="receipt" judul="Belum ada transaksi" />}
  </div></div>);
}
export function Favorit() {
  const u = useUser(); const { push } = useApp(); const loc = lokasiDari(u.lokasi);
  const list = (u.favorit || []).map((id) => S.ambil('toko', id)).filter(Boolean);
  return (<div><Kepala judul="Toko favorit" /><div className="isi">
    {list.length ? <div className="menu-grup">{list.map((t) => { const n = etalase(u.lokasi).filter((x) => x.t.id === t.id).length; return <button key={t.id} className="menu-baris" onClick={() => push('toko', { id: t.id })}><Gbr k={t.foto || t.ikon} className="gbr-kecil s" /><div className="tumbuh"><div>{t.nama}</div><div className="kecil redup">{fmtKm(jarakKm(loc, t))} · {n} produk surplus</div></div><Ikon n="right" s={16} /></button>; })}</div>
      : <Kosong ikon="heart" judul="Belum ada toko favorit" isi="Tekan ikon hati di halaman toko atau produk untuk menyimpan." />}
  </div></div>);
}
export function LokasiLayar() {
  const u = useUser(); const { toast } = useApp();
  return (<div><Kepala judul="Lokasi pickup" /><div className="isi">
    <div className="kecil redup">Lokasi ini dipakai untuk mengurutkan toko terdekat.</div>
    <div className="menu-grup">{LOKASI.map((l) => <button key={l.id} className="menu-baris" onClick={() => { S.ubah('pengguna', u.id, { lokasi: l.id }); toast('Lokasi diganti ke ' + l.nama); }}><div className="ikon-bulat"><Ikon n="pin" s={18} /></div><div className="tumbuh"><div>{l.nama}</div><div className="kecil redup">{l.area}</div></div>{u.lokasi === l.id ? <Ikon n="checkc" s={20} style={{ color: 'var(--hijau)' }} /> : null}</button>)}</div>
  </div></div>);
}
export function Notifikasi({ ke }) {
  const { push, sesi } = useApp(); useStore();
  const k = ke || (sesi.peran === 'konsumen' ? 'u:' : 't:') + sesi.id;
  const list = notifUntuk(k);
  useEffect(() => { const t = setTimeout(() => A.bacaSemuaNotif(k), 1500); return () => clearTimeout(t); }, [k]);
  return (<div><Kepala judul="Notifikasi" tengah /><div className="isi">
    {list.length ? <div className="menu-grup">{list.map((n) => <button key={n.id} className="menu-baris" style={{ alignItems: 'flex-start', background: n.dibaca ? 'var(--kartu)' : 'var(--mint-2)' }} onClick={() => n.link?.layar && n.link.layar !== 'beranda' && push(n.link.layar, n.link)}><div className="ikon-bulat"><Ikon n="bell" s={18} /></div><div className="tumbuh"><div className="tebal">{n.judul}</div><div className="kecil" style={{ fontWeight: 500 }}>{n.isi}</div><div className="kecil redup">{relatif(n.t)}</div></div></button>)}</div>
      : <Kosong ikon="bell" judul="Belum ada notifikasi" />}
  </div></div>);
}
export function FormLaporan({ pesananId, onClose }) {
  const u = useUser(); const { toast } = useApp();
  const [kat, setKat] = useState('Produk tidak sesuai'); const [isi, setIsi] = useState(''); const [e, setE] = useState('');
  return (<Sheet onClose={onClose}>
    <h3>Laporkan masalah</h3>
    <div className="chips" style={{ flexWrap: 'wrap' }}>{['Produk tidak sesuai', 'Produk rusak/kedaluwarsa', 'Toko tutup saat pickup', 'Masalah pembayaran', 'Lainnya'].map((a) => <button key={a} className={'chip' + (kat === a ? ' aktif' : '')} onClick={() => setKat(a)}>{a}</button>)}</div>
    <Field error={e}><textarea id="lapor" className="input" placeholder="Jelaskan masalahnya (minimal 10 karakter)" value={isi} onChange={(x) => setIsi(x.target.value)} maxLength={500} /></Field>
    <button className="btn blok" onClick={() => { if (isi.trim().length < 10) return setE('Jelaskan minimal 10 karakter supaya tim kami bisa membantu.'); A.kirimLaporan(u.id, pesananId, kat, isi.trim()); toast('Laporan terkirim. Kami balas dalam 1×24 jam.'); onClose(); }}>Kirim laporan</button>
  </Sheet>);
}
export function Bantuan() {
  const u = useUser(); const [form, setForm] = useState(false); useStore();
  const laporan = S.semua('laporan').filter((r) => r.userId === u.id).sort((a, b) => b.t - a.t);
  const faq = [['Bagaimana cara mengambil pesanan?', 'Datang ke toko sesuai slot pickup, lalu tunjukkan kode QR atau sebutkan PIN 6 digit di halaman pesanan. Kasir memverifikasi kodenya, lalu menyerahkan produk.'], ['Apakah produknya aman?', 'Yang dijual hanya pangan kemasan utuh berlabel yang belum lewat tanggal. Produk lewat tanggal otomatis disembunyikan oleh sistem.'], ['Bagaimana kalau toko menolak pesanan?', 'Dana dikembalikan penuh ke metode pembayaranmu dan kamu mendapat notifikasi.'], ['Bisakah membatalkan pesanan?', 'Bisa, selama toko belum mulai menyiapkan pesanan (status Menunggu konfirmasi).'], ['Kenapa tidak ada pengantaran?', 'Supaya harga tetap hemat. Ongkir sering hampir sama dengan harga produk surplus.']];
  const [buka, setBuka] = useState(0);
  return (<div><Kepala judul="Bantuan & komplain" /><div className="isi">
    <div className="menu-grup">{faq.map(([q, a], i) => <button key={q} className="menu-baris" style={{ flexDirection: 'column', alignItems: 'stretch' }} onClick={() => setBuka(buka === i ? -1 : i)}><div className="baris antara"><span>{q}</span><Ikon n={buka === i ? 'minus' : 'plus'} s={16} /></div>{buka === i ? <div className="kecil redup" style={{ fontWeight: 500 }}>{a}</div> : null}</button>)}</div>
    <button className="btn blok" onClick={() => setForm(true)}><Ikon n="chat" s={18} />Buat laporan baru</button>
    {laporan.length ? <><div className="judul-seksi"><h3>Laporanmu</h3></div>{laporan.map((r) => <div key={r.id} className="kartu"><div className="baris antara"><b className="kecil">{r.kategori}</b><Pill tone="info">Diterima</Pill></div><div className="kecil">{r.isi}</div><div className="kecil redup">{r.id.toUpperCase()} · {relatif(r.t)}</div></div>)}</> : null}
    <div className="kartu kecil"><b>Kontak SELAGI</b><div className="redup">Email: halo@selagi.id · WhatsApp: 0811-3300-2026 (jam kerja)</div></div>
  </div>{form ? <FormLaporan onClose={() => setForm(false)} /> : null}</div>);
}
export function Tentang() {
  const { toast } = useApp(); const [reset, setReset] = useState(false);
  return (<div><Kepala judul="Tentang SELAGI" /><div className="isi" style={{ alignItems: 'center', textAlign: 'center' }}>
    <img src={img('logo')} alt="SELAGI" style={{ width: 220, marginTop: 10 }} />
    <div className="redup">Selagi Layak, Selagi Hemat</div>
    <div className="kartu" style={{ textAlign: 'left' }}>SELAGI menghubungkan toko kelontong dan minimarket independen dengan pembeli di sekitarnya untuk menjual pangan instan surplus yang masih layak. Toko memantau stok dan tanggal kedaluwarsa lewat Smart Inventory, pembeli mendapat harga hemat, dan makanan layak tidak terbuang.</div>
    <div className="grid3" style={{ width: '100%' }}>{[['SDG 12.3', 'Kurangi limbah pangan'], ['SDG 8', 'Pertumbuhan UMKM'], ['B2B2C', 'Komisi 12%']].map(([a, b]) => <div key={a} className="stat"><b style={{ fontSize: 15 }}>{a}</b><span>{b}</span></div>)}</div>
    <div className="kecil redup">Versi 1.0 · Tim Arunika, Politeknik Negeri Malang</div>
    <button className="btn teks kecil" onClick={() => setReset(true)}><Ikon n="refresh" s={15} />Atur ulang data demo</button>
  </div>{reset ? <Konfirmasi judul="Atur ulang data demo?" isi="Produk, pesanan, dan akun baru diganti dengan data contoh." ya="Atur ulang" bahaya onYa={async () => { setReset(false); await S.resetData(); toast('Data demo dipulihkan'); }} onTidak={() => setReset(false)} /> : null}</div>);
}
