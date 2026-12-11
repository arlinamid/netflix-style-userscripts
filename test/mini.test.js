// A mini-kártya (src/core/mini.js) a két oldal valódi beállításaival (src/filmi/mini.js, src/jmtv/mini.js), szimulált böngészőben.
// A két oldalon ugyanúgy működik; csak a kártya alakjából adódó méret és hely, valamint a kártyaadatok (rész, közvetlen lejátszás) oldalfüggők.
// Az oldal többi része (adatlap, előzetes, lejátszó, folytatás) itt csonk: csak azt nézzük, mit épít és mit hív a mini.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { src } = require('./helpers.js');

const wait = ms => new Promise(r => setTimeout(r, ms));
const ROWS = '<div id="nf-rows"></div><div id="nf-search"></div><div id="nf-modal"></div>';

// betölti a közös vázat és az oldal beállítását; visszaadja a Mini-t és a csonkok hívásnaplóját
function load(site, details, { url = 'https://example.test/', trailer = {}, ext = null } = {}) {
  const dom = new JSDOM(`<!DOCTYPE html><html><body>${ROWS}</body></html>`, { url, pretendToBeVisual: true, runScripts: 'outside-only' });
  const w = dom.window, log = [];
  w.matchMedia = q => ({ matches: true, media: q });
  Object.defineProperty(w, 'innerWidth', { value: 1200 }); Object.defineProperty(w, 'innerHeight', { value: 800 });
  const el = w.eval('Function')('return ' + src('filmi/helpers.js').match(/const el = (\(tag[\s\S]*?\n    \});/)[1].replace(/;$/, ''))();
  const stubs = {
    el, ICON: { play: '<svg></svg>', down: '<svg></svg>' },
    Modal: { open: h => log.push(['modal', h]) },
    Trailer: { auto: () => true, ready: () => true, meta: async id => (log.push(['meta', id]), trailer.meta) },
    Player: { cur: null, stop: () => log.push(['stop']), muteButton: () => w.document.createElement('button'), mount: (host, k) => log.push(['mount', k]) },
    Watch: { resume: () => ({ href: '/folytat', label: 'Folytatás: É1:R3' }) },
    loadDetails: async h => (log.push(['load', new URL(h).pathname]), details),
    NF: { ext },
    isVideoHref: h => /\/video\//.test(h), isDetailHref: h => /\/online\/[^/?#]+\/?$/.test(new URL(h, w.location.origin).pathname),
  };
  const Mini = w.eval('Function')(...Object.keys(stubs), `'use strict';\n${src('core/mini.js')}\n${src('core/trailers.js')}\n${src(`${site}/mini.js`)}\nreturn Mini;`)(...Object.values(stubs));
  return { w, d: w.document, Mini, log };
}

// egy kártya a megadott helyen, rögzített téglalappal
function card(d, { where = '#nf-rows', href, label, title, play, rect = { left: 100, top: 300, width: 200, height: 112 } }) {
  const a = d.createElement('a');
  a.className = 'nf-card'; a.href = href; a.setAttribute('aria-label', label);
  if (play) a.dataset.play = '1';
  a.innerHTML = `<img src="https://img.test/poster.jpg"><div class="nf-ct"><span>${title}</span></div>`;
  a.getBoundingClientRect = () => ({ ...rect, right: rect.left + rect.width, bottom: rect.top + rect.height });
  d.querySelector(where).append(a);
  return a;
}

const FILM = { title: 'Betöltött cím', isFilm: true, seasons: [], year: '2021', imdb: '7.5', age: 16, imdbId: 'tt1', play: '/play/1', cats: [{ name: 'dráma' }, { name: 'krimi' }, { name: 'vígjáték' }, { name: 'sok' }] };
const SERIES = { ...FILM, isFilm: false, seasons: [1, 2], title: 'A sorozat teljes címe' };

test('filmi: méret, hely, meta, folytatás, háttérkép és előzetes', async () => {
  const { d, Mini, log } = load('filmi', FILM, { trailer: { meta: { bd: '/bd.jpg', k: 'yt123' } } });
  Mini.init();
  const c = card(d, { href: 'https://filmi.hu/video/1', label: 'Cím, 2021', title: 'Cím' });
  Mini.show(c);
  const box = d.getElementById('nf-mini');
  assert.equal(box.hidden, false);
  assert.equal(box.style.width, '420px'); // max(200·2,1; 320)
  assert.equal(box.style.left, '12px'); // a kártya közepe köré, de legalább 12 px a széltől
  const img = box.querySelector('.nf-mi-img');
  assert.ok(img.classList.contains('nf-poster-mode'));
  assert.equal(box.querySelector('.nf-mi-t').textContent, 'Cím');
  assert.equal(box.querySelector('.nf-mi-m').textContent, '2021'); // betöltés előtt: a sub
  assert.ok(box.querySelector('.nf-mi-x'), 'Részletek gomb');
  await wait(0);
  assert.equal(box.querySelector('.nf-mi-m').textContent, 'IMDb 7.516+2021HD');
  assert.equal(box.querySelector('.nf-mi-g').textContent, 'Dráma•Krimi•Vígjáték');
  assert.equal(box.querySelector('.nf-solid-w').getAttribute('href'), '/folytat');
  assert.equal(img.style.backgroundImage, 'url("https://image.tmdb.org/t/p/w780/bd.jpg")');
  assert.ok(!img.classList.contains('nf-poster-mode'));
  await wait(250);
  assert.deepEqual(log.filter(l => l[0] === 'mount'), [['mount', 'yt123']]);
  img.dispatchEvent(new d.defaultView.MouseEvent('click', { bubbles: true, cancelable: true }));
  assert.deepEqual(log.filter(l => l[0] === 'modal'), [['modal', 'https://filmi.hu/video/1']]);
});

test('Máshol-kártya (#nfx=…): TMDB-adatok és előzetes, Részletek gomb és képkattintás a Máshol-adatlapra, itteni adatlap-betöltés nélkül', async () => {
  const href = 'https://filmi.hu/#nfx=movie:42';
  const ext = { known: h => h === href, miniMeta: async () => ({ bd: '/x.jpg', k: 'ytX', vote: 7.1, year: '2020', tv: false, seasons: 0, genres: ['dráma', 'zenés'] }) };
  const { d, Mini, log } = load('filmi', FILM, { ext });
  Mini.init();
  const c = card(d, { href, label: 'Cím, Bohém rapszódia alapján', title: 'Cím' });
  Mini.show(c);
  const box = d.getElementById('nf-mini');
  assert.equal(box.hidden, false);
  assert.ok(box.querySelector('.nf-mi-x'), 'van Részletek gomb');
  await wait(0);
  assert.equal(box.querySelector('.nf-mi-m').textContent, 'Bohém rapszódia alapjánTMDB 7.12020');
  assert.equal(box.querySelector('.nf-mi-g').textContent, 'Dráma•Zenés');
  assert.equal(box.querySelector('.nf-solid-w').getAttribute('href'), href);
  assert.equal(box.querySelector('.nf-mi-img').style.backgroundImage, 'url("https://image.tmdb.org/t/p/w780/x.jpg")');
  await wait(250);
  assert.deepEqual(log.filter(l => l[0] === 'mount'), [['mount', 'ytX']]);
  assert.deepEqual(log.filter(l => l[0] === 'load' || l[0] === 'meta'), []);
  box.querySelector('.nf-mi-img').dispatchEvent(new d.defaultView.MouseEvent('click', { bubbles: true, cancelable: true }));
  assert.deepEqual(log.filter(l => l[0] === 'modal'), [['modal', href]]);
});

test('filmi: közvetlen lejátszású kártya – kiemelt felirat, nincs folytatás és adatlap-nyitás a képen', async () => {
  const { d, Mini, log } = load('filmi', SERIES, { trailer: { meta: { k: '' } } });
  Mini.init();
  const c = card(d, { href: 'https://filmi.hu/video/2', label: 'Sorozat, 1. évad 3. rész', title: 'Sorozat', play: true });
  Mini.show(c);
  const box = d.getElementById('nf-mini');
  assert.equal(box.querySelector('.nf-mi-m strong').textContent, '1. évad 3. rész'); // már a betöltés előtt
  await wait(0);
  assert.equal(box.querySelector('.nf-mi-m strong').textContent, '1. évad 3. rész');
  assert.equal(box.querySelector('.nf-mi-t').textContent, 'A sorozat teljes címe');
  assert.match(box.querySelector('.nf-mi-m').textContent, /2 évad/);
  assert.equal(box.querySelector('.nf-solid-w').getAttribute('href'), 'https://filmi.hu/video/2');
  d.addEventListener('click', e => e.preventDefault()); // a jsdom nem tud továbblépni a linkre
  box.querySelector('.nf-mi-img').dispatchEvent(new d.defaultView.MouseEvent('click', { bubbles: true, cancelable: true }));
  assert.deepEqual(log.filter(l => l[0] === 'modal'), []);
});

for (const site of ['filmi', 'jmtv']) test(`${site}: keresés közben csak a találatok fölött nyílik, a megnyitott adatlapon egyáltalán nem`, async () => {
  const { d, Mini, log } = load(site, FILM);
  Mini.init();
  d.documentElement.classList.add('nf-searching');
  Mini.show(card(d, { href: 'https://filmi.hu/video/3', label: 'Sor', title: 'Sor' }));
  assert.equal(d.getElementById('nf-mini').hidden, true);
  Mini.show(card(d, { where: '#nf-search', href: 'https://filmi.hu/video/4', label: 'Találat', title: 'Találat' }));
  assert.equal(d.getElementById('nf-mini').hidden, false);
  Mini.hide();
  const inModal = card(d, { where: '#nf-modal', href: 'https://filmi.hu/video/5', label: 'Ajánlott', title: 'Ajánlott' });
  inModal.dispatchEvent(new d.defaultView.MouseEvent('mouseover', { bubbles: true }));
  await wait(500);
  assert.equal(d.getElementById('nf-mini').hidden, true);
  assert.deepEqual(log.filter(l => l[1] === '/video/5'), []);
});

test('filmi: rámutatásra előtölt, 450 ms múlva nyílik, egérkivitelre nem', async () => {
  const { d, Mini, log } = load('filmi', FILM, { trailer: { meta: {} } });
  Mini.init();
  const c = card(d, { href: 'https://filmi.hu/video/6', label: 'Cím', title: 'Cím' });
  c.dispatchEvent(new d.defaultView.MouseEvent('mouseover', { bubbles: true }));
  await wait(0);
  assert.deepEqual(log.slice(0, 2), [['load', '/video/6'], ['meta', 'tt1']]);
  await wait(500);
  assert.equal(d.getElementById('nf-mini').hidden, false);
  Mini.hide();
  const c2 = card(d, { href: 'https://filmi.hu/video/7', label: 'Másik', title: 'Másik' });
  c2.dispatchEvent(new d.defaultView.MouseEvent('mouseover', { bubbles: true }));
  c2.dispatchEvent(new d.defaultView.MouseEvent('mouseout', { bubbles: true, relatedTarget: d.body }));
  await wait(500);
  assert.equal(d.getElementById('nf-mini').hidden, true);
});

test('JobbMintATv: rész-kártya – É:R felirat, nincs Részletek gomb; háttérkép, előzetes, teljes cím és nagybetűs műfaj, mint a filmin', async () => {
  const { d, Mini, log } = load('jmtv', SERIES, { url: 'https://jobbmintatv.pro/', trailer: { meta: { k: 'yt9', bd: '/sor.jpg' } } });
  Mini.init();
  const c = card(d, { href: 'https://jobbmintatv.pro/online/sorozat/2_evad/5_resz', label: 'Sorozat, valami', title: 'Sorozat' });
  Mini.show(c);
  const box = d.getElementById('nf-mini'), img = box.querySelector('.nf-mi-img');
  assert.equal(box.style.width, '300px'); // fekvő kép: 200·1,5
  assert.equal(box.querySelector('.nf-mi-m').textContent, 'É2:R5');
  assert.ok(!box.querySelector('.nf-mi-x'));
  assert.ok(!img.classList.contains('nf-poster-mode'));
  await wait(0);
  assert.equal(box.querySelector('.nf-mi-m strong').textContent, 'É2:R5');
  assert.equal(box.querySelector('.nf-mi-t').textContent, 'A sorozat teljes címe');
  assert.equal(box.querySelector('.nf-mi-g').textContent, 'Dráma•Krimi•Vígjáték');
  assert.equal(img.style.backgroundImage, 'url("https://image.tmdb.org/t/p/w780/sor.jpg")');
  assert.equal(box.querySelector('.nf-solid-w').getAttribute('href'), 'https://jobbmintatv.pro/online/sorozat/2_evad/5_resz');
  await wait(250);
  assert.deepEqual(log.filter(l => l[0] === 'meta' || l[0] === 'mount'), [['meta', 'tt1'], ['mount', 'yt9']]);
});

test('JobbMintATv: adatlap-kártya – Részletek gomb, folytatás, a képre kattintás az adatlapot nyitja; a teteje 16:9-ből', async () => {
  const { d, Mini, log } = load('jmtv', FILM, { url: 'https://jobbmintatv.pro/' });
  Mini.init();
  const c = card(d, { href: 'https://jobbmintatv.pro/online/film', label: 'Film, 2021', title: 'Film' });
  Mini.show(c);
  const box = d.getElementById('nf-mini');
  assert.equal(box.hidden, false);
  assert.ok(box.querySelector('.nf-mi-x'));
  const H = box.offsetHeight; // jsdomban 0
  assert.equal(box.style.top, Math.max(8, Math.min(800 - H - 8, 300 - (300 * 9 / 16 - 112) / 2 - 6)) + 'px');
  await wait(0);
  assert.equal(box.querySelector('.nf-solid-w').getAttribute('href'), '/folytat');
  box.querySelector('.nf-mi-img').dispatchEvent(new d.defaultView.MouseEvent('click', { bubbles: true, cancelable: true }));
  assert.deepEqual(log.filter(l => l[0] === 'modal'), [['modal', 'https://jobbmintatv.pro/online/film']]);
});

test('a megnyitott adatlap (nf-modal) alatt egyik oldalon sem nyílik', () => {
  for (const site of ['filmi', 'jmtv']) {
    const { d, Mini } = load(site, FILM);
    Mini.init();
    d.documentElement.classList.add('nf-modal');
    Mini.show(card(d, { href: 'https://x.test/online/film', label: 'F', title: 'F' }));
    assert.equal(d.getElementById('nf-mini').hidden, true, site);
  }
});
