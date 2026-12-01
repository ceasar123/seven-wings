// Ses: kısa efektler WebAudio, müzik ve anlatıcı HTMLAudio. Hiçbir çağrı hata fırlatmaz.
import { Muzik } from './muzik.js';
const EFEKT = ['guc_dalis', 'guc_kasirga', 'irk_degis', 'kanat', 'carpma', 'dusman_kacar', 'bolge_bitti'];
// JAM ses dengesi: efekt dosyaları -33…-10 LUFS arasında dağınıktı (ebur128 ölçümü, 30 Kas). Her dosya -17 LUFS'a çekilir (artış en çok +6 dB),
// tepe 0 dBFS üstünde olanlar böylece kırpılmaz. Müzik parçaları -17…-21 LUFS (manifest), oyunda 0,5-0,85 kazançla çalar.
// JAM v2 karışım dengesi (90 sn oyun kaydı, veri yolları ayrı ebur128): müzik -24,9, efekt -17,5, ortam -40,2 LUFS.
// Hedef: müzik efektin ~2 LU altında, ortam müziğin ~10 dB altında. Kazanç ayar sürgüsünün ÜSTÜNE çarpan (sürgü 1 = bu denge).
const DENGE_KAT = { muzikBus: 1.0, efektBus: 0.8, ortamBus: 2.4 };
const NORM = { guc_dalis: 0.35, guc_kasirga: 1.8, irk_degis: 0.79, kanat: 2.0, carpma: 0.68, dusman_kacar: 0.69, bolge_bitti: 0.72 };

// JAM v3 varyasyon: [perde ±, gecikme sn, stereo ±]; ducking: [müzik düzeyi, süre sn]
const VARYA = { kanat: [0.12, 0.025, 0.25], carpma: [0.07, 0.01, 0.15], dusman_kacar: [0.06, 0.01, 0.3], guc_dalis: [0.04, 0, 0.1], guc_kasirga: [0.05, 0, 0.1], irk_degis: [0.03, 0, 0] };
const DUK = { guc_dalis: [0.6, 0.7], guc_kasirga: [0.6, 0.8], bolge_bitti: [0.7, 0.9], carpma: [0.65, 0.4], dusman_kacar: [0.75, 0.5], irk_degis: [0.8, 0.4] };

export const Ses = {
  acik: true, ctx: null, ana: null, tampon: {}, muzik: null, anlatici: null, son: {},

  baslat() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.ana = this.ctx.createGain(); this.ana.gain.value = this.acik ? 1 : 0;
      // JAM v2: ana çıkışta yumuşak sınırlayıcı (90 sn kayıtta gerçek tepe +1,3 dBFS ölçüldü: müzik + kasırga + dalış üst üste binince kırpma)
      try { const L = this.ctx.createDynamicsCompressor(); L.threshold.value = -6; L.knee.value = 4; L.ratio.value = 12; L.attack.value = 0.003; L.release.value = 0.18;
        this.ana.connect(L); L.connect(this.ctx.destination); this.cikis = L; } catch (e) { this.ana.connect(this.ctx.destination); this.cikis = this.ana; }
      // S8 ayarlar: müzik / efekt / ortam düzeyi ayrı kazançtan (varsayılan 1 = önceki ses düzeyi birebir)
      for (const k of ['muzikBus', 'efektBus', 'ortamBus']) { this[k] = this.ctx.createGain(); this[k].gain.value = (this.duzey ? this.duzey[k] : 1) * DENGE_KAT[k]; this[k].connect(this.ana); }
      // JAM v3: efekt veri yolunda su altı süzgeci (efektler de boğulur), konumsal ortam katmanı (alçak su şıpırtısı, yönlü rüzgâr), UI sesleri
      try { this.efSuz = this.ctx.createBiquadFilter(); this.efSuz.type = 'lowpass'; this.efSuz.frequency.value = 20000; this.efSuz.Q.value = 0.5;
        this.efektBus.disconnect(); this.efektBus.connect(this.efSuz); this.efSuz.connect(this.ana); } catch (e) { /* düz yol */ }
      this._konumKur(); this._uiKur();
      for (const a of EFEKT) fetch('assets/' + a + '.mp3').then(r => r.arrayBuffer())
        .then(b => this.ctx.decodeAudioData(b)).then(t => { this.tampon[a] = t; }).catch(() => {});
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch (e) { this.ctx = null; }
  },

  cal(ad, ses = 1, aralik = 0) {
    const t = this.tampon[ad]; if (!t || !this.ctx) return;
    const simdi = performance.now();
    if (aralik && this.son[ad] && simdi - this.son[ad] < aralik * 1000) return;
    this.son[ad] = simdi;
    try {
      const k = this.ctx.createBufferSource(); k.buffer = t;
      // JAM v3: varyasyon (aynı dosya üst üste aynı duyulmasın): perde ±%7 (kanat ±%12), başlangıç 0-25 ms, kazanç ±1,5 dB; stereo hafif rastgele
      const V = VARYA[ad]; if (V) { k.playbackRate.value = 1 + (Math.random() * 2 - 1) * V[0]; }
      const g = this.ctx.createGain(); g.gain.value = ses * (NORM[ad] || 1) * (V ? Math.pow(10, (Math.random() * 2 - 1) * 0.075) : 1);
      let son = g; if (V && this.ctx.createStereoPanner) { const sp = this.ctx.createStereoPanner(); sp.pan.value = (Math.random() * 2 - 1) * V[2]; g.connect(sp); son = sp; }
      k.connect(g); son.connect(this.efektBus || this.ana); k.start(this.ctx.currentTime + (V ? Math.random() * V[1] : 0));
      if (DUK[ad]) Muzik.dukla && Muzik.dukla(DUK[ad][0], DUK[ad][1]);     // JAM v3: büyük efekt altında müzik kısa kısılır
      if (ses >= 0.8 && (ad === 'guc_dalis' || ad === 'guc_kasirga')) Muzik.vurgu && Muzik.vurgu(ad === 'guc_dalis' ? 'dalis' : 'takla');     // JAM v3: güç anında kuşun motifi
    } catch (e) { /* sessiz geç */ }
  },

  // eski tek döngü (assets/muzik_ana.mp3) devre dışı: müzik Muzik (js/muzik.js) katmanlarından, Ses.ana üstünden çalar
  muzikBaslat() { /* kullanılmıyor */ },
  muzikSes(v) { Muzik.ses(v); },        // Gölge pusu sessizliği gibi kısmalar yeni sisteme gider

  anlat() {
    this.anlatici = new Audio('assets/anlatici_b1.mp3'); this.anlatici.volume = 1;
    this.anlatici.muted = !this.acik; this.anlatici.play().catch(() => {});
  },
  anlatiZamani() {
    const a = this.anlatici; return (a && !a.paused && a.currentTime > 0) ? a.currentTime : null;
  },

  // Rüzgâr: döngülü gürültü, bant geçiren süzgeç; hız arttıkça ses ve perde yükselir
  ruzgarBaslat() {
    if (!this.ctx || this.ruz) return;
    try {
      const n = this.ctx.sampleRate * 2, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), v = b.getChannelData(0);
      let son = 0; for (let i = 0; i < n; i++) { son = son * 0.97 + (Math.random() * 2 - 1) * 0.03; v[i] = son * 6; }
      const k = this.ctx.createBufferSource(); k.buffer = b; k.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.7;
      const g = this.ctx.createGain(); g.gain.value = 0; k.connect(f); f.connect(g);
      const sp = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null; if (sp) { g.connect(sp); sp.connect(this.efektBus || this.ana); } else g.connect(this.efektBus || this.ana); k.start();     // JAM v3: dönüşte yön
      this.ruz = { f, g, sp };
    } catch (e) { this.ruz = null; }
  },
  ruzgar(h) { // h: 0..1
    if (!this.ruz || this.sessiz) return; const t = this.ctx.currentTime;
    this.ruz.g.gain.setTargetAtTime(0.04 + h * h * 0.5, t, 0.15); this.ruz.f.frequency.setTargetAtTime(350 + h * 1100, t, 0.2);
  },

  // Karga gakı: dosyasız, osilatörle (testere dişi, bant geçiren süzgeç, iniş perdesi). n: art arda gak sayısı
  gak(ses = 0.5, perde = 1, n = 1) {
    if (!this.ctx) return;
    // JAM v3: varyasyon (perde ±6 %, ses ±1,5 dB) ve yoğunluk sınırı: 0,15 sn içinde ikinci gak kısık, aynı anda en çok 3 ses
    const sim = this.ctx.currentTime; this._gakS = (this._gakS || []).filter(x => x > sim); if (this._gakS.length >= 3) return;
    if (sim - (this._gakT || -9) < 0.15) ses *= 0.55; this._gakT = sim; this._gakS.push(sim + n * 0.3);
    perde *= 1 + (Math.random() * 2 - 1) * 0.06; ses *= Math.pow(10, (Math.random() * 2 - 1) * 0.075);
    try {
      for (let i = 0; i < n; i++) {
        const t = this.ctx.currentTime + i * 0.3, o = this.ctx.createOscillator(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(720 * perde, t); o.frequency.exponentialRampToValueAtTime(380 * perde, t + 0.22);
        f.type = 'bandpass'; f.frequency.value = 1300 * perde; f.Q.value = 2.2;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ses * 0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        o.connect(f); f.connect(g); g.connect(this.efektBus || this.ana); o.start(t); o.stop(t + 0.3);
      }
    } catch (e) { /* sessiz geç */ }
  },

  // Pike ıslığı: dosyasız, sinüs; perde süre boyunca tizleşir (telgraf)
  islik(sure = 0.9, ses = 0.25) {
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(700, t); o.frequency.exponentialRampToValueAtTime(2300, t + sure);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ses * 0.4, t + sure * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + sure + 0.15);
      o.connect(g); g.connect(this.efektBus || this.ana); o.start(t); o.stop(t + sure + 0.2);
    } catch (e) { /* sessiz geç */ }
  },

  // Baykuş ötüşü: dosyasız, iki yumuşak sinüs ("huu-hu"), StereoPannerNode ile yönlü. pan: -1 sol, +1 sağ
  otus(pan = 0, ses = 0.5, perde = 1, gecikme = 0) {
    this.sonPan = +(+pan).toFixed(3);
    if (!this.ctx) return;
    try {
      const t0 = this.ctx.currentTime + gecikme, sp = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
      if (sp) { sp.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), t0); sp.connect(this.efektBus || this.ana); this.panDugum = sp; }
      for (const [d, s, f] of [[0, 0.5, 1], [0.42, 0.28, 0.93]]) {
        const t = t0 + d, o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(410 * perde * f, t); o.frequency.linearRampToValueAtTime(360 * perde * f, t + s);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ses * 0.45, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + s);
        o.connect(g); g.connect(sp || this.ana); o.start(t); o.stop(t + s + 0.05);
      }
    } catch (e) { /* sessiz geç */ }
  },
  // Göl Bekçisi uğultusu: dosyasız, iki alçak sinüs (çarpma) + alçak geçiren gürültü yok; yavaş kabarıp söner
  ugultu(ses = 0.5, sure = 1.2) {
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime, g = this.ctx.createGain(), f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ses * 0.5, t + sure * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + sure + 0.3);
      for (const [hz, tip] of [[46, 'sine'], [49.5, 'sine'], [92, 'triangle']]) { const o = this.ctx.createOscillator(); o.type = tip; o.frequency.setValueAtTime(hz, t); o.frequency.linearRampToValueAtTime(hz * 0.85, t + sure); o.connect(f); o.start(t); o.stop(t + sure + 0.35); }
      f.connect(g); g.connect(this.efektBus || this.ana);
    } catch (e) { /* sessiz geç */ }
  },
  // S2 savaş sesleri (dosyasız). Gürültü tamponu bir kez üretilir.
  _gurultu() { if (this._g) return this._g; const n = this.ctx.sampleRate, b = this.ctx.createBuffer(1, n, n), v = b.getChannelData(0); for (let i = 0; i < n; i++) v[i] = Math.random() * 2 - 1; return (this._g = b); },
  _patla(sure, ses, f, tip = 'lowpass', q = 0.8, bas = 0) {
    const t = this.ctx.currentTime + bas, k = this.ctx.createBufferSource(); k.buffer = this._gurultu();
    const fl = this.ctx.createBiquadFilter(); fl.type = tip; fl.frequency.value = f; fl.Q.value = q; const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ses, t + Math.min(0.012, sure * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    k.connect(fl); fl.connect(g); g.connect(this.efektBus || this.ana); k.start(t, Math.random() * 0.5); k.stop(t + sure + 0.05);
  },
  // kanat gümbürtüsü: alçak geçiren gürültü + 80 Hz darbe (ağır vuruş)
  darbe(ses = 1) { this.sonSv = 'darbe'; if (!this.ctx) return; try {
    this._patla(0.22, ses * 0.7, 420, 'lowpass', 0.9);
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.2);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ses * 0.8, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26); o.connect(g); g.connect(this.efektBus || this.ana); o.start(t); o.stop(t + 0.3);
  } catch (e) { /* sessiz geç */ } },
  // gaga tıkırtısı: 3 kHz kısa tık
  // S3: güvercin kuğurdaması (iki alçak nota, titreşimli), gösteri ve rakip güvercin
  kugur(ses = 0.5, perde = 1) { if (!this.ctx) return; try {
    const t = this.ctx.currentTime, g = this.ctx.createGain(), f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ses * 0.35, t + 0.06); g.gain.exponentialRampToValueAtTime(ses * 0.2, t + 0.3); g.gain.exponentialRampToValueAtTime(ses * 0.3, t + 0.42); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    const o = this.ctx.createOscillator(), l = this.ctx.createOscillator(), lg = this.ctx.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(330 * perde, t); o.frequency.linearRampToValueAtTime(290 * perde, t + 0.3); o.frequency.setValueAtTime(350 * perde, t + 0.36); o.frequency.linearRampToValueAtTime(270 * perde, t + 0.8);
    l.frequency.value = 22; lg.gain.value = 9 * perde; l.connect(lg); lg.connect(o.frequency);
    o.connect(f); f.connect(g); g.connect(this.efektBus || this.ana); o.start(t); l.start(t); o.stop(t + 0.85); l.stop(t + 0.85);
  } catch (e) { /* sessiz geç */ } },
  irkSes(ad, ses = 0.7) { if (!this.ctx) return; try { Muzik.dukla && Muzik.dukla(0.7, 0.5);     // JAM v3: ırk sesi altında müzik kısa kısılır (kuş katmanı Muzik.oyun'da)
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'triangle';
    if (ad === 'adana') { o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.32); this._patla(0.18, ses * 0.5, 700, 'lowpass', 0.9, 0.02); }
    else { o.frequency.setValueAtTime(480, t + 0.1); o.frequency.exponentialRampToValueAtTime(1350, t + 0.42); this._patla(0.06, ses * 0.55, 1600, 'bandpass', 2, 0); this._patla(0.06, ses * 0.5, 1500, 'bandpass', 2, 0.09); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ses * 0.22, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g); g.connect(this.efektBus || this.ana); o.start(t); o.stop(t + 0.5);
  } catch (e) { /* sessiz geç */ } },
  tik(ses = 0.8) { if (!this.ctx) return; try { this._patla(0.035, ses * 0.6, 3000, 'bandpass', 6); this._patla(0.03, ses * 0.35, 3300, 'bandpass', 6, 0.045); } catch (e) { /* sessiz geç */ } },
  // tüy hışırtısı: yüksek geçiren gürültü, uzun sönüm
  hisirti(ses = 0.6) { if (!this.ctx) return; try { this._patla(0.5, ses * 0.25, 2600, 'highpass', 0.5); } catch (e) { /* sessiz geç */ } },
  // nefes: bant geçiren gürültü, yumuşak
  nefes(ses = 0.5) { if (!this.ctx) return; try { this._patla(0.4, ses * 0.22, 900, 'bandpass', 1.2, 0.08); } catch (e) { /* sessiz geç */ } },
  // Pusu sessizliği: rüzgâr kesilir (müzik ayrıca kısılır)
  sus(b) { this.sessiz = !!b; if (this.ruz && this.ctx) this.ruz.g.gain.setTargetAtTime(b ? 0 : 0.04, this.ctx.currentTime, 0.05); },

  // ---------------- JAM v3: konumsal ortam (efekt veri yolunda, rüzgâr ile aynı yatak) ----------------
  // alçak su: göl yüzeyine yakın uçarken su şıpırtısı (kahverengi gürültü + şırıltı), yüksekliğe göre; rüzgâr dönüşte sola/sağa kayar
  _konumKur() {
    if (!this.ctx) return; try { const c = this.ctx, n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), v = b.getChannelData(0); let s = 0;
      for (let i = 0; i < n; i++) { s = (s + 0.02 * (Math.random() * 2 - 1)) / 1.02; v[i] = s * 3.5; }
      const m = Math.floor(c.sampleRate * 0.02); for (let i = 0; i < m; i++) { const a = i / m; v[n - m + i] = v[n - m + i] * (1 - a) + v[i] * a; }
      const k = c.createBufferSource(); k.buffer = b; k.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
      const k2 = c.createBufferSource(); k2.buffer = this._gurultu ? this._gurultu() : b; k2.loop = true; const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1900; f2.Q.value = 1.6;
      const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.31; lg.gain.value = 0.35; const g2 = c.createGain(); g2.gain.value = 0.5; l.connect(lg); lg.connect(g2.gain);
      const g = c.createGain(); g.gain.value = 0; const sp = c.createStereoPanner ? c.createStereoPanner() : null;
      k.connect(f); f.connect(g); k2.connect(f2); f2.connect(g2); g2.connect(g); if (sp) { g.connect(sp); sp.connect(this.ortamBus || this.ana); } else g.connect(this.ortamBus || this.ana);
      k.start(0, Math.random()); k2.start(0, Math.random() * 0.9); l.start(); this.suYak = { g, sp, f };
    } catch (e) { this.suYak = null; }
  },
  // her kare (oyun.js muzikGuncelle): alcak 0..1 (su yüzeyine yakınlık), don -1..1 (dönüş), su altı, dalış fazı
  konum(s) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    try {
      if (this.suYak) { this.suYak.g.gain.setTargetAtTime(this.sessiz || s.su ? 0 : (s.alcak || 0) * 0.11, t, 0.6); if (this.suYak.sp) this.suYak.sp.pan.setTargetAtTime(Math.sin(t * 0.21) * 0.4, t, 0.5); }
      if (this.efSuz) { const f = s.su ? 650 : 20000; if (f !== this._efF) { this._efF = f; this.efSuz.frequency.setTargetAtTime(f, t, s.su ? 0.06 : 0.2); } }
      if (this.ruz && this.ruz.sp) this.ruz.sp.pan.setTargetAtTime(Math.max(-0.6, Math.min(0.6, -(s.don || 0) * 0.5)), t, 0.2);
      if (s.su !== this._su) { this._su = s.su; if (s.su) this._patla(0.9, 0.22, 380, 'lowpass', 0.7); else if (this._su === false && this._suOnce) this._patla(0.5, 0.18, 1800, 'bandpass', 0.9); this._suOnce = true; }     // su girişi / çıkışı
    } catch (e) { /* sessiz geç */ }
  },
  // ---------------- JAM v3: UI sesleri (düğme, harita, ayar paneli) ----------------
  _uiKur() {
    try {
      document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('button'); if (!b || b.closest('#dugmeler') || b.closest('#dikey')) return; this.ui(b.id === 'b_basla' || b.classList.contains('ana') ? 'onay' : 'tik'); }, true);
      document.addEventListener('pointerover', e => { const b = e.target && e.target.closest && e.target.closest('#baslik button, #bitiskart button, #ayar button'); if (!b || b === this._uiUst) return; this._uiUst = b; this.ui('uzerinde'); }, true);
      const gozle = new MutationObserver(() => { const c = document.body.classList, h = c.contains('harita'), a = c.contains('ayar_acik');
        if (h !== this._uiH) { if (this._uiH !== undefined) this.ui(h ? 'kagit' : 'kagitKapa'); this._uiH = h; }
        if (a !== this._uiA) { if (this._uiA !== undefined) this.ui(a ? 'panel' : 'panelKapa'); this._uiA = a; } });
      gozle.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    } catch (e) { /* yok */ }
  },
  ui(tur) {
    if (!this.ctx || !this.acik) return; this.sonUi = tur;
    try { const c = this.ctx, t = c.currentTime + 0.005, cik = this.efektBus || this.ana;
      const ton = (hz, v, uz, tip = 'sine', bas = 0) => { const o = c.createOscillator(), g = c.createGain(); o.type = tip; o.frequency.setValueAtTime(hz, t + bas); g.gain.setValueAtTime(0.0001, t + bas); g.gain.exponentialRampToValueAtTime(v, t + bas + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + bas + uz); o.connect(g); g.connect(cik); o.start(t + bas); o.stop(t + bas + uz + 0.05); };
      if (tur === 'tik') { ton(1760, 0.05, 0.07, 'triangle'); ton(2637, 0.02, 0.05); }
      else if (tur === 'uzerinde') ton(1318.5, 0.018, 0.06, 'sine');
      else if (tur === 'onay') { ton(587.3, 0.07, 0.5, 'triangle'); ton(880, 0.05, 0.6, 'triangle', 0.08); ton(1174.7, 0.035, 0.8, 'sine', 0.16); }
      else if (tur === 'kagit' || tur === 'kagitKapa') { this._patla(0.22, 0.12, tur === 'kagit' ? 2400 : 1600, 'bandpass', 0.8); this._patla(0.12, 0.08, 3800, 'highpass', 0.5, 0.06); }
      else if (tur === 'panel') { ton(698.5, 0.04, 0.3, 'sine'); ton(1046.5, 0.03, 0.35, 'sine', 0.05); }
      else if (tur === 'panelKapa') { ton(1046.5, 0.03, 0.25, 'sine'); ton(698.5, 0.035, 0.3, 'sine', 0.05); }
    } catch (e) { /* sessiz geç */ }
  },
  // JAM v3 oynanış sesleri: halka (k: sıradaki halka no), sürü dağıldı, süre bitti (yumuşak, cezasız), yıldız
  halka(k = 0) { Muzik.vurgu && Muzik.vurgu('halka' + k); if (!this.ctx) return; try { this._patla(0.35, 0.18, 3200, 'highpass', 0.5); } catch (e) { /* yok */ } },
  dagildi() { if (!this.ctx) return; try { this._patla(0.9, 0.45, 700, 'bandpass', 0.6); this._patla(0.5, 0.25, 260, 'lowpass', 0.7, 0.05); for (let i = 0; i < 3; i++) this._patla(0.08, 0.2, 2200 + i * 400, 'bandpass', 2, 0.1 + i * 0.12); Muzik.dukla && Muzik.dukla(0.6, 0.8);
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(440, t); o.frequency.exponentialRampToValueAtTime(220, t + 0.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6); o.connect(g); g.connect(this.efektBus || this.ana); o.start(t); o.stop(t + 0.65); } catch (e) { /* yok */ } },
  yildiz(n = 1) { if (!this.ctx) return; try { const c = this.ctx; for (let i = 0; i < n; i++) { const t = c.currentTime + 0.05 + i * 0.16, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = [880, 1174.7, 1568][i % 3];
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); o.connect(g); g.connect(this.efektBus || this.ana); o.start(t); o.stop(t + 0.75); } } catch (e) { /* yok */ } },

  duzeyAyar(a) { this.duzey = { muzikBus: a.muzik ?? 1, efektBus: a.efekt ?? 1, ortamBus: a.ortam ?? 1 }; for (const k of Object.keys(this.duzey)) if (this[k]) this[k].gain.value = this.duzey[k] * DENGE_KAT[k]; },
  ayarla(acik) {
    this.acik = acik;
    if (this.ana) this.ana.gain.value = acik ? 1 : 0;      // müzik de Ses.ana üstünden geçer
    for (const el of [this.anlatici]) if (el) el.muted = !acik;
  },
};
