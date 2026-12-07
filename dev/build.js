// A tesztoldal szkriptje (dev/app.js) a netflix-style.user.js valódi moduljaiból.
// Csak a Tampermonkeyhoz kötött részek (tároló, GM_xmlhttpRequest) helyett van csonk.
// A GM_xmlhttpRequest a dev/serve.py /proxy címén megy ki; a TMDB-kulcsot a szerver teszi hozzá.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'netflix-style.user.js'), 'utf8').split(/\r?\n/);
const at = re => { const i = src.findIndex(l => re.test(l)); if (i < 0) throw new Error('Nem találom a szkriptben: ' + re); return i; };
const e0 = at(/^  \/\* =+ Szereplők, egyéb adatok/), m1 = at(/^  const NF = \{/); // Extras, Playback, Handoff, online források, Média, Médiaklikk, ok.ru, Ext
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
`;
const out = `// GENERÁLT FÁJL (dev/build.js), ne szerkeszd\n(function () {\n${stub}\n${src.slice(e0, m1).join('\n')}\nObject.assign(window, { Extras, Playback, Handoff, NfUI, Media, Mediaklikk, Okru, Ext, PROVS, tmdbIdOf });\n})();\n`;
fs.writeFileSync(path.join(__dirname, 'app.js'), out);
console.log(`dev/app.js kész (${m1 - e0} sor a szkriptből)`);
// a filmi.hu stíluslapja (dev/site.css) a felület-tesztoldalhoz (dev/ui.html)
const c0 = src.findIndex((l, i) => i > m1 && /^    const CSS = `/.test(l)), c1 = src.findIndex((l, i) => i > c0 && /^  `;/.test(l));
if (c0 > 0 && c1 > c0) {
  const css = new Function('CFG', 'SKIP_AD', 'return `' + src.slice(c0 + 1, c1).join('\n') + '`;')({ accent: '#e50914', hideAds: false }, false);
  fs.writeFileSync(path.join(__dirname, 'site.css'), '/* GENERÁLT FÁJL (dev/build.js), ne szerkeszd */\n' + css);
}
// a mobil réteg (mobile/mobile.js) a telefonos tesztoldalhoz (dev/mobile.html); ?site=jmtv a JobbMintATv-s változat
const layer = fs.readFileSync(path.join(__dirname, '..', 'mobile', 'mobile.js'), 'utf8');
fs.writeFileSync(path.join(__dirname, 'mobile.js'), '// GENERÁLT FÁJL (dev/build.js), ne szerkeszd\n(function () {\nconst SITE = new URLSearchParams(location.search).get(\'site\') || \'filmi\', HAND = null;\n' + layer + '\nwindow.NfMobile = NfMobile;\n})();\n');
