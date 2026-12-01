// Yedi Kanat v3 · Bütün denge sayıları tek yerde (Fable planı 2.6). Dizin 0 taban, 1-3 geliştirme seviyeleri.
// Kodun geri kalanı sayı yazmaz; buradan okur. Taban değerler faz 1 ile aynı.
export const DENGE = {
  ad_hiz: [30, 34, 38, 42],            // dalış son hızı (m/sn)
  isabetR: [4.5, 5.0, 5.5, 6.0],       // pırıltı isabet yarıçapı (m), ad_pencere
  pencereCarpan: [1, 1.15, 1.3, 1.45], // pırıltı penceresi çarpanı, ad_pencere
  toparlan: [2.2, 1.8, 1.4, 1.0],      // sersem süresi (sn), ad_toparlan
  an_cap: [10, 11.5, 13, 14.5],        // kasırga etki yarıçapı (m)
  an_sis: [9, 11, 13, 15],             // sisin açık kaldığı süre (sn)
  an_sisIz: [6, 8, 10, 12],            // Sis Gölgesi'nde gerçek iz süresi (sn)
  taklaBekle: [4.0, 3.2, 2.4, 1.6],    // takla beklemesi (sn), an_zincir
  nefes: [6.0, 7.5, 9.0, 10.5],        // tam hız süresi (sn), or_kanat
  batis: [0.70, 0.55, 0.40, 0.25],     // süzülürken batış (m/sn), or_kanat
  azami: [30, 31.5, 33, 34.5],         // azami hız (m/sn), or_hiz
  seyir: [15, 15.5, 16, 16.5],         // seyir hızı (m/sn), or_hiz
  // S3 savaş dalları (TASARIM_SAVAS_YON.md bölüm 5)
  sv_kanat: [1.0, 1.15, 1.3, 1.5],     // cesaret hasarı çarpanı (kanat, gaga)
  sv_kombo: [0.45, 0.55, 0.65, 0.75],  // kombo penceresi (sn); 3. seviyede 4. vuruş
  sv_dayan: [100, 120, 140, 160],      // dayanıklılık üst sınırı
  // B2-P0 Bursa / Edremit dalları (TASARIM_v3_B2 §5; mekanik B2-P2 / B2-P3'te bağlanır)
  bu_sure: [1.5, 1.9, 2.3, 2.8],       // Süper Hız süresi (sn)
  bu_makara: [0, 1, 2, 3],             // hız sonunda art arda takla sayısı
  bu_urkek: [0, 0.15, 0.3, 0.45],      // pike telgrafı erken görünme (sn)
  ed_cap: [14, 17, 20, 24],            // Zihin Dalgası yarıçapı (m)
  ed_sure: [1.0, 1.25, 1.5, 1.8],      // etki süresi çarpanı
  ed_hizli: [10, 8.5, 7, 5.5],         // bekleme (sn); dönüş 0,8 / 0,7 / 0,6 / 0,5 sn (ed_donus)
  ed_donus: [0.8, 0.7, 0.6, 0.5],
  // sabitler
  pencere: 1.1, telgraf: 1.6, piriltiAra: [14, 22], nefesDol: 3.0,
  sersemPencere: 20, sersemSinir: 3, sersemHiz: 6,
  odul: { tam: 12, kenar: 6, tekrar: 3, iz: 40, bolge: 10, konma: 5 },
  ceza: { pirilti: [2.2, 4] },
  bedel: [40, 90, 160],
  // Karga Reisi perde 1 (değirmen, uçuş + çark; P4)
  reis1: {
    tetik: 28, dalisHiz: 34, farkSure: 2.0, kovalamaSure: 45, kargaHiz: 27, gagaR: 1.6, gagaPencere: 10, gagaSinir: 3, gagaKayip: 3,
    telgraf: 0.5, dalisSure: 1.4, geriSure: 1.2, saldiriAra: [1.0, 1.6], carkHiz: 0.55, carkHizDovus: 0.8,
    arena: 90, arenaDisi: 8, takilan: 3, oduKarga: 4, oduPerde: 30, ayrisma: 2.2, vAra: 3.4, yuka: false, yukaMin: 1.6, yukaKomsu: 8,     // S8: yuka steering (oyunda açık; test kipinde &s8=1), sürü üyeleri arası en küçük mesafe 1,6 m
   
    kargaCes: 22, gagaDayan: 12, cember: 3, bitir: 6,     // JAM v3f: 3 karga dağılınca kalan sürü çember kurar (kasırga kararı); 6 dağılınca perde 1 biter
          // S4: her Reis kargası 30 cesaret (kanat kombosu ya da gagayla dağıtılır); karga gagası dayanıklılık -12
  },
  // Karga Reisi perde 2 (Ankara sürüdeyken; P5). Ölüm yok: ıska sersemletir, isabet Reis'i savurur, 3 isabette uzaklaşır.
  reis2: {
    acilis: 60,                 // Ankara varken Reis'in çatı tüneğine bu kadar yaklaşınca perde 2 açılır (m)
    cagirN: 4,                  // Reis'in son çağırdığı karga sayısı (yalnız kasırga ya da çarkla dağılır)
    yukselSure: 2.5, onUzak: 35, ustYuk: 14, minY: 18,          // Reis oyuncunun önünde 35 m'ye, 14 m üste tırmanır
    katla: [0.9, 0.75, 0.6],    // pike telgrafı (sn): her isabetten sonra kısalır
    pikeHiz: 38, ongoru: 0.4, asim: 0.35,                       // m/sn; oyuncunun 0,4 sn sonraki konumuna düz iner; varıştan sonra 0,35 sn sürer
    pencere: [0.2, 0.7], koni: 60,                              // kasırga başladıktan sonra isabet aralığı (sn); oyuncu önündeki koni yarı açısı (derece)
    savrulSure: 1.6, vurduSure: 1.5, sersem: [1.5, 8], itme: 4,
    isabet: 2, kacisSure: 6,     // JAM v3n: 3 → 2 pike (t40: Reis 03:42-04:45 aynı döngü üç kez)
    odul: { isabet: 10, kacis: 80, kenet: 10 },
    ces: 100, kasHasar: 50, kenetHasar: 50, kenetPencere: 0.2, kenetUzak: 14, acikMaks: 10, iskaDayan: 30, acikEk: 1.2,   // savaşta savruldu penceresi +1,2 sn (kasırga taklası bitince kombo için zaman)   // S4: Reis cesareti; kenetlenme isabeti (pike varışının ±0,2 sn içinde GAGA); savruldu açık penceresinde kombo en çok -10/vuruş
    arenaDisi: 8, arena: 150,   // perde 2 sırasında Reis'ten 150 m uzakta 8 sn: Reis çatıya döner (isabet sayısı saklanır)
    carkMuhur: 0.25,            // Reis kaçınca çark yavaşlar (rad/sn)
  },
  // Sis Gölgesi (Sisli Sazlık; P6). Baykuş saldırmaz, yanıltır: ışık izini yutar, sahte iz çizer. Kasırgayla açığa çıkar.
  golge: {
    tunekY: 11, tunekler: [[-235, 262], [-285, 250], [-315, 318], [-250, 335], [-205, 300]],
    merkez: [-270, 300], arena: 165, arenaDisi: 8, bekle: 4,     // Ankara katıldıktan 4 sn sonra uyanır; arenadan 8 sn uzak: uykuya döner
    yutmaSure: 3.0, sisKoyu: 1.25, sisKalici: 0.4,              // dövüşte sazlık sisi yüzde 25 koyulaşır; kaçınca kalıcı incelir
    tunekAra: [9, 7, 5], gecis: 0.6,                            // tünek değiştirme sıklığı (her açığa çıkmadan sonra kısalır)
    otusAra: 3.5, gozUzak: 35, gozAcik: [1.2, 0.9, 0.7], gozKapali: 2.0, yanki: 0.3,
    kasCarpan: 2.2,                                             // kasırga etki yarıçapı x 2,2 (taban 22 m) içinde baykuş açığa çıkar
    sahteUz: 42, sahteUcu: 8, tavan: 9,                         // sahte iz ucu (m); ucuna 8 m ya da sazların üstüne (y > 9) çıkan pusu yer
    pusuTelgraf: 0.7, pusuPencere: 0.4, savurmaSure: 1.0, itme: 25, sersem: [1.0, 6],
    acikGor: 2.5, isabet: 3, kacisSure: 7, pusuCarpan: 1.5,
    odul: { acik: 10, kacis: 100 },
    ces: 100, vurMaks: 15,      // S4: açıkken KANAT/GAGA ile vurulur (vuruş başına en çok -15); 3 açığa çıkma yine yeter
    gorun: { uyku: 0.35, yaniltma: 0.15, acik: 1.0 },
  },
  // Göl Bekçisi (bölüm sonu, İç Göl; P7 aşama 1 ve 2). Ölüm yok: sıçrayış kuşu suya savurur (sersem), boss yenilince uzaklaşır (P8).
  bekci: {
    merkez: [150, 150], arena: 110, disUzak: 260, arenaDisi: 8, // arenaya (110 m) girince uyanır; dövüş bütün gölde sürer, merkezden 260 m ötede ya da karada 8 sn: bekle
    tavan: [10, 24], tavanVy: -5, tavanSert: 2.5,              // fırtına tavanı: aşama 1'de 10 m, aşama 2'de 24 m; üstünde rüzgâr bastırır (vy -5), en çok +2,5 m
    uyanSure: 4.5,
    // aşama 1 · Av: gölge izler, kabarır, balık öngörülen konuma sıçrar
    izSure: [4, 7], izMin: 1.5, izHiz: 26, izHizOfke: 40, izYakin: 6, izKilit: 0.5,
    kabar: 0.9, sicraSure: 1.3, sicraYan: 13, sicraGeri: 3,   // çapraz yay: öngörülen noktanın 13 m yanından kalkar
    sicraY0: -4, vurusR: 3.2, govdeYari: 6, kilPayi: 6, iskaSure: 1.6,
    sicra: 2, carpmaSinir: 3, carpti: [2.2, 10], savrul: 7,
    // aşama 2 · Üç Pırıltı: sırta zamanlı dalış (pencere ad_pencere çarpanıyla, isabet yarıçapı isabetR)
    gezinHiz: [9, 14, 19], noktaAra: [40, 60], parla: 1.6, pencere: [0.9, 0.75, 0.6], irkildi: 1.5, irkYavas: 0.6,
    pirilti: 2, iskaSinir: 3, kacirdi: [2.2, 8], dalgaItme: 15, kacirdiSure: 1.5, kuyrukUz: 20, gecBekle: 0.8,   // pencere biterken 20 m içindeki oyuncuya kuyruk vurur
    odul: { kilpayi: 5, pirilti: 15, sirt: 10 },
    sirtSure: 1.0, sirtR: 6,    // S4: ıskadan sonra 1 sn balık yüzeyde: Pike Darbesi ile sırta dalış aşama ilerlemesine sayılır
    // S5 · aşama 3 Boran (Fable 2.5 tablosu): kuyruk darbesi → dalga duvarı → Ankara kasırgası yarar → 3. dalgada son pırıltı → Adana dalışı → kaçış
    derinSure: 6.0, kuyrukSure: 1.5, dalgaUzak: 58, dalgaHiz: 14, dalgaYuk: 13,   // S5 denge: fırtına kapanışı 6 sn, kuyruk telgrafı 1,5 sn, dalga 58 m'den (yaklaşık 4 sn): telgraf okunur, uçtan uca süre 8 dk'ya yaklaşır   // dalga görsel yüksekliği 13 m: fırtına tavanının (10 + 2,5 m) üstünde, üstünden geçilemez
    dalgaGen: 70, dalgaKal: 1.8, dalgaSon: 120,
    yarmaMin: 4, yarmaCarpan: 1.2, yarmaKoni: 75, yarikGen: 10, yarikSure: 2.5, dalgaN: 2,     // basışta dalga oyuncunun 4 ile 4 + kasırga çapı x 1,2 m önünde
    carpti3: [1.5, 8], itme3: 30, carpma3: 3,
    sonParla: 1.8, sonPencere: 1.0, sonOn: 16, sonR: 1.25, sonTur: 3,                            // son pırıltı: halka 1,8 sn, pencere 1,0 sn (ad_pencere çarpanı), isabet yarıçapı isabetR x 1,25
    kacisSure: 6, kacisYay: 2.4,     // JAM v3i: bitiş öncesi boşluk 8 → 6 sn
    odul3: { yarik: 10, son: 20, kacis: 160 },
    // martı baskısı: dalga arasında fırtınadan kaçan iki martı oyuncunun yolunu keser (yalnız dayanıklılık; ölüm yok)
    marti: { ara: 0.8, telgraf: 1.0, hiz: 24, r: 2.4, kayip: 16, itme: 0.5, n: 2, gecik: 0.45 },
    // S8 sahip eki P (pırıltı kolaylığı; s8 bayrağı oyunda açık): isabet yarıçapı x1,7, pencere x1,4 (0,3 sn erken dalış da sayılır), 26 m içinde yumuşak mıknatıs (halkanın üstüne) + 11 m irtifa tutma, dalış 20 m içinde halkaya yönelir
    s8: false, s8p: { R: 1.7, pen: 1.4, erken: 0.3, mik: 26, mikHiz: 1.6, irtifa: 11, dalisR: 20, dalisHiz: 22 },
  },
  // S2 Savaş çekirdeği (TASARIM_SAVAS_YON.md bölüm 2-3). Ölüm ve kan yok: düşmanda cesaret (sıfırda kaçar), oyuncuda dayanıklılık (sıfırda sersemler).
  savas: {
    kanat: { menzil: 3.5, atilim: 12, atilimSure: 0.2, temas: 0.08, bitis: 0.06, hasar: [8, 8, 16], pencere: 0.45, savur: 3.2, toparlan: 0.85 },   // S4 sahip: atılım 9 → 12 m, savrulma 6 → 3,2 m (rakip uzaklaşıp kadrajdan çıkmasın)
    gaga: { atilim: 7, sure: 0.22, hasar: 14, bekle: 1.2, ileri: 3 },
    takla: { sure: 0.55, dokunulmaz: [0.12, 0.45], mesafe: 5, bekle: 0.9, karsi: 0.15, karsiSure: 0.6, karsiCarpan: 1.5 },
    kilit: { menzil: 25, birak: 35, birakSavas: 60, koni: 140, yaklas: 11, acil: 8, yan: 8, tut: [3, 7], yardim: 1.6, yardimR: 45 },   // S4 sahip: savaş sürerken kilit 60 m'de bırakılır; kilitsizken hedefe yumuşak yön yardımı
    dayan: { taban: 100, dolBekle: 3, dol: 8, sersemDonus: 60 },
    sersem: [2.2, 4],                      // dayanıklılık sıfırda: sersem süresi (sn), cepten düşen ışık
    kayip: { saksagan: 6, karga: 12, marti: 18, pike: 30 },
    // vuruş hissi (bölüm 3.2): hitstop sn, yavaş [sn, çarpan], sarsıntı [m, sn], tüy sayısı
    his: {
      hafif: { hitstop: 0.08, sars: [0.05, 0.12], tuy: 6 },
      agir: { hitstop: 0.11, yavas: [0.3, 0.45], sars: [0.12, 0.2], tuy: 14 },
      bitir: { hitstop: 0.14, yavas: [0.5, 0.4], sars: [0.2, 0.3], tuy: 24 },
      pike: { hitstop: 0.14, yavas: [0.4, 0.4], sars: [0.25, 0.3], tuy: 30 },
      oyuncu: { hitstop: 0.09, sars: [0.15, 0.2], tuy: 10 },
      kenet: { hitstop: 0.14, yavas: [0.5, 0.4], sars: [0.2, 0.3], tuy: 24 },      // S3: kenetlenme düşüşü (bölüm 3.2)
    },
    yavasMin: 0.75, yavasAra: 3, yavasAraS5: 10, tampon: 0.15, tuyMax: 60, yavasRampa: 0.12,
    karga: { cesaret: 30, isik: 6, gosteri: [1.5, 2.5], telgraf: 0.5, dalisHiz: 22, dalisSure: 0.75, vurusR: 1.8, geriSure: 0.8, cember: 7.5, hiz: 13,
      saldiriAra: [1.4, 2.4], egitimAra: [2.2, 3.2], kacHiz: 14, kacUzak: 90 },
    tetik: 30, kasirga: 20, pike: { hasar: 30, r: 4 },
    odul: { alan: 15, kombo: 3, kenet: 5, yari: 7 },
    // S3: 4. vuruş (sv_kombo 3. seviye), kenetlenme, bastırma, oyuncu gösterisi, bitirme kesiti, belgesel kamera
    kanat4: 18,
    kenet: { pencere: 0.25, sure: 1.6, dusus: [6, 10], basis: 5, hasar: 25, kayip: 15, r: 3.4 },
    bastir: { sure: 1.0, adim: 0.25, hasar: 6, r: 4.5, yerde: 1.6 },
    gosteri: { esik: 0.25, tam: 1.0, hasar: 5 },
    kesit: { tam: 2.5, tamS5: 1.6, yavasS5: 0.5, kisa: 0.6, dunya: 0.3, yakin: 25 },
    kamera: { uzak: [9, 14], alt: 1.5, fov: 34, el: [0.04, 0.6], gec: 0.15, sis: 0.4, yakin: 5.2, fovYakin: 30, netlik: 0.55, yakinTel: 8.2, telKay: [0.04, 0.3] },   // S5 Burns QC: telefonda yakın kamera 8,2 m, çift kuş üst-ortada (sağ alt düğmeler ve sol alt çubuk dışında)   // S4: kenetlenme/bastırmada 5,2 m (çift kuş ekranın %25+); savaşta yerel sis -%55
    donus: 600,                            // temizlenen (zincir dışı) alan 10 dk sonra ya da yuvaya konup kalkınca yarı ödülle döner
    // düşman tipleri (bölüm 4). kayip: oyuncunun dayanıklılık kaybı. Ölüm yok: cesaret (atmacada korku) sıfırlanınca kaçar.
    // S4 sahip: sıradan rakip cesareti 2 katı (karşılaşma 15-25 sn), ağır vuruşta sendeleme, vuruştan sonra karşı hamle
    s6: true,     // S6: boss kilidi, yakın belgesel çekim, hüner anları (oyunda açık; ?test=1 iken yalnız &s6=1 ile)
    // S6 kamera: kilitli çatışmada yakın ve alçak (çift kuş ekranın %25-45'i): uzaklık max(yakin, carp*L + ek), eski açılma formülüyle sınırlı (rakip kadrajdan çıkmaz)
    s6kam: { oran: 0.35, yakin: 7.6, carp: 0.45, ek: 1.4, alt: 0.8, k: 6, fovYakin: 34, esik: 12, bossArka: 6.2, bossUst: 1.5, bossYan: 2.0, bossFov: 46, bossK: 6, atmacaArka: 6.2, atmacaFov: 42 },
    s6kilit: { bossR: 90, bossBirak: 110, gecR: 25, yardim: 2.4 },     // S6: boss hedefine kilit: vurulabilir hedef 45 m, yedek hedef (Reis) 90 m; 110 m'de bırakılır; yedek kilitteyken 25 m içinde vurulabilir hedef çıkınca ona geçer
    // S6 hüner anları: kuşun gerçek davranışından kısa sinematik vurgu (sn). Kontrol kilitlenmez, yavaş çekim eklenmez, aynı hüner 20 sn içinde tekrar oynamaz
    huner: { tekrar: 20, ara: 4, atlaMin: 0.25, taklaRoll: 0.35, sure: { kombo3: 0.9, takla: 0.6, gaga: 0.6, kenet: 1.2, ankara: 0.9, adana: 0.8, misiri: 1.0, bursa: 0.8, edremit: 1.0, sebap: 0.9, ankut: 1.1 } },
    kargaYuka: false,     // S9 (B): sıradan karga karşılaşmaları yuka sürüsüyle (oyunda açık; ?test=1 iken yalnız &s9=1 ile)
    s4: true,     // S4 sahip dengesi (oyunda açık; ?test=1 iken yalnız &s4=1 ile, eski tohumlu mekanik testleri sabit kalsın)
    sendele: 0.5, kalkan: { sure: 1.6, carpan: 0.15 }, siyril: 0.45, karsi: { gecikme: 0.55, telgraf: 0.7, sans: 0.6 },
    tip: {
      karga:    { cesaret: 55, isik: 6,  acik: 2.6, hiz: 13, cember: 7.5, telgraf: 0.5, saldiriHiz: 22, saldiriSure: 0.75, vurusR: 1.8, kayip: 12, ara: [1.4, 2.4], gosteri: [1.5, 2.5], kenet: true },
      saksagan: { cesaret: 56, isik: 8,  acik: 2.1, hiz: 16, cember: 6.5, telgraf: 0.4, saldiriHiz: 24, saldiriSure: 0.6,  vurusR: 1.8, kayip: 6,  ara: [1.6, 2.6], gosteri: [1.6, 2.4], calar: 3, kacSure: 2.6 },
      marti:    { cesaret: 100, isik: 12, acik: 3.4, hiz: 12, cember: 9,   telgraf: 0.6, saldiriHiz: 20, saldiriSure: 0.8,  vurusR: 2.4, kayip: 18, ara: [1.8, 2.8], gosteri: [1.8, 2.5], itme: 6, cekSure: 1.0, cekHiz: 0.6, yan: 1.25 },
      guvercin: { cesaret: 80, isik: 10, acik: 2.3, hiz: 14, cember: 6.5, telgraf: 0.5, saldiriHiz: 21, saldiriSure: 0.7,  vurusR: 1.9, kayip: 10, ara: [1.5, 2.4], gosteri: [2.0, 2.5], kenet: true },
      atmaca:   { korku: 3, isik: 20, acik: 3.8, hiz: 17, takip: 3.2, kayipSn: 10, gecis: 2.2, donus: 1.2, donusSure: 1.0, kasirgaR: 1.6 },
    },
  },
};

// Geliştirme dalları (menü sırası). kus: hangi sütunda durduğu.
export const GELISIM = [
  { k: 'ad_hiz', kus: 'adana' }, { k: 'ad_pencere', kus: 'adana' }, { k: 'ad_toparlan', kus: 'adana' },
  { k: 'an_cap', kus: 'ankara' }, { k: 'an_sis', kus: 'ankara' }, { k: 'an_zincir', kus: 'ankara' },
  { k: 'or_kanat', kus: 'ortak' }, { k: 'or_hiz', kus: 'ortak' },
  { k: 'sv_kanat', kus: 'savas' }, { k: 'sv_kombo', kus: 'savas' }, { k: 'sv_dayan', kus: 'savas' },     // S3: dördüncü sütun
  // B2-P0 (TASARIM_v3_B2 §5): Bursa ve Edremit dalları. Kayıt göçü eski kayıtta 0 ile doldurur; B1 menüsü (4 sütun) bunları göstermez (6 sütun B2-P3'te)
  { k: 'bu_sure', kus: 'bursa' }, { k: 'bu_makara', kus: 'bursa' }, { k: 'bu_urkek', kus: 'bursa' },
  { k: 'ed_cap', kus: 'edremit' }, { k: 'ed_sure', kus: 'edremit' }, { k: 'ed_hizli', kus: 'edremit' },
];

// Geçerli seviyeler (gelisim.js yazar). Testler ve kayıt buradan okur.
export const SV = Object.fromEntries(GELISIM.map(g => [g.k, 0]));
export const G = k => SV[k] || 0;
// tablo değeri, ilgili dalın seviyesine göre
export const DG = (tablo, dal) => DENGE[tablo][G(dal)];

// S4: eski (S3) savaş dengesi: yalnız ?test=1 iken &s4=1 yoksa (S2/S3 mekanik testleri tohumlu dizileriyle aynı koşsun)
export function eskiDenge() {
  const S = DENGE.savas; S.s4 = false;
  Object.assign(S.kanat, { atilim: 9, atilimSure: 0.18, savur: 6, toparlan: 0.5 });
  Object.assign(S.kilit, { birakSavas: S.kilit.birak, yardimR: S.kilit.menzil, yardim: 0 });
  for (const [t, c] of [['karga', 30], ['saksagan', 24], ['marti', 55], ['guvercin', 45]]) S.tip[t].cesaret = c;
}
