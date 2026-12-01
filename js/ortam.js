// Yedi Kanat v3 · S7 bölge ortam sesleri (Ç5 kalanı). Kredisiz, dosyasız: WebAudio prosedürel (süzülmüş gürültü, LFO, kısa tınılar).
// Katmanlar: safak (hafif rüzgâr + uzak kuş cıvıltısı), su (sazlık / batık liman: su şırıltısı + iskele suyu), selale (beyaz gürültü bandı,
// şelaleye uzaklığa göre), firtina (uğultu + seyrek alçak gök gürültüsü), sualti (boğuk, alçak geçiren). Dini çağrışımlı ses yok (çan, koro, uzun tonlu çağrı yok).
// Karışım: biyom.js ağırlıklarıyla çapraz geçiş; ortam veri yolu müzik çıkışını izler ve ondan ~10 dB alçak; savaş/boss sırasında -6 dB;
// Ses.ana üstünden geçer (ses aç/kapa ayarına bağlı). Her katmanın sürekli yatağı başlangıçta OfflineAudioContext ile ölçülüp
// aynı RMS'e (YATAK_DB) getirilir. Rastgelelik Math.random (oyunun tohumlu rnd'si tüketilmez). Hiçbir çağrı hata fırlatmaz.
import { BIYOM } from './biyom.js';

export const KATMANLAR = ['safak', 'su', 'selale', 'firtina', 'sualti'];
// biyom → katman ağırlığı (biyom.js sırası: safak, sogut, degirmen, sazlik, selale, firtina, icgol)
const ESLE = {
  safak: { safak: 1 }, sogut: { safak: 0.85, su: 0.35 }, degirmen: { safak: 0.6, su: 0.45 }, sazlik: { su: 1 },
  selale: { su: 0.35 }, firtina: { firtina: 1 }, icgol: { su: 0.7, safak: 0.35 },
};
const SELALE = { x: 6, z: 455, yakin: 25, uzak: 230 };     // şelale perdesi: bant gürültüsü uzaklıkla söner
export const YATAK_DB = -22;      // her katman yatağının tam ağırlıktaki RMS'i (dBFS), müzik dosyalarının RMS'ine (-20…-23) yakın
export const MUZIK_ALT_DB = -11;  // ortam veri yolu müzik çıkışından bu kadar alçak (hedef 8-12 dB)
export const KISMA_DB = -6;       // savaş / boss dövüşü sırasında
const dbK = db => Math.pow(10, db / 20);

function gurultu(ctx, tur, sn = 2) {
  const n = Math.floor(ctx.sampleRate * sn), b = ctx.createBuffer(1, n, ctx.sampleRate), v = b.getChannelData(0);
  let s = 0, b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1;
    if (tur === 'kahve') { s = (s + 0.02 * w) / 1.02; v[i] = s * 3.5; }
    else if (tur === 'pembe') { b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527; v[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11; }
    else v[i] = w * 0.5; }
  // döngü dikişi: uçları 20 ms'de birbirine karıştır
  const m = Math.floor(ctx.sampleRate * 0.02); for (let i = 0; i < m; i++) { const a = i / m; v[n - m + i] = v[n - m + i] * (1 - a) + v[i] * a; }
  return b;
}
function kaynak(ctx, buf, hiz = 1) { const k = ctx.createBufferSource(); k.buffer = buf; k.loop = true; k.playbackRate.value = hiz; k.start(0, Math.random() * buf.duration * 0.9); return k; }
function suzgec(ctx, tip, f, q = 0.7) { const s = ctx.createBiquadFilter(); s.type = tip; s.frequency.value = f; s.Q.value = q; return s; }
function lfo(ctx, hz, derin, hedef, taban) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz; g.gain.value = derin; o.connect(g); g.connect(hedef); if (taban !== undefined) hedef.value = taban; o.start(); return o; }

// Katman yatakları (sürekli kısım). ctx: AudioContext ya da OfflineAudioContext; out: katman kazancı
const YATAK = {
  safak(ctx, out, G) {     // yumuşak rüzgâr: pembe gürültü, 450 Hz bant, yavaş nefes (0,09 Hz)
    const k = kaynak(ctx, G.pembe), f = suzgec(ctx, 'bandpass', 450, 0.6), g = ctx.createGain();
    lfo(ctx, 0.09, 0.35, g.gain, 0.65); lfo(ctx, 0.05, 120, f.frequency);
    k.connect(f); f.connect(g); g.connect(out);
  },
  su(ctx, out, G) {        // iskele suyu: alçak geçiren kahverengi gürültü, 0,22 Hz dalga vuruşu + şırıltı: 1,6 kHz bant, hızlı titrek genlik
    const k1 = kaynak(ctx, G.kahve), f1 = suzgec(ctx, 'lowpass', 380, 0.8), g1 = ctx.createGain(); lfo(ctx, 0.22, 0.45, g1.gain, 0.6);
    k1.connect(f1); f1.connect(g1); g1.connect(out);
    const k2 = kaynak(ctx, G.beyaz), f2 = suzgec(ctx, 'bandpass', 1600, 1.4), g2 = ctx.createGain(); lfo(ctx, 5.3, 0.12, g2.gain, 0.16); lfo(ctx, 0.31, 500, f2.frequency);
    k2.connect(f2); f2.connect(g2); g2.connect(out);
  },
  selale(ctx, out, G) {    // geniş beyaz gürültü bandı (900 Hz merkez, düşük Q) + alçak gürleme
    const k = kaynak(ctx, G.beyaz), f = suzgec(ctx, 'bandpass', 900, 0.35), h = suzgec(ctx, 'lowpass', 5200, 0.5), g = ctx.createGain(); g.gain.value = 0.85;
    k.connect(f); f.connect(h); h.connect(g); g.connect(out);
    const k2 = kaynak(ctx, G.kahve), f2 = suzgec(ctx, 'lowpass', 160, 0.7), g2 = ctx.createGain(); g2.gain.value = 0.7; k2.connect(f2); f2.connect(g2); g2.connect(out);
  },
  firtina(ctx, out, G) {   // uğultu: kahverengi gürültü 140 Hz alçak geçiren + 300 Hz bant, yavaş esinti (0,07 Hz)
    const k = kaynak(ctx, G.kahve, 0.8), f = suzgec(ctx, 'lowpass', 140, 0.9), g = ctx.createGain(); lfo(ctx, 0.07, 0.4, g.gain, 0.7);
    k.connect(f); f.connect(g); g.connect(out);
    const k2 = kaynak(ctx, G.pembe), f2 = suzgec(ctx, 'bandpass', 300, 1.1), g2 = ctx.createGain(); lfo(ctx, 0.11, 0.2, g2.gain, 0.3); lfo(ctx, 0.04, 90, f2.frequency);
    k2.connect(f2); f2.connect(g2); g2.connect(out);
  },
  sualti(ctx, out, G) {    // boğuk: kahverengi gürültü 220 Hz alçak geçiren, çok yavaş basınç dalgası
    const k = kaynak(ctx, G.kahve, 0.6), f = suzgec(ctx, 'lowpass', 220, 1.2), g = ctx.createGain(); lfo(ctx, 0.12, 0.25, g.gain, 0.75);
    k.connect(f); f.connect(g); g.connect(out);
  },
};

export const Ortam = {
  ctx: null, hazir: false, kat: {}, trim: {}, w: {}, ham: {}, olcum: {}, kisma: null, bus: null, ust: null, suzgec: null, an: null, son: {},
  kur(ctx, ana, muzikCikis) {
    if (this.hazir || !ctx) return;
    try {
      this.ctx = ctx; this.ana = ana; this.G = { beyaz: gurultu(ctx, 'beyaz'), pembe: gurultu(ctx, 'pembe'), kahve: gurultu(ctx, 'kahve') };
      this.bus = ctx.createGain(); this.bus.gain.value = 0; this.bus.connect(ana || ctx.destination);
      this.kisma = ctx.createGain(); this.kisma.connect(this.bus);
      this.suzgec = suzgec(ctx, 'lowpass', 18000, 0.5); this.suzgec.connect(this.kisma);     // su altında üst katmanlar boğulur
      this.an = ctx.createAnalyser(); this.an.fftSize = 2048; this.bus.connect(this.an);
      if (muzikCikis) { this.mAn = ctx.createAnalyser(); this.mAn.fftSize = 2048; muzikCikis.connect(this.mAn); }     // ölçüm: müzik seviyesi (analyser yalnız dinler)
      for (const ad of KATMANLAR) {
        const g = ctx.createGain(); g.gain.value = 0; g.connect(ad === 'sualti' ? this.kisma : this.suzgec);
        const t = ctx.createGain(); t.gain.value = 0.3; t.connect(g);      // kalibrasyon payı (ölçüm gelince güncellenir)
        const a = ctx.createAnalyser(); a.fftSize = 1024; g.connect(a);
        YATAK[ad](ctx, t, this.G); this.kat[ad] = { g, t, a }; this.w[ad] = 0;
      }
      this.hazir = true; this.kalibre();
      // telefon autoplay kuralı: ilk dokunuş / tuşta bağlamı sürdür
      const devam = () => { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); };
      for (const e of ['pointerdown', 'touchend', 'keydown']) addEventListener(e, devam, { passive: true });
    } catch (e) { this.hazir = false; }
  },
  // her katman yatağını OfflineAudioContext'te 2 sn çal, RMS ölç, YATAK_DB'ye getir
  async kalibre() {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) return;
    for (const ad of KATMANLAR) {
      try {
        const sr = 22050, oc = new OAC(1, sr * 2, sr), G = { beyaz: gurultu(oc, 'beyaz'), pembe: gurultu(oc, 'pembe'), kahve: gurultu(oc, 'kahve') };
        const out = oc.createGain(); out.connect(oc.destination); YATAK[ad](oc, out, G);
        const b = await oc.startRendering(), v = b.getChannelData(0), i0 = Math.floor(sr * 0.25); let s = 0, tepe = 0; for (let i = i0; i < v.length; i++) { s += v[i] * v[i]; tepe = Math.max(tepe, Math.abs(v[i])); }
        const rms = Math.sqrt(s / (v.length - i0)), db = 20 * Math.log10(Math.max(rms, 1e-9));
        const trim = Math.min(8, dbK(YATAK_DB - db));
        this.olcum[ad] = { hamDb: +db.toFixed(1), tepe: +tepe.toFixed(3), trim: +trim.toFixed(3) };
        if (this.kat[ad]) this.kat[ad].t.gain.value = trim;
      } catch (e) { this.olcum[ad] = { hata: String(e) }; }
    }
  },
  // durum: { x, z, sualti, savas, sessiz, muzik (müzik çıkış kazancı 0..1) }
  guncelle(dt, D) {
    if (!this.hazir) return;
    const ctx = this.ctx, now = ctx.currentTime, w = {}; for (const ad of KATMANLAR) w[ad] = 0;
    const bw = D.w || []; for (let i = 0; i < BIYOM.length; i++) { const e = ESLE[BIYOM[i].ad]; if (!e || !(bw[i] > 1e-3)) continue; for (const [k, v] of Object.entries(e)) w[k] += v * bw[i]; }
    const L = Math.hypot(D.x - SELALE.x, D.z - SELALE.z), fs = Math.pow(Math.max(0, Math.min(1, 1 - (L - SELALE.yakin) / (SELALE.uzak - SELALE.yakin))), 1.5);
    for (const k of ['safak', 'su', 'firtina']) w[k] *= 1 - 0.6 * fs;     // şelale yakınında bant gürültüsü baskın
    w.selale = fs;
    if (D.sualti) { for (const k of KATMANLAR) w[k] *= 0.35; w.sualti = 1; }
    // otomasyon yalnız hedef değişince yazılır (her karede setTargetAtTime olay listesini şişirir; test kipinde ses saati neredeyse durur)
    const H = this.uyg = this.uyg || {}, yaz = (k, prm, v, tc) => { if (H[k] !== undefined && Math.abs(H[k] - v) < 0.004) return; H[k] = v; try { prm.cancelScheduledValues(now); prm.setTargetAtTime(v, now, tc); } catch (e) { /* geç */ } };
    for (const ad of KATMANLAR) { this.w[ad] = w[ad]; yaz(ad, this.kat[ad].g.gain, w[ad], 0.6); }
    yaz('suzgec', this.suzgec.frequency, D.sualti ? 420 : 18000, 0.15);
    yaz('kisma', this.kisma.gain, D.sessiz ? 0 : D.savas ? dbK(KISMA_DB) : 1, 0.4);
    yaz('bus', this.bus.gain, Math.max(0, D.muzik ?? 0.5) * dbK(MUZIK_ALT_DB), 0.3);
    this.durum = D;
    // seyrek olaylar (kısa tınılar): kuş cıvıltısı, su damlası, gök gürültüsü, kabarcık
    this._olay('civilti', w.safak, 1.6, 5.0, () => this.civilti(w.safak));
    this._olay('damla', w.su, 0.5, 2.2, () => this.damla(w.su));
    this._olay('gok', w.firtina, 13, 26, () => this.gokGurultusu(w.firtina));
    this._olay('kabarcik', w.sualti, 0.6, 2.5, () => this.kabarcik(w.sualti));
  },
  _olay(ad, w, a, b, f) { if (w < 0.08 || this.durum?.sessiz) return; const now = this.ctx.currentTime; if (this.son[ad] === undefined) this.son[ad] = now + a * Math.random();
    if (now >= this.son[ad]) { this.son[ad] = now + a + Math.random() * (b - a); try { f(); this.ham[ad] = (this.ham[ad] || 0) + 1; } catch (e) { /* geç */ } } },
  // uzak kuş cıvıltısı: 2-4 kısa sinüs kayışı (2,6-4,4 kHz), yumuşak, uzak (alçak geçiren)
  civilti(w) { const c = this.ctx, t0 = c.currentTime + 0.02, n = 2 + Math.floor(Math.random() * 3), f0 = 2600 + Math.random() * 1800, f = suzgec(c, 'lowpass', 5200, 0.5), g = c.createGain();
    g.gain.value = 0.11 * Math.min(1, w); f.connect(g); g.connect(this.kat.safak.g);
    for (let i = 0; i < n; i++) { const t = t0 + i * (0.11 + Math.random() * 0.06), o = c.createOscillator(), e = c.createGain(), s = 0.06 + Math.random() * 0.05;
      o.type = 'sine'; o.frequency.setValueAtTime(f0 * (0.9 + Math.random() * 0.15), t); o.frequency.exponentialRampToValueAtTime(f0 * (1.25 + Math.random() * 0.25), t + s * 0.6); o.frequency.exponentialRampToValueAtTime(f0 * 0.95, t + s);
      e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(1, t + 0.012); e.gain.exponentialRampToValueAtTime(0.0001, t + s);
      o.connect(e); e.connect(f); o.start(t); o.stop(t + s + 0.02); } },
  // su damlası / şırıltı tıkı: kısa yükselen sinüs (900-1600 Hz)
  damla(w) { const c = this.ctx, t = c.currentTime + 0.01, o = c.createOscillator(), e = c.createGain(), f0 = 900 + Math.random() * 700;
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 1.8, t + 0.05);
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.09 * Math.min(1, w), t + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(e); e.connect(this.kat.su.g); o.start(t); o.stop(t + 0.09); },
  // alçak, uzak gök gürültüsü: kahverengi gürültü 90 Hz alçak geçiren, 0,3 sn kabarma, 2,5-3,5 sn sönüm
  gokGurultusu(w) { const c = this.ctx, t = c.currentTime + 0.05, k = c.createBufferSource(); k.buffer = this.G.kahve; const f = suzgec(c, 'lowpass', 90, 0.8), e = c.createGain(), s = 2.5 + Math.random();
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(1.6 * Math.min(1, w), t + 0.3); e.gain.exponentialRampToValueAtTime(0.0001, t + s);
    k.connect(f); f.connect(e); e.connect(this.kat.firtina.t); k.start(t, Math.random()); k.stop(t + s + 0.1); },
  // su altı kabarcığı: kısa yükselen boğuk sinüs (300-600 Hz)
  kabarcik(w) { const c = this.ctx, t = c.currentTime + 0.01, o = c.createOscillator(), e = c.createGain(), f0 = 300 + Math.random() * 300;
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 2.2, t + 0.08);
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.12 * Math.min(1, w), t + 0.01); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(e); e.connect(this.kat.sualti.g); o.start(t); o.stop(t + 0.12); },
  // test: analyser RMS (dBFS), katman kazançları, aktif katman
  rms(a) { if (!a) return -200; const v = new Float32Array(a.fftSize); a.getFloatTimeDomainData(v); let s = 0; for (const x of v) s += x * x; const r = Math.sqrt(s / v.length); return +(20 * Math.log10(Math.max(r, 1e-10))).toFixed(1); },
  // test: n kez (aralıklı) analyser gücü toplanır → ortalama dBFS (kısa pencere müzikte çok oynar)
  ornekle() { this.top = this.top || { n: 0, bus: 0, muz: 0 }; const g = a => { if (!a) return 0; const v = new Float32Array(a.fftSize); a.getFloatTimeDomainData(v); let s = 0; for (const x of v) s += x * x; return s / v.length; };
    this.top.n++; this.top.bus += g(this.an); this.top.muz += g(this.mAn); },
  ortalama(sifirla = true) { const t = this.top || { n: 0 }, db = x => +(10 * Math.log10(Math.max(x / Math.max(1, t.n), 1e-20))).toFixed(1); const r = { n: t.n, bus: db(t.bus || 0), muzik: db(t.muz || 0) }; if (sifirla) this.top = null; return r; },
  bilgi() {
    if (!this.hazir) return { hazir: false };
    const kaz = {}, rms = {}; let en = null, enW = 0;
    for (const ad of KATMANLAR) { kaz[ad] = +this.kat[ad].g.gain.value.toFixed(3); rms[ad] = this.rms(this.kat[ad].a); if (this.w[ad] > enW) { enW = this.w[ad]; en = ad; } }
    return { hazir: true, durum: this.ctx.state, aktif: en, hedef: Object.fromEntries(KATMANLAR.map(a => [a, +this.w[a].toFixed(3)])), kazanc: kaz, katmanRms: rms, busRms: this.rms(this.an), muzikRms: this.mAn ? this.rms(this.mAn) : null,
      bus: +this.bus.gain.value.toFixed(4), ana: this.ana ? +this.ana.gain.value.toFixed(3) : null, kisma: +this.kisma.gain.value.toFixed(3), suzgec: Math.round(this.suzgec.frequency.value), kalibre: this.olcum, olay: { ...this.ham },
      ayar: { YATAK_DB, MUZIK_ALT_DB, KISMA_DB } };
  },
};
