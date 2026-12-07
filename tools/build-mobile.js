#!/usr/bin/env node
/* A mobil változat előállítása egy forrásból.
   netflix-style.user.js + mobile/mobile.js → netflix-style.mobile.user.js
   - a fejlécben más a név, a leírás és a frissítési cím,
   - MOBILE = true (pl. az előzetesek nem indulnak maguktól),
   - a /* @mobile-layer *\/ sor helyére kerül a mobil réteg.
   Futtatás: node tools/build-mobile.js          (megírja a fájlt)
             node tools/build-mobile.js --check  (csak ellenőrzi, hogy naprakész-e; ha nem, 1-es kóddal lép ki) */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const SRC = path.join(root, 'netflix-style.user.js'), LAYER = path.join(root, 'mobile', 'mobile.js'), OUT = path.join(root, 'netflix-style.mobile.user.js');
const RAW = 'https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/';

function build() {
  let s = fs.readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n');
  const layer = fs.readFileSync(LAYER, 'utf8').replace(/\r\n/g, '\n').replace(/\n+$/, '');
  const swap = (re, to, what) => { if (!re.test(s)) throw new Error('Nem található: ' + what); s = s.replace(re, to); };
  swap(/^(\/\/ @name\s+).*$/m, '$1Netflix-stílus – filmi.hu és JobbMintATv (mobil)', '@name');
  swap(/^(\/\/ @description\s+)(.*)$/m, (_, a, d) => a + 'Telefonra (Tampermonkey, pl. iOS Safariban): ugyanaz, mint az asztali változat, érintésre igazítva – alsó menüsor, alulról nyíló menük, teljes képernyős adatlap. ' + d, '@description');
  swap(/^(\/\/ @updateURL\s+).*$/m, '$1' + RAW + 'netflix-style.mobile.user.js', '@updateURL');
  swap(/^(\/\/ @downloadURL\s+).*$/m, '$1' + RAW + 'netflix-style.mobile.user.js', '@downloadURL');
  swap(/^(  const MOBILE = )false;/m, '$1true;', 'const MOBILE = false;');
  swap(/^  \/\* @mobile-layer \*\/$/m, () => layer, '/* @mobile-layer */');
  const head = '// GENERÁLT FÁJL – ne szerkeszd. Forrás: netflix-style.user.js + mobile/mobile.js (node tools/build-mobile.js)\n';
  return s.replace('// ==/UserScript==\n', '// ==/UserScript==\n' + head);
}

const out = build();
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') : '';
  if (cur !== out) { console.error('A netflix-style.mobile.user.js elavult: futtasd a node tools/build-mobile.js parancsot.'); process.exit(1); }
  console.log('A mobil változat naprakész.');
} else {
  fs.writeFileSync(OUT, out);
  const v = (out.match(/^\/\/ @version\s+(\S+)/m) || [])[1];
  console.log(`netflix-style.mobile.user.js kész (${v}, ${out.split('\n').length} sor).`);
}
