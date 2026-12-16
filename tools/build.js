#!/usr/bin/env node
/* A két telepíthető szkript összeállítása az src/ mappából.
     src/meta.js                 a Tampermonkey-fejléc (név, verzió, @match, @grant, @connect)
     src/core/*.js               a közös rész: lejátszó-ügynök, tárolás, beállítások, TMDB, lejátszás, források, indítás
     src/filmi/*.js              a filmi.hu felülete (a runFilmi függvény törzse)
     src/jmtv/*.js               a JobbMintATv felülete (a runJobbMintATv függvény törzse)
     src/mobile.js               a mobil réteg (csak a mobil változatba kerül)
   A darabok nem önálló modulok: egymás után fűzve adják a szkriptet, ugyanabban a hatókörben.
   Ezért a sorrend számít (lásd lent), és egy darab látja a korábbiak változóit.

   Kimenet:  netflix-style.user.js         (asztali)
             netflix-style.mobile.user.js  (mobil: más név és frissítési cím, MOBILE = true, benne a mobil réteg)

   Futtatás: node tools/build.js          megírja a két fájlt
             node tools/build.js --check  csak ellenőrzi, hogy naprakészek-e; ha nem, 1-es kóddal lép ki */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src');
const RAW = 'https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/';
const OUT = { desktop: 'netflix-style.user.js', mobile: 'netflix-style.mobile.user.js' };

// a darabok sorrendje
const CORE = ['boot', 'stream-bridge', 'adblock', 'player-agent', 'storage', 'settings', 'extras', 'playback', 'handoff', 'providers', 'nfui', 'mini', 'trailers', 'media', 'mediaklikk', 'okru', 'ext', 'streaming', 'start'];
const FILMI = ['config', 'style', 'helpers', 'header-search', 'home', 'detail', 'mini', 'trailers', 'resume', 'skips', 'browse', 'video', 'init'];
const JMTV = ['config', 'style', 'helpers', 'header-search', 'home', 'detail', 'mini', 'trailers', 'resume', 'browse', 'layout', 'player', 'init'];

// a forrásfájlok olvasása; a commit előtti ellenőrzés (tools/precommit.js) a git indexéből olvas
let reader = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const read = f => reader(f).replace(/\r\n/g, '\n');
const part = f => { const s = read(f); return s.endsWith('\n') ? s : s + '\n'; };
const all = (dir, names) => names.map(n => part(`${dir}/${n}.js`)).join('');
const banner = title => `  /* ${'='.repeat(102)}\n     ${title}\n     ${'='.repeat(102)} */\n`;
const GEN = src => `// GENERÁLT FÁJL – ne szerkeszd, a forrás az src/ mappában van (${src}).\n`;

function desktop() {
  const meta = part('meta.js');
  if (!/^\/\/ ==\/UserScript==\n$/m.test(meta)) throw new Error('src/meta.js: hiányzik a // ==/UserScript== sor');
  return meta + GEN('node tools/build.js') + '\n(function () {\n  \'use strict\';\n' + all('core', CORE)
    + banner('filmi.hu') + '  function runFilmi(GM_getValue, GM_setValue, NF) {\n' + all('filmi', FILMI) + '  }\n\n'
    + banner('JobbMintATv') + '  function runJobbMintATv(GM_getValue, GM_setValue, NF) {\n' + all('jmtv', JMTV) + '  }\n})();\n';
}

function mobile(s) {
  const layer = read('mobile.js').replace(/\n+$/, '');
  const swap = (re, to, what) => { if (!re.test(s)) throw new Error('A mobil változathoz nem található: ' + what); s = s.replace(re, to); };
  swap(/^(\/\/ @name\s+).*$/m, '$1Netflix-stílus – filmi.hu és JobbMintATv (mobil)', '@name');
  swap(/^(\/\/ @description\s+)(.*)$/m, (_, a, d) => a + 'Telefonra (Tampermonkey, pl. iOS Safariban): ugyanaz, mint az asztali változat, érintésre igazítva – alsó menüsor, alulról nyíló menük, teljes képernyős adatlap. ' + d, '@description');
  swap(/^(\/\/ @updateURL\s+).*$/m, '$1' + RAW + OUT.mobile, '@updateURL');
  swap(/^(\/\/ @downloadURL\s+).*$/m, '$1' + RAW + OUT.mobile, '@downloadURL');
  swap(/^(  const MOBILE = )false;/m, '$1true;', 'const MOBILE = false;');
  swap(/^  \/\* @mobile-layer \*\/$/m, () => layer, '/* @mobile-layer */');
  return s;
}

function build(opts = {}) {
  const prev = reader; if (opts.read) reader = opts.read;
  try { const d = desktop(); return { desktop: d, mobile: mobile(d) }; } finally { reader = prev; }
}

module.exports = { build, OUT, CORE, FILMI, JMTV };

if (require.main === module) {
  const out = build();
  if (process.argv.includes('--check')) {
    const stale = Object.keys(OUT).filter(k => { const f = path.join(ROOT, OUT[k]); return !fs.existsSync(f) || fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') !== out[k]; });
    if (stale.length) { console.error(`Elavult: ${stale.map(k => OUT[k]).join(', ')}. Futtasd: node tools/build.js`); process.exit(1); }
    console.log('A két szkript naprakész.');
  } else {
    for (const k of Object.keys(OUT)) fs.writeFileSync(path.join(ROOT, OUT[k]), out[k]);
    const v = (out.desktop.match(/^\/\/ @version\s+(\S+)/m) || [])[1];
    console.log(`Kész: ${OUT.desktop} és ${OUT.mobile} (${v}, ${out.desktop.split('\n').length} és ${out.mobile.split('\n').length} sor).`);
  }
}
