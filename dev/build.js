// A tesztoldal szkriptje (dev/app.js) a netflix-style.user.js valódi moduljaiból.
// Csak a böngészőhöz kötött részek (Tampermonkey-tároló, GM_xmlhttpRequest, Média) helyett van csonk.
// A GM_xmlhttpRequest a dev/serve.py /proxy címén megy ki; a TMDB-kulcsot a szerver teszi hozzá.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'netflix-style.user.js'), 'utf8').split(/\r?\n/);
const at = re => { const i = src.findIndex(l => re.test(l)); if (i < 0) throw new Error('Nem találom a szkriptben: ' + re); return i; };
const e0 = at(/^  \/\* =+ Szereplők, egyéb adatok/), e1 = at(/^  \/\* =+ Média:/); // Extras, Playback, Handoff
const m0 = at(/^  \/\* =+ Máshol:/), m1 = at(/^  const NF = \{/);           // Médiaklikk, ok.ru, Ext
const stub = `
const SITE = window.NF_SITE || 'jmtv';
const FILMI_RE = /(^|\\.)filmi\\.hu$/, JMTV_RE = /(^|\\.)jobbmintatv\\.pro$/;
const gmGet = (k, d) => { if (k === 'tmdbKey') return window.NF_TMDB ? 'from-env' : ''; try { const v = localStorage.getItem('t:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const gmSet = (k, v) => { if (k !== 'tmdbKey') localStorage.setItem('t:' + k, JSON.stringify(v)); };
window.__req = [];
const GM_xmlhttpRequest = o => {
  window.__req.push(String(o.url).replace(/api_key=[^&]*/, 'api_key=…'));
  fetch('/proxy?url=' + encodeURIComponent(o.url), { method: o.method || 'GET', headers: o.headers, body: o.data })
    .then(async r => { const buf = await r.arrayBuffer(), txt = new TextDecoder().decode(buf); let json = null; if (o.responseType === 'json') { try { json = JSON.parse(txt); } catch (e) {} }
      o.onload({ status: r.status, finalUrl: r.headers.get('X-Final-Url'), response: o.responseType === 'arraybuffer' ? buf : o.responseType === 'json' ? json : txt, responseText: txt }); })
    .catch(e => o.onerror && o.onerror(e));
};
const Media = { walkPost() {}, inTree() { return true; }, controller() {},
  // a szkript Google Fordító-hívása (Media.gtx) ugyanazzal a címmel
  gtx: text => new Promise((res, rej) => GM_xmlhttpRequest({ method: 'GET', url: 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=hu&dt=t&q=' + encodeURIComponent(text),
    onload: r => { try { const j = JSON.parse(r.responseText); if (!Array.isArray(j && j[0])) throw new Error('fordítás'); res(j[0].map(x => (x && x[0]) || '').join('')); } catch (e) { rej(e); } }, onerror: rej })) };
`;
const out = `// GENERÁLT FÁJL (dev/build.js), ne szerkeszd\n(function () {\n${stub}\n${src.slice(e0, e1).join('\n')}\n${src.slice(m0, m1).join('\n')}\nObject.assign(window, { Extras, Playback, Handoff, Mediaklikk, Okru, Ext });\n})();\n`;
fs.writeFileSync(path.join(__dirname, 'app.js'), out);
console.log(`dev/app.js kész (${e1 - e0 + m1 - m0} sor a szkriptből)`);
