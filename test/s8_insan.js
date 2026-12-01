// S8 KOLAY: aynı insan botu, yalnız üç eylem: J basılı tut (SALDIR), L (KAÇ), E (GÜÇ: kuş değişimi ve konma oyunda kendiliğinden). Q, K, F, Tab YOK.
// Yedi Kanat v3 · S7 İNSAN GİBİ OYNA botu (s5_bot.js'ten türedi). Karar burada, GİRDİ Python'da: yalnız gerçek tuş (CDP klavye) ya da gerçek dokunma
// (CDP touch: çubuk, ▲▼, GÜÇ, portre, KON, KANAT/GAGA/TAKLA). OYUN.* yazan kanca yok (Proxy sayar). Pusula şeridi DOM'dan (işaretin piksel konumu,
// uzaklık yazısı), soğuma GÜÇ düğmesinin 'bekle' sınıfından, uçuşta altyazı okunur ("E tuşuna / GÜÇ düğmesine bas", "X'e geç").
// Eski başlık: S5 yeni oyuncu botu (uçtan uca). Işınlama yok (OYUN.git, gorevZorla, boss.baslat kullanılmaz), oto pilot yok.
// Okuduğu: pusula HUD'u (OYUN.pusula(): şeritteki işaret açısı, uzaklık yazısı, görev satırı), kuşun konumu/yüksekliği (ekran),
// DOM sınıfları (KON nabzı, hedef çubuğu, kilit halkası telgrafı, kesit), ekranda görünen boss ve rakiplerin konumu/telgrafı
// (OYUN.boss.bilgi: insan oyuncunun gördüğü kabarma, pırıltı halkası, dalga, pike telgrafı). Yalnız tuşa basar (OYUN.tus / KeyboardEvent).
window.BOT = (() => {
  const B = { kuyruk: [], istek: {}, altyazi: [], sonAlt: '', t: 0, son: {}, tus: {}, log: [], onceBk: null, cev: 0, konT: 0, basildi: {}, adim: -1, tepki: 0.25, sapma: 0.12, tohum: 7 };
  // yeni oyuncu: telgrafı gördükten sonra tepki gecikmesi (B.tepki sn) ve zamanlamada sapma (± B.sapma sn, tohumlu); B.tepki = 0 usta
  const rnd = () => { B.tohum = (B.tohum * 16807) % 2147483647; return B.tohum / 2147483647; };
  const sap = () => (rnd() * 2 - 1) * B.sapma;
  const sar = a => Math.atan2(Math.sin(a), Math.cos(a));
  const bas = (k, v) => { B.tus[k] = v; };     // istenen basılı durum (Python uygular)
  const vur = code => { B.kuyruk.push(code); };     // tek basış (Python gerçek tuş / dokunuş yapar)
  const bir = (ad, ara) => { if (B.t - (B.son[ad] ?? -99) < ara) return false; B.son[ad] = B.t; return true; };
  const birak = () => { for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'ShiftLeft', 'KeyJ']) bas(k, false); };
  const yaw = () => OYUN.izBilgi().yaw;
  function don(d, hx, hz, tol = 0.08) { const r = sar(Math.atan2(hx - d.poz[0], hz - d.poz[2]) - yaw()); bas('KeyA', r > tol); bas('KeyD', r < -tol); return r; }
  function yuk(d, y) { bas('Space', d.poz[1] < y - 0.7); bas('ShiftLeft', d.poz[1] > y + 0.7); }
  const yat = (d, x, z) => Math.hypot(x - d.poz[0], z - d.poz[2]);
  function kusOl(d, ad) { return true; }     // S8 kolay: GÜÇ gereken kuşa kendiliğinden geçer
  function gucBas(ad, ara = 0.5) { if (bir(ad, ara)) { vur('KeyE'); B.log.push([+B.t.toFixed(1), 'E', ad]); return true; } return false; }

  // ---------- pusulayla gezinme ----------
  // pusula şeridi ekrandan: işaretin x konumu (şerit ±60°), görünmüyorsa sol/sağ ok; uzaklık yazısı
  function puEkran() { const el = document.getElementById('pusula'), hd = document.getElementById('pu_hedef'), W = el.clientWidth || 320;
    const m = /translateX\(([-\d.]+)px\)/.exec(hd.style.transform || ''), gor = +hd.style.opacity > 0.5;
    let g = gor && m ? (+m[1] - W / 2) / (W / 120) : (+document.getElementById('pu_sag').style.opacity > 0.5 ? 100 : +document.getElementById('pu_sol').style.opacity > 0.5 ? -100 : 0);
    return { acik: el.classList.contains('acik'), goster: g, uzakYazi: document.getElementById('pu_uzak').textContent, gorev: document.getElementById('gorev_y').textContent }; }
  function altyaziOku(d) {     // uçuşta ekrandaki yazıya göre: kuşa geç, GÜÇ'e bas
    const e = document.getElementById('altyazi'); const a = e.classList.contains('gorunur') ? e.textContent : ''; if (!a) return;
    if (a !== B.sonAlt) { B.sonAlt = a; B.altyazi.push([+B.t.toFixed(1), a]); }
    const low = a.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
    for (const ad of ['ankara', 'adana']) if ((low.includes(ad + "'ya geç") || low.includes(ad + "'a geç") || low.includes('switch to ' + ad) || low.includes('shift to ' + ad)) && d.suru.includes(ad)) { kusOl(d, ad); if (d.kus !== ad && bir('altQ', 1.2)) vur('KeyQ'); }     // JAM v3e: talimata Q ile uyar
    if ((low.includes('e tuşuna') || low.includes('güç düğmesine') || low.includes('press e') || low.includes('power')) && B.gucAlt !== a && !document.getElementById('guc').classList.contains('bekle')) { B.gucAlt = a; gucBas('altyazi', 2); }     // her yazı için bir kez
  }
  function gez(d, pu0) {
    const pe = puEkran(), pu = { ...pu0, acik: pe.acik, goster: pe.goster, uzakYazi: pe.uzakYazi };
    altyaziOku(d);
    if (!pu.acik || !pu.id) { bas('KeyW', true); return; }
    // S6: kilitli rüzgâr boğazı: GÜÇ düğmesi nabız atıyorsa (ekranda görünür) Ankara'ya geç ve GÜÇ'e bas
    if (document.getElementById('guc').classList.contains('nabiz') && !document.getElementById('guc').classList.contains('konhazir') && d.suru.includes('ankara')) { if (!document.getElementById('guc').classList.contains('bekle')) gucBas('kapi', 1.5); }
    const g = pu.goster, u = pu.uzakYazi, yakin = u === 'yakın' || u === 'near', m = yakin ? 10 : (u ? parseInt(u) : 60);
    bas('KeyD', g > 4); bas('KeyA', g < -4);
    const kon = pu.id.startsWith('kon_') || pu.id === 'sis';
    bas('KeyW', (m > 30 && Math.abs(g) < 50) || (!yakin && Math.abs(g) < 25)); bas('KeyS', yakin && Math.abs(g) > 25);
    const saz = pu.sisli || d.bolge === 'sazlik';
    let ist = saz ? 8 : 18; if (m <= 40 && pu.hedef) ist = Math.max(kon ? pu.hedef[1] + 1.2 : pu.hedef[1], 3.2);
    if (pu.id === 'bekci') ist = 6;
    yuk(d, ist);
    if (kon && (yakin || m <= 20) && document.getElementById('guc').classList.contains('konhazir') && bir('kon', 1)) vur('KeyE');
  }
  // ---------- sıradan savaş (s4_sahip_olc botu gibi) ----------
  function savas(d) {
    const h = document.getElementById('sv_kilit');
    bas('KeyW', false); bas('KeyS', false); yuk(d, d.poz[1]);
    if (document.body.classList.contains('sv_atmaca')) { bas('KeyJ', false); if (!document.getElementById('guc').classList.contains('bekle')) gucBas('atmaca', 1); bas('KeyW', true); bas('KeyA', true); return; }
    const tg = h.classList.contains('telgraf'); if (tg && B.tgT === undefined) B.tgT = B.t; if (!tg) B.tgT = undefined;
    if (tg && B.t - B.tgT >= B.tepki && bir('L', 0.9)) { vur('KeyL'); bas('KeyJ', false); }
    else bas('KeyJ', true);     // S8 kolay: SALDIR basılı (kombo, gaga, gösteri ve kenetlenme kendiliğinden)
  }
  // ---------- Karga Reisi perde 1: en yakın kargaya dön, kanat kombosu ----------
  function reis1(d) {
    const kp = OYUN.boss.kargaPoz().filter(Boolean); if (!kp.length) { bas('KeyW', false); return; }
    kp.sort((a, b) => Math.hypot(a[0] - d.poz[0], a[1] - d.poz[1], a[2] - d.poz[2]) - Math.hypot(b[0] - d.poz[0], b[1] - d.poz[1], b[2] - d.poz[2]));
    const q = kp[0], L = Math.hypot(q[0] - d.poz[0], q[1] - d.poz[1], q[2] - d.poz[2]), r = don(d, q[0], q[2]);
    yuk(d, Math.min(q[1], 24)); bas('KeyW', L > 9 && Math.abs(r) < 1); bas('KeyS', L < 5);
    // ekranda görünen dalış: karga hızla yaklaşıyorsa (0,1 sn'de 1,5 m'den çok) ve 9 m içindeyse takla (dokunulmaz pencere 0,12-0,45 sn)
    const tum = OYUN.boss.kargaPoz(); B.kU = B.kU || {}; let dal = false;
    tum.forEach((q, i) => { if (!q) return; const u = Math.hypot(q[0] - d.poz[0], q[1] - d.poz[1], q[2] - d.poz[2]); if (B.kU[i] !== undefined && B.kU[i] - u > 1.5 && u < 9) dal = true; B.kU[i] = u; });
    if (dal && B.dalT === undefined) B.dalT = B.t; if (!dal && B.dalT !== undefined && B.t - B.dalT > 1) B.dalT = undefined;
    if (B.dalT !== undefined && B.t - B.dalT >= B.tepki && bir('L', 0.95)) { vur('KeyL'); bas('KeyJ', false); B.dalT = undefined; return; }
    bas('KeyJ', L < 12 && Math.abs(r) < 0.9);
  }
  // ---------- Karga Reisi perde 2: Ankara, havada asılı, sürüyü kasırgayla dağıt, pikeye zamanlı kasırga ----------
  function reis2(d, rd) {
    bas('KeyJ', false);
    const bi = OYUN.boss.bilgi('reis'); kusOl(d, 'ankara'); bas('KeyW', false); bas('KeyS', true);
    if (bi.reis) { don(d, bi.reis[0], bi.reis[2], 0.05); }
    yuk(d, 14);
    if (rd === 'suru') { const kp = OYUN.boss.kargaPoz().filter(Boolean); const n = kp.filter(q => Math.hypot(q[0] - d.poz[0], q[1] - d.poz[1], q[2] - d.poz[2]) < 9).length;
      if (n >= 1 && !document.getElementById('guc').classList.contains('bekle')) gucBas('suru', 1); return 0.1; }
    if ((rd === 'katla' || rd === 'pike') && bi.varis !== undefined && !B.basildi['pike' + bi.varis]) {
      B.sp = B.sp || {}; if (B.sp['pike' + bi.varis] === undefined) B.sp['pike' + bi.varis] = sap(); const tE = bi.varis - 0.45 + B.sp['pike' + bi.varis], kal = tE - bi.now;
      if (kal <= 0.001) { B.basildi['pike' + bi.varis] = 1; gucBas('pike', 0); return 0.1; }
      if (kal < 0.1) return kal;
    }
    bas('KeyJ', rd === 'savruldu');
    return 0.1;
  }
  // ---------- Sis Gölgesi ----------
  function golge(d, gd) {
    const bi = OYUN.boss.bilgi('golge'); kusOl(d, 'ankara');
    if (gd === 'pusu') { if (B.puT === undefined) B.puT = B.t; if (B.t - B.puT >= B.tepki && bir('L', 1)) vur('KeyL'); return; } B.puT = undefined;
    if (gd === 'acik') { if (bi.baykus) don(d, bi.baykus[0], bi.baykus[2]); bas('KeyW', false); bas('KeyJ', true); return; }
    bas('KeyJ', false);
    if (!bi.baykus) { bas('KeyW', true); return; }
    const L = yat(d, bi.baykus[0], bi.baykus[2]), r = don(d, bi.baykus[0], bi.baykus[2]);
    yuk(d, 7.5); bas('KeyW', L > 15 && Math.abs(r) < 0.8); bas('KeyS', L < 11);
    if (L < 18 && Math.abs(r) < 0.35 && !document.getElementById('guc').classList.contains('bekle')) gucBas('golge', 1);
  }
  // ---------- Göl Bekçisi ----------
  const A1 = ['uyan', 'iz_sur', 'kabar', 'sicra', 'iska', 'carpti'], A2 = ['gezin', 'parla', 'pencere', 'irkildi', 'kacirdi'], A3 = ['kuyruk', 'dalga', 'yarik', 'carpti3'];
  function bekci(d, bd) {
    const bi = OYUN.boss.bilgi('bekci'), M = [150, 150]; bas('KeyJ', false);
    for (const e of bi.marti || []) if (e.d === 'dal' && Math.hypot(e.poz[0] - d.poz[0], e.poz[1] - d.poz[1], e.poz[2] - d.poz[2]) < 13 && bir('L', 1)) vur('KeyL');
    if (A1.includes(bd)) {     // av: hızlı uç, kabarmada yön değiştir
      if (bd === 'kabar' && B.onceBk !== 'kabar') { B.kabT = B.t; } if (B.kabT !== undefined && B.t - B.kabT >= B.tepki) { B.cev++; B.kabT = undefined; }
      yuk(d, 6); bas('KeyW', true); bas('KeyS', false);
      if (yat(d, M[0], M[1]) > 70) don(d, M[0], M[1]); else { const a = B.cev % 2 === 0; bas('KeyA', a); bas('KeyD', !a); }
      return 0.1;
    }
    if (A2.includes(bd)) {     // üç pırıltı: noktanın üstünde asılı, halka kapanırken dal
      kusOl(d, 'adana'); const hd = bi.balik && (bd === 'parla' || bd === 'pencere') ? bi.balik : bi.nokta || bi.balik;
      if (!hd) { bas('KeyW', false); return 0.1; }
      const L = yat(d, hd[0], hd[1]); if (L > 2) don(d, hd[0], hd[1]); else { bas('KeyA', false); bas('KeyD', false); }
      bas('KeyW', L > 8); bas('KeyS', L <= 8); yuk(d, 12);
      if ((bd === 'parla' || bd === 'pencere') && !B.basildi['p' + bi.acilis] && true) {
        B.sp = B.sp || {}; if (B.sp['p' + bi.acilis] === undefined) B.sp['p' + bi.acilis] = sap(); const tE = bi.acilis - 0.6 + (bi.kapanis - bi.acilis) / 2 + B.sp['p' + bi.acilis], kal = tE - bi.now;
        if (kal <= 0.001 && L < 4) { B.basildi['p' + bi.acilis] = 1; bas('KeyS', false); gucBas('pirilti', 0); return 0.1; }
        if (kal > 0 && kal < 0.1) return kal;
      }
      return 0.1;
    }
    if (A3.includes(bd)) {     // Boran: Ankara, dalgaya dön, 4-16 m öndeyken kasırga
      kusOl(d, 'ankara'); bas('KeyW', false); bas('KeyS', true); yuk(d, 6);
      const S = bi.dalga ? bi.dalga.S : bi.S; if (S) don(d, S[0], S[1], 0.05);
      if (bd === 'dalga' && bi.dalga && !bi.dalga.yarik && bi.dalga.yayda && bi.dalga.g > 4.5 + Math.max(0, sap()) * 6 && bi.dalga.g < bi.dalga.ust - 2 + sap() * 8 && !B.basildi['d' + bi.dalga.R.toFixed(0) + bi.dalgaN]) {
        if (!document.getElementById('guc').classList.contains('bekle') && true) { B.basildi['d' + bi.dalga.R.toFixed(0) + bi.dalgaN] = 1; gucBas('dalga', 0.8); } }
      return 0.1;
    }
    if (bd === 'son_pirilti' || bd === 'son_pencere') {     // son pırıltı: Adana'ya geç, sırtın üstünde asılı, dal
      kusOl(d, 'adana'); const hd = bi.balik; const L = yat(d, hd[0], hd[1]);
      if (L > 2) don(d, hd[0], hd[1]); else { bas('KeyA', false); bas('KeyD', false); }
      bas('KeyW', L > 6); bas('KeyS', L <= 6); yuk(d, 10);
      if (!B.basildi['s' + bi.acilis] && true) { B.sp = B.sp || {}; if (B.sp['s' + bi.acilis] === undefined) B.sp['s' + bi.acilis] = sap(); const tE = bi.acilis - 0.55 + (bi.kapanis - bi.acilis) / 2 + B.sp['s' + bi.acilis], kal = tE - bi.now;
        if (kal <= 0.001 && L < 4.5) { B.basildi['s' + bi.acilis] = 1; bas('KeyS', false); gucBas('son', 0); return 0.1; }
        if (kal > 0 && kal < 0.1) return kal; }
      return 0.1;
    }
    bas('KeyW', false); bas('KeyS', true); yuk(d, 6); return 0.1;     // derin / kacis: dalganın gelmesini bekle
  }

  function tick() {
    const d = OYUN.durum(), pu = OYUN.pusula(), bd = OYUN.boss.durum(), cl = document.body.classList;
    if (pu.adim !== B.adim) { B.log.push([+B.t.toFixed(1), 'adim', pu.adim, pu.id, d.t]); B.adim = pu.adim; }
    if (OYUN.bitis().kart) { birak(); return 'bitti'; }
    if (cl.contains('kesit')) { birak(); return 0.1; }
    if (d.konma) { birak(); B.konT += 0.1; if (B.konT > 1.4) bas('KeyW', true); if (B.konT > 4 && bir('kalkF', 2)) vur('KeyE'); return 0.1; } B.konT = 0;
    if (document.getElementById('suru').classList.contains('iste') && bir('isteQ', 1.0)) vur('KeyQ');     // JAM v3j: boss anında portre nabzı (ekranda görünür): Q
    const rd = bd.reis?.d, gd = bd.golge?.d, kd = bd.bekci?.d;
    if (rd === 'fark_etti' || rd === 'kovalama') { reis1(d); return 0.1; }
    if (['cagir', 'suru', 'yuksel', 'katla', 'pike', 'savruldu', 'vurdu'].includes(rd)) return reis2(d, rd);
    if (['yutma', 'yaniltma', 'pusu', 'savurma', 'acik'].includes(gd)) { golge(d, gd); return 0.1; }
    if (kd && kd !== 'uyku' && kd !== 'bekle' && kd !== 'bitti' && (kd !== 'derin' || yat(d, 150, 150) < 110)) { const r = bekci(d, kd); B.onceBk = kd; return r; }
    if (document.getElementById('sv_hedef').classList.contains('acik') && !document.getElementById('sv_hedef').classList.contains('boss') || cl.contains('sv_atmaca')) { savas(d); return 0.1; }
    bas('KeyJ', false); gez(d, pu); return 0.1;
  }
  // tek karar: istenen tuşlar + basışlar + adım (sn). Python önce girdiyi gerçek olayla verir, sonra zamanı ilerletir.
  B.karar = () => { B.kuyruk = []; const r = tick(); const dt = r === 'bitti' ? 0 : Math.max(1 / 240, Math.min(0.1, r)); B.t += dt; return { tus: { ...B.tus }, vur: B.kuyruk.slice(), dt, bitti: r === 'bitti' }; };
  // eski toplu koşu (kullanılmaz)
  B.kos = (sn) => { const t0 = B.t; while (B.t - t0 < sn) { const r = tick(); if (r === 'bitti') return true; const dt = Math.max(1 / 240, Math.min(0.1, r)); if (dt < 0.099) OYUN.ilerleInce(dt, dt); else OYUN.ilerle(0.1); B.t += dt; } return false; };
  return B;
})();
