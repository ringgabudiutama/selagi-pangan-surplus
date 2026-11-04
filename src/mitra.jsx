import React, { useEffect, useMemo, useRef, useState } from 'react';
import jsQR from 'jsqr';
import * as S from './store.js';
import * as A from './actions.js';
import { Ikon, Gbr, Kepala, Sheet, Konfirmasi, Pill, Stepper, Kosong, Bar, Bintang, Field, QR, useApp, useStore, useNow, img, InputSandi, GrafikBatang, kecilkanGambar, PilihFoto } from './ui.jsx';
import { KATEGORI, namaKategori, GAMBAR_PRODUK, TIER, STATUS_INV, skorKesehatan, daftarTindakan, statusProduk, labelSisa, rekomendasi, hargaBulat, diterimaToko, persenModal, statusListing, sisaListing, stokBebas, sisaBundle, statusBundle, hargaNormalBundle, edBundle, tokoBuka, STATUS_PESANAN, statusEfektif, KOMISI, CO2_PER_KG } from './smart.js';
import { rp, rpK, num, tgl, tglPendek, tglHari, hariPendek, jam, tglJam, relatif, sum, ymd, parseYmd, startOfDay, DAY, sisaHari, validHp, hpTampil, waLink, clamp, pad } from './util.js';
import { ratingToko, notifUntuk } from './data.js';
import { DESKRIPSI } from './seed.js';
import { KartuPesanan } from './konsumen.jsx';

const useToko = () => { const { sesi } = useApp(); useStore(); return S.ambil('toko', sesi.id); };
const produkToko = (tid) => S.semua('produk').filter((p) => p.tokoId === tid);
const pesananToko = (tid) => S.semua('pesanan').filter((o) => o.tokoId === tid);
const bersih = (o) => Math.round(o.total * (1 - KOMISI));

const salam = (t) => { const h = new Date(t).getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; };
// ================= Beranda mitra =================
export function MitraBeranda() {
  const t = useToko(); const { push, tab, toast } = useApp(); const now = useNow();
  const [buang, setBuang] = useState(false);
  const os = pesananToko(t.id);
  const hariIni = os.filter((o) => o.status === 'selesai' && startOfDay((o.riwayat?.at(-1)?.t) || o.slot.mulai) === startOfDay(now));
  const baru = os.filter((o) => statusEfektif(o, now) === 'menunggu_konfirmasi');
  const disiapkan = os.filter((o) => o.status === 'disiapkan');
  const siap = os.filter((o) => o.status === 'siap');
  const ps = produkToko(t.id).map((p) => ({ p, st: statusProduk(p, now) }));
  const segera = ps.filter((x) => x.st.kode === 'segera').sort((a, b) => a.st.sisa - b.st.sisa);
  const kadaluarsa = ps.filter((x) => x.st.kode === 'kedaluwarsa' && x.p.stok > 0);
  const tayang = new Set(S.semua('listing').filter((l) => l.tokoId === t.id && statusListing(l, S.ambil('produk', l.produkId), now) === 'aktif').map((l) => l.produkId));
  const belumTayang = segera.filter((x) => !tayang.has(x.p.id) && stokBebas(x.p) > 0);
  const buka = tokoBuka(t, now);
  const unread = notifUntuk('t:' + t.id).filter((n) => !n.dibaca).length;
  const kg = sum(hariIni, (o) => sum(o.items, (i) => i.berat * (i.isi || 1) * i.qty)) / 1000;
  const inv = itemInventori(t.id, now); const aksiSemua = daftarTindakan(inv); const aksiTop = aksiSemua.slice(0, 3);
  return (
    <div className="lebar">
      <div className="kepala">
        <Gbr k={t.foto || t.ikon} className="gbr-kecil s" />
        <h2 style={{ fontSize: 17 }}><div className="sub">{salam(now)},</div>{t.nama}</h2>
        <button className="ikon-btn" onClick={() => push('notif')} aria-label="Notifikasi"><Ikon n="bell" s={20} />{unread ? <span className="titik">{unread}</span> : null}</button>
      </div>
      <div className="isi">
        <div className={'kartu baris ' + (buka ? 'mint' : 'warn')}>
          <div className="tumbuh"><div className="tebal">{t.tutupSementara ? 'Toko tutup sementara' : buka ? 'Toko sedang buka' : 'Di luar jam buka'}</div><div className="kecil redup">Jam pickup {t.buka.replace(':', '.')}–{t.tutup.replace(':', '.')} · slot {t.durasiSlot} menit</div></div>
          <label className="saklar"><input type="checkbox" checked={!t.tutupSementara} onChange={(e) => { S.ubah('toko', t.id, { tutupSementara: !e.target.checked }); toast(e.target.checked ? 'Toko dibuka. Produk tampil lagi.' : 'Toko ditutup sementara. Produk disembunyikan dari pembeli.'); }} /><i /></label>
        </div>
        {kadaluarsa.length ? <div className="kartu bad baris atas"><Ikon n="alert" s={22} style={{ color: 'var(--bad)', flex: 'none' }} /><div className="tumbuh"><div className="tebal">Peringatan masa simpan</div><div className="kecil">{kadaluarsa[0].p.nama}{kadaluarsa.length > 1 ? ' dan ' + (kadaluarsa.length - 1) + ' produk lain' : ''} sudah melewati batas masa simpan. Tarik dari rak dan catat sebagai produk terbuang.</div><button className="btn kecil" style={{ background: 'var(--bad)', marginTop: 8 }} onClick={() => setBuang(true)}>Catat terbuang</button></div></div> : null}
        <KartuKesehatan items={inv} ringkas onKlik={() => tab('inventori')} />
        {aksiTop.length ? <div className="kartu">
          <div className="baris antara"><b>Saran Smart Inventory</b><button className="btn teks kecil" onClick={() => tab('inventori')}>Lihat semua ({aksiSemua.length})</button></div>
          <div className="daftar">{aksiTop.map((a) => <button key={a.kode + a.x.p.id} className="item-baris" onClick={() => tab('inventori')}><div className={'ikon-bulat nada-' + a.tone}><Ikon n={a.ikon} s={18} /></div><div className="tumbuh"><div className="tebal kecil potong">{a.judul}</div><div className="kecil redup dua-baris">{a.isi}</div></div><Ikon n="right" s={16} /></button>)}</div>
        </div> : null}
        <div className="grid2">
          <button className="stat ubin" onClick={() => tab('inventori')}><Ikon n="box" s={20} /><b>{ps.length}</b><span>Total produk</span><small>{ps.filter((x) => x.p.stok > 0).length} ada stok</small></button>
          <button className="stat ubin" onClick={() => tab('inventori', { seg: 'katalog' })}><Ikon n="tag" s={20} /><b>{sum([...tayang].map((id) => S.ambil('produk', id)), (p) => stokBebas(p))} unit</b><span>Stok surplus aktif</span><small>{tayang.size} listing</small></button>
          <button className="stat ubin" onClick={() => tab('inventori')}><Ikon n="clock" s={20} style={{ color: 'var(--warn)' }} /><b>{segera.length}</b><span>Mendekati kedaluwarsa</span><small>≤ 7 hari</small></button>
          <button className="stat ubin" onClick={() => tab('pesanan', { sub: 'baru' })}><Ikon n="receipt" s={20} /><b style={{ color: baru.length ? 'var(--merah)' : undefined }}>{baru.length + disiapkan.length + siap.length}</b><span>Pesanan aktif</span><small>{baru.length} baru · {siap.length} siap ambil</small></button>
          <button className="stat ubin" onClick={() => push('laporan')}><Ikon n="leaf" s={20} /><b>{hariIni.length} pickup</b><span>Selesai hari ini</span><small>{num(kg, 1)} kg diselamatkan</small></button>
          <button className="stat ubin hijau" onClick={() => push('laporan')}><Ikon n="wallet" s={20} /><b>{rpK(sum(hariIni, bersih))}</b><span>Pendapatan bersih hari ini</span><small>setelah komisi 12%</small></button>
        </div>
        <div className="grid2">
          <button className="btn" onClick={() => push('verifikasi')}><Ikon n="scan" s={18} />Verifikasi pickup</button>
          <button className="btn lembut" onClick={() => push('formProduk', {})}><Ikon n="plus" s={18} />Tambah produk</button>
        </div>
        {baru.length ? <>
          <div className="judul-seksi"><h3>Pesanan baru</h3><button className="btn teks kecil" onClick={() => tab('pesanan', { sub: 'baru' })}>Semua</button></div>
          {baru.slice(0, 3).map((o) => <KartuPesanan key={o.id} o={o} now={now} sisi="mitra" onClick={() => push('pesanan', { id: o.id })} />)}
        </> : null}
        <div className="judul-seksi"><h3>Peringatan masa simpan</h3><button className="btn teks kecil" onClick={() => tab('inventori')}>Inventori</button></div>
        {segera.length ? <div className="kartu daftar" style={{ paddingBlock: 0 }}>
          {segera.slice(0, 5).map(({ p, st }) => { const rek = rekomendasi(p, now); return (
            <div key={p.id} className="item-baris">
              <Gbr k={p.gambar} className="gbr-kecil s" />
              <div className="tumbuh"><div className="tebal kecil potong">{p.nama}</div><div className="kecil"><span style={{ color: st.sisa <= 3 ? 'var(--bad)' : 'var(--warn)', fontWeight: 700 }}>{labelSisa(st.sisa)}</span> <span className="redup">· stok {p.stok} · saran −{rek.diskon}%</span></div></div>
              {tayang.has(p.id) ? <Pill tone="ok">Tayang</Pill> : <button className="btn kecil lembut" onClick={() => push('formListing', { produkId: p.id })}>Tayangkan</button>}
            </div>); })}
        </div> : <Kosong ikon="checkc" judul="Semua produk aman" isi="Tidak ada produk yang kedaluwarsa dalam 7 hari." />}
        {belumTayang.length > 1 ? <button className="btn garis blok" onClick={() => { const n = A.sarankanListingSemua(t.id); toast(n + ' produk ditayangkan dengan harga rekomendasi'); }}><Ikon n="sparkle" s={18} />Tayangkan {belumTayang.length} produk dengan harga rekomendasi</button> : null}
        <button className="btn teks kecil" style={{ alignSelf: 'center' }} onClick={() => setBuang(true)}><Ikon n="trash" s={16} />Catat stok terbuang</button>
      </div>
      {buang ? <CatatTerbuang onClose={() => setBuang(false)} pilihan={kadaluarsa.map((x) => x.p.id)} /> : null}
    </div>
  );
}

function CatatTerbuang({ onClose, pilihan = [], produkId, semua }) {
  const t = useToko(); const { toast } = useApp();
  const ps = produkToko(t.id).filter((p) => stokBebas(p) > 0).sort((a, b) => a.ed.localeCompare(b.ed));
  const [pid, setPid] = useState(produkId || pilihan[0] || ps[0]?.id);
  const p = S.ambil('produk', pid);
  const [qty, setQty] = useState(() => (semua && p ? Math.max(1, stokBebas(p)) : 1)); const [alasan, setAlasan] = useState('Kedaluwarsa sebelum terjual');
  if (!ps.length) return <Sheet onClose={onClose}><h3>Catat stok terbuang</h3><Kosong judul="Tidak ada stok yang bisa dicatat" /></Sheet>;
  return (
    <Sheet onClose={onClose}>
      <h3>Catat stok terbuang</h3>
      <div className="kecil redup">Dipakai untuk laporan food waste dan mengurangi stok fisik.</div>
      <Field label="Produk"><select id="buangProduk" className="input" value={pid} onChange={(e) => { setPid(e.target.value); setQty(1); }}>{ps.map((x) => <option key={x.id} value={x.id}>{x.nama} · stok {stokBebas(x)} · {labelSisa(sisaHari(x.ed))}</option>)}</select></Field>
      <div className="baris antara"><b>Jumlah</b><Stepper v={qty} set={setQty} max={stokBebas(p)} /></div>
      <div className="chips" style={{ flexWrap: 'wrap' }}>{['Kedaluwarsa sebelum terjual', 'Kemasan rusak', 'Penyimpanan tidak sesuai', 'Lainnya'].map((a) => <button key={a} className={'chip' + (alasan === a ? ' aktif' : '')} onClick={() => setAlasan(a)}>{a}</button>)}</div>
      <div className="kartu warn kecil">Kerugian modal: <b>{rp((p?.modal || 0) * qty)}</b> · {num(((p?.berat || 0) * qty) / 1000, 2)} kg</div>
      <button className="btn bahaya blok" onClick={() => { const q = A.catatTerbuang(t.id, pid, qty, alasan); toast(q + ' ' + (p.satuan || 'pcs') + ' ' + p.nama + ' dicatat terbuang'); onClose(); }}>Catat terbuang</button>
    </Sheet>
  );
}

// ================= Smart Inventory =================
function SegInv({ seg, set }) {
  return <div className="segmen">{[['stok', 'Stok', 'box'], ['katalog', 'Katalog', 'tag'], ['bundle', 'Bundle', 'gift']].map(([k, n, ik]) => <button key={k} className={seg === k ? 'aktif' : ''} onClick={() => set(k)}><Ikon n={ik} s={15} />{n}</button>)}</div>;
}
export function InventoriTab({ seg: s0 = 'stok' }) {
  const [seg, setSeg] = useState(s0);
  useEffect(() => setSeg(s0), [s0]);
  const el = <SegInv seg={seg} set={setSeg} />;
  return seg === 'stok' ? <Inventori seg={el} /> : <Katalog key={seg} seg={el} sub={seg === 'bundle' ? 'bundle' : 'aktif'} />;
}
export const itemInventori = (tid, now) => {
  const tayang = new Set(S.semua('listing').filter((l) => l.tokoId === tid && statusListing(l, S.ambil('produk', l.produkId), now) === 'aktif').map((l) => l.produkId));
  return produkToko(tid).map((p) => ({ p, st: statusProduk(p, now), tayang: tayang.has(p.id) }));
};
export function KartuKesehatan({ items, ringkas, onKlik }) {
  const skor = skorKesehatan(items);
  const n = (k) => items.filter((x) => x.st.kode === k).length;
  const warna = skor >= 80 ? '#82c785' : skor >= 60 ? '#f0c062' : '#ff9b8f';
  const ket = skor >= 80 ? 'Stok sehat. Pertahankan!' : skor >= 60 ? 'Ada beberapa produk yang perlu ditindaklanjuti.' : 'Banyak stok berisiko terbuang. Segera tindak lanjuti.';
  return (
    <button className="kartu hijau kesehatan" onClick={onKlik} style={{ textAlign: 'left' }}>
      <div className="cincin" style={{ background: `conic-gradient(${warna} ${skor * 3.6}deg, rgba(255,255,255,.18) 0)` }}><div><b>{skor}</b><small>/100</small></div></div>
      <div className="tumbuh">
        <div className="baris kecil" style={{ gap: 6, color: 'var(--hijau-muda)', fontWeight: 500 }}><Ikon n="sparkle" s={14} />Smart Inventory</div>
        <div style={{ fontSize: 17, fontWeight: 500, margin: '2px 0' }}>Kesehatan stok {skor >= 80 ? 'baik' : skor >= 60 ? 'cukup' : 'perlu perhatian'}</div>
        <div className="kecil" style={{ opacity: .85 }}>{ket}</div>
        {!ringkas ? null : <div className="kecil" style={{ marginTop: 6, opacity: .9 }}>{n('kedaluwarsa')} tidak layak · {n('segera')} segera kedaluwarsa · {n('menipis') + n('habis')} perlu restock</div>}
      </div>
      {ringkas ? <Ikon n="right" s={18} /> : null}
    </button>
  );
}
function SheetRestock({ p, st, onClose }) {
  const { toast } = useApp(); const [qty, setQty] = useState(st?.restock || 10); const [ed, setEd] = useState(ymd(Date.now() + 60 * DAY));
  return (
    <Sheet onClose={onClose}>
      <h3>Tambah stok</h3>
      <div className="baris"><Gbr k={p.gambar} className="gbr-kecil s" /><div className="tumbuh"><div className="tebal">{p.nama}</div><div className="kecil redup">Stok sekarang {p.stok} · laku ±{p.kebutuhan}/hari</div></div></div>
      <div className="baris antara"><b>Jumlah masuk</b><Stepper v={qty} set={setQty} min={1} max={999} /></div>
      {p.stok <= 0 || st?.kode === 'kedaluwarsa' ? <Field label="Tanggal kedaluwarsa stok baru"><input type="date" className="input" value={ed} onChange={(e) => setEd(e.target.value)} /></Field> : <div className="hint">Saran Smart Inventory: {st?.restock || qty} {p.satuan} untuk kebutuhan 2 minggu.</div>}
      <button className="btn blok" onClick={() => { if (p.stok <= 0) S.ubah('produk', p.id, { stok: qty, ed, diubah: Date.now() }); else A.ubahStok(p.id, qty); toast(qty + ' ' + (p.satuan || 'unit') + ' ' + p.nama + ' ditambahkan'); onClose(); }}>Simpan stok</button>
    </Sheet>
  );
}
export function Inventori({ seg }) {
  const t = useToko(); const { push } = useApp(); const now = useNow();
  const [f, setF] = useState('semua'); const [q, setQ] = useState(''); const [buang, setBuang] = useState(null); const [restock, setRestock] = useState(null); const [semuaAksi, setSemuaAksi] = useState(false);
  const items = itemInventori(t.id, now).sort((a, b) => a.st.sisa - b.st.sisa);
  const hit = (k) => items.filter((x) => x.st.kode === k).length;
  const risiko = sum(items.filter((x) => ['segera', 'berlebih', 'kedaluwarsa'].includes(x.st.kode)), (x) => x.p.modal * (x.st.kode === 'berlebih' ? x.st.lebih : stokBebas(x.p)));
  const aksi = daftarTindakan(items);
  const jalankan = (a) => {
    const p = a.x.p;
    if (a.kode === 'buang') setBuang(p.id);
    else if (a.kode === 'tayang') push('formListing', { produkId: p.id });
    else if (a.kode === 'bundle') push('formBundle', { awal: p.id });
    else if (a.kode === 'restock') setRestock(a.x);
  };
  const lini = items.filter((x) => x.p.stok > 0 && x.st.sisa <= 14).sort((a, b) => a.st.sisa - b.st.sisa);
  const list = items.filter((x) => (f === 'semua' || x.st.kode === f) && (!q || x.p.nama.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="lebar">
      <div className="kepala"><h2>Smart Inventory<div className="sub">Stok & masa simpan dipantau otomatis · {items.length} produk</div></h2><button className="ikon-btn" onClick={() => push('formProduk', {})} aria-label="Tambah produk" style={{ background: 'var(--hijau)', color: '#fff', border: 0 }}><Ikon n="plus" s={20} /></button></div>
      <div className="isi">
        {seg}
        <div className="dua-kolom">
          <div className="kolom">
            <KartuKesehatan items={items} />
            <div className="kartu">
              <div className="baris antara"><b>Ringkasan status</b><span className="kecil redup">{items.length} produk</span></div>
              <div className="bar-status">{STATUS_INV.map((s) => hit(s.kode) ? <i key={s.kode} style={{ flex: hit(s.kode), background: s.warna }} title={s.label} /> : null)}</div>
              <div className="grid-status">{STATUS_INV.map((s) => <button key={s.kode} className={f === s.kode ? 'aktif' : ''} onClick={() => setF(f === s.kode ? 'semua' : s.kode)}><i style={{ background: s.warna }} /><b>{hit(s.kode)}</b><span>{s.label}</span></button>)}</div>
              <div className="kartu warn kecil baris" style={{ marginTop: 10 }}><Ikon n="alert" s={16} style={{ color: 'var(--warn)', flex: 'none' }} /><span>Nilai modal berisiko terbuang: <b>{rp(risiko)}</b></span></div>
            </div>
            <div className="kartu">
              <div className="baris antara"><b>Linimasa 14 hari ke depan</b><span className="kecil redup">batas masa simpan</span></div>
              <div className="linimasa">{lini.length ? lini.map(({ p, st }) => { const w = st.sisa < 0 ? 100 : Math.max(4, (st.sisa / 14) * 100); const c = st.sisa < 0 ? 'var(--merah)' : st.sisa <= 3 ? '#e07a2f' : st.sisa <= 7 ? 'var(--amber)' : '#82c785'; return (
                <button key={p.id} onClick={() => push('produkMitra', { id: p.id })}><span className="nm potong">{p.nama}</span><span className="jalur"><i style={{ width: w + '%', background: c }} /></span><span className="hr" style={{ color: st.sisa < 0 ? 'var(--bad)' : st.sisa <= 3 ? '#c0611a' : 'var(--redup)' }}>{st.sisa < 0 ? 'Lewat' : st.sisa === 0 ? 'Hari ini' : st.sisa + ' hr'}</span></button>); }) : <div className="kecil redup">Tidak ada produk yang kedaluwarsa dalam 14 hari.</div>}</div>
              <div className="baris antara kecil redup" style={{ paddingLeft: '38%', marginTop: 4 }}><span>sekarang</span><span>7 hari</span><span>14 hari</span></div>
              <div className="hint" style={{ marginTop: 8 }}>Diskon otomatis: {TIER.map((x) => x.label.replace(' s.d. ', '–') + ' ' + x.dari + '–' + x.sampai + '%').join(' · ')}</div>
            </div>
          </div>
          <div className="kolom">
            <div className="kartu">
              <div className="baris antara"><b>Perlu tindakan</b><Pill tone={aksi.some((a) => a.tone === 'bad') ? 'bad' : aksi.length ? 'warn' : 'ok'}>{aksi.length ? aksi.length + ' saran' : 'Semua beres'}</Pill></div>
              {aksi.length ? <div className="daftar">{(semuaAksi ? aksi : aksi.slice(0, 6)).map((a) => (
                <div key={a.kode + a.x.p.id} className="aksi-smart">
                  <div className={'ikon-bulat nada-' + a.tone}><Ikon n={a.ikon} s={18} /></div>
                  <div className="tumbuh"><div className="tebal kecil">{a.judul}</div><div className="kecil redup">{a.isi}</div>
                    <button className={'btn kecil ' + (a.tone === 'bad' ? 'bahaya' : a.kode === 'tayang' ? '' : 'lembut')} style={{ marginTop: 8 }} onClick={() => jalankan(a)}>{a.tombol}</button></div>
                </div>))}</div> : <Kosong ikon="checkc" judul="Tidak ada tindakan" isi="Semua produk dalam kondisi aman." />}
              {aksi.length > 6 ? <button className="btn teks kecil" onClick={() => setSemuaAksi(!semuaAksi)}>{semuaAksi ? 'Tampilkan lebih sedikit' : 'Lihat ' + (aksi.length - 6) + ' saran lainnya'}</button> : null}
            </div>
          </div>
        </div>
        <div className="judul-seksi"><h3>Semua produk</h3><span className="kecil redup">{list.length} produk</span></div>
        <div className="input-ikon"><Ikon n="search" s={18} /><input id="cariInv" className="input" placeholder="Cari produk di inventori" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="chips">{[['semua', 'Semua', items.length], ...STATUS_INV.map((s) => [s.kode, s.label, hit(s.kode)])].map(([k, n, c]) => <button key={k} className={'chip' + (f === k ? ' aktif' : '')} onClick={() => setF(k)}>{n}<span className="n">{c}</span></button>)}</div>
        {list.length ? <div className="grid-inv">{list.map(({ p, st, tayang }) => (
          <button key={p.id} className={'kartu-inv nada-' + st.tone} onClick={() => push('produkMitra', { id: p.id })}>
            <Gbr k={p.gambar} />
            <div className="tumbuh" style={{ minWidth: 0 }}>
              <div className="tebal kecil potong">{p.nama}</div>
              <div className="kecil redup">Stok {p.stok}{p.dipesan ? ' (' + p.dipesan + ' dipesan)' : ''} · ED {tglPendek(parseYmd(p.ed))}</div>
              <div className="baris" style={{ gap: 6, marginTop: 4, flexWrap: 'wrap' }}><Pill tone={st.tone}>{st.label}</Pill><span className="kecil" style={{ color: st.sisa < 0 ? 'var(--bad)' : st.sisa <= 3 ? '#c0611a' : 'var(--redup)', fontWeight: 500 }}>{labelSisa(st.sisa)}</span>{tayang ? <Pill tone="ok" ikon="tag">Tayang</Pill> : null}</div>
            </div>
          </button>))}</div>
          : <Kosong judul={items.length ? 'Tidak ada produk di filter ini' : 'Belum ada produk'} isi={items.length ? '' : 'Tambahkan produk beserta tanggal kedaluwarsanya.'} aksi={!items.length ? <button className="btn" onClick={() => push('formProduk', {})}>Tambah produk</button> : null} />}
      </div>
      {buang ? <CatatTerbuang produkId={buang} semua onClose={() => setBuang(null)} /> : null}
      {restock ? <SheetRestock p={restock.p} st={restock.st} onClose={() => setRestock(null)} /> : null}
    </div>
  );
}

export function ProdukMitra({ id }) {
  const t = useToko(); const { push, pop, toast } = useApp(); const now = useNow();
  const p = S.ambil('produk', id);
  const [hapus, setHapus] = useState(false); const [buang, setBuang] = useState(false); const [restock, setRestock] = useState(false);
  if (!p) return <><Kepala judul="Produk" /><Kosong judul="Produk sudah dihapus" /></>;
  const st = statusProduk(p, now); const rek = rekomendasi(p, now);
  const ls = S.semua('listing').filter((l) => l.produkId === id).sort((a, b) => b.dibuat - a.dibuat);
  const aktif = ls.find((l) => ['aktif', 'draf'].includes(statusListing(l, p, now)));
  const terjual = sum(S.semua('pesanan').filter((o) => o.tokoId === t.id && o.status === 'selesai'), (o) => sum(o.items.filter((i) => i.produkId === id), (i) => i.qty));
  return (
    <div>
      <Kepala judul="Detail produk" putih kanan={<button className="ikon-btn" onClick={() => push('formProduk', { id })} aria-label="Ubah"><Ikon n="edit" s={18} /></button>} />
      <div className="isi" style={{ paddingTop: 14 }}>
        <div className="baris"><Gbr k={p.gambar} className="gbr-kecil l" /><div className="tumbuh"><div className="tebal" style={{ fontSize: 16 }}>{p.nama}</div><div className="kecil redup">{namaKategori(p.kategori)} · {p.satuan} · {p.berat} g</div><div className="baris" style={{ gap: 6, marginTop: 4 }}><Pill tone={st.tone}>{st.label}</Pill></div></div></div>
        <div className="grid3">
          <div className="stat"><span>Harga normal</span><b style={{ fontSize: 15 }}>{rp(p.hargaNormal)}</b></div>
          <div className="stat"><span>Modal</span><b style={{ fontSize: 15 }}>{rp(p.modal)}</b></div>
          <div className="stat"><span>{p.jenisTanggal === 'Kedaluwarsa' ? 'Kedaluwarsa' : 'Best before'}</span><b style={{ fontSize: 15, color: st.sisa <= 3 ? 'var(--bad)' : undefined }}>{tglPendek(parseYmd(p.ed))}</b></div>
        </div>
        <div className="kartu">
          <div className="baris antara"><b>Stok fisik</b><Stepper v={p.stok} set={(v) => A.ubahStok(id, v - p.stok)} min={p.dipesan || 0} max={9999} /></div>
          <div className="kecil redup" style={{ marginTop: 6 }}>{p.dipesan || 0} sudah dibayar pembeli dan menunggu diambil · {stokBebas(p)} bebas dijual · perkiraan laku {p.kebutuhan}/hari · {terjual} terjual via SELAGI</div>
        </div>
        {st.kode !== 'kedaluwarsa' ? <div className="kartu mint">
          <div className="baris kecil" style={{ gap: 6, color: 'var(--hijau)', fontWeight: 700 }}><Ikon n="sparkle" s={16} />Rekomendasi Smart Inventory</div>
          <div className="baris" style={{ alignItems: 'baseline', marginTop: 4 }}><span className="harga" style={{ fontSize: 22 }}>{rp(rek.harga)}</span><span className="coret">{rp(p.hargaNormal)}</span><span className="pill diskon">-{rek.diskon}%</span></div>
          <div className="kecil">{rek.alasan}</div>
          <div className="kecil redup">Toko terima {rp(diterimaToko(rek.harga))} per unit ({persenModal(rek.harga, p.modal)}% dari modal) setelah komisi 12%.</div>
        </div> : <div className="kartu bad baris atas"><Ikon n="alert" s={22} style={{ color: 'var(--bad)', flex: 'none' }} /><div className="kecil"><b>Tidak layak jual.</b> Sudah lewat {Math.abs(st.sisa)} hari dari tanggal di kemasan. Smart Inventory otomatis menyembunyikannya dari pembeli dan memblokir listing baru. Tarik dari rak dan catat sebagai terbuang.</div></div>}
        {aktif ? <button className="kartu baris" style={{ textAlign: 'left' }} onClick={() => push('formListing', { id: aktif.id })}><Ikon n="tag" s={20} style={{ color: 'var(--hijau)' }} /><div className="tumbuh"><div className="tebal">{statusListing(aktif, p, now) === 'aktif' ? 'Sedang tayang' : 'Draf listing'} · {rp(aktif.harga)}</div><div className="kecil redup">Terjual {aktif.terjual}/{aktif.kuota} · sampai {tglJam(aktif.berakhir)}</div></div><Ikon n="right" s={16} /></button>
          : st.kode !== 'kedaluwarsa' && stokBebas(p) > 0 ? <button className="btn blok" onClick={() => push('formListing', { produkId: id })}><Ikon n="tag" s={18} />Tayangkan di katalog surplus</button> : null}
        {['menipis', 'habis'].includes(st.kode) ? <div className="kartu warn baris"><Ikon n="trend" s={20} style={{ color: 'var(--warn)' }} /><div className="tumbuh kecil"><b>{st.label}.</b> Saran restock {st.restock} {p.satuan} untuk kebutuhan 2 minggu.</div><button className="btn kecil" onClick={() => setRestock(true)}>Tambah stok</button></div> : null}
        <div className="dua">
          <button className="btn garis kecil" onClick={() => setBuang(true)}><Ikon n="trash" s={16} />Catat terbuang</button>
          <button className="btn bahaya kecil" onClick={() => setHapus(true)}><Ikon n="x" s={16} />Hapus produk</button>
        </div>
      </div>
      {buang ? <CatatTerbuang produkId={id} semua={st.kode === 'kedaluwarsa'} onClose={() => setBuang(false)} /> : null}
      {restock ? <SheetRestock p={p} st={st} onClose={() => setRestock(false)} /> : null}
      {hapus ? <Konfirmasi judul="Hapus produk ini?" isi={p.dipesan ? 'Masih ada ' + p.dipesan + ' unit yang dipesan pembeli. Selesaikan pesanannya dulu.' : 'Produk dan listing-nya akan dihapus dari katalog.'} ya="Hapus" bahaya onYa={() => { if (p.dipesan) { setHapus(false); return toast('Masih ada pesanan aktif untuk produk ini', 'bad'); } A.hapusProduk(id); toast('Produk dihapus'); setHapus(false); pop(); }} onTidak={() => setHapus(false)} /> : null}
    </div>
  );
}

export function FormProduk({ id }) {
  const t = useToko(); const { pop, ganti, toast } = useApp();
  const lama = id ? S.ambil('produk', id) : null;
  const [f, setF] = useState(() => lama ? { ...lama, hargaNormal: String(lama.hargaNormal), modal: String(lama.modal), stok: String(lama.stok), kebutuhan: String(lama.kebutuhan), berat: String(lama.berat) }
    : { nama: '', kategori: 'mie', gambar: '', satuan: 'bungkus', berat: '', hargaNormal: '', modal: '', stok: '', kebutuhan: '2', ed: ymd(Date.now() + 10 * DAY), jenisTanggal: 'Kedaluwarsa', deskripsi: '' });
  const [e, setE] = useState({}); const [pilihGbr, setPilihGbr] = useState(false); const fileRef = useRef(null);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const simpan = (lanjut) => {
    const er = {}; const n = (k) => Number(String(f[k]).replace(/\D/g, ''));
    if (f.nama.trim().length < 3) er.nama = 'Nama produk minimal 3 huruf.';
    if (!n('hargaNormal')) er.hargaNormal = 'Isi harga jual normal.';
    if (!n('modal')) er.modal = 'Isi harga modal.'; else if (n('modal') > n('hargaNormal')) er.modal = 'Modal tidak boleh lebih besar dari harga normal.';
    if (f.stok === '' || n('stok') < (lama?.dipesan || 0)) er.stok = lama?.dipesan ? 'Minimal ' + lama.dipesan + ' (sudah dipesan pembeli).' : 'Isi jumlah stok.';
    if (!f.ed) er.ed = 'Isi tanggal kedaluwarsa.'; else if (sisaHari(f.ed) < 0 && !lama) er.ed = 'Tanggal sudah lewat. Produk kedaluwarsa tidak boleh dijual.';
    if (!n('berat')) er.berat = 'Isi berat bersih (gram).';
    setE(er); if (Object.keys(er).length) { toast('Periksa lagi isian yang ditandai merah', 'bad'); return; }
    const d = { nama: f.nama.trim(), kategori: f.kategori, gambar: f.gambar || (KATEGORI.find((k) => k.id === f.kategori) || { img: 'biskuit' }).img, satuan: f.satuan.trim() || 'pcs', berat: n('berat'), hargaNormal: n('hargaNormal'), modal: n('modal'), stok: n('stok'), kebutuhan: Math.max(1, n('kebutuhan')), ed: f.ed, jenisTanggal: f.jenisTanggal, deskripsi: f.deskripsi.trim() || DESKRIPSI[f.kategori] };
    const p = A.simpanProduk(t.id, d, id);
    toast(id ? 'Perubahan disimpan' : 'Produk ditambahkan ke inventori');
    if (lanjut) ganti('formListing', { produkId: p.id }); else pop();
  };
  const rek = f.hargaNormal && f.ed && f.stok ? rekomendasi({ ...f, hargaNormal: Number(f.hargaNormal) || 0, stok: Number(f.stok) || 0, kebutuhan: Number(f.kebutuhan) || 1 }) : null;
  const angka = (k, ph, extra = {}) => <input id={'f-' + k} className={'input' + (e[k] ? ' salah' : '')} inputMode="numeric" placeholder={ph} value={f[k]} onChange={(x) => set(k, x.target.value.replace(/[^\d]/g, ''))} {...extra} />;
  return (
    <div>
      <Kepala judul={id ? 'Ubah produk' : 'Tambah produk'} putih />
      <div className="isi" style={{ paddingTop: 14 }}>
        <PilihFoto nilai={f.gambar} onChange={(v) => set('gambar', v)} onIlustrasi={() => setPilihGbr(true)} />
        <Field label="Nama produk" error={e.nama}><input id="f-nama" className={'input' + (e.nama ? ' salah' : '')} value={f.nama} onChange={(x) => set('nama', x.target.value)} placeholder="Contoh: Mie Goreng Instan 85 g" /></Field>
        <Field label="Kategori"><div className="chips" style={{ flexWrap: 'wrap' }}>{[...KATEGORI, { id: 'lainnya', nama: 'Lainnya' }].map((k) => <button key={k.id} className={'chip' + (f.kategori === k.id ? ' aktif' : '')} onClick={() => set('kategori', k.id)}>{k.nama}</button>)}</div></Field>
        <div className="grid2">
          <Field label="Harga normal (Rp)" error={e.hargaNormal}>{angka('hargaNormal', '3500')}</Field>
          <Field label="Harga modal (Rp)" error={e.modal}>{angka('modal', '2900')}</Field>
          <Field label="Stok fisik" error={e.stok}>{angka('stok', '24')}</Field>
          <Field label="Laku per hari (perkiraan)">{angka('kebutuhan', '2')}</Field>
          <Field label="Satuan"><input id="f-satuan" className="input" value={f.satuan} onChange={(x) => set('satuan', x.target.value)} placeholder="bungkus" /></Field>
          <Field label="Berat bersih (g)" error={e.berat}>{angka('berat', '85')}</Field>
        </div>
        <Field label="Jenis tanggal"><div className="segmen">{['Kedaluwarsa', 'Baik digunakan sebelum'].map((j) => <button key={j} className={f.jenisTanggal === j ? 'aktif' : ''} onClick={() => set('jenisTanggal', j)}>{j === 'Kedaluwarsa' ? 'Kedaluwarsa (EXP)' : 'Best before (BB)'}</button>)}</div></Field>
        <Field label="Tanggal di kemasan" error={e.ed} hint={f.ed ? labelSisa(sisaHari(f.ed)) : ''}><input id="f-ed" type="date" className={'input' + (e.ed ? ' salah' : '')} value={f.ed} onChange={(x) => set('ed', x.target.value)} /></Field>
        <Field label="Deskripsi (opsional)"><textarea id="f-desk" className="input" rows={3} value={f.deskripsi} onChange={(x) => set('deskripsi', x.target.value)} placeholder={DESKRIPSI[f.kategori]} /></Field>
        {rek && rek.status.kode !== 'kedaluwarsa' ? <div className="kartu mint kecil baris atas"><Ikon n="sparkle" s={18} style={{ color: 'var(--hijau)', flex: 'none' }} /><span><b>{rek.status.label}.</b> Saran harga surplus {rp(rek.harga)} (−{rek.diskon}%). {rek.alasan}</span></div> : null}
      </div>
      <div className="aksi-bawah">
        <button className="btn garis tumbuh" onClick={() => simpan(false)}>Simpan</button>
        {!id ? <button className="btn tumbuh" onClick={() => simpan(true)}>Simpan & tayangkan</button> : null}
      </div>
      {pilihGbr ? <Sheet onClose={() => setPilihGbr(false)}>
        <h3>Pilih ilustrasi</h3>
        <div className="kecil redup">Pakai ilustrasi bila belum sempat memotret produk.</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>{GAMBAR_PRODUK.map((g) => <button key={g} className="gbr-kecil" style={{ width: '100%', height: 'auto', aspectRatio: 1, border: f.gambar === g ? '2px solid var(--hijau)' : '1px solid var(--garis-2)' }} onClick={() => { set('gambar', g); setPilihGbr(false); }}><img src={img(g)} alt={g} /></button>)}</div>
      </Sheet> : null}
    </div>
  );
}

// ================= Katalog surplus =================
export function Katalog({ sub: s0 = 'aktif', seg }) {
  const t = useToko(); const { push, toast } = useApp(); const now = useNow();
  const [sub, setSub] = useState(s0);
  const pm = S.peta('produk');
  const ls = S.semua('listing').filter((l) => l.tokoId === t.id).map((l) => ({ l, p: pm[l.produkId], st: statusListing(l, pm[l.produkId], now) })).filter((x) => x.p).sort((a, b) => b.l.dibuat - a.l.dibuat);
  const grup = { aktif: ls.filter((x) => x.st === 'aktif' || x.st === 'habis'), draf: ls.filter((x) => x.st === 'draf' || x.st === 'nonaktif'), berakhir: ls.filter((x) => x.st === 'berakhir') };
  const bs = S.semua('bundle').filter((b) => b.tokoId === t.id);
  return (
    <div className="lebar">
      <div className="kepala"><h2>{sub === 'bundle' ? 'Surplus Bundle' : 'Katalog Surplus'}<div className="sub">{sub === 'bundle' ? 'Paket hemat dari beberapa produk' : 'Produk yang tampil ke pembeli'}</div></h2><button className="ikon-btn" style={{ background: 'var(--hijau)', color: '#fff', border: 0 }} onClick={() => push(sub === 'bundle' ? 'formBundle' : 'formListing', {})} aria-label="Buat"><Ikon n="plus" s={20} /></button></div>
      <div className="isi">
        {seg}
        {sub !== 'bundle' ? <div className="chips">{[['aktif', 'Aktif', grup.aktif.length], ['draf', 'Draf', grup.draf.length], ['berakhir', 'Berakhir', grup.berakhir.length]].map(([k, n, c]) => <button key={k} className={'chip' + (sub === k ? ' aktif' : '')} onClick={() => setSub(k)}>{n}<span className="n">{c}</span></button>)}</div> : null}
        {sub === 'bundle' ? <>
          <div className="kartu mint kecil baris atas"><Ikon n="gift" s={18} style={{ color: 'var(--hijau)', flex: 'none' }} /><span>Gabungkan produk yang hampir kedaluwarsa atau stok berlebih jadi satu paket hemat. Kuota otomatis dibatasi stok komponen.</span></div>
          {bs.length ? bs.map((b) => { const st = statusBundle(b, pm, now); return (
            <button key={b.id} className="kartu" style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8 }} onClick={() => push('formBundle', { id: b.id })}>
              <div className="baris"><div className="baris" style={{ gap: 0 }}>{b.items.slice(0, 3).map((x, i) => <Gbr key={i} k={pm[x.produkId]?.gambar} className="gbr-kecil s" />)}</div><div className="tumbuh" /><Pill tone={st === 'aktif' ? 'ok' : st === 'draf' ? 'mute' : 'bad'}>{st === 'aktif' ? 'Aktif' : st === 'draf' ? 'Draf' : st === 'habis' ? 'Habis' : 'Berakhir'}</Pill></div>
              <div className="tebal">{b.nama}</div>
              <div className="baris antara kecil"><span><b className="harga">{rp(b.harga)}</b> <span className="coret">{rp(hargaNormalBundle(b, pm))}</span></span><span className="redup">Terjual {b.terjual}/{b.kuota} · sisa {sisaBundle(b, pm)}</span></div>
            </button>); }) : <Kosong ikon="gift" judul="Belum ada bundle" aksi={<button className="btn" onClick={() => push('formBundle', {})}>Buat bundle</button>} />}
          {bs.length ? <button className="btn garis blok" onClick={() => push('formBundle', {})}><Ikon n="plus" s={18} />Buat bundle baru</button> : null}
        </> : grup[sub].length ? grup[sub].map(({ l, p, st }) => (
          <div key={l.id} className="kartu" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button className="baris" style={{ border: 0, background: 'none', padding: 0, textAlign: 'left' }} onClick={() => push('formListing', { id: l.id })}>
              <Gbr k={p.gambar} />
              <div className="tumbuh" style={{ minWidth: 0 }}><div className="tebal kecil potong">{p.nama}</div><div><span className="harga">{rp(l.harga)}</span> <span className="coret kecil">{rp(p.hargaNormal)}</span> <span className="pill diskon">-{Math.round((1 - l.harga / p.hargaNormal) * 100)}%</span></div><div className="kecil redup">{labelSisa(sisaHari(p.ed))} · sampai {tglJam(l.berakhir)}</div></div>
            </button>
            <div><div className="baris antara kecil"><span className="redup">Terjual {l.terjual} dari {l.kuota}</span><span className="tebal">{st === 'habis' ? 'Stok habis' : 'Sisa ' + sisaListing(l, p)}</span></div><Bar v={l.terjual} max={l.kuota} /></div>
            <div className="baris" style={{ gap: 8 }}>
              {st === 'aktif' || st === 'habis' ? <button className="btn kecil garis tumbuh" onClick={() => { A.setStatusListing(l.id, 'nonaktif'); toast('Listing dijeda'); }}><Ikon n="power" s={15} />Jeda</button> : null}
              {st === 'draf' || st === 'nonaktif' ? <button className="btn kecil tumbuh" onClick={() => { if (sisaHari(p.ed) < 0) return toast('Produk sudah kedaluwarsa', 'bad'); A.setStatusListing(l.id, 'aktif'); toast('Listing ditayangkan'); }}><Ikon n="send" s={15} />Tayangkan</button> : null}
              {st === 'berakhir' && sisaHari(p.ed) >= 0 && stokBebas(p) > 0 ? <button className="btn kecil lembut tumbuh" onClick={() => push('formListing', { produkId: p.id })}><Ikon n="refresh" s={15} />Tayangkan ulang</button> : null}
              <button className="btn kecil lembut tumbuh" onClick={() => push('formListing', { id: l.id })}><Ikon n="edit" s={15} />Ubah</button>
            </div>
          </div>
        )) : <Kosong ikon="tag" judul={sub === 'aktif' ? 'Belum ada produk tayang' : sub === 'draf' ? 'Tidak ada draf' : 'Belum ada listing berakhir'} isi={sub === 'aktif' ? 'Tayangkan produk yang mendekati kedaluwarsa supaya terjual.' : ''} aksi={sub === 'aktif' ? <button className="btn" onClick={() => push('formListing', {})}>Buat listing</button> : null} />}
      </div>
    </div>
  );
}

export function FormListing({ id, produkId }) {
  const t = useToko(); const { pop, toast } = useApp(); const now = useNow();
  const lama = id ? S.ambil('listing', id) : null;
  const [pid, setPid] = useState(lama?.produkId || produkId || null);
  const p = pid ? S.ambil('produk', pid) : null;
  const rek = p ? rekomendasi(p, now) : null;
  const sisa = p ? sisaHari(p.ed, now) : 0;
  const [harga, setHarga] = useState(lama?.harga || rek?.harga || 0);
  const [kuota, setKuota] = useState(lama?.kuota || (p ? Math.max(1, stokBebas(p)) : 1));
  const [sampai, setSampai] = useState(lama ? ymd(lama.berakhir) : p ? ymd(Math.min(parseYmd(p.ed), startOfDay(now) + 14 * DAY)) : ymd(now));
  const [err, setErr] = useState('');
  useEffect(() => { if (p && !lama) { setHarga(rek.harga); setKuota(Math.max(1, stokBebas(p))); setSampai(ymd(Math.max(startOfDay(now), Math.min(parseYmd(p.ed), startOfDay(now) + 14 * DAY)))); } }, [pid]);
  if (!p) {
    const ps = produkToko(t.id).map((x) => ({ p: x, st: statusProduk(x, now) })).filter((x) => x.st.kode !== 'kedaluwarsa' && stokBebas(x.p) > 0).sort((a, b) => a.st.sisa - b.st.sisa);
    return (<div><Kepala judul="Pilih produk" sub="Langkah 1 dari 2" putih /><div className="isi" style={{ paddingTop: 14 }}>
      <div className="kecil redup">Diurutkan dari yang paling cepat kedaluwarsa.</div>
      {ps.length ? <div className="kartu daftar" style={{ paddingBlock: 0 }}>{ps.map(({ p: x, st }) => <button key={x.id} className="item-baris" onClick={() => setPid(x.id)}><Gbr k={x.gambar} className="gbr-kecil s" /><div className="tumbuh"><div className="tebal kecil">{x.nama}</div><div className="kecil redup">Stok bebas {stokBebas(x)} · {labelSisa(st.sisa)}</div></div><Pill tone={st.tone}>{st.label}</Pill></button>)}</div> : <Kosong judul="Tidak ada produk yang bisa ditayangkan" />}
    </div></div>);
  }
  const diskon = Math.round((1 - harga / p.hargaNormal) * 100);
  const tier = rek.tier;
  const luarRentang = tier && (diskon < tier.dari || diskon > tier.sampai);
  const maksKuota = stokBebas(p) + (lama ? (lama.kuota - lama.terjual > 0 ? 0 : 0) : 0) + (lama?.terjual || 0);
  const simpan = (status) => {
    if (harga <= 0 || harga >= p.hargaNormal) return setErr('Harga surplus harus lebih murah dari harga normal ' + rp(p.hargaNormal) + '.');
    if (kuota < 1) return setErr('Kuota minimal 1.');
    if (kuota > maksKuota) return setErr('Kuota melebihi stok bebas (' + maksKuota + ').');
    if (sisa < 0) return setErr('Produk sudah kedaluwarsa.');
    const akhir = parseYmd(sampai) + DAY - 60000;
    if (parseYmd(sampai) > parseYmd(p.ed)) return setErr('Listing tidak boleh berakhir setelah tanggal kedaluwarsa (' + tglPendek(parseYmd(p.ed)) + ').');
    if (akhir <= now) return setErr('Tanggal berakhir sudah lewat.');
    A.simpanListing(t.id, { produkId: p.id, harga, diskon, kuota, berakhir: akhir, status }, id);
    toast(status === 'aktif' ? p.nama + ' tayang di katalog' : 'Disimpan sebagai draf'); pop();
  };
  return (
    <div>
      <Kepala judul={id ? 'Ubah listing' : 'Atur harga surplus'} sub={id ? '' : 'Langkah 2 dari 2'} putih />
      <div className="isi" style={{ paddingTop: 14 }}>
        <div className="baris"><Gbr k={p.gambar} /><div className="tumbuh"><div className="tebal">{p.nama}</div><div className="kecil redup">Normal {rp(p.hargaNormal)} · modal {rp(p.modal)} · stok bebas {stokBebas(p)}</div><div className="kecil" style={{ color: sisa <= 3 ? 'var(--bad)' : 'var(--warn)', fontWeight: 700 }}>{p.jenisTanggal} {tglPendek(parseYmd(p.ed))} · {labelSisa(sisa)}</div></div>{!id && !produkId ? <button className="btn teks kecil" onClick={() => setPid(null)}>Ganti</button> : null}</div>
        <div className="kartu mint">
          <div className="baris antara"><div className="baris kecil" style={{ gap: 6, color: 'var(--hijau)', fontWeight: 700 }}><Ikon n="sparkle" s={16} />Rekomendasi</div><button className="btn teks kecil" onClick={() => setHarga(rek.harga)}>Pakai {rp(rek.harga)}</button></div>
          <div className="kecil">{rek.alasan}</div>
        </div>
        <div className="kartu">
          <div className="baris antara"><b>Harga surplus</b><span className="pill diskon">-{diskon}%</span></div>
          <div className="baris" style={{ marginTop: 8 }}>
            <button className="ikon-btn" onClick={() => setHarga(hargaBulat(Math.max(100, harga - 100)))} aria-label="Kurangi"><Ikon n="minus" s={18} /></button>
            <input id="hargaListing" className="input tumbuh" style={{ textAlign: 'center', fontWeight: 700, fontSize: 20, color: 'var(--hijau)' }} inputMode="numeric" value={harga ? harga.toLocaleString('id-ID') : ''} onChange={(e) => { setHarga(Number(e.target.value.replace(/\D/g, '')) || 0); setErr(''); }} />
            <button className="ikon-btn" onClick={() => setHarga(Math.min(p.hargaNormal - 100, harga + 100))} aria-label="Tambah"><Ikon n="plus" s={18} /></button>
          </div>
          <input type="range" min={10} max={70} step={5} value={clamp(diskon, 10, 70)} onChange={(e) => setHarga(hargaBulat(p.hargaNormal * (1 - Number(e.target.value) / 100)))} style={{ width: '100%', accentColor: 'var(--hijau)', marginTop: 10 }} aria-label="Persentase diskon" />
          <div className="baris antara kecil redup"><span>10%</span>{tier ? <span>Rentang {tier.label}: {tier.dari}–{tier.sampai}%</span> : null}<span>70%</span></div>
          {luarRentang ? <div className="hint" style={{ color: 'var(--warn)', marginTop: 4 }}>Diskon di luar rentang yang disarankan untuk sisa {sisa} hari.</div> : null}
          <hr />
          <div className="grid2">
            <div><div className="kecil redup">Toko terima / unit</div><b>{rp(diterimaToko(harga))}</b></div>
            <div><div className="kecil redup">Dibanding modal</div><b style={{ color: persenModal(harga, p.modal) < 100 ? 'var(--warn)' : 'var(--hijau)' }}>{persenModal(harga, p.modal)}%</b></div>
          </div>
          <div className="hint" style={{ marginTop: 6 }}>Komisi SELAGI 12% dipotong dari tiap transaksi. Menjual di bawah modal tetap lebih baik daripada produk terbuang (rugi 100%).</div>
        </div>
        <div className="grid2">
          <Field label={'Kuota (maks ' + maksKuota + ')'}><Stepper v={kuota} set={(v) => { setKuota(v); setErr(''); }} min={Math.max(1, lama?.terjual || 1)} max={Math.max(1, maksKuota)} /></Field>
          <Field label="Tayang sampai"><input id="sampai" type="date" className="input" value={sampai} min={ymd(now)} max={p.ed} onChange={(e) => { setSampai(e.target.value); setErr(''); }} /></Field>
        </div>
        <div className="kartu kecil"><b>Perkiraan jika habis terjual:</b> pendapatan bersih {rp(diterimaToko(harga) * (kuota - (lama?.terjual || 0)))} · {num(((p.berat || 0) * kuota) / 1000, 1)} kg makanan terselamatkan.</div>
        {err ? <div className="galat">{err}</div> : null}
      </div>
      <div className="aksi-bawah">
        <button className="btn garis tumbuh" onClick={() => simpan('draf')}>Simpan draf</button>
        <button className="btn tumbuh" onClick={() => simpan('aktif')}>{lama && statusListing(lama, p, now) === 'aktif' ? 'Simpan' : 'Tayangkan'}</button>
      </div>
    </div>
  );
}

export function FormBundle({ id, awal }) {
  const t = useToko(); const { pop, toast } = useApp(); const now = useNow();
  const lama = id ? S.ambil('bundle', id) : null;
  const pm = S.peta('produk');
  const ps = produkToko(t.id).filter((p) => sisaHari(p.ed, now) >= 0 && (stokBebas(p) > 0 || lama?.items.some((x) => x.produkId === p.id))).sort((a, b) => a.ed.localeCompare(b.ed));
  const [nama, setNama] = useState(lama?.nama || (awal && pm[awal] ? 'Paket Hemat ' + pm[awal].nama.split(' ').slice(0, 3).join(' ') : '')); const [desk, setDesk] = useState(lama?.desk || '');
  const [items, setItems] = useState(lama?.items || (awal ? [{ produkId: awal, qty: 1 }] : [])); const [harga, setHarga] = useState(lama?.harga || 0); const [kuota, setKuota] = useState(lama?.kuota || 3);
  const [err, setErr] = useState(''); const [pilih, setPilih] = useState(false);
  const normal = sum(items, (x) => (pm[x.produkId]?.hargaNormal || 0) * x.qty);
  const modal = sum(items, (x) => (pm[x.produkId]?.modal || 0) * x.qty);
  const maks = items.length ? Math.min(...items.map((x) => Math.floor((stokBebas(pm[x.produkId]) + (lama ? (lama.kuota - lama.terjual) * 0 : 0)) / x.qty))) + (lama?.terjual || 0) : 0;
  const saran = hargaBulat(normal * 0.6);
  const simpan = (status) => {
    if (nama.trim().length < 3) return setErr('Beri nama paket minimal 3 huruf.');
    if (items.length < 2) return setErr('Paket minimal berisi 2 produk berbeda.');
    if (!harga || harga >= normal) return setErr('Harga paket harus lebih murah dari total harga normal ' + rp(normal) + '.');
    if (kuota > maks) return setErr('Kuota ' + kuota + ' melebihi stok komponen. Maksimal ' + maks + ' paket.');
    if (kuota < 1) return setErr('Kuota minimal 1.');
    A.simpanBundle(t.id, { nama: nama.trim(), desk: desk.trim() || 'Paket hemat berisi ' + items.map((x) => pm[x.produkId]?.nama).join(', ') + '.', gambar: pm[items[0].produkId]?.gambar, items, harga, kuota, status, berakhir: null }, id);
    toast(status === 'aktif' ? 'Bundle ditayangkan' : 'Bundle disimpan sebagai draf'); pop();
  };
  return (
    <div>
      <Kepala judul={id ? 'Ubah bundle' : 'Buat Surplus Bundle'} putih />
      <div className="isi" style={{ paddingTop: 14 }}>
        <Field label="Nama paket"><input id="b-nama" className="input" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Contoh: Paket Anak Kos" /></Field>
        <div className="kartu">
          <div className="baris antara"><b>Isi paket</b><button className="btn teks kecil" onClick={() => setPilih(true)}><Ikon n="plus" s={16} />Tambah produk</button></div>
          {items.length ? <div className="daftar">{items.map((x, i) => { const p = pm[x.produkId]; return (
            <div key={x.produkId} className="item-baris"><Gbr k={p?.gambar} className="gbr-kecil s" /><div className="tumbuh"><div className="tebal kecil">{p?.nama}</div><div className="kecil redup">{labelSisa(sisaHari(p?.ed))} · stok bebas {stokBebas(p)}</div></div><Stepper v={x.qty} set={(v) => setItems(items.map((y, j) => (j === i ? { ...y, qty: v } : y)))} max={Math.max(1, stokBebas(p))} /><button className="ikon-btn polos" onClick={() => setItems(items.filter((_, j) => j !== i))} aria-label="Hapus"><Ikon n="x" s={16} /></button></div>); })}</div>
            : <div className="kecil redup" style={{ padding: '8px 0' }}>Belum ada produk. Pilih minimal 2.</div>}
        </div>
        <div className="kartu">
          <div className="baris antara"><b>Harga paket</b>{normal ? <button className="btn teks kecil" onClick={() => setHarga(saran)}>Saran {rp(saran)} (−40%)</button> : null}</div>
          <input id="b-harga" className="input" style={{ marginTop: 8, fontWeight: 700, fontSize: 18 }} inputMode="numeric" placeholder="Rp" value={harga ? harga.toLocaleString('id-ID') : ''} onChange={(e) => { setHarga(Number(e.target.value.replace(/\D/g, '')) || 0); setErr(''); }} />
          {normal ? <div className="grid3" style={{ marginTop: 10 }}>
            <div><div className="kecil redup">Harga normal</div><b className="kecil">{rp(normal)}</b></div>
            <div><div className="kecil redup">Diskon</div><b className="kecil">{harga ? Math.round((1 - harga / normal) * 100) : 0}%</b></div>
            <div><div className="kecil redup">Toko terima</div><b className="kecil">{rp(diterimaToko(harga))}</b></div>
          </div> : null}
          {modal && harga ? <div className="hint" style={{ marginTop: 6 }}>{persenModal(harga, modal)}% dari total modal {rp(modal)}.</div> : null}
        </div>
        <Field label={'Kuota paket' + (items.length ? ' (maks ' + maks + ' sesuai stok)' : '')}><Stepper v={kuota} set={(v) => { setKuota(v); setErr(''); }} min={1} max={99} /></Field>
        {items.length && kuota > maks ? <div className="kartu bad kecil baris atas"><Ikon n="alert" s={18} style={{ color: 'var(--bad)', flex: 'none' }} /><span>Kuota {kuota} paket butuh stok lebih banyak dari yang tersedia. Kurangi kuota ke {maks} atau kurangi jumlah per produk.</span></div> : null}
        <Field label="Deskripsi (opsional)"><textarea id="b-desk" className="input" rows={2} value={desk} onChange={(e) => setDesk(e.target.value)} placeholder="Cocok untuk stok seminggu anak kos" /></Field>
        {err ? <div className="galat">{err}</div> : null}
        {lama ? <button className="btn bahaya kecil" onClick={() => { A.simpanBundle(t.id, { status: 'nonaktif' }, id); toast('Bundle dinonaktifkan'); pop(); }}>Nonaktifkan bundle</button> : null}
      </div>
      <div className="aksi-bawah"><button className="btn garis tumbuh" onClick={() => simpan('draf')}>Draf</button><button className="btn tumbuh" onClick={() => simpan('aktif')}>Tayangkan bundle</button></div>
      {pilih ? <Sheet onClose={() => setPilih(false)}><h3>Tambah ke paket</h3>
        <div className="daftar">{ps.filter((p) => !items.some((x) => x.produkId === p.id)).map((p) => <button key={p.id} className="item-baris" onClick={() => { setItems([...items, { produkId: p.id, qty: 1 }]); setPilih(false); setErr(''); }}><Gbr k={p.gambar} className="gbr-kecil s" /><div className="tumbuh"><div className="tebal kecil">{p.nama}</div><div className="kecil redup">{labelSisa(sisaHari(p.ed))} · stok bebas {stokBebas(p)}</div></div><Ikon n="plus" s={18} /></button>)}</div>
      </Sheet> : null}
    </div>
  );
}

// ================= Pesanan mitra =================
export function PesananMitra({ sub: s0 = 'baru' }) {
  const t = useToko(); const { push } = useApp(); const now = useNow();
  const [sub, setSub] = useState(s0);
  useEffect(() => setSub(s0), [s0]);
  const os = pesananToko(t.id).filter((o) => statusEfektif(o, now) !== 'menunggu_bayar');
  const g = {
    baru: os.filter((o) => statusEfektif(o, now) === 'menunggu_konfirmasi').sort((a, b) => a.slot.mulai - b.slot.mulai),
    disiapkan: os.filter((o) => o.status === 'disiapkan').sort((a, b) => a.slot.mulai - b.slot.mulai),
    siap: os.filter((o) => o.status === 'siap').sort((a, b) => a.slot.mulai - b.slot.mulai),
    selesai: os.filter((o) => ['selesai', 'dibatalkan', 'ditolak'].includes(o.status)).sort((a, b) => (b.riwayat?.at(-1)?.t || 0) - (a.riwayat?.at(-1)?.t || 0)).slice(0, 40),
  };
  return (
    <div className="lebar">
      <div className="kepala"><h2>Pesanan<div className="sub">Semua pesanan diambil di toko (self-pickup)</div></h2><button className="ikon-btn" style={{ background: 'var(--hijau)', color: '#fff', border: 0 }} onClick={() => push('verifikasi')} aria-label="Verifikasi pickup"><Ikon n="scan" s={20} /></button></div>
      <div className="isi">
        <div className="chips">{[['baru', 'Baru'], ['disiapkan', 'Disiapkan'], ['siap', 'Siap diambil'], ['selesai', 'Riwayat']].map(([k, n]) => <button key={k} className={'chip' + (sub === k ? ' aktif' : '')} onClick={() => setSub(k)}>{n}<span className="n">{g[k].length}</span></button>)}</div>
        {g[sub].length ? g[sub].map((o) => <KartuPesanan key={o.id} o={o} now={now} sisi="mitra" onClick={() => push('pesanan', { id: o.id })} />)
          : <Kosong ikon="receipt" judul={{ baru: 'Belum ada pesanan baru', disiapkan: 'Tidak ada yang sedang disiapkan', siap: 'Tidak ada yang menunggu diambil', selesai: 'Belum ada riwayat' }[sub]} isi={sub === 'baru' ? 'Pesanan yang sudah dibayar pembeli akan muncul di sini secara real-time.' : ''} />}
      </div>
    </div>
  );
}

export function DetailPesananMitra({ id }) {
  const { push, toast, tab } = useApp(); const now = useNow(); useStore();
  const o = S.ambil('pesanan', id);
  const [tolak, setTolak] = useState(false); const [alasan, setAlasan] = useState('Stok fisik tidak sesuai');
  if (!o) return <><Kepala judul="Pesanan" /><Kosong judul="Pesanan tidak ditemukan" /></>;
  const st = statusEfektif(o, now); const s = STATUS_PESANAN[st];
  const terimaKotor = o.total, terima = bersih(o);
  return (
    <div>
      <Kepala judul={o.kode} sub={'Dibayar ' + (o.dibayar ? tglJam(o.dibayar) : '-')} putih tengah />
      <div className="isi" style={{ paddingTop: 14 }}>
        <div className="baris antara"><Pill tone={s.tone}>{s.label}</Pill><span className="kecil redup">{{ qris: 'QRIS', ewallet: 'E-wallet', transfer: 'Transfer VA' }[o.metode]}</span></div>
        <div className="kartu baris">
          <div className="ikon-bulat"><Ikon n="user" s={18} /></div>
          <div className="tumbuh"><div className="tebal">{o.namaPembeli}</div><div className="kecil redup">{hpTampil(o.hpPembeli)}</div></div>
          <a className="btn kecil lembut" href={waLink(o.hpPembeli, 'Halo ' + o.namaPembeli + ', pesanan SELAGI ' + o.kode + ' ')} target="_blank" rel="noopener"><Ikon n="chat" s={15} />Chat</a>
        </div>
        <div className="kartu warn baris"><Ikon n="clock" s={20} style={{ color: 'var(--warn)' }} /><div className="tumbuh"><div className="kecil redup">Jadwal pickup</div><b>{tglHari(o.slot.mulai)}, {jam(o.slot.mulai)}–{jam(o.slot.selesai)}</b></div></div>
        <div className="kartu">
          <b>Item yang harus disiapkan</b>
          <div className="daftar">{o.items.map((i) => <div key={i.refId} className="item-baris"><Gbr k={i.gambar} className="gbr-kecil s" /><div className="tumbuh kecil"><div className="tebal">{i.qty}× {i.nama}</div>{i.jenis === 'bundle' ? <div className="redup">Isi: {(i.komponen || []).map((c) => c.qty * i.qty + '× ' + (S.ambil('produk', c.produkId)?.nama || '')).join(', ')}</div> : null}</div><span className="kecil">{rp(i.harga * i.qty)}</span></div>)}</div>
          {o.catatan ? <div className="kartu mint kecil" style={{ marginTop: 8 }}>Catatan pembeli: {o.catatan}</div> : null}
          <hr />
          <div className="baris antara kecil"><span className="redup">Total dibayar pembeli</span><span>{rp(terimaKotor)}</span></div>
          <div className="baris antara kecil"><span className="redup">Komisi SELAGI 12%</span><span>−{rp(terimaKotor - terima)}</span></div>
          <div className="baris antara"><b>Toko terima</b><b className="harga">{rp(terima)}</b></div>
        </div>
        {o.alasan && s.tone === 'bad' ? <div className="kartu bad kecil">Alasan: {o.alasan}</div> : null}
        {o.ulasan ? <div className="kartu"><div className="baris antara"><b>Ulasan pembeli</b><Bintang n={o.ulasan.bintang} /></div><div className="kecil">{o.ulasan.teks || 'Tanpa komentar'}</div></div> : null}
      </div>
      <div className="aksi-bawah">
        {st === 'menunggu_konfirmasi' ? <><button className="btn bahaya tumbuh" onClick={() => setTolak(true)}>Tolak</button><button className="btn tumbuh" onClick={() => { A.tokoTerima(id); toast('Pesanan diterima. Siapkan produknya.'); }}>Terima pesanan</button></>
          : st === 'disiapkan' ? <button className="btn blok" onClick={() => { A.tokoSiap(id); toast('Pembeli diberi tahu pesanan siap diambil'); }}><Ikon n="box" s={18} />Tandai siap diambil</button>
          : st === 'siap' ? <button className="btn blok" onClick={() => push('verifikasi')}><Ikon n="scan" s={18} />Verifikasi kode pembeli</button>
          : <button className="btn garis blok" onClick={() => tab('pesanan', { sub: 'selesai' })}>Kembali ke daftar</button>}
      </div>
      {tolak ? <Konfirmasi judul="Tolak pesanan?" isi={'Dana ' + rp(o.total) + ' dikembalikan penuh ke pembeli dan stok kembali ke katalog.'} ya="Tolak pesanan" bahaya onYa={() => { A.tokoTolak(id, alasan); setTolak(false); toast('Pesanan ditolak. Pembeli diberi tahu.'); }} onTidak={() => setTolak(false)}>
        <div className="chips" style={{ flexWrap: 'wrap' }}>{['Stok fisik tidak sesuai', 'Produk rusak', 'Toko tutup di jam pickup', 'Lainnya'].map((a) => <button key={a} className={'chip' + (alasan === a ? ' aktif' : '')} onClick={() => setAlasan(a)}>{a}</button>)}</div>
      </Konfirmasi> : null}
    </div>
  );
}

// ================= Verifikasi pickup =================
export function Verifikasi() {
  const t = useToko(); const { toast, ganti } = useApp();
  const [mode, setMode] = useState('pin'); const [pin, setPin] = useState(''); const [salah, setSalah] = useState(''); const [order, setOrder] = useState(null); const [memindai, setMemindai] = useState(false);
  const fileRef = useRef(null);
  const ketik = (d) => { setSalah(''); setPin((p) => (p.length < 6 ? p + d : p)); };
  useEffect(() => {
    if (pin.length !== 6) return;
    const o = A.cariPin(t.id, pin);
    if (o) setOrder(o); else { setSalah('PIN tidak cocok dengan pesanan siap diambil. Minta pembeli cek ulang.'); setTimeout(() => setPin(''), 500); }
  }, [pin]);
  const pindai = async (file) => {
    setMemindai(true); setSalah('');
    try {
      const url = await kecilkanGambar(file, 900);
      const im = new Image(); im.src = url; await im.decode();
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height);
      const r = jsQR(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' });
      if (!r) throw new Error('QR tidak terbaca. Pastikan foto tajam dan seluruh kode terlihat.');
      const h = A.cariQr(t.id, r.data);
      if (h.error) throw new Error(h.error);
      setOrder(h.order);
    } catch (e) { setSalah(e.message); }
    setMemindai(false);
  };
  if (order) return <Serahkan o={S.ambil('pesanan', order.id)} ulang={() => { setOrder(null); setPin(''); }} />;
  return (
    <div>
      <Kepala judul="Verifikasi pickup" putih tengah />
      <div className="isi" style={{ paddingTop: 14 }}>
        <div className="segmen"><button className={mode === 'pin' ? 'aktif' : ''} onClick={() => { setMode('pin'); setSalah(''); }}><Ikon n="key" s={16} />PIN</button><button className={mode === 'qr' ? 'aktif' : ''} onClick={() => { setMode('qr'); setSalah(''); }}><Ikon n="qr" s={16} />Pindai QR</button></div>
        {mode === 'pin' ? <>
          <div className="kecil redup" style={{ textAlign: 'center' }}>Masukkan 6 digit PIN yang disebutkan pembeli</div>
          <div className={'pin-kotak' + (salah ? ' salah' : '')}>{Array.from({ length: 6 }, (_, i) => <div key={i} className={pin[i] ? 'isi' : ''}>{pin[i] || ''}</div>)}</div>
          {salah ? <div className="galat" style={{ textAlign: 'center' }}>{salah}</div> : null}
          <div className="keypad">{['1', '2', '3', '4', '5', '6', '7', '8', '9', 'hapus', '0', 'del'].map((k) => k === 'hapus' ? <button key={k} className="polos" onClick={() => { setPin(''); setSalah(''); }}>Kosongkan</button> : k === 'del' ? <button key={k} className="polos" onClick={() => setPin((p) => p.slice(0, -1))} aria-label="Hapus satu"><Ikon n="back" s={22} /></button> : <button key={k} onClick={() => ketik(k)}>{k}</button>)}</div>
        </> : <>
          <div className="kartu" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center', padding: 22 }}>
            <div className="ikon-bulat" style={{ width: 72, height: 72, borderRadius: 20 }}><Ikon n="scan" s={36} /></div>
            <div className="tebal">Foto kode QR di HP pembeli</div>
            <div className="kecil redup">Di HP, tombol di bawah membuka kamera. Di laptop, pilih foto/screenshot QR.</div>
            <button className="btn blok" disabled={memindai} onClick={() => fileRef.current?.click()}>{memindai ? 'Membaca QR…' : <><Ikon n="image" s={18} />Ambil / pilih foto QR</>}</button>
            <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) pindai(f); }} />
          </div>
          {salah ? <div className="kartu bad kecil baris atas"><Ikon n="alert" s={18} style={{ color: 'var(--bad)', flex: 'none' }} /><span>{salah}</span></div> : null}
          <button className="btn teks kecil" style={{ alignSelf: 'center' }} onClick={() => setMode('pin')}>Pakai PIN saja</button>
        </>}
      </div>
    </div>
  );
}
function Serahkan({ o, ulang }) {
  const { toast, resetKe } = useApp();
  const [cek, setCek] = useState({}); const [selesai, setSelesai] = useState(o.status === 'selesai');
  const semua = o.items.every((i) => cek[i.refId]);
  if (selesai) return (
    <div className="isi" style={{ paddingTop: 40, alignItems: 'center', textAlign: 'center' }}>
      <div className="ikon-bulat" style={{ width: 84, height: 84, borderRadius: '50%', background: 'var(--hijau)', color: '#fff' }}><Ikon n="check" s={44} w={2.6} /></div>
      <h1 style={{ fontSize: 22, margin: 0 }}>Pesanan selesai</h1>
      <div className="redup">{o.kode} sudah diserahkan ke {o.namaPembeli}. Stok otomatis berkurang dan dana {rp(bersih(o))} masuk ke saldo toko.</div>
      <div className="kartu mint kecil baris" style={{ width: '100%' }}><Ikon n="leaf" s={18} style={{ color: 'var(--hijau)' }} /><span>{num(sum(o.items, (i) => i.berat * i.qty) / 1000, 2)} kg makanan terselamatkan dari pesanan ini.</span></div>
      <button className="btn blok" onClick={ulang}><Ikon n="scan" s={18} />Verifikasi pesanan lain</button>
      <button className="btn garis blok" onClick={() => resetKe('beranda')}>Ke beranda</button>
    </div>
  );
  return (
    <div>
      <Kepala judul="Serahkan pesanan" sub={o.kode} kembali={ulang} putih tengah />
      <div className="isi" style={{ paddingTop: 14 }}>
        <div className="kartu mint baris"><Ikon n="checkc" s={24} style={{ color: 'var(--hijau)' }} /><div className="tumbuh"><div className="tebal">Kode valid</div><div className="kecil">{o.namaPembeli} · slot {jam(o.slot.mulai)}–{jam(o.slot.selesai)}</div></div></div>
        <div className="kartu">
          <b>Cek barang sebelum diserahkan</b>
          <div className="kecil redup">Pastikan kemasan utuh dan tanggal di kemasan belum lewat.</div>
          <div className="daftar" style={{ marginTop: 4 }}>{o.items.map((i) => <label key={i.refId} className="item-baris" style={{ cursor: 'pointer' }}><input type="checkbox" checked={!!cek[i.refId]} onChange={(e) => setCek({ ...cek, [i.refId]: e.target.checked })} style={{ width: 22, height: 22, accentColor: 'var(--hijau)' }} /><Gbr k={i.gambar} className="gbr-kecil s" /><div className="tumbuh tebal kecil">{i.qty}× {i.nama}</div></label>)}</div>
        </div>
      </div>
      <div className="aksi-bawah"><button className="btn blok" disabled={!semua} onClick={() => { try { A.selesaikan(o.id); setSelesai(true); toast('Pesanan ' + o.kode + ' selesai'); } catch (e) { toast(e.message, 'bad'); } }}>{semua ? 'Serahkan & selesaikan' : 'Centang semua item dulu'}</button></div>
    </div>
  );
}

// ================= Laporan =================
export function Laporan() {
  const t = useToko(); const now = useNow();
  const [mode, setMode] = useState('7');
  const n = Number(mode);
  const os = pesananToko(t.id).filter((o) => o.status === 'selesai');
  const waktu = (o) => o.riwayat?.at(-1)?.t || o.slot.mulai;
  const awal = startOfDay(now) - (n - 1) * DAY;
  const dalam = os.filter((o) => waktu(o) >= awal);
  const sebelum = os.filter((o) => waktu(o) >= awal - n * DAY && waktu(o) < awal);
  const bersihT = sum(dalam, bersih), bersihS = sum(sebelum, bersih);
  const kg = sum(dalam, (o) => sum(o.items, (i) => i.berat * (i.isi || 1) * i.qty)) / 1000;
  const unit = sum(dalam, (o) => sum(o.items, (i) => i.qty * (i.isi || 1)));
  const perHari = Array.from({ length: n }, (_, i) => { const d = awal + i * DAY; const v = sum(dalam.filter((o) => startOfDay(waktu(o)) === d), bersih); return { v, l: n <= 7 ? hariPendek(d) : (i % 5 === 0 || i === n - 1) ? String(new Date(d).getDate()) : '' }; });
  const top = {}; for (const o of dalam) for (const i of o.items) { const k = i.nama; top[k] = top[k] || { nama: k, gambar: i.gambar, qty: 0, rp: 0 }; top[k].qty += i.qty; top[k].rp += i.harga * i.qty; }
  const tops = Object.values(top).sort((a, b) => b.qty - a.qty).slice(0, 5);
  const buang = S.semua('terbuang').filter((w) => w.tokoId === t.id && w.t >= awal);
  const r = ratingToko(t.id);
  const naik = bersihS ? Math.round(((bersihT - bersihS) / bersihS) * 100) : 0;
  const metode = ['qris', 'ewallet', 'transfer'].map((m) => ({ m, n: dalam.filter((o) => o.metode === m).length }));
  return (
    <div className="lebar">
      <Kepala judul="Laporan" sub="Penjualan surplus & dampak" putih />
      <div className="isi" style={{ paddingTop: 14 }}>
        <div className="segmen">{[['1', 'Hari ini'], ['7', '7 hari'], ['30', '30 hari']].map(([k, l]) => <button key={k} className={mode === k ? 'aktif' : ''} onClick={() => setMode(k)}>{l}</button>)}</div>
        <div className="kartu hijau">
          <div className="kecil" style={{ opacity: .8 }}>Pendapatan bersih (setelah komisi 12%)</div>
          <div className="tebal tab-num" style={{ fontSize: 28 }}>{rp(bersihT)}</div>
          {n > 1 ? <div className="kecil" style={{ color: naik >= 0 ? 'var(--hijau-muda)' : '#ffd0cc' }}>{naik >= 0 ? '▲' : '▼'} {Math.abs(naik)}% dibanding {n} hari sebelumnya</div> : <div className="kecil" style={{ opacity: .8 }}>{tglHari(now)}</div>}
        </div>
        <div className="grid2">
          <div className="stat"><span>Transaksi selesai</span><b>{dalam.length}</b></div>
          <div className="stat"><span>Unit terjual</span><b>{unit}</b></div>
          <div className="stat"><span>Makanan diselamatkan</span><b>{num(kg, 1)} kg</b></div>
          <div className="stat"><span>Rating toko</span><b>{r.n ? '★ ' + num(r.nilai, 1) : '-'}</b><span>{r.n} ulasan</span></div>
        </div>
        {n > 1 ? <div className="kartu"><b>Pendapatan bersih per hari</b><GrafikBatang data={perHari} tinggi={150} format={(v) => rpK(v)} sorot={perHari.reduce((m, d, i) => (d.v >= perHari[m].v ? i : m), 0)} /></div> : null}
        <div className="kartu">
          <b>Produk terlaris</b>
          {tops.length ? <div className="daftar">{tops.map((x, i) => <div key={x.nama} className="item-baris"><b className="redup" style={{ width: 16 }}>{i + 1}</b><Gbr k={x.gambar} className="gbr-kecil s" /><div className="tumbuh kecil"><div className="tebal potong">{x.nama}</div><Bar v={x.qty} max={tops[0].qty} /></div><span className="kecil tebal">{x.qty}</span></div>)}</div> : <div className="kecil redup" style={{ padding: '8px 0' }}>Belum ada penjualan di periode ini.</div>}
        </div>
        <div className="kartu">
          <b>Metode pembayaran</b>
          <div className="grid3" style={{ marginTop: 8 }}>{metode.map((x) => <div key={x.m}><div className="kecil redup">{{ qris: 'QRIS', ewallet: 'E-wallet', transfer: 'Transfer' }[x.m]}</div><b>{dalam.length ? Math.round((x.n / dalam.length) * 100) : 0}%</b></div>)}</div>
        </div>
        <div className="kartu">
          <div className="baris antara"><b>Stok terbuang</b><Pill tone={buang.length ? 'bad' : 'ok'}>{sum(buang, (w) => w.qty)} unit</Pill></div>
          {buang.length ? <div className="daftar">{buang.map((w) => <div key={w.id} className="item-baris kecil"><div className="tumbuh"><div className="tebal">{w.qty}× {w.nama}</div><div className="redup">{w.alasan} · {tglPendek(w.t)}</div></div><span style={{ color: 'var(--bad)' }}>−{rp(w.modal * w.qty)}</span></div>)}</div> : <div className="kecil redup" style={{ paddingTop: 6 }}>Tidak ada stok terbuang di periode ini.</div>}
          <hr />
          <div className="kecil">Tingkat penyelamatan: <b>{unit + sum(buang, (w) => w.qty) ? Math.round((unit / (unit + sum(buang, (w) => w.qty))) * 100) : 100}%</b> stok surplus berhasil terjual, bukan terbuang.</div>
        </div>
      </div>
    </div>
  );
}

// ================= Profil toko =================
export function ProfilToko() {
  const t = useToko(); const { toast, keluarApp, push } = useApp();
  const [f, setF] = useState({ nama: t.nama, pemilik: t.pemilik, hp: t.hp, alamat: t.alamat, buka: t.buka, tutup: t.tutup, durasiSlot: String(t.durasiSlot || 60), hariLibur: t.hariLibur || [] });
  const [e, setE] = useState({}); const [keluar, setKeluar] = useState(false); const [pw, setPw] = useState({ lama: '', baru: '' }); const [ePw, setEPw] = useState('');
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const simpan = () => {
    const er = {}; if (f.nama.trim().length < 3) er.nama = 'Nama toko minimal 3 huruf.'; if (!validHp(f.hp)) er.hp = 'Nomor HP tidak valid.'; if (f.alamat.trim().length < 8) er.alamat = 'Alamat terlalu pendek.'; if (f.buka >= f.tutup) er.jam = 'Jam tutup harus setelah jam buka.';
    setE(er); if (Object.keys(er).length) return;
    S.ubah('toko', t.id, { nama: f.nama.trim(), pemilik: f.pemilik.trim(), hp: f.hp.replace(/[\s-]/g, ''), alamat: f.alamat.trim(), buka: f.buka, tutup: f.tutup, durasiSlot: Number(f.durasiSlot), hariLibur: f.hariLibur });
    toast('Profil toko disimpan');
  };
  const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  return (
    <div>
      <Kepala judul="Profil & jadwal pickup" putih />
      <div className="isi" style={{ paddingTop: 14 }}>
        <PilihFoto nilai={t.foto || t.ikon} onChange={(v) => { S.ubah('toko', t.id, { foto: v }); toast('Foto toko diperbarui'); }} label="Foto toko" ket={t.email + ' · mitra sejak ' + tgl(t.dibuat)} />
        <Field label="Nama toko" error={e.nama}><input id="t-nama" className="input" value={f.nama} onChange={(x) => set('nama', x.target.value)} /></Field>
        <Field label="Nama pemilik"><input id="t-pemilik" className="input" value={f.pemilik} onChange={(x) => set('pemilik', x.target.value)} /></Field>
        <Field label="Nomor WhatsApp" error={e.hp}><input id="t-hp" className="input" inputMode="tel" value={f.hp} onChange={(x) => set('hp', x.target.value)} /></Field>
        <Field label="Alamat" error={e.alamat}><textarea id="t-alamat" className="input" rows={2} value={f.alamat} onChange={(x) => set('alamat', x.target.value)} /></Field>
        <div className="kartu">
          <b>Jadwal pickup</b>
          <div className="grid2" style={{ marginTop: 8 }}><Field label="Buka"><input type="time" className="input" value={f.buka} onChange={(x) => set('buka', x.target.value)} /></Field><Field label="Tutup"><input type="time" className="input" value={f.tutup} onChange={(x) => set('tutup', x.target.value)} /></Field></div>
          {e.jam ? <div className="galat">{e.jam}</div> : null}
          <Field label="Durasi slot"><div className="chips">{['30', '60', '90', '120'].map((d) => <button key={d} className={'chip' + (f.durasiSlot === d ? ' aktif' : '')} onClick={() => set('durasiSlot', d)}>{d} menit</button>)}</div></Field>
          <Field label="Hari libur"><div className="chips" style={{ flexWrap: 'wrap' }}>{HARI.map((h, i) => <button key={h} className={'chip' + (f.hariLibur.includes(i) ? ' aktif' : '')} onClick={() => set('hariLibur', f.hariLibur.includes(i) ? f.hariLibur.filter((x) => x !== i) : [...f.hariLibur, i])}>{h}</button>)}</div></Field>
        </div>
        <button className="btn blok" onClick={simpan}>Simpan perubahan</button>
        <div className="kartu">
          <b>Ganti kata sandi</b>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
            <InputSandi id="tpwl" value={pw.lama} onChange={(v) => setPw({ ...pw, lama: v })} placeholder="Kata sandi lama" />
            <InputSandi id="tpwb" value={pw.baru} onChange={(v) => setPw({ ...pw, baru: v })} placeholder="Kata sandi baru (min. 6)" />
            {ePw ? <div className="galat">{ePw}</div> : null}
            <button className="btn garis" onClick={async () => { if (pw.baru.length < 6) return setEPw('Minimal 6 karakter.'); try { await A.gantiSandi('toko', t.id, pw.lama, pw.baru); setPw({ lama: '', baru: '' }); setEPw(''); toast('Kata sandi diganti'); } catch (x) { setEPw(x.message); } }}>Ganti kata sandi</button>
          </div>
        </div>
        <div className="menu-grup">
          <button className="menu-baris" onClick={() => push('bantuanMitra')}><div className="ikon-bulat"><Ikon n="help" s={18} /></div><span className="tumbuh">Panduan mitra</span><Ikon n="right" s={16} /></button>
          <button className="menu-baris" style={{ color: 'var(--bad)' }} onClick={() => setKeluar(true)}><div className="ikon-bulat" style={{ background: 'var(--bad-bg)', color: 'var(--bad)' }}><Ikon n="logout" s={18} /></div><span className="tumbuh">Keluar</span></button>
        </div>
      </div>
      {keluar ? <Konfirmasi judul="Keluar dari akun toko?" ya="Keluar" bahaya onYa={keluarApp} onTidak={() => setKeluar(false)} /> : null}
    </div>
  );
}
export function BantuanMitra() {
  const langkah = [['box', 'Catat produk & tanggal', 'Masukkan stok, harga modal, dan tanggal di kemasan. Smart Inventory langsung memberi status.'], ['sparkle', 'Ikuti rekomendasi', 'H-14 s.d. H-8 diskon 20–30%, H-7 s.d. H-4 30–50%, H-3 s.d. H-1 50–70%. Atur sendiri bila perlu.'], ['tag', 'Tayangkan atau buat bundle', 'Produk tampil ke pembeli di sekitar toko. Kuota tidak bisa melebihi stok bebas.'], ['receipt', 'Terima & siapkan', 'Pesanan masuk setelah pembeli membayar. Terima, siapkan, lalu tandai siap.'], ['scan', 'Verifikasi & serahkan', 'Cocokkan PIN atau QR pembeli, cek barang, lalu selesaikan. Stok berkurang otomatis.'], ['wallet', 'Pencairan dana', 'Dana bersih (88%) dicairkan ke rekening toko setiap hari kerja.']];
  return (<div><Kepala judul="Panduan mitra" putih /><div className="isi" style={{ paddingTop: 14 }}>
    {langkah.map(([ik, j, d], i) => <div key={j} className="kartu baris atas"><div className="ikon-bulat"><Ikon n={ik} s={18} /></div><div className="tumbuh"><div className="tebal">{i + 1}. {j}</div><div className="kecil redup">{d}</div></div></div>)}
    <div className="kartu kecil"><b>Butuh bantuan?</b><div className="redup">WhatsApp tim mitra SELAGI: 0811-3300-2026 (jam kerja) · mitra@selagi.id</div></div>
  </div></div>);
}

// ================= Tab Toko =================
export function TokoTab() {
  const t = useToko(); const { push, keluarApp, toast } = useApp(); const now = useNow();
  const [keluar, setKeluar] = useState(false); const [reset, setReset] = useState(false); const [sibuk, setSibuk] = useState(false);
  const r = ratingToko(t.id); const buka = tokoBuka(t, now);
  const os = pesananToko(t.id).filter((o) => o.status === 'selesai');
  const kg = sum(os, (o) => sum(o.items, (i) => i.berat * (i.isi || 1) * i.qty)) / 1000;
  const menu = [['chart', 'Laporan penjualan', 'Pendapatan, produk terlaris, stok terbuang', () => push('laporan')], ['clock', 'Profil & jadwal pickup', 'Nama, alamat, jam buka, foto toko', () => push('profilToko')], ['scan', 'Verifikasi pickup', 'Cocokkan PIN atau QR pembeli', () => push('verifikasi')], ['bell', 'Notifikasi', 'Pesanan baru, ulasan, peringatan', () => push('notif')], ['help', 'Panduan mitra', 'Cara kerja SELAGI untuk toko', () => push('bantuanMitra')]];
  return (
    <div className="lebar">
      <div className="kepala"><h2>Toko</h2></div>
      <div className="isi">
        <div className="kartu baris">
          <Gbr k={t.foto || t.ikon} className="gbr-kecil l" />
          <div className="tumbuh"><div className="tebal" style={{ fontSize: 17 }}>{t.nama}</div><div className="kecil redup">{t.jenis} · {t.pemilik}</div>
            <div className="baris kecil" style={{ gap: 6, marginTop: 4 }}>{r.n ? <><Bintang n={r.nilai} s={12} /><b>{num(r.nilai, 1)}</b><span className="redup">({r.n})</span></> : <span className="redup">Belum ada ulasan</span>}<Pill tone={buka ? 'ok' : 'warn'}>{buka ? 'Buka' : 'Tutup'}</Pill></div></div>
        </div>
        <div className="kartu hijau">
          <div className="baris kecil" style={{ gap: 6, color: 'var(--hijau-muda)', fontWeight: 700 }}><Ikon n="leaf" s={15} />Dampak toko bersama SELAGI</div>
          <div className="grid3" style={{ marginTop: 10 }}>{[[rpK(sum(os, bersih)), 'pendapatan bersih'], [num(kg, 1) + ' kg', 'makanan diselamatkan'], [os.length, 'pesanan selesai']].map(([a, b]) => <div key={b} style={{ background: 'rgba(255,255,255,.12)', borderRadius: 12, padding: 10 }}><div className="tebal tab-num" style={{ fontSize: 16 }}>{a}</div><div className="kecil" style={{ opacity: .8 }}>{b}</div></div>)}</div>
        </div>
        <div className="menu-grup">{menu.map(([ik, n, d, f]) => <button key={n} className="menu-baris" onClick={f}><div className="ikon-bulat"><Ikon n={ik} s={18} /></div><div className="tumbuh"><div>{n}</div><div className="kecil redup" style={{ fontWeight: 500 }}>{d}</div></div><Ikon n="right" s={16} /></button>)}</div>
        <div className="menu-grup">
          <button className="menu-baris" disabled={sibuk} onClick={() => setReset(true)}><div className="ikon-bulat"><Ikon n="refresh" s={18} /></div><div className="tumbuh"><div>{sibuk ? 'Memulihkan…' : 'Atur ulang data demo'}</div><div className="kecil redup" style={{ fontWeight: 500 }}>Kembalikan produk & pesanan contoh</div></div></button>
          <button className="menu-baris" style={{ color: 'var(--bad)' }} onClick={() => setKeluar(true)}><div className="ikon-bulat" style={{ background: 'var(--bad-bg)', color: 'var(--bad)' }}><Ikon n="logout" s={18} /></div><span className="tumbuh">Keluar</span></button>
        </div>
        <div className="kecil redup" style={{ textAlign: 'center' }}>SELAGI Mitra v1.0</div>
      </div>
      {keluar ? <Konfirmasi judul="Keluar dari akun toko?" ya="Keluar" bahaya onYa={keluarApp} onTidak={() => setKeluar(false)} /> : null}
      {reset ? <Konfirmasi judul="Atur ulang data demo?" isi="Semua produk, pesanan, dan akun baru diganti dengan data contoh. Tanggal kedaluwarsa dihitung ulang dari hari ini." ya="Atur ulang" bahaya onYa={async () => { setReset(false); setSibuk(true); await S.resetData(); setSibuk(false); toast('Data demo dipulihkan'); }} onTidak={() => setReset(false)} /> : null}
    </div>
  );
}
