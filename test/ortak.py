# v3 test ortak parçaları: yerel sunucu, swiftshader tarayıcı, konsol hatası toplama.
import functools, http.server, os, threading

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OYUN = os.path.join(KOK, 'oyun'); KANIT = os.path.join(KOK, 'kanit'); os.makedirs(KANIT, exist_ok=True)
ARG = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist']


class Sunucu(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()


def sunucu_ac(port):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Sunucu, directory=OYUN))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{port}/index.html'


async def sayfa(b, url, gen, yuk, dokun, hatalar, uyarilar):
    ctx = await b.new_context(viewport={'width': gen, 'height': yuk}, has_touch=dokun, is_mobile=dokun, device_scale_factor=1)
    pg = await ctx.new_page(); e = f'{gen}x{yuk}'
    def konsol(m):
        if m.type == 'error': hatalar.append(f'[{e}] {m.text}')
        elif m.type == 'warning' and 'GPU stall' not in m.text and 'GL Driver' not in m.text: uyarilar.append(f'[{e}] {m.text}')
    pg.on('console', konsol)
    pg.on('pageerror', lambda x: hatalar.append(f'[{e}] pageerror {x}'))
    pg.on('response', lambda r: r.status >= 400 and hatalar.append(f'[{e}] HTTP {r.status} {r.url}'))
    await pg.goto(url)
    await pg.wait_for_function('window.HAZIR===true', timeout=400000)
    return ctx, pg
