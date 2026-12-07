// Közös segédek a tesztekhez.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');

const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');

/* Közös (src/core) darabok betöltése: egymás után fűzve, egy függvényben futnak, mint a szkriptben.
   deps: a darabok által használt, de máshol definiált nevek (pl. gmGet, GM_xmlhttpRequest) csonkjai
   names: a visszakért nevek, pl. ['PROVS', 'pth'] */
function loadCore(files, deps, names) {
  const code = files.map(f => src(`core/${f}.js`)).join('\n');
  return new Function(...Object.keys(deps), `'use strict';\n${code}\nreturn { ${names.join(', ')} };`)(...Object.values(deps));
}

// GM_getValue / GM_setValue memóriában
function gmStore(init = {}) {
  const m = new Map(Object.entries(init));
  return { gmGet: (k, d) => m.has(k) ? m.get(k) : d, gmSet: (k, v) => m.set(k, v), map: m };
}

// GM_xmlhttpRequest csonk: a route(url) visszatérési értéke a válasz JSON-ja (null → 404)
function gmXhr(route) {
  const calls = [];
  const fn = o => { calls.push(o.url); setTimeout(() => { const body = route(o.url); if (body == null) o.onload({ status: 404, response: null, responseText: '' });
    else o.onload({ status: 200, response: body, responseText: JSON.stringify(body) }); }, 0); };
  fn.calls = calls;
  return fn;
}

// a Tampermonkey-fejléc mezői: { '@match': [...], '@version': ['4.10.1'], ... }
function meta(code) {
  const block = code.slice(code.indexOf('// ==UserScript=='), code.indexOf('// ==/UserScript=='));
  const out = {};
  for (const m of block.matchAll(/^\/\/ (@\S+)\s+(.*)$/gm)) (out[m[1]] = out[m[1]] || []).push(m[2].trim());
  return out;
}

module.exports = { ROOT, src, loadCore, gmStore, gmXhr, meta };
