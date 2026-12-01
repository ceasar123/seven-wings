// Uyarlanır müzik: oyunun temposuna göre katmanlar arasında ölçü başına hizalı geçiş (WebAudio).
// Tüm parçalar D minör, 90 BPM, döngüler tam ölçü uzunluğunda; geçiş ölçü sınırında başlar.
// API: Muzik.kur(ctx, anaGain), Muzik.durum(ad), Muzik.stinger(ad), Muzik.yogunluk(0..1), Muzik.ses(0..1), Muzik.durdur()
// Hiçbir çağrı hata fırlatmaz. Dosyalar gerektiğinde yüklenir (lazy), uzun süre kullanılmayan katman bellekten atılır.

const YOL = 'assets/muzik/';
const BPM = 90, VURUS = 60 / BPM, OLCU = 4 * VURUS;           // 1 ölçü = 2,667 sn

// Döngüler: ölçü sayısı (dosya tam bu kadar ölçü), katman ses çarpanı
const DONGU = {
  kesif_sakin:   { olcu: 27, ses: 1.0 },
  kesif_hareket: { olcu: 27, ses: 0.95 },
  gerilim:       { olcu: 16, ses: 1.0 },
  savas:         { olcu: 27, ses: 0.95 },
  sualti:        { olcu: 15, ses: 1.0 },
};
// Stinger'lar: ses, müziğin kısılacağı düzey, süre
const STINGER = {
  zafer:       { ses: 1.0, kisma: 0.2, sure: 10 },
  tuy_bulundu: { ses: 0.9, kisma: 0.5, sure: 5 },
};
// Durum -> katman grubu. kesif_sakin ve kesif_hareket aynı grubun iki ucudur (yogunluk ile karışır).
const GRUP = {
  kesif_sakin: 'kesif', kesif_hareket: 'kesif', gerilim: 'gerilim', savas: 'savas', sualti: 'sualti', zafer: 'kesif',     // S5: zafer (bölüm sonu): keşif katmanları yarı hareketli, müzik tam açık
};
const GRUP_KATMAN = {
  kesif: ['kesif_sakin', 'kesif_hareket'], gerilim: ['gerilim'], savas: ['savas'], sualti: ['sualti'],
};
// Geçiş süreleri (sn): "eski>yeni"; yoksa varsayılan
const GECIS = {
  'kesif>gerilim': 3, 'gerilim>savas': 1.5, 'kesif>savas': 1.5, 'savas>kesif': 3, 'savas>gerilim': 2,
  'gerilim>kesif': 3, 'kesif>sualti': 2, 'sualti>kesif': 2, 'ilk': 2.5,
};
const VARSAYILAN_GECIS = 2.5;
const BOSALT_SN = 60;                                            // sönen katmanın tamponu bu kadar sonra atılır

// Eşit güç eğrisi: yükselişte sin, inişte cos biçimli; iki katman toplamının gücü sabit kalır
const egri = (bas, son, n = 64) => {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * Math.PI / 2;
    c[i] = son >= bas ? bas + (son - bas) * Math.sin(x) : son + (bas - son) * Math.cos(x);
  }
  c[0] = bas; c[n - 1] = son; return c;
};

export const Muzik = {
  ctx: null, cikis: null, kisma: null, grup: null, ad: null, yog: 0, T0: null, sira: 0,
  tampon: {}, yukleme: {}, sesler: {}, sonenler: [], bosaltZ: {}, kayit: [], hazir: false,

  kur(ctx, anaGain) {
    if (this.hazir || !ctx) return;
    try {
      this.ctx = ctx;
      this.cikis = ctx.createGain(); this.cikis.gain.value = 0.5;
      this.kisma = ctx.createGain(); this.kisma.gain.value = 1;   // stinger altında müziği kısar
      // JAM v3: kisma → suz (su altı / dalış alçak geçiren) → duk (efekt altında kısma) → cikis. Stinger'lar cikis'e doğrudan (boğulmaz).
      this.suz = ctx.createBiquadFilter(); this.suz.type = 'lowpass'; this.suz.frequency.value = 20000; this.suz.Q.value = 0.6;
      this.duk = ctx.createGain(); this.duk.gain.value = 1;
      this.kisma.connect(this.suz); this.suz.connect(this.duk); this.duk.connect(this.cikis); this.cikis.connect(anaGain || ctx.destination);
      this._katmanKur();
      this.hazir = true;
      this._yukle('kesif_sakin'); this._yukle('kesif_hareket');  // ilk katmanlar hemen, stinger'lar küçük
      setTimeout(() => { this._yukle('tuy_bulundu'); this._yukle('zafer'); }, 1500);
    } catch (e) { this.hazir = false; }
  },

  // Ana müzik sesi (0..1), yumuşak
  ses(v) {
    if (!this.hazir) return;
    try { this.cikis.gain.setTargetAtTime(Math.max(0, Math.min(1, v)), this.ctx.currentTime, 0.3); } catch (e) { /* geç */ }
  },

  durum(ad) {
    if (!this.hazir || !GRUP[ad]) return;
    const g = GRUP[ad];
    if (ad === 'zafer' && this.ad !== 'zafer') { this.stinger('zafer'); if (this.km) this.km.kuyruk.push([this.ctx.currentTime + 0.05, x => this._motif(this.km.kus, x, 1.1)]); }     // JAM v3: bölüm sonu: zafer stinger'ı + kuşun motifi (ani kesilme yok)
    this.ad = ad;
    // yogunluk() son 0,5 sn içinde çağrıldıysa karışımı o yönetir; değilse durum adı uçlardan birini seçer
    const yogEtkin = this.ctx.currentTime - (this.yogT || -9) < 0.5;
    if (g === 'kesif' && !yogEtkin) {
      const y = ad === 'kesif_hareket' ? 1 : ad === 'zafer' ? 0.6 : 0;
      if (y !== this.yog) { this.yog = y; if (g === this.grup) this._karisim(0.6); }
    }
    if (g === this.grup) return;
    const eski = this.grup; this.grup = g; const sira = ++this.sira;
    Promise.all(GRUP_KATMAN[g].map(k => this._yukle(k)))
      .then(() => { if (sira === this.sira) this._gec(eski, g); })
      .catch(() => {});
  },

  // 0 = sakin keşif, 1 = hızlı uçuş; yalnız keşif grubundayken duyulur ama değer saklanır
  yogunluk(v) {
    v = Math.max(0, Math.min(1, +v || 0));
    if (this.ctx) this.yogT = this.ctx.currentTime;
    if (Math.abs(v - this.yog) < 0.01) return;
    this.yog = v; if (this.grup === 'kesif') this._karisim(0.8);
  },

  stinger(ad) {
    if (!this.hazir || !STINGER[ad]) return;
    const istek = this.ctx.currentTime;
    this._yukle(ad).then(t => {
      if (!t || this.ctx.currentTime - istek > 1.5) return;      // geç kaldıysa çalma
      const s = STINGER[ad], now = this.ctx.currentTime, bas = now + 0.03;
      const k = this.ctx.createBufferSource(); k.buffer = t;
      const g = this.ctx.createGain(); g.gain.value = s.ses; k.connect(g); g.connect(this.cikis); k.start(bas);
      const kg = this.kisma.gain; kg.cancelScheduledValues(now); kg.setValueAtTime(kg.value, now);
      kg.setTargetAtTime(s.kisma, bas, 0.12);
      kg.setTargetAtTime(1, bas + Math.min(t.duration, s.sure) * 0.65, 0.9);
      this.kayit.push({ tur: 'stinger', ad, t: bas, kisma: s.kisma });
    }).catch(() => {});
  },

  durdur(sure = 1.5) {
    if (!this.hazir) return;
    this.sira++; this.grup = null; this.ad = null;
    const now = this.ctx.currentTime;
    for (const ad of Object.keys(this.sesler)) this._sondur(ad, now, sure);
    this.T0 = null;
  },

  // ---------------- JAM v3: kuş katmanları (prosedürel, dosyasız) ----------------
  // Her kuşun kendi müzik katmanı müziğin ölçü ızgarasına (90 BPM) oturur ve kuş değişince çapraz geçer:
  //   Adana Dalıcısı (su, dalış): kanun benzeri çekme tel arpeji + yumuşak su yatağı; motif İNEN (dalış).
  //   Ankara Taklacısı (rüzgâr, takla): ney benzeri nefesli + bendir; motif ÇIKAN, sonunda dönen süs (takla).
  // Yoğunluk hıza bağlı (süzülüş seyrek, hızlı uçuş sık), savaşta bendir sıklaşır, su altında yalnız yatak kalır.
  // Engel başka kuşu istiyorsa (SHIFT anı) o kuşun motifi iki ölçüde bir \"çağırır\": oyuncu doğru kuşu sesle de duyar.
  // Notalar D merkezli, müzikle çatışmasın diye üçlü yok (D G A C Bb, motifte hicaz rengi Eb geçişi).
  _katmanKur() {
    const c = this.ctx; this.km = { kus: 'adana', hiz: 0, grup: 'kesif', su: false, gerek: null, sonraki: 0, n8: 0, cagriN: -99, kuyruk: [], son: 0, ses: 1 };
    this.kG = { adana: c.createGain(), ankara: c.createGain() }; this.kG.adana.gain.value = 1; this.kG.ankara.gain.value = 0;
    this.kTop = c.createGain(); this.kTop.gain.value = 0.9; this.kTop.connect(this.kisma);
    // ortak yankı: noktalı sekizlik gecikme (0,5 sn), geri besleme 0,28, alçak geçiren dönüş
    this.yank = c.createDelay(1.5); this.yank.delayTime.value = 0.5; const gb = c.createGain(); gb.gain.value = 0.28; const yf = c.createBiquadFilter(); yf.type = 'lowpass'; yf.frequency.value = 2400;
    this.yank.connect(yf); yf.connect(gb); gb.connect(this.yank); this.yGon = c.createGain(); this.yGon.gain.value = 0.32; this.yGon.connect(this.yank); yf.connect(this.kTop);
    for (const k of Object.keys(this.kG)) this.kG[k].connect(this.kTop);
    // Adana su yatağı: D2+A2 yumuşak üçgen, çok yavaş nefes (sürekli; katman kazancıyla açılır)
    try { const y = c.createGain(); y.gain.value = 0.0; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; f.connect(y); y.connect(this.kG.adana);
      for (const [hz, dt] of [[73.42, -4], [110, 3], [146.83, 6]]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = hz; o.detune.value = dt; const g = c.createGain(); g.gain.value = hz < 100 ? 0.5 : 0.28; o.connect(g); g.connect(f); o.start(); }
      const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.07; lg.gain.value = 0.012; l.connect(lg); lg.connect(y.gain); l.start(); y.gain.value = 0.026; this.yatak = y; } catch (e) { /* geç */ }
    this.kZ = setInterval(() => this._planla(), 110);
  },
  _hz: n => 293.66 * Math.pow(2, n / 12),     // n: D4'ten yarım ses
  _cek(t, n, v, uz = 0.9) {     // kanun benzeri: üçgen + 2. armonik, hızlı saldırı, üstel sönüm, parlaklık sönerken düşer
    const c = this.ctx, f = this._hz(n), o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2.003; const g2 = c.createGain(); g2.gain.value = 0.35;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(Math.max(400, f * 1.6), t + uz);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + uz);
    o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(this.kG.adana); g.connect(this.yGon);
    o.start(t); o2.start(t); o.stop(t + uz + 0.05); o2.stop(t + uz + 0.05);
  },
  _ney(t, n, v, uz = 0.6, hedef = 'ankara') {     // ney benzeri: sinüs + süzülmüş testere, gecikmeli vibrato, nefes gürültüsü
    const c = this.ctx, f = this._hz(n), o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(), vib = c.createOscillator(), vg = c.createGain();
    o.type = 'sine'; o.frequency.value = f; o2.type = 'sawtooth'; o2.frequency.value = f; const g2 = c.createGain(); g2.gain.value = 0.12; lp.type = 'lowpass'; lp.frequency.value = f * 3.2;
    vib.frequency.value = 5.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.35, uz * 0.6)); vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.07); g.gain.setValueAtTime(v, t + uz * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + uz + 0.12);
    o.connect(g); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(this.kG[hedef]); g.connect(this.yGon);
    const nf = this._nefes(); if (nf) { const k = c.createBufferSource(); k.buffer = nf; const bf = c.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = f * 2; bf.Q.value = 1.5; const ng = c.createGain();
      ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.05); ng.gain.exponentialRampToValueAtTime(0.0001, t + uz); k.connect(bf); bf.connect(ng); ng.connect(this.kG[hedef]); k.start(t, Math.random() * 0.5); k.stop(t + uz + 0.1); }
    for (const x of [o, o2, vib]) { x.start(t); x.stop(t + uz + 0.2); }
  },
  _nefes() { if (this._nb) return this._nb; try { const c = this.ctx, n = c.sampleRate, b = c.createBuffer(1, n, n), v = b.getChannelData(0); for (let i = 0; i < n; i++) v[i] = Math.random() * 2 - 1; return (this._nb = b); } catch (e) { return null; } },
  _bendir(t, tur, v) {     // dum: alçak sinüs perde düşüşü + boğuk gürültü; tek: kenar vuruşu (bant gürültü)
    const c = this.ctx, g = c.createGain(), nf = this._nefes();
    if (tur === 'dum') { const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.28);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.connect(g); o.start(t); o.stop(t + 0.45); }
    if (nf) { const k = c.createBufferSource(); k.buffer = nf; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = tur === 'dum' ? 300 : 2600 + Math.random() * 500; f.Q.value = tur === 'dum' ? 0.8 : 2.2;
      const ng = c.createGain(), uz = tur === 'dum' ? 0.12 : 0.07; ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(v * (tur === 'dum' ? 0.4 : 0.55), t + 0.003); ng.gain.exponentialRampToValueAtTime(0.0001, t + uz);
      k.connect(f); f.connect(ng); ng.connect(this.kG.ankara); k.start(t, Math.random() * 0.8); k.stop(t + uz + 0.02); }
    g.connect(this.kG.ankara);
  },
  // motifler: [yarım ses, sekizlik başına süre]
  MOTIF: { adana: [[19, 1], [17, 1], [12, 1], [10, 1], [7, 2]], ankara: [[0, 1], [5, 1], [7, 1], [10, 1], [12, 1.5], [13, 0.25], [12, 1.25]] },
  _motif(kus, t, v = 1, hizli = false) {
    if (Math.abs(t - (this.km.sonMotif || -9)) < 1.2) return; this.km.sonMotif = t;     // aynı anda iki motif üst üste binmesin
    const S = (hizli ? 0.5 : 1) * VURUS / 2; let x = t;
    for (const [n, d] of this.MOTIF[kus]) { if (kus === 'adana') this._cek(x, n, 0.11 * v, 1.1); else this._ney(x, n - 12, 0.085 * v, Math.max(0.18, d * S * 1.05)); x += d * S; }
    this.kayit.push({ tur: 'motif', kus, t, hizli });
  },
  _izgara(x) { const T0 = this.T0 !== null ? this.T0 : (this.km.T0 ?? (this.km.T0 = x)); const s8 = VURUS / 2; return { T0, s8, n: Math.ceil((x - T0) / s8 - 1e-6) }; },
  _planla() {
    if (!this.hazir || !this.km) return; const c = this.ctx, K = this.km, simdi = c.currentTime, ufuk = simdi + 0.6;
    try {
      const { T0, s8, n } = this._izgara(simdi + 0.03);
      if (K.n8 < n || K.n8 > n + 12) K.n8 = n;     // takıldıysa ızgaraya yeniden otur (geçmişe nota yazılmaz)
      while (T0 + K.n8 * s8 < ufuk) { this._sekizlik(K.n8, T0 + K.n8 * s8); K.n8++; }
      while (K.kuyruk.length && K.kuyruk[0][0] < ufuk) { const [t, f] = K.kuyruk.shift(); if (t >= simdi - 0.02) f(Math.max(t, simdi + 0.01)); }
    } catch (e) { /* geç */ }
  },
  _sekizlik(i, t) {
    const K = this.km, b = i % 8, olc = Math.floor(i / 8), h = K.hiz, sav = K.grup === 'savas', ger = K.grup === 'gerilim', su = K.su || K.grup === 'sualti';
    if (K.grup === null) return;
    // Adana: arpej (yalnız D A C G, Bb) — süzülüşte ölçü başına 2-3 nota, hızlıda sekizlikler
    const ARP = [0, 7, 12, 10, 7, 12, 5, 7], yogun = su ? 0 : sav ? 0.35 : ger ? 0.3 : 0.25 + h * 0.75;
    const ag = [0, 3, 6].includes(b) ? 1 : b % 2 === 0 ? 0.55 : 0.2;
    if (yogun > 0 && ag >= 1 - yogun) this._cek(t, ARP[(b + olc * 3) % 8] + (olc % 4 === 3 && b === 6 ? -2 : 0), (b === 0 ? 0.075 : 0.05) * (0.7 + 0.3 * h), 0.9);
    // Ankara: bendir (dum . tek . dum dum tek .), süzülüşte yalnız 1 ve 3; savaşta tam desen + süs
    const DES = ['dum', null, 'tek', null, 'dum', 'dum', 'tek', null];
    const dv = su ? 0 : sav ? 1 : ger ? 0.7 : 0.35 + h * 0.65, d = DES[b];
    if (d && (dv >= 0.95 || (dv >= 0.6 && b !== 5) || b === 0 || b === 4)) this._bendir(t, d, d === 'dum' ? 0.16 * Math.max(0.6, dv) : 0.07 * dv);
    if (sav && b === 7 && olc % 2 === 1) this._bendir(t + s8tek() / 2, 'tek', 0.05);
    // Ankara ney: iki ölçüde bir uzun nota (A ya da D), süzülüşte daha sık
    if (!su && b === 0 && olc % 2 === 0) this._ney(t, olc % 4 === 0 ? -5 : 0, 0.05, VURUS * (h > 0.6 ? 1.5 : 3));
    // SHIFT anı: engel başka kuşu istiyorsa o kuşun motifi iki ölçüde bir çağırır (kazanç her iki katmanda: duyulur)
    if (K.gerek && K.gerek !== K.kus && b === 0 && olc - K.cagriN >= 2 && !su) { K.cagriN = olc; const kg = this.kG[K.gerek]; kg.gain.cancelScheduledValues(t); kg.gain.setValueAtTime(kg.gain.value, t);
      kg.gain.linearRampToValueAtTime(0.9, t + 0.05); kg.gain.setTargetAtTime(0, t + VURUS * 3, 0.4); this._motif(K.gerek, t, 1.15); this.kayit.push({ tur: 'cagri', kus: K.gerek, t }); }
    function s8tek() { return VURUS / 2; }
  },
  // oyun durumu (her karede): kuş, hız 0..1, grup, su altı, dalış, gereken kuş
  oyun(s) {
    if (!this.hazir || !this.km) return; const K = this.km, c = this.ctx, now = c.currentTime;
    K.hiz += ((s.hiz || 0) - K.hiz) * 0.08; K.grup = this.grup; K.gerek = s.gerek || null;
    if (s.kus && s.kus !== K.kus) this.kus(s.kus, true);     // kuş değişti: katman çapraz geçer, motif ızgarada çalar
    const su = !!s.su, f = su ? 900 : s.dalis === 'dalis' ? 2600 : 20000;
    if (su !== K.su || f !== K.f) { K.su = su; K.f = f; try { this.suz.frequency.setTargetAtTime(f, now, su ? 0.08 : 0.25); if (this.yatak) this.yatak.gain.setTargetAtTime(su ? 0.05 : 0.026, now, 0.4); } catch (e) { /* geç */ } }
    if (now - K.son > 0.1) { K.son = now; this._planla(); }
  },
  kus(ad, motif = true) {
    if (!this.hazir || !this.km || !this.kG[ad]) return; const K = this.km, now = this.ctx.currentTime; K.kus = ad;
    for (const [k, g] of Object.entries(this.kG)) { g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.setTargetAtTime(k === ad ? 1 : 0, now, 0.22); }
    if (motif) { const { T0, s8, n } = this._izgara(now + 0.04); const t = T0 + n * s8; K.kuyruk.push([t, x => this._motif(ad, x, 1.2)]); K.kuyruk.sort((a, b) => a[0] - b[0]); this._planla(); }
    this.kayit.push({ tur: 'kus', ad, t: now });
  },
  // güç anı vurgusu: dalışta Adana motifi hızlı iner, kasırgada Ankara motifi hızlı çıkar (ızgarada bir sonraki sekizlik)
  vurgu(tur) {
    if (!this.hazir || !this.km) return; const now = this.ctx.currentTime, { T0, s8, n } = this._izgara(now + 0.02), t = T0 + n * s8;
    if (tur === 'dalis') this.km.kuyruk.push([t, x => this._motif('adana', x, 1.1, true)]);
    else if (tur === 'takla') this.km.kuyruk.push([t, x => this._motif('ankara', x, 1.1, true)]);
    else if (tur === 'dolgu') this.km.kuyruk.push([t, x => { for (let i = 0; i < 6; i++) this._bendir(x + i * s8 / 2, i % 3 === 2 ? 'dum' : 'tek', i % 3 === 2 ? 0.15 : 0.07 + i * 0.01); }]);
    else if (tur.startsWith('halka')) { const k = +tur.slice(5) || 0, NOT = [7, 10, 12, 14, 17, 19, 22, 24]; this.km.kuyruk.push([now + 0.01, x => { this._cek(x, NOT[Math.min(k, 7)], 0.14, 1.3); this._cek(x + 0.09, NOT[Math.min(k, 7)] + 12, 0.06, 0.9); }]); }
    this.km.kuyruk.sort((a, b) => a[0] - b[0]); this._planla();
  },
  // efekt altında müziği kısa kıs (ducking): miktar 0..1 (0,5 = -6 dB), süre sn
  dukla(miktar = 0.6, sure = 0.5) {
    if (!this.hazir) return; try { const now = this.ctx.currentTime, g = this.duk.gain, v = Math.max(0.2, Math.min(1, miktar));
      if (v > g.value + 0.02 && now < (this.dukBit || 0)) return;     // daha derin kısma sürüyor
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.setTargetAtTime(v, now, 0.02); g.setTargetAtTime(1, now + sure, 0.35); this.dukBit = now + sure; } catch (e) { /* geç */ }
  },

  // Deneme ve ölçüm için anlık durum
  bilgi() {
    const k = {};
    for (const [ad, s] of Object.entries(this.sesler)) k[ad] = +s.g.gain.value.toFixed(3);
    return { t: this.ctx ? this.ctx.currentTime : 0, durum: this.ad, grup: this.grup, yogunluk: this.yog,
      kisma: this.kisma ? +this.kisma.gain.value.toFixed(3) : 1, katman: k, yuklu: Object.keys(this.tampon),
      kus: this.km ? { aktif: this.km.kus, hiz: +this.km.hiz.toFixed(2), gerek: this.km.gerek, su: this.km.su, adana: +this.kG.adana.gain.value.toFixed(2), ankara: +this.kG.ankara.gain.value.toFixed(2), suz: Math.round(this.suz.frequency.value), duk: +this.duk.gain.value.toFixed(2) } : null };
  },

  // ---- iç işler ----
  _yukle(ad) {
    if (this.tampon[ad]) return Promise.resolve(this.tampon[ad]);
    if (this.yukleme[ad]) return this.yukleme[ad];
    this.yukleme[ad] = fetch(YOL + ad + '.mp3').then(r => { if (!r.ok) throw new Error(ad); return r.arrayBuffer(); })
      .then(b => new Promise((ok, red) => this.ctx.decodeAudioData(b, ok, red)))
      .then(t => { if (DONGU[ad]) this._dikis(t, ad); this.tampon[ad] = t; delete this.yukleme[ad]; return t; })
      .catch(() => { delete this.yukleme[ad]; return null; });
    return this.yukleme[ad];
  },

  _hedef(ad) {
    const d = DONGU[ad].ses;
    if (ad === 'kesif_sakin') return d * Math.cos(this.yog * Math.PI / 2);
    if (ad === 'kesif_hareket') return d * Math.sin(this.yog * Math.PI / 2);
    return d;
  },

  _sonrakiOlcu(x) {
    if (this.T0 === null) return x;
    return this.T0 + Math.ceil((x - this.T0) / OLCU - 1e-6) * OLCU;
  },

  _gec(eski, yeni) {
    const now = this.ctx.currentTime;
    const ilk = this.T0 === null || !Object.keys(this.sesler).length;
    if (ilk) this.T0 = now + 0.08;
    const t = ilk ? this.T0 : this._sonrakiOlcu(now + 0.06);
    const X = ilk ? GECIS.ilk : (GECIS[eski + '>' + yeni] || VARSAYILAN_GECIS);
    for (const ad of Object.keys(this.sesler)) if (!GRUP_KATMAN[yeni].includes(ad)) this._sondur(ad, t, X);
    for (const ad of GRUP_KATMAN[yeni]) {
      clearTimeout(this.bosaltZ[ad]);
      if (this.sesler[ad]) { this._rampa(this.sesler[ad], this._hedef(ad), t, X); continue; }
      const tam = this.tampon[ad]; if (!tam) continue;
      const k = this.ctx.createBufferSource(); k.buffer = tam; k.loop = true;
      const uz = DONGU[ad].olcu * OLCU;
      const bas = this._bastakiSessizlik(tam);                    // MP3 kodlayıcı gecikmesini atla
      k.loopStart = bas + (tam._xf || 0); k.loopEnd = Math.min(tam.duration, bas + uz);     // JAM v2: döngü dikişi çapraz geçişli (tık yok)
      const g = this.ctx.createGain(); g.gain.value = 0; k.connect(g); g.connect(this.kisma);
      k.start(t, bas);
      const s = { k, g, bitis: 0 }; this.sesler[ad] = s;
      this._rampa(s, this._hedef(ad), t, X, 0);
    }
    this.kayit.push({ tur: 'gecis', eski, yeni, t, sure: X, olcu: this.T0 !== null ? Math.round((t - this.T0) / OLCU) : 0 });
  },

  _rampa(s, hedef, t, X, bas) {
    const p = s.g.gain, now = this.ctx.currentTime;
    try {
      p.cancelScheduledValues(now);
      const v = bas !== undefined ? bas : p.value;
      p.setValueAtTime(v, now); p.setValueAtTime(v, t);
      p.setValueCurveAtTime(egri(v, hedef), t, X);
      s.bitis = t + X;
    } catch (e) { try { p.setTargetAtTime(hedef, t, X / 3); } catch (e2) { /* geç */ } }
  },

  _sondur(ad, t, X) {
    const s = this.sesler[ad]; if (!s) return;
    delete this.sesler[ad];
    this._rampa(s, 0, t, X);
    try { s.k.stop(t + X + 0.1); } catch (e) { /* geç */ }
    s.k.onended = () => { try { s.g.disconnect(); } catch (e) { /* geç */ } };
    clearTimeout(this.bosaltZ[ad]);
    if (!ad.startsWith('kesif')) this.bosaltZ[ad] = setTimeout(() => {
      if (!this.sesler[ad] && !(GRUP_KATMAN[this.grup] || []).includes(ad)) delete this.tampon[ad];
    }, (t - this.ctx.currentTime + X + BOSALT_SN) * 1000);
  },

  _karisim(tc) {
    const now = this.ctx.currentTime;
    for (const ad of GRUP_KATMAN.kesif) {
      const s = this.sesler[ad]; if (!s) continue;
      const bas = Math.max(now, s.bitis || 0);                    // süren geçiş eğrisinin üstüne yazma
      try { s.g.gain.setTargetAtTime(this._hedef(ad), bas, tc / 3); } catch (e) { /* geç */ }
    }
  },

  // JAM v2: döngü dikişinde örnek sıçraması (ffmpeg ölçümü: tipik ardışık farkın 10-100 katı = tık). Son N örnek başın ilk N örneğine
  // eşit güçle karışır, döngü başı N örnek ileri alınır: dikiş kesintisiz. N = 12 ms; döngü 12 ms kısalır (ölçü ızgarasında ihmal edilir).
  _dikis(t, ad) {
    try { const bas = Math.round(this._bastakiSessizlik(t) * t.sampleRate), son = Math.min(t.length, bas + Math.round(DONGU[ad].olcu * OLCU * t.sampleRate)), N = Math.round(0.012 * t.sampleRate);
      if (son - bas < N * 4) return;
      for (let c = 0; c < t.numberOfChannels; c++) { const v = t.getChannelData(c);
        for (let i = 0; i < N; i++) { const w = (i + 0.5) / N; v[son - N + i] = v[son - N + i] * Math.cos(w * Math.PI / 2) + v[bas + i] * Math.sin(w * Math.PI / 2); } }
      t._xf = N / t.sampleRate; } catch (e) { /* geç */ }
  },
  _bastakiSessizlik(t) {
    if (t._bas !== undefined) return t._bas;
    const v = t.getChannelData(0), sinir = Math.min(v.length, Math.floor(t.sampleRate * 0.1));
    let i = 0; while (i < sinir && Math.abs(v[i]) < 1e-4) i++;
    t._bas = i >= sinir ? 0 : i / t.sampleRate; return t._bas;
  },
};

if (typeof window !== 'undefined') window.Muzik = Muzik;
