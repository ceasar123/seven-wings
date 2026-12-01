// Yedi Kanat v3 · S8 oyun kolu: tarayıcı Gamepad API, kütüphanesiz. Her karede navigator.getGamepads() okunur (olay beklenmez; test sahte nesne verebilir).
// Standart eşleme (mapping 'standard', Xbox ve PlayStation aynı dizin): düğme 0 A/Çarpı, 1 B/Daire, 2 X/Kare, 3 Y/Üçgen, 4 LB/L1, 5 RB/R1, 6 LT/L2, 7 RT/R2,
// 8 Back/Share, 9 Start/Options, 10 L3, 11 R3, 12-15 yön tuşları (yukarı, aşağı, sol, sağ); eksen 0-1 sol çubuk, 2-3 sağ çubuk. Ölü bölge 0,15 (kalan aralık 0-1'e yayılır).
// KOLAY (varsayılan) şema: sol çubuk dön + yüksel/alçal, RT hızlan, LT yavaşla (iki kez: 180° geri dönüş), sağ çubuk kamera yörüngesi,
//   A/Çarpı SALDIR (basılı tut), B/Daire KAÇ, X/Kare (ya da Y/Üçgen) GÜÇ; RB/R1 kilit değiştir ve LB/L1 kuş değiştir isteğe bağlı; Start menü, Back harita, yukarı yön rüzgâr izi.
// KLASİK şema: A kanat (J), X gaga (K), B takla (L), Y güç (E), RB kilit (Tab), LB kuş değiştir (Q), aşağı yön kon (F).
export const OLU = 0.15;
const olu = v => (Math.abs(v) <= OLU ? 0 : Math.sign(v) * (Math.abs(v) - OLU) / (1 - OLU));
const DUGME = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, start: 9, l3: 10, r3: 11, yukari: 12, asagi: 13, sol: 14, sag: 15 };
// ekrandaki adlar (TR/EN); PlayStation kolu id'den tanınır (Sony üretici kodu 054c, DualShock, DualSense)
const AD = {
  xbox: { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', start: 'Start', back: 'Back' },
  ps: { tr: { a: 'Çarpı', b: 'Daire', x: 'Kare', y: 'Üçgen' }, en: { a: 'Cross', b: 'Circle', x: 'Square', y: 'Triangle' }, lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', start: 'Options', back: 'Share' },
};
let C = null;
export const Kol = {
  bagli: false, tur: 'xbox', id: '', ileri: 0, don: 0, dikey: 0, kamX: 0, kamY: 0, onceki: [], basis: {}, son: null,
  kur(ctx) { C = ctx;
    addEventListener('gamepadconnected', () => this.guncelle(0));
    addEventListener('gamepaddisconnected', () => this.guncelle(0)); },
  ad(k, dil) { const t = AD[this.tur]; return (t[dil] && t[dil][k]) || t[k] || k.toUpperCase(); },
  oku() { let L = []; try { L = navigator.getGamepads ? [...navigator.getGamepads()] : []; } catch (e) { L = []; } return L.find(g => g && g.connected !== false && g.buttons && g.buttons.length >= 10) || null; },
  guncelle(dt) {
    const g = this.oku();
    if (!g) { if (this.bagli) { this.bagli = false; this.ileri = this.don = this.dikey = this.kamX = this.kamY = 0; this.onceki = []; C && C.kolDegisti(false); } return; }
    if (!this.bagli || g.id !== this.id) { this.bagli = true; this.id = g.id || ''; this.tur = /054c|sony|dualshock|dualsense|playstation/i.test(this.id) ? 'ps' : 'xbox'; this.onceki = g.buttons.map(() => false); C && C.kolDegisti(true); }
    const ax = g.axes || [], deger = i => { const b = g.buttons[i]; return !b ? 0 : typeof b === 'object' ? (b.value ?? (b.pressed ? 1 : 0)) : +b; };
    const basili = i => { const b = g.buttons[i]; return !!b && (typeof b === 'object' ? (b.pressed || (b.value || 0) > 0.5) : b > 0.5); };
    const lx = olu(ax[0] || 0), ly = olu(ax[1] || 0);
    this.don = -lx; this.dikey = -ly;     // sol çubuk: sola it = sola dön, yukarı it = yüksel
    const rt = olu(deger(DUGME.rt)), lt = olu(deger(DUGME.lt));
    this.ileri = Math.max(-1, Math.min(1, rt - lt)); this.kamX = olu(ax[2] || 0); this.kamY = olu(ax[3] || 0);
    for (let i = 0; i < g.buttons.length; i++) { const b = basili(i), o = !!this.onceki[i];
      if (b && !o) { this.basis[i] = (this.basis[i] || 0) + 1; C && C.kolBas(i, true); } else if (!b && o) C && C.kolBas(i, false);
      this.onceki[i] = b; }
    this.son = { ileri: +this.ileri.toFixed(3), don: +this.don.toFixed(3), dikey: +this.dikey.toFixed(3), kamX: +this.kamX.toFixed(3), kamY: +this.kamY.toFixed(3) };
  },
  bilgi() { return { bagli: this.bagli, tur: this.tur, id: this.id, son: this.son, basis: { ...this.basis } }; },
};
export { DUGME };
