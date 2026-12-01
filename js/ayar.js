// Yedi Kanat v3 · S8 adım 6: fotoğraf modu + ayarlar ekranı (TR/EN). Kayıt alanları kayit.js göçüyle eklenir (eski kayıt bozulmaz).
// Foto modu: P (masa) / ⚙ menü → Fotoğraf (telefon) / kol: menüde. Oyun durur (adım işlenmez), HUD gizlenir, serbest kamera:
//   fare sürükle ya da tek parmak kaydır = bakış, tekerlek / iki parmak = yaklaş-uzaklaş, WASD / sol çubuk = kayma, Boşluk/Shift = yükseklik.
//   'Kaydet' canvas.toBlob ile PNG indirir (preserveDrawingBuffer açık). Esc / P / kol B = çık (kamera eski yerine döner).
// Ayarlar: kontrol şeması (Kolay / Klasik), kamera hassasiyeti, Y ters, kalite kademesi (Otomatik / Düşük / Orta / Yüksek; değişince yeniden yükle),
//   müzik / efekt / ortam ses düzeyi (0-100). Titreşim yok.
import * as THREE from 'three';
const T = {
  tr: { ayarlar: 'Ayarlar', foto: 'Fotoğraf', kontrol: 'Kontrol', kolay: 'Kolay', klasik: 'Klasik kontrol', has: 'Kamera hassasiyeti', yters: 'Y eksenini ters çevir', kalite: 'Kalite',
    oto: 'Otomatik', dusuk: 'Düşük', orta: 'Orta', yuksek: 'Yüksek', muzik: 'Müzik', efekt: 'Efektler', ortam: 'Ortam sesi', kapat: 'Kapat', kaydet: 'Kaydet', cik: 'Çık',
    yenile: 'Kalite değişti. Sayfayı yenileyince uygulanır.', yenileDug: 'Şimdi yenile', acik: 'Açık', kapali: 'Kapalı',
    fotoIp: 'Sürükle: bak · Tekerlek: yaklaş · WASD: kay · Boşluk/Shift: yüksel/alçal · P ya da Esc: çık', fotoIpD: 'Kaydır: bak · İki parmak: yaklaş · Kaydet: PNG indir', fotoIpK: 'Sol çubuk: kay · Sağ çubuk: bak · RT/LT: yaklaş · A: kaydet · B: çık',
    kolayAc: 'Kolay: SALDIR (basılı tut), KAÇ, GÜÇ. Kuşu sen seçersin (Q); boss anlarında güç gereken kuşa kendisi geçer. Taşın yanında konar.', klasikAc: 'Klasik: kanat, gaga, takla, güç, kuş değiştir, kon ayrı tuşlarda.' },
  en: { ayarlar: 'Settings', foto: 'Photo', kontrol: 'Controls', kolay: 'Easy', klasik: 'Classic controls', has: 'Camera sensitivity', yters: 'Invert Y axis', kalite: 'Quality',
    oto: 'Automatic', dusuk: 'Low', orta: 'Medium', yuksek: 'High', muzik: 'Music', efekt: 'Effects', ortam: 'Ambience', kapat: 'Close', kaydet: 'Save', cik: 'Exit',
    yenile: 'Quality changed. It applies after a reload.', yenileDug: 'Reload now', acik: 'On', kapali: 'Off',
    fotoIp: 'Drag: look · Wheel: zoom · WASD: move · Space/Shift: up/down · P or Esc: exit', fotoIpD: 'Swipe: look · Two fingers: zoom · Save: download PNG', fotoIpK: 'Left stick: move · Right stick: look · RT/LT: zoom · A: save · B: exit',
    kolayAc: 'Easy: ATTACK (hold), DODGE, POWER. You pick the bird (Q); in boss moments power switches to the needed bird. Lands near a stone.', klasikAc: 'Classic: wing, beak, flip, power, switch bird and land on separate keys.' },
};
let C = null;
const $ = id => document.getElementById(id);
const el = (tag, ozel = {}, ic = []) => { const e = document.createElement(tag); Object.assign(e, ozel); for (const c of ic) e.append(c); return e; };

export const Foto = {
  acik: false, sayi: 0,
  tus() { if (this.acik) this.kapat(); else this.ac(); },
  ac() {
    const O = C.O; if (this.acik || O.asama !== 'ucus' || C.Pusula.harita) return false;
    if (C.Ayar.acik) C.Ayar.kapat();
    const k = C.d.C; this.acik = true; this.eski = { poz: k.position.clone(), q: k.quaternion.clone(), fov: k.fov };
    const yon = new THREE.Vector3(); k.getWorldDirection(yon); this.yaw = Math.atan2(yon.x, yon.z); this.pitch = Math.asin(Math.max(-1, Math.min(1, yon.y))); this.poz = k.position.clone(); this.fov = k.fov;
    document.body.classList.add('foto'); $('foto').classList.add('gorunur'); this.yaz(); C.olay('foto_ac'); C.Muzik && C.Muzik.ses && C.Muzik.ses(C.muzikDuzey() * 0.5);
    return true;
  },
  kapat() {
    if (!this.acik) return; this.acik = false; const k = C.d.C;
    k.position.copy(this.eski.poz); k.quaternion.copy(this.eski.q); k.fov = this.eski.fov; k.updateProjectionMatrix();
    document.body.classList.remove('foto'); $('foto').classList.remove('gorunur'); C.olay('foto_kapa'); C.Muzik && C.Muzik.ses && C.Muzik.ses(C.muzikDuzey());
  },
  yaz() { const L = T[C.dil()]; $('foto_kaydet').textContent = L.kaydet; $('foto_cik').textContent = L.cik; $('foto_ip').textContent = C.Kol.bagli ? L.fotoIpK : C.DOKUN ? L.fotoIpD : L.fotoIp; },
  // her kare (oyun durur): serbest kamera
  adim(dt) {
    const k = C.d.C, tus = C.tus, K = C.Kol, has = C.AYAR.has;
    const ileri = (tus.KeyW || tus.ArrowUp ? 1 : 0) - (tus.KeyS || tus.ArrowDown ? 1 : 0) + (K.bagli ? K.dikey : 0);
    const yan = (tus.KeyD || tus.ArrowRight ? 1 : 0) - (tus.KeyA || tus.ArrowLeft ? 1 : 0) - (K.bagli ? K.don : 0);
    const dik = (tus.Space ? 1 : 0) - (tus.ShiftLeft || tus.ShiftRight ? 1 : 0);
    if (K.bagli) { this.yaw -= K.kamX * dt * 2 * has; this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch - K.kamY * dt * 1.4 * has * (C.AYAR.yTers ? -1 : 1))); this.fov = Math.max(20, Math.min(80, this.fov - K.ileri * dt * 30)); }
    const f = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)), s = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
    const yeni = this.poz.clone().addScaledVector(f, ileri * dt * 8).addScaledVector(s, yan * dt * 8); yeni.y += dik * dt * 6;
    const p = C.O.p.poz; if (yeni.distanceTo(p) > 40) yeni.sub(p).setLength(40).add(p);     // kuşun 40 m çevresinde
    yeni.y = Math.max(yeni.y, C.zemin(yeni.x, yeni.z) + 0.4); this.poz.copy(yeni);
    k.position.copy(this.poz); k.lookAt(this.poz.clone().add(f)); k.fov = this.fov; k.updateProjectionMatrix();
    C.Vfx && C.Vfx.hazir && 0;     // parçacıklar donuk kalır (oyun durdu)
  },
  surukle(dx, dy) { if (!this.acik) return; const has = C.AYAR.has; this.yaw -= dx * 0.005 * has; this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch - dy * 0.004 * has * (C.AYAR.yTers ? -1 : 1))); },
  yakinlas(d) { if (!this.acik) return; this.fov = Math.max(20, Math.min(80, this.fov + d)); },
  kol(i) { if (i === 1 || i === 9) this.kapat(); else if (i === 0) this.kaydet(); },
  kaydet() {
    if (!this.acik) return; C.ciz(); const cv = C.d.R.domElement; this.sayi++;
    const ad = `yedi_kanat_${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.png`;
    try { cv.toBlob(b => { this.sonBlob = b ? b.size : 0; if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = ad; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); C.olay('foto_kaydet', { boyut: b.size, ad }); }, 'image/png'); }
    catch (e) { C.olay('foto_hata', { e: String(e).slice(0, 80) }); }
  },
};

export const Ayar = {
  acik: false,
  kur(ctx) {
    C = ctx; C.Ayar = this; C.Foto = Foto;
    // düğmeler: ⚙ (pusula sağı, harita düğmesinin yanında) ve foto modu katmanı
    const dug = el('button', { id: 'ayar_dug', className: 'pu_dug acik', innerHTML: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" stroke-width="1.6"/></svg>' });
    $('hud').append(dug);
    const panel = el('div', { id: 'ayar', className: 'kat' }); document.body.append(panel);
    const foto = el('div', { id: 'foto', className: 'kat' }, [el('div', { id: 'foto_ip' }), el('div', { className: 'foto_dug' }, [el('button', { id: 'foto_kaydet', className: 'ana' }), el('button', { id: 'foto_cik', className: 'kucuk' })])]);
    document.body.append(foto);
    const dur = (e) => { e.preventDefault(); e.stopPropagation(); };
    dug.addEventListener('pointerdown', e => { dur(e); this.ac(); });
    panel.addEventListener('pointerdown', e => e.stopPropagation());
    $('foto_kaydet').addEventListener('pointerdown', e => { dur(e); Foto.kaydet(); });
    $('foto_cik').addEventListener('pointerdown', e => { dur(e); Foto.kapat(); });
    // foto modunda bakış (sürükleme / kaydırma) ve yakınlaşma (tekerlek / iki parmak)
    const pm = new Map(); let iki = 0;
    foto.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; pm.set(e.pointerId, [e.clientX, e.clientY]); foto.setPointerCapture(e.pointerId); });
    foto.addEventListener('pointermove', e => { const o = pm.get(e.pointerId); if (!o) return;
      if (pm.size >= 2) { const L = [...pm.values()]; pm.set(e.pointerId, [e.clientX, e.clientY]); const L2 = [...pm.values()]; const d0 = Math.hypot(L[0][0] - L[1][0], L[0][1] - L[1][1]), d1 = Math.hypot(L2[0][0] - L2[1][0], L2[0][1] - L2[1][1]); Foto.yakinlas((d0 - d1) * 0.08); iki = 1; return; }
      Foto.surukle(e.clientX - o[0], e.clientY - o[1]); pm.set(e.pointerId, [e.clientX, e.clientY]); });
    for (const ev of ['pointerup', 'pointercancel']) foto.addEventListener(ev, e => { pm.delete(e.pointerId); if (!pm.size) iki = 0; });
    foto.addEventListener('wheel', e => { e.preventDefault(); Foto.yakinlas(e.deltaY * 0.02); }, { passive: false });
    addEventListener('keydown', e => { if (e.code === 'Escape') { if (Foto.acik) { Foto.kapat(); e.stopImmediatePropagation(); } else if (this.acik) { this.kapat(); e.stopImmediatePropagation(); } } }, true);
    window.YK_FOTO = Foto; window.YK_AYAR = this; void iki;
  },
  ac() { if (this.acik) return; this.acik = true; this.ciz(); $('ayar').classList.add('gorunur'); document.body.classList.add('ayar_acik'); C.olay('ayar_ac'); },
  kapat() { if (!this.acik) return; this.acik = false; $('ayar').classList.remove('gorunur'); document.body.classList.remove('ayar_acik'); C.olay('ayar_kapa'); C.Kayit.yaz(); },
  kol(i) { if (i === 1 || i === 9) this.kapat(); },
  ciz() {
    const L = T[C.dil()], a = C.Kayit.veri.ayar, p = $('ayar'); p.innerHTML = '';
    const satir = (ad, ic) => el('div', { className: 'ay_satir' }, [el('span', { className: 'ay_ad', textContent: ad }), el('div', { className: 'ay_ic' }, ic)]);
    const sec = (ad, deger, secenek, f) => satir(ad, secenek.map(([k, y]) => { const b = el('button', { className: 'kucuk' + (deger === k ? ' secili' : ''), textContent: y }); b.dataset.k = k; b.addEventListener('click', () => { f(k); this.ciz(); }); return b; }));
    const kay = (ad, anahtar, min, max, adim, f) => { const i = el('input', { type: 'range', min, max, step: adim, value: a[anahtar] }); i.dataset.k = anahtar;
      const y = el('span', { className: 'ay_deger', textContent: anahtar === 'has' ? (+a[anahtar]).toFixed(1) + '×' : Math.round(a[anahtar] * 100) });
      i.addEventListener('input', () => { a[anahtar] = +i.value; y.textContent = anahtar === 'has' ? (+i.value).toFixed(1) + '×' : Math.round(+i.value * 100); f(+i.value); C.Kayit.yaz(); }); return satir(ad, [i, y]); };
    p.append(el('div', { className: 'ay_baslik', textContent: L.ayarlar }));
    p.append(sec(L.kontrol, C.kolayMi() ? 'kolay' : 'klasik', [['kolay', L.kolay], ['klasik', L.klasik]], k => C.kontrolSec(k)));
    p.append(el('div', { className: 'ay_not', textContent: C.kolayMi() ? L.kolayAc : L.klasikAc }));
    p.append(kay(L.has, 'has', 0.4, 2, 0.1, v => { C.AYAR.has = v; }));
    p.append(sec(L.yters, a.yTers ? 1 : 0, [[0, L.kapali], [1, L.acik]], k => { a.yTers = !!k; C.AYAR.yTers = !!k; C.Kayit.yaz(); }));
    p.append(sec(L.kalite, a.kalite, [['oto', L.oto], ['dusuk', L.dusuk], ['orta', L.orta], ['yuksek', L.yuksek]], k => { a.kalite = k; C.Kayit.yaz(true); this.yenileGerek = k !== C.Kalite.secim; C.olay('kalite_sec', { k }); }));
    if (this.yenileGerek) { const b = el('button', { className: 'kucuk', textContent: L.yenileDug }); b.addEventListener('click', () => { C.Kayit.yaz(true); location.reload(); }); p.append(el('div', { className: 'ay_not' }, [el('span', { textContent: L.yenile + ' ' }), b])); }
    for (const [k, ad] of [['muzik', L.muzik], ['efekt', L.efekt], ['ortam', L.ortam]]) p.append(kay(ad, k, 0, 1, 0.05, () => C.Ses.duzeyAyar(a)));
    const alt = el('div', { className: 'ay_alt' }); const fb = el('button', { className: 'kucuk', textContent: L.foto }); fb.addEventListener('click', () => { this.kapat(); Foto.ac(); });
    const kb = el('button', { className: 'ana', textContent: L.kapat }); kb.addEventListener('click', () => this.kapat()); alt.append(fb, kb); p.append(alt);
  },
};
