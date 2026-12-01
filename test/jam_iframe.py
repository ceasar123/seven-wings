# JAM itch benzeri iframe denetimi (gerçek kip, test kancası YOK):
# kök/<alt>/index.html'i 1280x720 iframe (allowfullscreen) içinde açar; otomatik oynatma bayrağı olmadan:
#  - konsol/HTTP hatası 0, yükleme ekranı → başlık, Bölüm 2 kilitli, tam ekran düğmesi görünür ve fullscreenEnabled
#  - ilk tıkta AudioContext 'running'
#  - localStorage kayıt iframe içinde yazılır (yk_kayit_v1), yenileyince okunur
#  - pencere boyutu değişince tuval yeni boyuta uyar
# Kullanım: python -I test/jam_iframe.py <kök> <alt yol ör. paket/yk/> <etiket>
import asyncio, json, os, sys, functools, http.server, threading
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import Sunucu
KOK, ALT, ETIKET = sys.argv[1], sys.argv[2], sys.argv[3]
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'kanit', 'jam'); os.makedirs(OUT, exist_ok=True)
ARG = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']     # otomatik oynatma izni YOK
SARMAL = '''<!doctype html><html><body style="margin:0;background:#333"><iframe id="f" src="/%sindex.html" width="1280" height="720" allowfullscreen
 allow="autoplay; fullscreen *; gamepad; cross-origin-isolated" style="border:0;display:block"></iframe></body></html>'''


class S(Sunucu):
    def do_GET(self):
        if self.path.startswith('/itch_sarmal.html'):
            b = (SARMAL % ALT).encode(); self.send_response(200); self.send_header('Content-Type', 'text/html'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b); return
        return super().do_GET()


async def main():
    port = int(os.environ.get('PORT', '8993'))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(S, directory=KOK)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    h, R = [], {}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARG)
        ctx = await b.new_context(viewport={'width': 1320, 'height': 760}, device_scale_factor=1, locale='en-US')
        pg = await ctx.new_page()
        pg.on('console', lambda m: m.type == 'error' and h.append(m.text)); pg.on('pageerror', lambda x: h.append(str(x)))
        pg.on('response', lambda r: r.status >= 400 and h.append(f'HTTP {r.status} {r.url}'))
        await pg.goto(f'http://127.0.0.1:{port}/itch_sarmal.html', wait_until='domcontentloaded', timeout=300000)
        fr = None
        for _ in range(50):
            fr = pg.frame_locator('#f'); f = pg.frames[1] if len(pg.frames) > 1 else None
            if f: break
            await pg.wait_for_timeout(200)
        f = pg.frames[1]
        await f.wait_for_function('window.HAZIR===true', timeout=600000)
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=os.path.join(OUT, f'{ETIKET}_iframe_baslik.png'), timeout=120000)
        R['dil'] = await f.evaluate('document.documentElement.lang')
        R['b2_kilitli'] = await f.evaluate("(() => { const b = document.getElementById('b_b2'); return !!b && b.disabled && b.offsetParent !== null && b.textContent; })()")
        R['tam_ekran_dugme'] = await f.evaluate("(() => { const b = document.getElementById('b_tam'); return !!b && b.offsetParent !== null; })()")
        R['fullscreenEnabled'] = await f.evaluate('document.fullscreenEnabled')
        R['ses_once'] = await f.evaluate("window.AudioContext ? 'var' : 'yok'")
        await f.click('#b_basla')
        await pg.wait_for_timeout(2500)
        R['ses_durum'] = await f.evaluate("OYUN.sesDurum()")
        await pg.wait_for_timeout(4000)
        await pg.screenshot(path=os.path.join(OUT, f'{ETIKET}_iframe_oyun.png'), timeout=120000)
        R['kayit'] = await f.evaluate("(() => { try { return Object.keys(localStorage); } catch (e) { return 'hata ' + e; } })()")
        # tam ekran düğmesi (iframe içinden istek)
        await f.evaluate("document.body.classList.remove('x')")
        # boyut değişimi: iframe'i küçült
        await pg.evaluate("document.getElementById('f').width = 960; document.getElementById('f').height = 540")
        await pg.wait_for_timeout(1500)
        R['boyut'] = await f.evaluate("(() => { const c = document.querySelector('#sahne canvas'); return [innerWidth, innerHeight, c.clientWidth, c.clientHeight]; })()")
        await pg.screenshot(path=os.path.join(OUT, f'{ETIKET}_iframe_kucuk.png'), timeout=120000)
        # yenile: kayıt okunuyor mu
        await pg.reload(wait_until='domcontentloaded', timeout=300000); await pg.wait_for_timeout(1500)
        f = pg.frames[1]; await f.wait_for_function('window.HAZIR===true', timeout=600000)
        R['kayit_sonra'] = await f.evaluate("(() => { try { const k = JSON.parse(localStorage.getItem('yk_kayit_v1')); return !!k && typeof k.bolum === 'object'; } catch (e) { return 'hata ' + e; } })()")
        await b.close()
    R['hata'] = h
    print(json.dumps(R, ensure_ascii=False, indent=1))
    ok = not h and R['b2_kilitli'] and R['tam_ekran_dugme'] and R['fullscreenEnabled'] and 'yk_kayit_v1' in (R['kayit'] or []) and R['kayit_sonra'] is True and R['boyut'][2] == R['boyut'][0] == 960 and R['ses_durum'] == 'running'
    print('SONUÇ', 'geçti' if ok else 'KALDI')

asyncio.run(main())
