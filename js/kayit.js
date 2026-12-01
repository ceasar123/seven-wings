// Yedi Kanat v3 · Kayıt (localStorage 'yk_kayit_v1'). Şema Fable planı 2.6.
// ?test=1: kayıt bellekte (localStorage'a dokunulmaz). ?test=1&kayit=1: gerçek depo. ?sifirla=1: kaydı siler.
// Her okuma ve yazma try/catch içinde; hata olursa oyun kayıtsız sürer. Bozuk kayıt 'yk_kayit_bozuk' anahtarına alınır.
// S3: DALLAR geliştirme tablosundan gelir (savaş dalları sv_kanat, sv_kombo, sv_dayan). goc() eski kayıtta eksik dalları 0 ile doldurur:
// yeni dal eklenince eski kayıt 'bozuk' sayılmaz (TASARIM_SAVAS_YON.md bölüm 5).
// B2-P0 (TASARIM_v3_B2 §5): Bursa (bu_*) ve Edremit (ed_*) dalları + bolum.b2 alanı. Göç: eksik B2 dalları 0, eksik b2 şablonla dolar
// (gocB2 sayacı; 'kayit_goc' sayısı yalnız B1 dallarını sayar, eski testler aynı). Bozuk b2 (iz uzunluğu, tür) yalnız b2'yi şablona
// çevirir: B1 ilerlemesi hiçbir zaman B2 yüzünden silinmez.
import { GELISIM } from './denge.js';
const ANAHTAR = 'yk_kayit_v1', BOZUK = 'yk_kayit_bozuk', DALLAR = GELISIM.map(g => g.k);
const B2_KUS = new Set(['bursa', 'edremit']);
const DALLAR_B2 = GELISIM.filter(g => B2_KUS.has(g.kus)).map(g => g.k), DALLAR_B1 = DALLAR.filter(k => !DALLAR_B2.includes(k));
const Q = new URLSearchParams(location.search);
const BELLEK = Q.get('test') === '1' && Q.get('kayit') !== '1';
let bellek = null, zaman = null, kaynak = null;

const depo = {
  al() { if (BELLEK) return bellek; try { return localStorage.getItem(ANAHTAR); } catch (e) { return null; } },
  koy(s) { if (BELLEK) { bellek = s; return; } try { localStorage.setItem(ANAHTAR, s); } catch (e) { /* dolu ya da gizli sekme */ } },
  sil() { bellek = null; if (BELLEK) return; try { localStorage.removeItem(ANAHTAR); } catch (e) { /* yok */ } },
};

// B2 şablonu (TASARIM_v3_B2 §5): 6 Kanat İzi, 3 boss, duraklar, konma, sürü, kapılar, tek seferlik olaylar, görev, savaş, kelime turu
export function b2Bos() {
  return { iz: [0, 0, 0, 0, 0, 0], boss: { sahin: 0, sarigaga: 0, meclis: 0 }, ziyaret: [], konma: [], suru: ['adana', 'ankara'], sonYuva: 'd1_dip',
    kapi: [], tekOlay: [], gorev: 0, savas: [], svTip: [], kelime: 0, bitti: 0, bitisSure: 0, sure: 0 };
}
export function bos() {
  return { s: 1, zaman: 0, isik: 0, cep: 0, toplam: 0, gelisim: Object.fromEntries(DALLAR.map(k => [k, 0])),
    bolum: { b1: { iz: [0, 0, 0, 0, 0, 0, 0], boss: { reis: 0, golge: 0, bekci: 0 }, ziyaret: [], konma: [], pirilti: {}, suru: ['adana'], sonYuva: 'safak', bitti: 0, gizliSon: 0, sure: 0, manzara: [], tekOlay: [], gorev: 0, savas: [], svTip: [] },
      b2: b2Bos() },
    ayar: { ses: 1, kontrol: 'kolay', has: 1, yTers: false, kalite: 'oto', muzik: 1, efekt: 1, ortam: 1 } };     // S8: ayar alanları (eski kayıtta goc() varsayılanla doldurur)
}
const sayi = (v, a, b) => typeof v === 'number' && isFinite(v) && v >= a && v <= b;
const izGecerli = (iz, n) => Array.isArray(iz) && iz.length === n && iz.every(x => x === 0 || x === 1);
function b2Gecerli(b) {
  return !!b && typeof b === 'object' && izGecerli(b.iz, 6) && Array.isArray(b.ziyaret) && Array.isArray(b.konma) && typeof b.sonYuva === 'string'
    && !!b.boss && typeof b.boss === 'object';
}
function dogrula(k) {
  if (!k || typeof k !== 'object' || !sayi(k.s, 1, 1)) return false;
  for (const a of ['isik', 'cep', 'toplam']) if (!sayi(k[a], 0, 1e7)) return false;
  if (!k.gelisim || DALLAR.some(d => !Number.isInteger(k.gelisim[d]) || !sayi(k.gelisim[d], 0, 3))) return false;
  const b = k.bolum && k.bolum.b1; if (!b || !izGecerli(b.iz, 7)) return false;
  if (!Array.isArray(b.ziyaret) || !Array.isArray(b.konma) || typeof b.sonYuva !== 'string') return false;
  if (!b2Gecerli(k.bolum.b2)) return false;     // B2-P0: göçten sonra b2 her zaman geçerli (bozuksa goc() yalnız b2'yi şablona çevirdi)
  return true;
}
// B2: var olan b2'yi şablonla tamamla; tür bozuksa yalnız b2 sıfırlanır (B1'e dokunulmaz)
function b2Goc(k, t) {
  const b = k.bolum.b2;
  if (b === undefined) { k.bolum.b2 = t.bolum.b2; goc.b2 = 'eklendi'; return; }
  if (!b || typeof b !== 'object' || !izGecerli(b.iz, 6)) { k.bolum.b2 = t.bolum.b2; goc.b2 = 'onarildi'; goc.b2Ham = JSON.stringify(b === undefined ? null : b).slice(0, 400); return; }
  const n = Object.assign(t.bolum.b2, b); let dolan = 0;
  for (const a of ['ziyaret', 'konma', 'suru', 'kapi', 'tekOlay', 'savas', 'svTip']) if (!Array.isArray(n[a])) { n[a] = t.bolum.b2[a] || []; dolan++; }
  if (!Array.isArray(n.suru) || !n.suru.length) n.suru = ['adana', 'ankara'];
  n.boss = Object.assign({ sahin: 0, sarigaga: 0, meclis: 0 }, b.boss && typeof b.boss === 'object' ? b.boss : {});
  if (typeof n.sonYuva !== 'string') { n.sonYuva = 'd1_dip'; dolan++; }
  for (const a of ['gorev', 'kelime', 'bitti', 'bitisSure', 'sure']) if (!sayi(n[a], 0, 1e7)) { n[a] = 0; dolan++; }
  k.bolum.b2 = n; if (dolan) goc.b2 = 'tamamlandi';
}
function goc(k) {   // şema sürümüne göre sırayla yükselt; eksik alanları tamamla
  if (!k || typeof k !== 'object') return k;
  const t = bos(); if (k.ayar && typeof k.ayar === 'object') for (const a of Object.keys(t.ayar)) if (!(a in k.ayar)) goc.ayarDolan = (goc.ayarDolan || 0) + 1;
  k.bolum = k.bolum && typeof k.bolum === 'object' ? k.bolum : {}; k.bolum.b1 = Object.assign(t.bolum.b1, k.bolum.b1 || {}); k.ayar = Object.assign(t.ayar, k.ayar || {});
  // S3: yeni geliştirme dalları (ve ileride eklenecekler) eski kayıtta yoksa 0; var olan geçersiz değer dokunulmadan doğrulamaya gider
  // B2-P0: B1 dalları 'dolan' (kayit_goc olayı), B2 dalları 'b2Dal' (kayit_goc_b2 olayı) olarak ayrı sayılır
  if (k.gelisim && typeof k.gelisim === 'object') for (const d of DALLAR) if (!(d in k.gelisim)) { k.gelisim[d] = 0; if (DALLAR_B1.includes(d)) goc.dolan = (goc.dolan || 0) + 1; else goc.b2Dal = (goc.b2Dal || 0) + 1; }
  for (const a of ['savas', 'svTip']) if (!Array.isArray(k.bolum.b1[a])) k.bolum.b1[a] = [];
  b2Goc(k, t);
  return k;
}

export const Kayit = {
  veri: null,
  yukle() {
    if (Q.get('sifirla') === '1') depo.sil();
    const ham = depo.al(); let k = null;
    this.gocB2 = null;
    if (ham) {
      try { k = JSON.parse(ham); } catch (e) { k = null; }
      goc.dolan = 0; goc.ayarDolan = 0; goc.b2Dal = 0; goc.b2 = null; goc.b2Ham = null; if (k) k = goc(k); this.gocDolan = goc.dolan; this.gocAyar = goc.ayarDolan;
      if (k && (goc.b2Dal || goc.b2)) this.gocB2 = { dal: goc.b2Dal, b2: goc.b2 || 'var', ...(goc.b2Ham ? { ham: goc.b2Ham } : {}) };
      if (!k || !dogrula(k)) { if (!BELLEK) try { localStorage.setItem(BOZUK, ham); } catch (e) { /* yok */ } k = null; this.bozuktu = true; this.gocB2 = null; }
    }
    this.veri = k || bos(); this.yeni = !k; return this.veri;
  },
  baglan(f) { kaynak = f; },          // f(): güncel durumu kayıt nesnesine yazar
  yaz(hemen = false) {
    clearTimeout(zaman);
    const is = () => { try { if (kaynak) kaynak(this.veri); this.veri.zaman = Math.floor(Date.now() / 1000); depo.koy(JSON.stringify(this.veri)); } catch (e) { /* kayıtsız sür */ } };
    if (hemen) is(); else zaman = setTimeout(is, 500);      // 500 ms birleştirme
  },
  ham() { const h = depo.al(); try { return h ? JSON.parse(h) : null; } catch (e) { return h; } },
  sifirla() { depo.sil(); this.veri = bos(); },
};
addEventListener('pagehide', () => { if (Kayit.veri) Kayit.yaz(true); });
