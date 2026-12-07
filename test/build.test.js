// Az összeállítás: a két szkript naprakész, érvényes JavaScript, és a mobil változat csak a várt pontokon tér el.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const { build, OUT, CORE, FILMI, JMTV } = require('../tools/build.js');
const { ROOT, meta } = require('./helpers.js');

const out = build();
const onDisk = k => fs.readFileSync(path.join(ROOT, OUT[k]), 'utf8').replace(/\r\n/g, '\n');

test('a gitben lévő szkriptek naprakészek (node tools/build.js)', () => {
  for (const k of Object.keys(OUT)) assert.ok(onDisk(k) === out[k], `${OUT[k]} elavult: futtasd a node tools/build.js parancsot`);
});

test('mindkét szkript érvényes JavaScript', () => {
  for (const k of Object.keys(OUT)) assert.doesNotThrow(() => new vm.Script(out[k], { filename: OUT[k] }));
});

test('minden src-fájl benne van az összeállításban, és minden felsorolt fájl létezik', () => {
  const listed = new Set(['meta.js', 'mobile.js', ...CORE.map(f => `core/${f}.js`), ...FILMI.map(f => `filmi/${f}.js`), ...JMTV.map(f => `jmtv/${f}.js`)]);
  const found = [];
  const walk = d => fs.readdirSync(path.join(ROOT, 'src', d), { withFileTypes: true }).forEach(e => e.isDirectory() ? walk(path.posix.join(d, e.name)) : found.push(path.posix.join(d, e.name)));
  walk('');
  assert.deepEqual(found.filter(f => !listed.has(f)), [], 'kimaradt fájl az src/ mappában');
  assert.deepEqual([...listed].filter(f => !found.includes(f)), [], 'hiányzó fájl');
});

test('a mobil változat: más név és frissítési cím, MOBILE = true, benne a mobil réteg', () => {
  const d = meta(out.desktop), m = meta(out.mobile);
  assert.match(m['@name'][0], /\(mobil\)$/);
  assert.match(m['@updateURL'][0], /netflix-style\.mobile\.user\.js$/);
  assert.match(m['@downloadURL'][0], /netflix-style\.mobile\.user\.js$/);
  assert.match(d['@updateURL'][0], /netflix-style\.user\.js$/);
  assert.equal(m['@version'][0], d['@version'][0]);
  assert.deepEqual(m['@match'], d['@match']);
  assert.deepEqual(m['@grant'], d['@grant']);
  assert.deepEqual(m['@connect'], d['@connect']);
  assert.match(out.desktop, /^  const MOBILE = false;/m);
  assert.match(out.mobile, /^  const MOBILE = true;/m);
  assert.equal(out.desktop.split('/* @mobile-layer */').length, 2, 'az asztaliban pontosan egy jelölő');
  assert.ok(!out.mobile.includes('/* @mobile-layer */'));
  assert.ok(out.mobile.includes('const NfMobile = ') && !out.desktop.includes('const NfMobile = '));
});

test('a fejléc verziója megegyezik a CHANGELOG legfrissebb bejegyzésével', () => {
  const v = meta(out.desktop)['@version'][0];
  const log = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
  const top = (log.match(/^### (\d+\.\d+\.\d+)/m) || [])[1];
  assert.equal(v, top, `a fejlécben ${v}, a CHANGELOG tetején ${top}`);
});

test('a README-ben is a fejléc verziója szerepel', () => {
  const v = meta(out.desktop)['@version'][0];
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const shown = (readme.match(/· verzió (\d+\.\d+\.\d+) ·/) || [])[1];
  assert.equal(shown, v, `a README-ben ${shown}, a fejlécben ${v}`);
});
