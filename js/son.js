// Yedi Kanat v3 · S8 son işleme (pmndrs/postprocessing 6.39.6, Zlib; yerel lib/pp). Yalnız orta / yüksek kalite kademesinde; düşük kademede hiç yüklenmez.
// Zincir: RenderPass → EffectPass(SMAA, hafif Bloom, hafif Vinyet). Ton eşleme three'nin kendisinde kalır (ACES, pozlama 1,05): three sisi ton eşlemeden SONRA uygular;
// ton eşlemeyi ayrı geçişe taşımak sisi de ton eşliyor ve sisli bölgeleri soluklaştırıyordu (sazlık kontrastı 31 → 22). Bu yüzden sahne tamponu three'ye 'ekran gibi'
// gösterilir (isXRRenderTarget: malzeme ton eşleme + sis sırası ekrandakiyle aynı, çıktı doğrusal kalır, son geçişte sRGB). Bloom eşiği ton eşlenmiş parlaklıkta 0,9:
// yalnız toplamsal ışık zerreleri, fenerler, pırıltı ve güneş diski parlar; pastel gök ve sis parlamaz.
// Özel sis (fog_fragment) ve tüy nokta gölgelendiricisi değişmez: sahne aynı malzemelerle render hedefine çizilir.
import * as THREE from 'three';
export const Son = {
  aktif: false, composer: null, hata: null, gecis: 0,
  async kur(d, kademe) {
    if (kademe !== 'orta' && kademe !== 'yuksek') return false;
    try {
      const PP = await import('postprocessing');
      const R = d.R, c = new PP.EffectComposer(R, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
      c.addPass(new PP.RenderPass(d.S, d.C));
      const bloom = new PP.BloomEffect({ luminanceThreshold: 0.9, luminanceSmoothing: 0.08, intensity: kademe === 'yuksek' ? 0.42 : 0.32, mipmapBlur: true, levels: kademe === 'yuksek' ? 5 : 4, radius: 0.55, resolutionScale: kademe === 'yuksek' ? 0.5 : 0.35 });     // az mip seviyesi: orta cihazda geçiş yükü küçük
      const vin = new PP.VignetteEffect({ offset: 0.32, darkness: 0.32 });
      const smaa = new PP.SMAAEffect({ preset: kademe === 'yuksek' ? PP.SMAAPreset.HIGH : PP.SMAAPreset.MEDIUM });
      c.addPass(new PP.EffectPass(d.C, smaa, bloom, vin));
      for (const rt of [c.inputBuffer, c.outputBuffer]) if (rt) { rt.isXRRenderTarget = true; rt.texture.colorSpace = THREE.LinearSRGBColorSpace; }     // three: bu hedefe ekrandaki gibi ton eşleme + sis (renk uzayı hedefin: doğrusal)
      this.composer = c; this.bloom = bloom; this.vin = vin; this.smaa = smaa; this.d = d; this.tm = R.toneMapping;
      this.ac(true); this.gecis = c.passes.length; return true;
    } catch (e) { this.hata = String(e).slice(0, 160); console.warn('son işleme kurulamadı', e); this.aktif = false; return false; }
  },
  ac(a) {
    if (!this.composer) { this.aktif = false; return; }
    this.aktif = a;
    this.d.S.traverse(o => { const m = o.material; if (m) for (const x of Array.isArray(m) ? m : [m]) x.needsUpdate = true; });
  },
  // yoklama: etki saydamlığı (0 = etki yok)
  etki(ad, v) { const e = this[ad]; if (e && e.blendMode) e.blendMode.opacity.value = v; return !!e; },
  boyut(w, h) { if (this.composer) this.composer.setSize(w, h); },
  // bütçe sayımı eski ölçümle aynı kalsın: her render() kendi başında sayacı sıfırlar (gölge geçişi sayılmaz); geçişlerin çağrı ve üçgenleri toplanır
  ciz(dt) {
    if (!this.aktif) { this.d.R.render(this.d.S, this.d.C); return; }
    const R = this.d.R, orj = R.render; let c = 0, tr = 0;
    R.render = function (s, k) { orj.call(R, s, k); c += R.info.render.calls; tr += R.info.render.triangles; };
    try { this.composer.render(dt); } finally { R.render = orj; }
    R.info.render.calls = c; R.info.render.triangles = tr;
  },
  bilgi() { return { aktif: this.aktif, gecis: this.gecis, hata: this.hata, bloomEsik: this.bloom ? this.bloom.luminanceMaterial.threshold : null }; },
};
