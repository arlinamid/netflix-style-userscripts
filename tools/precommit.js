#!/usr/bin/env node
/* Commit előtt (.githooks/pre-commit): ha a commitban src/-fájl változott, újraépíti a két telepíthető szkriptet
   a git indexéből (vagyis pontosan abból, ami a commitba kerül), és hozzáadja őket a commithoz.
   Ha a generált szkriptet kézzel szerkesztették (src/-változás nélkül), megállítja a commitot, mert a következő
   összeállítás felülírná. Bekapcsolás: npm install (vagy git config core.hooksPath .githooks). */
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const { build, OUT } = require('./build.js');
const ROOT = path.join(__dirname, '..');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });

const staged = git('diff', '--cached', '--name-only', '--diff-filter=ACMRD').split('\n').filter(Boolean);
const srcChanged = staged.some(f => f.startsWith('src/') || f === 'tools/build.js');
const genStaged = staged.filter(f => Object.values(OUT).includes(f));

if (!srcChanged) {
  if (!genStaged.length) process.exit(0);
  // generált fájl változott, src nélkül: csak akkor engedjük, ha az pont az, amit az src-ből építenénk
  const out = build({ read: f => git('show', ':src/' + f) });
  const bad = genStaged.filter(f => git('show', ':' + f).replace(/\r\n/g, '\n') !== out[Object.keys(OUT).find(k => OUT[k] === f)]);
  if (bad.length) {
    console.error(`\n${bad.join(', ')}: ez generált fájl, a következő összeállítás felülírná a kézi változtatást.\n`
      + 'A forrás az src/ mappában van: ott módosíts, aztán futtasd a node tools/build.js parancsot.\n');
    process.exit(1);
  }
  process.exit(0);
}

let out;
try { out = build({ read: f => git('show', ':src/' + f) }); }
catch (e) { console.error('\nA szkript összeállítása nem sikerült: ' + e.message + '\n'); process.exit(1); }
for (const k of Object.keys(OUT)) {
  const f = path.join(ROOT, OUT[k]);
  if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') !== out[k]) fs.writeFileSync(f, out[k]);
}
git('add', '--', ...Object.values(OUT));
console.log(`pre-commit: ${Object.values(OUT).join(' és ')} újraépítve az src/-ből, és a commithoz adva.`);
