# Oyun testçisi aracı: oyunu gerçek Chromium'da (swiftshader, GPU yok) açar, verdiğin adımları uygular, kare alır.
# GPU olmadığı için gerçek zaman ~0,5 fps; bu yüzden oyun saatini OYUN.ilerle ile ilerletiriz (oyunu hızlandırmak gibi, hile değil).
# Girdi gerçek olaydır: klavye tuşu (Playwright keyboard) ya da dokunuş (telefon). Işınlama/hile kancası YOK.
#
# Kullanım:
#   python -I oyna.py --cihaz masa|tel --dil tr|en --cikti <klasör> --adimlar "<adım; adım; ...>"
# Adımlar (noktalı virgülle):
#   basla                      başlık ekranında Başla'ya tıkla / dokun
#   tut <TUŞ[,TUŞ]> <sn>       tuşları basılı tutup oyun saatini <sn> ilerlet (ör. tut KeyW,KeyD 3)   [masa]
#   bas <TUŞ>                  tek basış (KeyQ kuş değiştir, KeyE güç, KeyJ saldır, KeyL kaç, KeyM harita, KeyR rüzgâr izi)
#   dokun <css seçici>         öğeye dokun/tıkla (ör. #guc, #suru, #b_tam, #ayar_dug)
#   cubuk <dx> <dy> <sn>       telefonda sol çubuğu (dx,dy -1..1, dy<0 ileri) basılı tutup <sn> ilerlet   [tel]
#   bekle <sn>                 hiçbir tuşa basmadan oyun saatini ilerlet
#   kare <ad>                  ekran görüntüsü <cikti>/<ad>.png
#   oku                        HUD durumunu yazdır (kuş, sürü, görev satırı, altyazı, pusula uzaklığı)
#   oto <sn>                   (isteğe bağlı) oyunun kendi oto pilotu ile <sn> boyunca sıradaki hedefe uç: uzun yolları kısaltır
# Çıktı: her 'oku' için JSON satırı, en sonda konsol hataları.
import argparse, asyncio, json, os, sys, functools, http.server, threading
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import ARG, Sunucu
KOK = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), os.environ.get('OYUN_DIZIN', 'oyun'))     # JAM v3: kör kol için sürüm klasörü


async def main():
    a = argparse.ArgumentParser(); a.add_argument('--cihaz', default='masa'); a.add_argument('--dil', default='en'); a.add_argument('--cikti', required=True)
    a.add_argument('--adimlar', required=True); a.add_argument('--port', type=int, default=int(os.environ.get('PORT', '9101'))); g = a.parse_args()
    os.makedirs(g.cikti, exist_ok=True); tel = g.cihaz == 'tel'
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', g.port), functools.partial(Sunucu, directory=KOK)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{g.port}/index.html?test=1&savas=1&s4=1&s6=1&s8=1&s9=1&kolay=1&manzara=1&dil={g.dil}' + ('&dokun=1' if tel else '')
    h = []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARG)
        ctx = await b.new_context(viewport={'width': 844 if tel else 1280, 'height': 390 if tel else 720}, has_touch=tel, is_mobile=tel, device_scale_factor=1)
        pg = await ctx.new_page()
        pg.on('console', lambda m: m.type == 'error' and h.append(m.text)); pg.on('pageerror', lambda x: h.append(str(x)))
        await pg.goto(url); await pg.wait_for_function('window.HAZIR===true', timeout=600000)
        cdp = await ctx.new_cdp_session(pg) if tel else None

        async def ilerle(sn):
            n = max(1, int(round(sn / 0.1)))
            for _ in range(n): await pg.evaluate('OYUN.ilerle(0.1)')

        for ad in [x.strip() for x in g.adimlar.split(';') if x.strip()]:
            s = ad.split()
            if s[0] == 'basla':
                if tel: await pg.tap('#b_basla')
                else: await pg.click('#b_basla')
                await ilerle(0.3)
            elif s[0] == 'tut':
                ks = s[1].split(',')
                for k in ks: await pg.keyboard.down(k)
                await ilerle(float(s[2]))
                for k in ks: await pg.keyboard.up(k)
            elif s[0] == 'bas':
                await pg.keyboard.press(s[1]); await ilerle(0.2)
            elif s[0] == 'dokun':
                if tel: await pg.tap(s[1])
                else: await pg.click(s[1])
                await ilerle(0.2)
            elif s[0] == 'cubuk':
                r = await pg.evaluate("(() => { const r = document.querySelector('#cubuk').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()")
                x0, y0 = r; dx, dy, sn = float(s[1]), float(s[2]), float(s[3])
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0, 'id': 1}]})
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 + dx * 50, 'y': y0 + dy * 50, 'id': 1}]})
                await ilerle(sn)
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            elif s[0] == 'bekle':
                await ilerle(float(s[1]))
            elif s[0] == 'kare':
                await pg.evaluate('OYUN.ciz()'); await pg.screenshot(path=os.path.join(g.cikti, s[1] + '.png'), timeout=120000); print('kare', s[1], flush=True)
            elif s[0] == 'oku':
                d = await pg.evaluate('OYUN.durum()'); pu = await pg.evaluate('OYUN.pusula()')
                print(json.dumps({'kus': d['kus'], 'suru': d['suru'], 'bulunan': d['bulunan'], 'bolge': d['bolge'], 'gorev': pu.get('gorev'), 'uzak': pu.get('uzakYazi'),
                                  'altyazi': await pg.evaluate("(() => { const e = document.getElementById('altyazi'); return e.classList.contains('gorunur') ? e.textContent : ''; })()")}, ensure_ascii=False), flush=True)
            elif s[0] == 'oto':
                pu = await pg.evaluate('OYUN.pusula()'); hd = pu.get('hedef')
                if hd: await pg.evaluate(f'OYUN.noktayaUc({hd[0]}, {max(10, hd[1] + 6)}, {hd[2]})')
                await ilerle(float(s[1])); await pg.evaluate('OYUN.pilotDur()')
            else: print('bilinmeyen adım', ad)
        await b.close()
    print('KONSOL_HATALARI', json.dumps(h[:10], ensure_ascii=False))

asyncio.run(main())
