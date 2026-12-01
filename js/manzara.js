// Yedi Kanat v3 · Ç3 manzara anları (TASARIM_CESITLILIK.md 2.6). Beş nokta; ilk girişte kamera 2,6 sn geri çekilip yükselir,
// bir sonraki durağa bakar, FOV birkaç derece açılır, HUD söner. Atlanabilir: GÜÇ, DEĞİŞ ya da KON basınca biter.
// Her manzara kayıtta bir kez oynar (kayit.bolum.b1.manzara). Yazı yok; yalnız durak adı 2 sn, tek yazı kuyruğunun en düşük önceliğiyle.
// Kontrol kilitlenmez: kuş uçmayı sürdürür, yalnız kamera hedefi değişir. ?test=1 iken yalnız &manzara=1 ile açılır (eski kare testleri bozulmasın).
import * as THREE from 'three';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// ad, nokta (x, z), tetik yarıçapı (m), bakılan sonraki durağın ana yapısı (x, y, z)
export const MANZARA = [
  { ad: 'kanyon', x: 4, z: -392, r: 26, bak: [-130, 30, -170] },        // kanyon ağzı: sis denizi ve söğüt adası
  { ad: 'kemer', x: -311, z: 165, r: 30, bak: [-270, 10, 300] },        // su kemeri sırtı (kapı C çentiği): sisli sazlık
  { ad: 'fener', x: -318, z: 384, r: 28, bak: [6, 40, 440] },           // batık liman fener kulesi: şelale uçurumu
  { ad: 'selale', x: 6, z: 446, r: 26, bak: [300, 30, 304] },           // şelale başı: fırtına platosu ve taş güvercin
  { ad: 'heykel', x: 300, z: 304, r: 26, bak: [60, 30, 60] },           // heykel omzu: İç Göl
];
// Ç3 tek seferlik olaylar (2.5): kayıtta bir kez oynar. goc: kanyon kapısına ilk yaklaşmada Şafak güvercinleri kanyondan göle akar
export const TEK_OLAY = [{ ad: 'goc', x: 4, z: -392, r: 40 }];
const SURE = 2.6, ATLA_MIN = 0.3;

export const Manzara = {
  kur(ctx, { acik, gorulen, tekOlay }) {
    this.c = ctx; this.acik = acik; this.gorulen = new Set(gorulen || []); this.tek = new Set(tekOlay || []); this.aktif = null; this.t = 0;
    if (this.tek.has('goc')) ctx.Canli?.gocBitti?.();             // kayıttan: göç oynandı, kumsal boş kalır
  },
  tekOlayGuncelle(p) {
    if (!this.acik) return;
    for (const o of TEK_OLAY) { if (this.tek.has(o.ad) || Math.hypot(p.poz.x - o.x, p.poz.z - o.z) > o.r) continue;
      this.tek.add(o.ad); this.c.Kayit?.yaz(); this.c.olay('tek_olay', { yer: o.ad });
      if (o.ad === 'goc') { this.c.Canli?.goc?.(); this.c.Ses.cal('kanat', 0.9); this.c.Ses.cal('kanat', 0.7); } }
  },
  tekListe() { return [...this.tek]; },
  // her uçuş karesinde: tetik denetimi (oyuncu uçuyor, dalış/konma/dövüş yok)
  guncelle(dt, p, engel) {
    if (!this.acik) return;
    if (this.aktif) { this.t += dt; if (this.t >= SURE || engel) this.bitir(engel ? 'engel' : 'sure'); return; }
    if (engel) return;
    for (const m of MANZARA) {
      if (this.gorulen.has(m.ad) || Math.hypot(p.poz.x - m.x, p.poz.z - m.z) > m.r) continue;
      this.aktif = m; this.t = 0; this.gorulen.add(m.ad); this.c.Kayit?.yaz();
      this.c.olay('manzara', { yer: m.ad }); this.c.durakAdi?.(m.ad); this.c.Ses.cal('bolge_bitti', 0.25);
      document.body.classList.add('manzara'); return;
    }
  },
  // kamera hedefini geri çekip yükselt, sonraki durağa çevir (yumuşak giriş-çıkış)
  kamera(K, p) {
    const m = this.aktif; if (!m) return;
    const w = sm(0, 0.6, this.t) * (1 - sm(SURE - 0.6, SURE, this.t));
    const hedef = V3(...m.bak), yon = V3().subVectors(hedef, p.poz).setY(0).normalize();
    // kuş kadrajda kalır (büyük kahraman kuş kuralı): 6,5 m geri, 3,2 m üst; bakış kuşla sonraki durak arasında
    const poz = p.poz.clone().addScaledVector(yon, -6.5).add(V3(0, 3.2, 0)), bak = p.poz.clone().lerp(hedef, 0.5);
    bak.copy(p.poz).addScaledVector(V3().subVectors(bak, p.poz).normalize(), 30);
    K.hedefPoz.lerp(poz, w); K.hedefBak.lerp(bak, w * 0.7); K.fov += 6 * w; K.k = Math.min(K.k, 4);
  },
  atla() { if (this.aktif && this.t >= ATLA_MIN) { this.bitir('atla'); return true; } return false; },
  bitir(neden) { if (!this.aktif) return; this.c.olay('manzara_bitti', { yer: this.aktif.ad, neden, t: +this.t.toFixed(2) }); this.aktif = null; document.body.classList.remove('manzara'); },
  liste() { return [...this.gorulen]; },
  bilgi() { return { acik: this.acik, aktif: this.aktif?.ad || null, t: +this.t.toFixed(2), gorulen: this.liste(), tek: this.tekListe() }; },
};
