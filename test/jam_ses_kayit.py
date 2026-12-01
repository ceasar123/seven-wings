# JAM v2 ses kanıtı: oyunun Web Audio çıkışını (Ses.ana) MediaStreamDestination + MediaRecorder ile kaydeder.
# Oyun gerçek kipte değil test kipinde (usta bot oynar), ama ses saati gerçek zamanlıdır: kayıt GERÇEK süre boyunca alınır,
# oyun saati de gerçek zamana yakın ilerletilir (her adımda geçen gerçek süre kadar). Swiftshader yavaş olduğundan oyun saati kayıttan geri kalabilir;
# kaydedilen ses yine oyunun o anki müzik/efekt/ortam karışımıdır.
# Çıktı: webm (opus) → ffmpeg ile mp3; ebur128 + silencedetect özeti.
# Kullanım: python -I test/jam_ses_kayit.py <çıktı.mp3> [saniye=90]
import asyncio, base64, json, os, subprocess, sys, time, functools, http.server, threading
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import ARG, Sunucu, KOK
CIKTI = sys.argv[1]; SN = float(sys.argv[2]) if len(sys.argv) > 2 else 90
BOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 's8_insan.js')
# ana: sınırlayıcı sonrası (oyuncunun duyduğu); muzik / efekt / ortam: veri yolları ayrı (denge tablosu). Ortam veri yolu Muzik.cikis'i izler.
KAYIT_JS = """(() => { const S = window.YK_SES; const ctx = S.ctx; window.__k = {};
  const yol = { ana: S.cikis || S.ana, muzik: S.muzikBus, efekt: S.efektBus, ortam: S.ortamBus };
  for (const [ad, n] of Object.entries(yol)) { if (!n) continue; const dst = ctx.createMediaStreamDestination(); n.connect(dst);
    const r = new MediaRecorder(dst.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 160000 }); const p = [];
    r.ondataavailable = e => { if (e.data.size) p.push(e.data); }; r.start(1000); window.__k[ad] = { r, p }; }
  return ctx.state; })()"""
BITIR_JS = """Promise.all(Object.entries(window.__k).map(([ad, k]) => new Promise(ok => { k.r.onstop = async () => { const b = new Blob(k.p, { type: 'audio/webm' });
  const a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); ok([ad, btoa(s)]); }; k.r.stop(); })))"""


async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8979), functools.partial(Sunucu, directory=os.path.join(KOK, 'oyun'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
    h = []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARG)
        ctx = await b.new_context(viewport={'width': 960, 'height': 540})
        pg = await ctx.new_page(); pg.on('console', lambda m: m.type == 'error' and h.append(m.text)); pg.on('pageerror', lambda x: h.append(str(x)))
        await pg.goto('http://127.0.0.1:8979/index.html?test=1&dil=tr&savas=1&s4=1&s6=1&manzara=1&s8=1&kolay=1&kalite=dusuk')
        await pg.wait_for_function('window.HAZIR===true', timeout=400000)
        await pg.add_script_tag(path=BOT)
        await pg.click('#b_basla')
        await pg.evaluate("import('./js/ses.js').then(m => { window.YK_SES = m.Ses; })")     # aynı modül örneği (oyun koduna dokunmadan)
        await pg.wait_for_function('window.YK_SES && window.YK_SES.ctx', timeout=30000)
        durum = await pg.evaluate(KAYIT_JS); t0 = time.time(); oyunT = 0.0; basili = {}
        while time.time() - t0 < SN:
            g0 = time.time()
            k = await pg.evaluate('BOT.karar()')
            if k['bitti']: break
            for kod, v in k['tus'].items():
                if bool(v) != basili.get(kod, False):
                    basili[kod] = bool(v); await (pg.keyboard.down(kod) if v else pg.keyboard.up(kod))
            for c in k['vur']: await pg.keyboard.press(c)
            # oyun saati: gerçek süreden hızlı gitmesin (ses ile görüntü aynı olay sırasında kalsın); bot adımı kadar ilerlet
            await pg.evaluate(f"OYUN.ilerleInce({k['dt']}, {k['dt']})" if k['dt'] < 0.099 else 'OYUN.ilerle(0.1)'); oyunT += k['dt']
            kalan = k['dt'] - (time.time() - g0)
            if kalan > 0: await asyncio.sleep(kalan)
        sure = time.time() - t0
        parca = await pg.evaluate(BITIR_JS)
        ev = await pg.evaluate('OYUN.olaylar()'); mz = await pg.evaluate('window.Muzik ? Muzik.bilgi() : null')
        await b.close()
    olcum = {}
    for ad, b64 in parca:
        webm = CIKTI.rsplit('.', 1)[0] + f'_{ad}.webm'; open(webm, 'wb').write(base64.b64decode(b64))
        hedef = CIKTI if ad == 'ana' else CIKTI.rsplit('.', 1)[0] + f'_{ad}.wav'
        subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', webm] + (['-c:a', 'libmp3lame', '-b:a', '160k'] if ad == 'ana' else []) + [hedef], check=True); os.remove(webm)
        o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', hedef, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
        s = o[o.rfind('Summary'):]; I = float(s.split('I:')[1].split()[0]); P = float(s.split('Peak:')[1].split()[0])
        sd = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', hedef, '-af', 'silencedetect=n=-45dB:d=1', '-f', 'null', '-'], capture_output=True, text=True).stderr
        sessiz = [l.split('silence_duration:')[1].strip() for l in sd.splitlines() if 'silence_duration' in l]
        olcum[ad] = {'LUFS': I, 'tepe_dBTP': P, 'sessizlik_1sn+': sessiz}
        if ad != 'ana': os.remove(hedef)
    print('OLCUM', json.dumps(olcum, ensure_ascii=False))
    olay = [e for e in ev if e['ad'] in ('katildi', 'degis', 'takla', 'dalis', 'su_gir', 'shift_kafes_acildi', 'batik_isik', 'savas_basla', 'alan_temiz', 'tuy')]
    print(json.dumps({'ctx': durum, 'gercek_sn': round(sure, 1), 'oyun_sn': round(oyunT, 1), 'olay': [(e['ad'], e['t']) for e in olay], 'muzik': mz, 'hata': h[:5]}, ensure_ascii=False))

asyncio.run(main())
