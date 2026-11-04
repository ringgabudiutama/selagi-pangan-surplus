import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import qrcode from 'qrcode-generator';
import { IMG } from './img/index.js';
import * as S from './store.js';

// ---------- Ikon (garis 1.8, 24px) ----------
const P = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm3.5-12.5-2 5-5 2 2-5z',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0',
  store: 'M4 9h16l-1.5-5h-13zM5 9v11h14V9M9 20v-6h6v6M4 9a2.6 2.6 0 0 0 5.3 0A2.6 2.6 0 0 0 14.6 9 2.6 2.6 0 0 0 20 9',
  box: 'M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
  cart: 'M3 4h2l2.4 11h11l2-8H6.2M9 20a1 1 0 1 0 0 .1M18 20a1 1 0 1 0 0 .1',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm9 3-4-4',
  filter: 'M4 6h16M7 12h10M10 18h4',
  back: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  down: 'M6 9l6 6 6-6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  x: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12.5 10 17 19 7',
  checkc: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-13v4l3 2',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2zM16 16h2v2h-2z',
  key: 'M14 10a4 4 0 1 0-1.2 2.8L20 20M17 17l2-2M15 15l2-2',
  leaf: 'M5 19c0-8 6-14 15-14 0 9-6 15-14 15M5 19l7-7',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 7.5h.01',
  gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1-3-5-4-5-1.5S12 7 12 7zm0 0c1-3 5-4 5-1.5S12 7 12 7z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1A2 2 0 1 1 4.3 17l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1A2 2 0 1 1 7 4.3l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1A2 2 0 1 1 19.7 7l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-10v6m0-9h.01',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  chat: 'M4 5h16v11H8l-4 4z',
  copy: 'M8 8h12v12H8zM4 16V4h12',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z',
  alert: 'M12 3 2 20h20zM12 10v4m0 3h.01',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeoff: 'M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.8M6.6 6.6C3.9 8.3 2 12 2 12s3.5 6 10 6a9.6 9.6 0 0 0 4.4-1M9.9 9.9a3 3 0 0 0 4.2 4.2',
  wallet: 'M4 7h16v12H4zM4 7l12-3v3M16 13h.01',
  bank: 'M3 9l9-5 9 5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18',
  refresh: 'M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5',
  scan: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16',
  layers: 'M12 3 2 8l10 5 10-5zM2 13l10 5 10-5',
  trend: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  power: 'M12 3v9M6.4 6.4a8 8 0 1 0 11.2 0',
  send: 'M21 3 10 14M21 3l-7 18-4-7-7-4z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  truck: 'M3 6h11v10H3zM14 9h4l3 3v4h-7M7 19a2 2 0 1 0 0-.1M17 19a2 2 0 1 0 0-.1',
  hand: 'M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12M16 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.8L3.5 14a1.5 1.5 0 0 1 2.6-1.5L7 14',
};
export function Ikon({ n, s = 22, w = 1.8, fill, style, className }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={fill || 'none'} stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" style={style} className={className} aria-hidden="true">
      <path d={P[n] || P.info} />
    </svg>
  );
}
export const img = (k) => (typeof k === 'string' && (k.startsWith('data:') || k.startsWith('http') || k.startsWith('/')) ? k : IMG[k] || IMG.mie_goreng);
export const Gbr = ({ k, className = 'gbr-kecil', alt = '' }) => <div className={className}><img src={k && k.startsWith('data:') ? k : img(k)} alt={alt} /></div>;

// ---------- Konteks aplikasi ----------
export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);
export function useStore() { return useSyncExternalStore(S.subscribe, S.getVersi, S.getVersi); }
export function useNow(ms = 30000) { const [n, set] = useState(Date.now()); useEffect(() => { const t = setInterval(() => set(Date.now()), ms); return () => clearInterval(t); }, [ms]); return n; }

// ---------- Header ----------
export function Kepala({ judul, sub, kembali = true, kanan, putih, tengah }) {
  const { pop } = useApp();
  return (
    <div className={'kepala' + (putih ? ' putih' : '') + (tengah ? ' tengah' : '')}>
      {kembali ? <button className="ikon-btn" onClick={typeof kembali === 'function' ? kembali : pop} aria-label="Kembali"><Ikon n="back" s={20} /></button> : null}
      <h2>{judul}{sub ? <div className="sub">{sub}</div> : null}</h2>
      {kanan || (tengah && kembali ? <span style={{ width: 40 }} /> : null)}
    </div>
  );
}

// ---------- Sheet & dialog ----------
export function Sheet({ onClose, children, tengah }) {
  return (
    <div className={'lapis' + (tengah ? ' tengah' : '')} onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div className="sheet" role="dialog" aria-modal="true">{!tengah && <div className="pegangan" />}{children}</div>
    </div>
  );
}
export function Konfirmasi({ judul, isi, ya = 'Ya', tidak = 'Batal', bahaya, onYa, onTidak, children }) {
  return (
    <Sheet tengah onClose={onTidak}>
      <h3>{judul}</h3>
      {isi ? <p className="redup" style={{ margin: 0 }}>{isi}</p> : null}
      {children}
      <div className="dua" style={{ marginTop: 6 }}>
        <button className="btn garis" onClick={onTidak}>{tidak}</button>
        <button className={'btn' + (bahaya ? ' bahaya' : '')} onClick={onYa}>{ya}</button>
      </div>
    </Sheet>
  );
}

// ---------- Kecil-kecil ----------
export const Pill = ({ tone = 'ok', children, ikon }) => <span className={'pill ' + tone}>{ikon ? <Ikon n={ikon} s={12} w={2.4} /> : null}{children}</span>;
export function Stepper({ v, set, min = 1, max = 99 }) {
  return (
    <div className="stepper">
      <button onClick={() => set(Math.max(min, v - 1))} disabled={v <= min} aria-label="Kurangi"><Ikon n="minus" s={16} w={2.4} /></button>
      <span className="tab-num">{v}</span>
      <button onClick={() => set(Math.min(max, v + 1))} disabled={v >= max} aria-label="Tambah"><Ikon n="plus" s={16} w={2.4} /></button>
    </div>
  );
}
export function Kosong({ ikon = 'box', judul, isi, aksi }) {
  return (
    <div className="kosong">
      <div className="ikon-bulat"><Ikon n={ikon} s={30} /></div>
      <h4>{judul}</h4>
      {isi ? <div>{isi}</div> : null}
      {aksi}
    </div>
  );
}
export function Bar({ v, max, tone }) {
  const p = max > 0 ? Math.max(0, Math.min(100, (v / max) * 100)) : 0;
  return <div className={'bar' + (tone ? ' ' + tone : '')}><i style={{ width: p + '%' }} /></div>;
}
export function Bintang({ n, s = 14 }) {
  return <span className="bintang">{[1, 2, 3, 4, 5].map((i) => <Ikon key={i} n="star" s={s} w={1.6} fill={i <= Math.round(n) ? 'currentColor' : 'none'} />)}</span>;
}
export function Field({ label, error, hint, children }) {
  return <div className="field">{label ? <label>{label}</label> : null}{children}{error ? <div className="galat">{error}</div> : hint ? <div className="hint">{hint}</div> : null}</div>;
}
export function InputSandi({ value, onChange, id, placeholder = 'Minimal 6 karakter', salah, autoComplete }) {
  const [lihat, setLihat] = useState(false);
  return (
    <div className="input-ikon">
      <Ikon n="key" s={18} />
      <input id={id} className={'input' + (salah ? ' salah' : '')} type={lihat ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} />
      <button type="button" onClick={() => setLihat(!lihat)} aria-label={lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}><Ikon n={lihat ? 'eyeoff' : 'eye'} s={18} /></button>
    </div>
  );
}

// ---------- QR ----------
export function QR({ teks, size = 180 }) {
  const svg = useMemo(() => {
    const q = qrcode(0, 'M'); q.addData(teks); q.make();
    const n = q.getModuleCount(); let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
    return { n, d };
  }, [teks]);
  return (
    <div className="qr-kotak">
      <svg width={size} height={size} viewBox={'-1 -1 ' + (svg.n + 2) + ' ' + (svg.n + 2)} shapeRendering="crispEdges" role="img" aria-label="Kode QR pickup">
        <rect x="-1" y="-1" width={svg.n + 2} height={svg.n + 2} fill="#fff" /><path d={svg.d} fill="#12251b" />
      </svg>
    </div>
  );
}

// ---------- Grafik batang sederhana ----------
export function GrafikBatang({ data, tinggi = 140, warna = 'var(--hijau)', format = (v) => v, sorot = -1 }) {
  const W = 340, H = tinggi, kiri = 4, bawah = 20, atas = 18;
  const max = Math.max(1, ...data.map((d) => d.v));
  const lebar = (W - kiri) / data.length;
  return (
    <svg className="grafik" viewBox={`0 0 ${W} ${H}`} role="img">
      {[0.5, 1].map((f) => <line key={f} x1={kiri} x2={W} y1={atas + (H - atas - bawah) * (1 - f)} y2={atas + (H - atas - bawah) * (1 - f)} stroke="var(--garis-2)" strokeDasharray="3 4" />)}
      {data.map((d, i) => {
        const h = ((H - atas - bawah) * d.v) / max;
        const x = kiri + i * lebar + lebar * 0.18, w = lebar * 0.64;
        const on = i === sorot || (sorot === -1 && i === data.length - 1);
        return (
          <g key={i}>
            <rect x={x} y={H - bawah - h} width={w} height={Math.max(h, d.v > 0 ? 2 : 0)} rx={Math.min(5, w / 2)} fill={on ? warna : 'var(--mint)'} />
            {on && d.v > 0 ? <text x={x + w / 2} y={H - bawah - h - 5} textAnchor="middle" style={{ fill: 'var(--teks)', fontWeight: 700 }}>{format(d.v)}</text> : null}
            {d.l ? <text x={x + w / 2} y={H - 5} textAnchor="middle">{d.l}</text> : null}
          </g>
        );
      })}
    </svg>
  );
}

// ---------- Unggah foto → data URL kecil ----------
export function kecilkanGambar(file, maks = 320) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const sk = Math.min(1, maks / Math.max(im.width, im.height));
        const c = document.createElement('canvas'); c.width = Math.round(im.width * sk); c.height = Math.round(im.height * sk);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', 0.82));
      };
      im.onerror = () => rej(new Error('File bukan gambar yang bisa dibaca.'));
      im.src = r.result;
    };
    r.onerror = () => rej(new Error('Gagal membaca file.'));
    r.readAsDataURL(file);
  });
}

export function useFokusAtas(dep) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.closest('.layar')?.scrollTo?.(0, 0); }, [dep]);
  return ref;
}

// ---------- Pilih foto: kamera / galeri (+ ilustrasi opsional) ----------
export function PilihFoto({ nilai, onChange, onIlustrasi, bulat, label = 'Foto produk', ket = 'Foto kemasan asli agar pembeli yakin kondisinya.', maks = 520 }) {
  const kam = useRef(null), gal = useRef(null); const { toast } = useApp(); const [sibuk, setSibuk] = useState(false);
  const ambil = async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setSibuk(true); try { onChange(await kecilkanGambar(f, maks)); } catch (x) { toast(x.message, 'bad'); } setSibuk(false); };
  return (
    <div className="pilih-foto">
      <div className={'pf-pratinjau' + (bulat ? ' bulat' : '')}>{nilai ? <img src={img(nilai)} alt="" /> : <Ikon n="image" s={30} />}{sibuk ? <div className="spin kecil" /> : null}</div>
      <div className="tumbuh">
        <div className="tebal">{label}</div>
        <div className="kecil redup">{ket}</div>
        <div className="baris" style={{ gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn kecil" onClick={() => kam.current?.click()}><Ikon n="image" s={15} />Kamera</button>
          <button type="button" className="btn kecil lembut" onClick={() => gal.current?.click()}><Ikon n="upload" s={15} />Galeri</button>
          {onIlustrasi ? <button type="button" className="btn kecil teks" onClick={onIlustrasi}>Ilustrasi</button> : null}
        </div>
      </div>
      <input ref={kam} type="file" accept="image/*" capture="environment" hidden onChange={ambil} />
      <input ref={gal} type="file" accept="image/*" hidden onChange={ambil} />
    </div>
  );
}
