// Yedi Kanat v3 · S8 kalite kademesi (pmndrs/detect-gpu, MIT; yerel benchmark verisi lib/detect-gpu/benchmarks, CDN yok).
// detect-gpu tier 0-1 → 'dusuk', 2 → 'orta', 3 → 'yuksek'. Ağ / veri yoksa ya da zaman aşımı (1,5 sn) → ekrana göre varsayılan (telefon: düşük, masa: orta).
// Kural (sahip): hiçbir cihaz bugünkünden ağır olmaz. 'dusuk' = bugünkü telefon bütçesi (innerHeight < 500 kuralları: uzak süs erken söner, LOD modeller,
// kısa gölge yarıçapı, saz gölgesi yok) + parçacık x0,4 + son işleme yok. 'orta' / 'yuksek' = bugünkü ekran davranışı (telefonda telefon kuralları yine taban),
// yalnız son işleme (SMAA, hafif bloom, vinyet) ve tam parçacık açık; 'yuksek' ek olarak bloom çözünürlüğü yüksek.
// Elle seçim kayıtta (ayar.kalite: 'oto' | 'dusuk' | 'orta' | 'yuksek'). ?test=1 iken kademe yalnız &kalite=<kademe> ile değişir; yoksa
// test kipi bugünkü davranışı birebir korur (son işleme kapalı, telefon kuralı innerHeight < 500'den).
const Q = new URLSearchParams(location.search), TEST = Q.get('test') === '1';
const KAYIT_ANAHTAR = 'yk_kayit_v1';
const kayitAyar = () => { if (TEST && Q.get('kayit') !== '1') return null; try { const k = JSON.parse(localStorage.getItem(KAYIT_ANAHTAR) || 'null'); return k && k.ayar && k.ayar.kalite; } catch (e) { return null; } };
export const KADEMELER = ['dusuk', 'orta', 'yuksek'];
const kisaEkran = typeof innerHeight !== 'undefined' && innerHeight < 500;
const elle = (TEST ? Q.get('kalite') : null) || kayitAyar() || 'oto';
export const Kalite = {
  secim: KADEMELER.includes(elle) ? elle : 'oto',
  kademe: KADEMELER.includes(elle) ? elle : (TEST ? 'test' : (kisaEkran ? 'dusuk' : 'orta')),     // ilk varsayılan; oto ise tespit sonrası değişebilir (yeniden yüklemede)
  gpu: null, kaynak: KADEMELER.includes(elle) ? 'elle' : 'varsayilan',
  // telefon bütçe kuralları (innerHeight < 500 ile aynı): düşük kademede ya da kısa ekranda
  get tel() { return kisaEkran || this.kademe === 'dusuk'; },
  get son() { return this.kademe === 'orta' || this.kademe === 'yuksek'; },     // son işleme
  get parcacik() { return this.kademe === 'dusuk' ? 0.4 : 1; },
  // oto: detect-gpu ile tespit; sonuç bir sonraki açılış için sessionStorage'a yazılır (bu oturumda sahne zaten kuruldu: bütçe kuralları açılışta okunur)
  async tespit() {
    if (TEST && !Q.get('gpu')) return this.kademe;
    try {
      const { getGPUTier } = await import('../lib/detect-gpu/detect-gpu.esm.js');
      const zaman = new Promise(r => setTimeout(() => r(null), 1500));
      const g = await Promise.race([getGPUTier({ benchmarksURL: new URL('../lib/detect-gpu/benchmarks', import.meta.url).href }), zaman]);
      if (g) { this.gpu = { tier: g.tier, type: g.type, gpu: g.gpu || null, fps: g.fps || null, mobil: !!g.isMobile }; }
    } catch (e) { this.gpu = { hata: String(e).slice(0, 80) }; }
    const t = this.gpu && typeof this.gpu.tier === 'number' ? this.gpu.tier : null;
    const oneri = t === null ? (kisaEkran ? 'dusuk' : 'orta') : t <= 1 ? 'dusuk' : t === 2 ? 'orta' : 'yuksek';
    this.oneri = oneri;
    try { sessionStorage.setItem('yk_kalite_oto', oneri); } catch (e) { /* yok */ }
    return oneri;
  },
  // açılışta (sahne kurulmadan önce) oto seçimde önceki tespit varsa onu kullan
  baslangic() {
    if (this.secim !== 'oto' || TEST) return this.kademe;
    let k = null; try { k = sessionStorage.getItem('yk_kalite_oto'); } catch (e) { k = null; }
    if (KADEMELER.includes(k)) { this.kademe = k; this.kaynak = 'tespit'; }
    return this.kademe;
  },
  bilgi() { return { secim: this.secim, kademe: this.kademe, kaynak: this.kaynak, gpu: this.gpu, oneri: this.oneri || null, tel: this.tel, son: this.son, parcacik: this.parcacik }; },
};
Kalite.baslangic();
