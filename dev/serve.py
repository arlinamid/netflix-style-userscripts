"""Helyi fejlesztői tesztoldal: http://127.0.0.1:8766/

A szkript valódi moduljait (Extras, Playback, Handoff, Médiaklikk, ok.ru, Ext) egy sima weboldalon futtatja,
a GM_xmlhttpRequest kéréseit ez a szerver továbbítja. A TMDB-kulcsot a szerver teszi a kérésekhez,
a böngészőbe nem kerül ki. A kulcs helye (ebben a sorrendben):
  1. TMDB_API_KEY környezeti változó
  2. a repó gyökerében lévő .env fájl TMDB_API_KEY=... sora (a .env nincs a gitben)
v3-as API-kulcs és v4-es olvasási token (Bearer) is jó.

Indítás a repó gyökeréből:  python dev/serve.py
"""
import http.server, json, os, subprocess, sys, urllib.parse, urllib.request

DEV = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(DEV)
PORT = 8766


def load_key():
    k = os.environ.get('TMDB_API_KEY', '').strip()
    if k:
        return k, 'környezeti változó'
    env = os.path.join(ROOT, '.env')
    if os.path.exists(env):
        with open(env, encoding='utf-8') as f:
            for line in f:
                name, _, val = line.strip().partition('=')
                if name.strip() == 'TMDB_API_KEY' and val.strip():
                    return val.strip().strip('"\''), '.env'
    return '', ''


KEY, KEY_SRC = load_key()
ALLOW = ('https://mediaklikk.hu/', 'https://filmi.hu/', 'https://jobbmintatv.pro/', 'https://api.themoviedb.org/3/', 'https://translate.googleapis.com/translate_a/single?')
EXACT = ('https://ok.ru/web-api/v2/video/fetchSearchResult',)


def tmdb_url(url, headers):
    """A böngészőből jövő (álkulcsos) TMDB-kéréshez a valódi kulcs."""
    u = urllib.parse.urlsplit(url)
    q = [(k, v) for k, v in urllib.parse.parse_qsl(u.query, keep_blank_values=True) if k != 'api_key']
    if len(KEY) > 40:
        headers['Authorization'] = 'Bearer ' + KEY
    else:
        q.append(('api_key', KEY))
    return urllib.parse.urlunsplit((u.scheme, u.netloc, u.path, urllib.parse.urlencode(q), ''))


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=DEV, **kw)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, fmt, *args):
        # a kérések sorában ne jelenjen meg a kulcs
        sys.stderr.write('%s\n' % (fmt % args).replace(KEY, '***') if KEY else '%s\n' % (fmt % args))

    def proxy(self, method):
        url = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query).get('url', [''])[0]
        if not (url.startswith(ALLOW) or url in EXACT):
            self.send_error(400, 'nem engedélyezett cím')
            return
        headers = {'User-Agent': 'Mozilla/5.0', 'Content-Type': self.headers.get('Content-Type') or 'text/plain', 'Accept': self.headers.get('Accept') or '*/*'}
        if url.startswith('https://api.themoviedb.org/'):
            if not KEY:
                self.send_error(401, 'nincs TMDB_API_KEY')
                return
            url = tmdb_url(url, headers)
        body = self.rfile.read(int(self.headers.get('Content-Length') or 0)) if method == 'POST' else None
        req = urllib.request.Request(url, data=body, method=method, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=15) as r:
                data, code, fin = r.read(), r.status, r.geturl()
        except urllib.error.HTTPError as e:
            data, code, fin = e.read(), e.code, url
        except Exception as e:
            data, code, fin = str(e).encode(), 502, url
        if KEY:
            fin = fin.replace(KEY, '***')
        self.send_response(code)
        self.send_header('Content-Type', 'application/octet-stream')
        self.send_header('X-Final-Url', fin)
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path.startswith('/proxy'):
            return self.proxy('GET')
        if self.path.startswith('/env'):
            out = json.dumps({'tmdb': bool(KEY)}).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(out)
            return
        return super().do_GET()

    def do_POST(self):
        if self.path.startswith('/proxy'):
            return self.proxy('POST')
        self.send_error(405)


if __name__ == '__main__':
    subprocess.run(['node', os.path.join(DEV, 'build.js')], check=True)
    kind = ('v4 token' if len(KEY) > 40 else 'v3 kulcs') if KEY else ''
    print(f'TMDB: {"betöltve (" + kind + ", " + KEY_SRC + ")" if KEY else "nincs kulcs (TMDB_API_KEY), csak a Wikipédia-ág fut"}')
    print(f'http://127.0.0.1:{PORT}/')
    http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
