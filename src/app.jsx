import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/roboto/latin-400.css';
import '@fontsource/roboto/latin-500.css';
import '@fontsource/roboto/latin-700.css';
import './style.css';
import * as S from './store.js';
import * as A from './actions.js';
import { Ikon, Gbr, Kepala, Konfirmasi, Field, InputSandi, AppCtx, useApp, useStore, useNow, img, PilihFoto } from './ui.jsx';
import { validEmail, validHp, jarakKm } from './util.js';
import { statusEfektif, berlangsung } from './smart.js';
import { LOKASI } from './seed.js';
import * as K from './konsumen.jsx';
import * as M from './mitra.jsx';

// ---------- Rute per peran ----------
const RUTE = {
  konsumen: {
    tabs: [['beranda', 'Home', 'home', K.Beranda], ['explore', 'Explore', 'compass', K.Jelajah], ['pesananku', 'Orders', 'receipt', K.PesananSaya], ['profil', 'Profile', 'user', K.Profil]],
    layar: { produk: K.DetailProduk, bundle: K.DetailBundle, paket: K.PaketHemat, toko: K.HalamanToko, keranjang: K.Keranjang, checkout: K.Checkout, bayar: K.Bayar, pesanan: K.DetailPesanan, jelajah: K.JelajahLayar, notif: K.Notifikasi, ubahProfil: K.UbahProfil, riwayat: K.Riwayat, favorit: K.Favorit, lokasi: K.LokasiLayar, bantuan: K.Bantuan, tentang: K.Tentang },
  },
  mitra: {
    tabs: [['beranda', 'Dashboard', 'grid', M.MitraBeranda], ['inventori', 'Inventory', 'box', M.InventoriTab], ['pesanan', 'Orders', 'receipt', M.PesananMitra], ['toko', 'Toko', 'store', M.TokoTab]],
    layar: { laporan: M.Laporan, pesanan: M.DetailPesananMitra, produkMitra: M.ProdukMitra, formProduk: M.FormProduk, formListing: M.FormListing, formBundle: M.FormBundle, verifikasi: M.Verifikasi, profilToko: M.ProfilToko, bantuanMitra: M.BantuanMitra, notif: K.Notifikasi },
  },
  tamu: {
    tabs: [['awal', '', '', PilihPeran]],
    layar: { masuk: MasukKonsumen, daftar: DaftarKonsumen, masukToko: MasukToko, daftarToko: DaftarToko },
  },
};

const AKUN_DEMO = [
  { peran: 'konsumen', email: 'ringga@selagi.id', sandi: 'selagi123', nama: 'Ringga Saputra', ket: 'Pembeli · punya pesanan siap diambil', ikon: 'user' },
  { peran: 'mitra', email: 'sinarmart@selagi.id', sandi: 'mitra123', nama: 'Sinar Mart Soehat', ket: 'Mitra toko · ada pesanan baru', ikon: 'store' },
  { peran: 'konsumen', email: 'dimas@selagi.id', sandi: 'selagi123', nama: 'Dimas Pratama', ket: 'Pembeli kedua untuk demo 2 HP', ikon: 'user' },
];
async function masukDemo(a) { return a.peran === 'mitra' ? A.masukToko(a.email, a.sandi) : A.masukKonsumen(a.email, a.sandi); }

// ---------- Aplikasi ----------
function App() {
  useStore();
  const st = S.getState();
  const sesi = st.sesi;
  const peran = sesi ? sesi.peran : 'tamu';
  const ent = sesi ? S.ambil(sesi.peran === 'mitra' ? 'toko' : 'pengguna', sesi.id) : null;
  const [splash, setSplash] = useState(true);
  const [onb, setOnb] = useState(() => !S.getPref('onboarded', false));
  const [tabAktif, setTab] = useState({ n: RUTE[peran].tabs[0][0], p: {} });
  const [stack, setStack] = useState([]);
  const [toast, setToast] = useState(null);
  const layarRef = useRef(null); const tRef = useRef(null);

  useEffect(() => { const t = setTimeout(() => setSplash(false), 1300); return () => clearTimeout(t); }, []);
  // Reset navigasi saat ganti peran/akun.
  useEffect(() => { setStack([]); setTab({ n: RUTE[peran].tabs[0][0], p: {} }); }, [peran, sesi?.id]);
  // Sesi menunjuk akun yang tidak ada di sumber data aktif → keluar.
  useEffect(() => { if (sesi && !ent && st.mode !== 'memuat') { const t = setTimeout(() => { if (!S.ambil(sesi.peran === 'mitra' ? 'toko' : 'pengguna', sesi.id)) A.keluar(); }, 400); return () => clearTimeout(t); } }, [sesi, ent, st.mode]);

  const R0 = RUTE[peran];
  const atas = stack.length && R0.layar[stack[stack.length - 1].n] ? stack[stack.length - 1] : null;
  useEffect(() => { layarRef.current?.scrollTo(0, 0); }, [atas?.k, tabAktif.n]);

  const R = RUTE[peran];
  const isTab = (n) => R.tabs.some((t) => t[0] === n);
  const ctx = useMemo(() => ({
    sesi: sesi || {},
    push: (n, p = {}) => { if (!R.layar[n] && isTab(n)) { setStack([]); setTab({ n, p }); return; } if (!R.layar[n]) return; setStack((s) => [...s, { n, p, k: Math.random() }]); },
    pop: () => setStack((s) => s.slice(0, -1)),
    ganti: (n, p = {}) => { if (!R.layar[n] && isTab(n)) { setStack([]); setTab({ n, p }); return; } setStack((s) => [...s.slice(0, -1), { n, p, k: Math.random() }]); },
    tab: (n, p = {}) => { setStack([]); setTab({ n, p }); },
    resetKe: (n) => { setStack([]); setTab({ n, p: {} }); },
    toast: (pesan, tone = 'ok', aksi) => { clearTimeout(tRef.current); setToast({ pesan, tone, aksi, k: Math.random() }); tRef.current = setTimeout(() => setToast(null), 3200); },
    keluarApp: () => { A.keluar(); setStack([]); },
  }), [peran, sesi?.id]);

  let isi;
  if (splash || st.mode === 'memuat') isi = <Splash />;
  else if (onb && peran === 'tamu') isi = <Onboarding selesai={() => { S.setPref('onboarded', true); setOnb(false); }} />;
  else if (sesi && !ent) isi = <Splash />;
  else if (atas) { const C = R.layar[atas.n]; isi = <><div className="layar" ref={layarRef} key={atas.k}><C {...atas.p} /></div>{peran !== 'tamu' ? <NavBawah R={R} aktif={tabAktif.n} peran={peran} sembunyiHp /> : null}</>; }
  else {
    const t = R.tabs.find((x) => x[0] === tabAktif.n) || R.tabs[0]; const C = t[3];
    isi = <><div className="layar" ref={layarRef}><C {...tabAktif.p} key={t[0] + JSON.stringify(tabAktif.p)} /></div>{peran !== 'tamu' ? <NavBawah R={R} aktif={t[0]} peran={peran} /> : null}</>;
  }
  return (
    <AppCtx.Provider value={ctx}>
      <div className="dunia">
        <main className="hp">
          {isi}
          {toast ? <div className="toast" key={toast.k} role="status"><Ikon n={toast.tone === 'bad' ? 'alert' : 'checkc'} s={18} /><span className="tumbuh">{toast.pesan}</span>{toast.aksi ? <button className="btn teks kecil" style={{ color: 'var(--hijau-muda)' }} onClick={() => { toast.aksi.go(); setToast(null); }}>{toast.aksi.label}</button> : null}</div> : null}
        </main>
      </div>
    </AppCtx.Provider>
  );
}

function NavBawah({ R, aktif, peran, sembunyiHp }) {
  const { tab, sesi } = useApp(); const now = useNow();
  const badge = (n) => {
    if (peran === 'mitra' && n === 'pesanan') return S.semua('pesanan').filter((o) => o.tokoId === sesi.id && statusEfektif(o, now) === 'menunggu_konfirmasi').length;
    if (peran === 'konsumen' && n === 'pesananku') return S.semua('pesanan').filter((o) => o.userId === sesi.id && berlangsung(statusEfektif(o, now)) && statusEfektif(o, now) !== 'menunggu_bayar').length;
    return 0;
  };
  return (
    <nav className={'navbawah' + (sembunyiHp ? ' sembunyi-hp' : '')}>
      <img className="nav-logo" src={img('logo')} alt="SELAGI" onClick={() => tab(R.tabs[0][0])} />
      {R.tabs.map(([n, l, ik]) => { const b = badge(n); return <button key={n} className={aktif === n ? 'aktif' : ''} onClick={() => tab(n)} aria-current={aktif === n ? 'page' : undefined}><Ikon n={ik} s={22} w={aktif === n ? 2.2 : 1.8} />{l}{b ? <span className="badge">{b}</span> : null}</button>; })}
      <span className="nav-peran">{peran === 'mitra' ? 'Mitra Toko' : 'Customer'}</span>
    </nav>
  );
}

function ModeBadge() {
  useStore(); const st = S.getState();
  return <div><span className={'mode-badge ' + (st.mode === 'sinkron' ? 'sinkron' : 'lokal')}><i />{st.mode === 'sinkron' ? 'Real-time antar perangkat' : st.mode === 'memuat' ? 'Memuat…' : 'Mode lokal'}</span>{st.cloudInfo && st.mode !== 'sinkron' ? <div className="hint" style={{ marginTop: 4 }}>{st.cloudInfo}</div> : null}</div>;
}

// ---------- Splash & onboarding ----------
function Splash() {
  return <div className="splash"><div className="tumbuh" /><div className="logo"><img src={img('logo')} alt="SELAGI" /></div><div className="titik3"><i /><i /><i /></div><div className="tumbuh" /><div className="kecil" style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))', opacity: .85 }}>Menyelamatkan makanan layak di Malang</div></div>;
}
const ONB = [
  { j: 'Makanan layak, harga hemat', d: 'Temukan pangan kemasan yang mendekati tanggal kedaluwarsa dari toko di sekitarmu, diskon hingga 70%.', g: [['mie_goreng', 46, 18, 34], ['susu_coklat', 14, 46, 26], ['roti', 62, 54, 28]] },
  { j: 'Pesan, bayar, ambil sendiri', d: 'Pilih slot pickup, bayar lewat QRIS atau e-wallet, lalu tunjukkan QR atau PIN di kasir. Tanpa ongkir.', g: [['mie_cup_soto', 16, 16, 30], ['teh', 56, 22, 26], ['yogurt', 34, 56, 30]] },
  { j: 'Ikut kurangi food waste', d: 'Setiap pesanan ikut menyelamatkan makanan dan membantu toko kelontong di sekitarmu tetap untung.', g: [['sereal', 18, 30, 30], ['biskuit', 54, 14, 28], ['kornet', 52, 56, 28]] },
];
function Onboarding({ selesai }) {
  const [i, setI] = useState(0); const s = ONB[i];
  return (
    <div className="layar"><div className="tamu">
      <div className="baris antara"><img src={img('mark')} alt="SELAGI" style={{ width: 40 }} /><button className="btn teks kecil" onClick={selesai}>Lewati</button></div>
      <div className="onb-gbr">{s.g.map(([g, x, y, w]) => <div key={g} className="k" style={{ left: x + '%', top: y + '%', width: w + '%', aspectRatio: 1 }}><img src={img(g)} alt="" /></div>)}{i === 0 ? <span className="onb-diskon">−50%</span> : null}</div>
      <div className="dots">{ONB.map((_, j) => <i key={j} className={j === i ? 'on' : ''} />)}</div>
      <h1>{s.j}</h1>
      <p className="redup" style={{ margin: 0 }}>{s.d}</p>
      <div className="tumbuh" />
      <button className="btn blok" onClick={() => (i < ONB.length - 1 ? setI(i + 1) : selesai())}>{i < ONB.length - 1 ? 'Lanjut' : 'Mulai'}</button>
    </div></div>
  );
}

// ---------- Tamu: pilih peran, masuk, daftar ----------
function PilihPeran() {
  const { push } = useApp();
  return (
    <div className="tamu" style={{ justifyContent: 'center' }}>
      <img src={img('logo')} alt="SELAGI" style={{ width: 210, margin: '0 auto 6px' }} />
      <div style={{ textAlign: 'center' }}><h1 style={{ fontSize: 21 }}>Mau masuk sebagai apa?</h1><p className="redup" style={{ margin: '6px 0 0' }}>Pilih peranmu. Tampilan dan fitur menyesuaikan.</p></div>
      <button className="peran" onClick={() => push('masuk')}><div className="ikon-bulat" style={{ width: 48, height: 48, borderRadius: 14 }}><Ikon n="cart" s={24} /></div><div className="tumbuh"><div className="tebal" style={{ fontSize: 15 }}>Masuk sebagai Customer</div><div className="kecil redup">Cari makanan surplus di sekitarmu, bayar, lalu ambil sendiri di toko.</div></div><Ikon n="right" s={18} /></button>
      <button className="peran" onClick={() => push('masukToko')}><div className="ikon-bulat" style={{ width: 48, height: 48, borderRadius: 14, background: 'var(--hijau)', color: '#fff' }}><Ikon n="store" s={24} /></div><div className="tumbuh"><div className="tebal" style={{ fontSize: 15 }}>Masuk sebagai Toko</div><div className="kecil redup">Kelola stok & masa simpan, buka katalog surplus, proses pesanan pickup.</div></div><Ikon n="right" s={18} /></button>
      <div className="baris kecil redup atas" style={{ padding: '0 4px' }}><Ikon n="leaf" s={14} style={{ flex: 'none', marginTop: 2 }} /><span>Ambil makanan surplusmu sendiri di toko, tanpa kurir, tanpa ongkir.</span></div>
    </div>
  );
}

function FormMasuk({ judul, sub, onMasuk, daftar, demo }) {
  const { toast } = useApp();
  const [email, setEmail] = useState(''); const [sandi, setSandi] = useState(''); const [err, setErr] = useState(''); const [sibuk, setSibuk] = useState(false); const [lupa, setLupa] = useState(false);
  const kirim = async (e) => {
    e?.preventDefault();
    if (!validEmail(email)) return setErr('Format email belum benar.');
    if (!sandi) return setErr('Masukkan kata sandi.');
    setSibuk(true); setErr('');
    try { await onMasuk(email, sandi); } catch (x) { setErr(x.message); }
    setSibuk(false);
  };
  return (
    <div>
      <Kepala judul="" />
      <form className="tamu" style={{ paddingTop: 0 }} onSubmit={kirim}>
        <img src={img('logo')} alt="SELAGI" style={{ width: 150 }} />
        <div><h1>{judul}</h1><p className="redup" style={{ margin: '6px 0 0' }}>{sub}</p></div>
        <Field label="Email"><input id="email" className={'input' + (err && !validEmail(email) ? ' salah' : '')} type="email" autoComplete="username" value={email} onChange={(e) => { setEmail(e.target.value); setErr(''); }} placeholder="nama@email.com" /></Field>
        <Field label="Kata sandi"><InputSandi id="sandi" value={sandi} onChange={(v) => { setSandi(v); setErr(''); }} placeholder="Kata sandi" autoComplete="current-password" salah={!!err && !!sandi} /></Field>
        {err ? <div className="kartu bad kecil baris"><Ikon n="alert" s={16} style={{ color: 'var(--bad)' }} /><span>{err}</span></div> : null}
        <button type="button" className="btn teks kecil" style={{ alignSelf: 'flex-end' }} onClick={() => setLupa(true)}>Lupa kata sandi?</button>
        <button className="btn blok" disabled={sibuk}>{sibuk ? 'Memeriksa…' : 'Masuk'}</button>
        <button type="button" className="btn teks kecil" style={{ alignSelf: 'center' }} onClick={() => { setEmail(demo.email); setSandi(demo.sandi); setErr(''); }}>Gunakan akun demo</button>
        <div className="tumbuh" />
        <div style={{ textAlign: 'center' }} className="redup">Belum punya akun? <button type="button" className="btn teks" onClick={daftar}>Daftar</button></div>
      </form>
      {lupa ? <Konfirmasi judul="Lupa kata sandi" isi="Pada versi produksi, tautan atur ulang dikirim ke email. Untuk demo ini, pakai akun demo atau daftar akun baru." ya="Mengerti" tidak="Tutup" onYa={() => setLupa(false)} onTidak={() => setLupa(false)} /> : null}
    </div>
  );
}
function MasukKonsumen() { const { push, toast } = useApp(); return <FormMasuk judul="Masuk sebagai pembeli" sub="Selamatkan makanan layak di sekitarmu." onMasuk={async (e, s) => { const u = await A.masukKonsumen(e, s); toast('Selamat datang, ' + u.nama.split(' ')[0] + '!'); }} daftar={() => push('daftar')} demo={AKUN_DEMO[0]} />; }
function MasukToko() { const { push, toast } = useApp(); return <FormMasuk judul="Masuk sebagai mitra toko" sub="Kelola stok, katalog surplus, dan pesanan." onMasuk={async (e, s) => { const t = await A.masukToko(e, s); toast('Masuk ke ' + t.nama); }} daftar={() => push('daftarToko')} demo={AKUN_DEMO[1]} />; }

const PERINGATAN = 'Ini aplikasi demo kompetisi. Jangan pakai kata sandi yang sama dengan akun lain milikmu.';
function DaftarKonsumen() {
  const { toast } = useApp();
  const [f, setF] = useState({ nama: '', email: '', hp: '', sandi: '', lokasi: 'polinema', setuju: false });
  const [e, setE] = useState({}); const [sibuk, setSibuk] = useState(false);
  const set = (k, v) => { setF((x) => ({ ...x, [k]: v })); setE((x) => ({ ...x, [k]: '' })); };
  const kirim = async (ev) => {
    ev.preventDefault();
    const er = {};
    if (f.nama.trim().length < 3) er.nama = 'Nama minimal 3 huruf.';
    if (!validEmail(f.email)) er.email = 'Format email belum benar.';
    if (!validHp(f.hp)) er.hp = 'Nomor HP tidak valid. Contoh: 081234567890';
    if (f.sandi.length < 6) er.sandi = 'Kata sandi minimal 6 karakter.';
    if (!f.setuju) er.setuju = 'Setujui syarat & ketentuan dulu.';
    setE(er); if (Object.keys(er).length) return;
    setSibuk(true);
    try { const u = await A.daftarKonsumen(f); toast('Akun dibuat. Selamat datang, ' + u.nama.split(' ')[0] + '!'); } catch (x) { setE({ email: x.message }); }
    setSibuk(false);
  };
  return (
    <div>
      <Kepala judul="" />
      <form className="tamu" style={{ paddingTop: 0 }} onSubmit={kirim}>
        <div><h1>Buat akun pembeli</h1><p className="redup" style={{ margin: '6px 0 0' }}>Gratis. Cukup 1 menit.</p></div>
        <Field label="Nama lengkap" error={e.nama}><input id="d-nama" className={'input' + (e.nama ? ' salah' : '')} value={f.nama} onChange={(x) => set('nama', x.target.value)} autoComplete="name" /></Field>
        <Field label="Email" error={e.email}><input id="d-email" className={'input' + (e.email ? ' salah' : '')} type="email" value={f.email} onChange={(x) => set('email', x.target.value)} autoComplete="email" /></Field>
        <Field label="Nomor HP (WhatsApp)" error={e.hp}><input id="d-hp" className={'input' + (e.hp ? ' salah' : '')} inputMode="tel" value={f.hp} onChange={(x) => set('hp', x.target.value)} placeholder="08xxxxxxxxxx" /></Field>
        <Field label="Kata sandi" error={e.sandi} hint={PERINGATAN}><InputSandi id="d-sandi" value={f.sandi} onChange={(v) => set('sandi', v)} autoComplete="new-password" salah={!!e.sandi} /></Field>
        <Field label="Lokasi pickup utama"><select id="d-lokasi" className="input" value={f.lokasi} onChange={(x) => set('lokasi', x.target.value)}>{LOKASI.map((l) => <option key={l.id} value={l.id}>{l.nama}</option>)}</select></Field>
        <label className="cek"><input type="checkbox" checked={f.setuju} onChange={(x) => set('setuju', x.target.checked)} /><span>Saya setuju dengan syarat & ketentuan serta kebijakan privasi SELAGI, dan memahami produk dijual mendekati tanggal kedaluwarsa.</span></label>
        {e.setuju ? <div className="galat">{e.setuju}</div> : null}
        <button className="btn blok" disabled={sibuk}>{sibuk ? 'Membuat akun…' : 'Daftar'}</button>
      </form>
    </div>
  );
}

const IKON_TOKO = ['toko_hijau', 'toko_krem', 'toko_coklat', 'toko_oranye', 'toko_kuning'];
function DaftarToko() {
  const { pop, toast } = useApp();
  const [lk, setLk] = useState(1);
  const [f, setF] = useState({ pemilik: '', email: '', hp: '', sandi: '', namaToko: '', jenis: 'Toko kelontong', alamat: '', area: 'polinema', ikon: 'toko_hijau', buka: '07:00', tutup: '21:00', durasiSlot: '60', hariLibur: [], setuju: false });
  const [e, setE] = useState({}); const [sibuk, setSibuk] = useState(false);
  const set = (k, v) => { setF((x) => ({ ...x, [k]: v })); setE((x) => ({ ...x, [k]: '' })); };
  const cek = () => {
    const er = {};
    if (lk === 1) { if (f.pemilik.trim().length < 3) er.pemilik = 'Nama minimal 3 huruf.'; if (!validEmail(f.email)) er.email = 'Format email belum benar.'; else if (S.semua('toko').some((t) => t.email === f.email.trim().toLowerCase())) er.email = 'Email ini sudah terdaftar sebagai toko.'; if (!validHp(f.hp)) er.hp = 'Nomor HP tidak valid.'; if (f.sandi.length < 6) er.sandi = 'Minimal 6 karakter.'; }
    if (lk === 2) { if (f.namaToko.trim().length < 3) er.namaToko = 'Nama toko minimal 3 huruf.'; if (f.alamat.trim().length < 10) er.alamat = 'Tulis alamat lengkap (jalan, nomor, kelurahan).'; }
    if (lk === 3) { if (f.buka >= f.tutup) er.jam = 'Jam tutup harus setelah jam buka.'; if (!f.setuju) er.setuju = 'Setujui ketentuan mitra dulu.'; }
    setE(er); return !Object.keys(er).length;
  };
  const lanjut = async () => {
    if (!cek()) return;
    if (lk < 3) return setLk(lk + 1);
    setSibuk(true);
    const L = LOKASI.find((l) => l.id === f.area) || LOKASI[0];
    try { const t = await A.daftarToko({ ...f, lat: L.lat + (Math.random() - 0.5) * 0.006, lng: L.lng + (Math.random() - 0.5) * 0.006 }); toast(t.nama + ' terdaftar. Yuk tambah produk pertama!'); }
    catch (x) { setLk(1); setE({ email: x.message }); }
    setSibuk(false);
  };
  const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  return (
    <div>
      <Kepala judul="Daftar mitra toko" sub={'Langkah ' + lk + ' dari 3'} kembali={() => (lk > 1 ? setLk(lk - 1) : pop())} />
      <div className="tamu" style={{ paddingTop: 0 }}>
        <div className="langkah">{[1, 2, 3].map((i) => <i key={i} className={i <= lk ? 'on' : ''} />)}</div>
        {lk === 1 ? <>
          <h1>Data pemilik</h1>
          <Field label="Nama pemilik" error={e.pemilik}><input id="dt-pemilik" className="input" value={f.pemilik} onChange={(x) => set('pemilik', x.target.value)} /></Field>
          <Field label="Email" error={e.email}><input id="dt-email" className="input" type="email" value={f.email} onChange={(x) => set('email', x.target.value)} /></Field>
          <Field label="Nomor WhatsApp toko" error={e.hp} hint="Dipakai pembeli untuk menghubungi toko."><input id="dt-hp" className="input" inputMode="tel" value={f.hp} onChange={(x) => set('hp', x.target.value)} placeholder="08xxxxxxxxxx" /></Field>
          <Field label="Kata sandi" error={e.sandi} hint={PERINGATAN}><InputSandi id="dt-sandi" value={f.sandi} onChange={(v) => set('sandi', v)} autoComplete="new-password" /></Field>
        </> : lk === 2 ? <>
          <h1>Data toko</h1>
          <PilihFoto nilai={f.foto || f.ikon} onChange={(v) => set('foto', v)} label="Foto toko (opsional)" ket="Foto tampak depan toko memudahkan pembeli menemukanmu." />
          <Field label="Nama toko" error={e.namaToko}><input id="dt-nama" className="input" value={f.namaToko} onChange={(x) => set('namaToko', x.target.value)} placeholder="Contoh: Toko Berkah Dinoyo" /></Field>
          <Field label="Jenis usaha"><div className="segmen">{['Toko kelontong', 'Minimarket', 'Warung'].map((j) => <button key={j} className={f.jenis === j ? 'aktif' : ''} onClick={() => set('jenis', j)}>{j}</button>)}</div></Field>
          <Field label="Alamat lengkap" error={e.alamat}><textarea id="dt-alamat" className="input" rows={2} value={f.alamat} onChange={(x) => set('alamat', x.target.value)} placeholder="Jl. ..., No. ..., Kelurahan" /></Field>
          <Field label="Area terdekat" hint="Dipakai untuk menghitung jarak ke pembeli."><select id="dt-area" className="input" value={f.area} onChange={(x) => set('area', x.target.value)}>{LOKASI.map((l) => <option key={l.id} value={l.id}>{l.nama}</option>)}</select></Field>
          <Field label="Ikon toko"><div className="baris">{IKON_TOKO.map((g) => <button key={g} className="gbr-kecil" style={{ border: f.ikon === g ? '2px solid var(--hijau)' : '1px solid var(--garis-2)' }} onClick={() => set('ikon', g)}><img src={img(g)} alt="" /></button>)}</div></Field>
        </> : <>
          <h1>Jadwal pickup</h1>
          <div className="grid2"><Field label="Jam buka"><input type="time" className="input" value={f.buka} onChange={(x) => set('buka', x.target.value)} /></Field><Field label="Jam tutup"><input type="time" className="input" value={f.tutup} onChange={(x) => set('tutup', x.target.value)} /></Field></div>
          {e.jam ? <div className="galat">{e.jam}</div> : null}
          <Field label="Durasi tiap slot pickup"><div className="chips">{['30', '60', '90', '120'].map((d) => <button key={d} className={'chip' + (f.durasiSlot === d ? ' aktif' : '')} onClick={() => set('durasiSlot', d)}>{d} menit</button>)}</div></Field>
          <Field label="Hari libur (opsional)"><div className="chips" style={{ flexWrap: 'wrap' }}>{HARI.map((h, i) => <button key={h} className={'chip' + (f.hariLibur.includes(i) ? ' aktif' : '')} onClick={() => set('hariLibur', f.hariLibur.includes(i) ? f.hariLibur.filter((x) => x !== i) : [...f.hariLibur, i])}>{h}</button>)}</div></Field>
          <div className="kartu mint kecil">Komisi SELAGI 12% per transaksi berhasil. Tanpa biaya pendaftaran dan tanpa biaya bulanan.</div>
          <label className="cek"><input type="checkbox" checked={f.setuju} onChange={(x) => set('setuju', x.target.checked)} /><span>Saya hanya menjual pangan kemasan utuh berlabel yang belum lewat tanggal, dan setuju dengan ketentuan mitra SELAGI.</span></label>
          {e.setuju ? <div className="galat">{e.setuju}</div> : null}
        </>}
        <div className="tumbuh" />
        <button className="btn blok" disabled={sibuk} onClick={lanjut}>{lk < 3 ? 'Lanjut' : sibuk ? 'Mendaftarkan…' : 'Daftarkan toko'}</button>
      </div>
    </div>
  );
}

// ---------- Boot ----------
S.muatLokal();
S.cobaSinkron();
createRoot(document.getElementById('root')).render(<App />);
