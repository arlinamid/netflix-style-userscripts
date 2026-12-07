// A lejátszó-ügynök (src/core/player-agent.js) a beágyazott lejátszókban: kinek küldi a pozíciót, és milyen gyakran járja be a DOM-ot.
// Az ablak, a keretek és az idő csonk, a DOM jsdom.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { src } = require('./helpers.js');

// betölti az ügynököt egy keretbe ágyazott lejátszóként; anc: a location.ancestorOrigins (szülő → … → felső ablak)
function agent(anc, { video = true } = {}) {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div class="player"></div></body></html>', { url: 'https://ok.ru/videoembed/1', pretendToBeVisual: true });
  const d = dom.window.document, posts = [], scans = [], walks = [];
  let tick = null, onMessage = null, clock = 1e6;
  if (video) {
    const v = d.createElement('video');
    Object.defineProperty(v, 'duration', { value: 5400 });
    Object.defineProperty(v, 'currentTime', { value: 12, writable: true });
    Object.defineProperty(v, 'paused', { value: false });
    Object.defineProperty(v, 'readyState', { value: 4 });
    Object.defineProperty(v, 'textTracks', { value: Object.assign([], { addEventListener() {} }) }); // a jsdomban nincs rendes TextTrackList
    d.querySelector('.player').append(v);
  }
  const qsa = d.querySelectorAll.bind(d), tw = d.createTreeWalker.bind(d);
  d.querySelectorAll = sel => (scans.push(sel), qsa(sel));
  d.createTreeWalker = (...a) => (walks.push(1), tw(...a));
  const top = { postMessage: (m, o) => posts.push([m, o]) };
  const deps = {
    SITE: null, FILMI_RE: /(^|\.)filmi\.hu$/, JMTV_RE: /(^|\.)jobbmintatv\.pro$/,
    window: { top }, location: { ancestorOrigins: anc, hostname: 'ok.ru', host: 'ok.ru', hash: '' }, document: d,
    addEventListener: (type, fn) => { if (type === 'message') onMessage = fn; },
    setInterval: fn => { tick = fn; }, setTimeout: () => {}, requestAnimationFrame: () => {},
    Date: { now: () => clock }, NodeFilter: dom.window.NodeFilter, innerHeight: 800, MutationObserver: dom.window.MutationObserver,
  };
  new Function(...Object.keys(deps), `'use strict';\n${src('core/player-agent.js')}`)(...Object.values(deps));
  return { posts, scans, walks, tick: () => tick && tick(), msg: (origin, data) => onMessage && onMessage({ origin, data }), ran: !!tick, advance: ms => { clock += ms; } };
}

test('a filmi.hu felső ablakának küld, pontosan az ő originjére', () => {
  const a = agent(['https://filmi.hu']);
  a.tick();
  assert.equal(a.posts.length, 1);
  assert.equal(a.posts[0][1], 'https://filmi.hu');
  assert.deepEqual({ kind: a.posts[0][0].kind, t: a.posts[0][0].t, dur: a.posts[0][0].dur }, { kind: 'pos', t: 12, dur: 5400 });
});

test('beágyazott keretláncban is a felső ablak (JobbMintATv) originjére küld', () => {
  const a = agent(['https://videopark.example', 'https://www.jobbmintatv.pro']);
  a.tick();
  assert.deepEqual(a.posts.map(p => p[1]), ['https://www.jobbmintatv.pro']);
});

test("soha nem küld '*' címzéssel: ha csak egy közbülső keret a két oldal egyike, nem küld semmit", () => {
  const a = agent(['https://filmi.hu', 'https://idegen.example']);
  assert.ok(a.ran, 'a parancsok fogadása és a reklámszűrés miatt az ügynök fut');
  a.tick(); a.advance(5000); a.tick();
  assert.deepEqual(a.posts, []);
});

test('a hasonló nevű idegen oldal nem számít a filmi.hu-nak (filmi.hu.valami.com)', () => {
  const a = agent(['https://filmi.hu.valami.com']);
  assert.equal(a.ran, false);
  a.tick();
  assert.deepEqual(a.posts, []);
});

test('parancsot csak a két oldalról fogad', () => {
  const a = agent(['https://filmi.hu']);
  a.msg('https://filmi.hu.valami.com', { nfCmd: 1, cmd: 'seek', t: 600, exact: true });
  a.tick();
  assert.ok(!a.posts.some(p => p[0].kind === 'seeked'));
  a.msg('https://filmi.hu', { nfCmd: 1, cmd: 'seek', t: 600, exact: true });
  a.tick();
  assert.ok(a.posts.some(p => p[0].kind === 'seeked' && p[0].t === 600));
});

test('a fő videót megjegyzi: 3 másodpercig nem keres újra, és a shadow rootokba csak akkor néz, ha a sima DOM-ban nincs videó', () => {
  const a = agent(['https://filmi.hu']);
  for (let i = 0; i < 3; i++) { a.tick(); a.advance(900); }
  assert.deepEqual(a.scans.filter(s => s === 'video' || s === '*'), ['video'], 'egy keresés, mélyebb bejárás nélkül');
  a.advance(1000); a.tick();
  assert.deepEqual(a.scans.filter(s => s === 'video' || s === '*'), ['video', 'video'], '3 mp után újra');
});

test('videó nélkül másodpercenként legfeljebb egyszer jár be mindent (a shadow rootokat is)', () => {
  const a = agent(['https://filmi.hu'], { video: false });
  a.tick(); a.tick(); a.tick();
  assert.deepEqual(a.scans.filter(s => s === 'video' || s === '*'), ['video', '*']);
  a.advance(1000); a.tick();
  assert.deepEqual(a.scans.filter(s => s === 'video' || s === '*'), ['video', '*', 'video', '*']);
});

test('saját felirat mellett az oldal szövegét feliratsoronként legfeljebb kétszer nézi át', () => {
  const a = agent(['https://filmi.hu']);
  a.msg('https://filmi.hu', { nfCmd: 1, cmd: 'subs', cues: [[0, 30, 'Ez egy hosszú feliratsor']], off: 0, label: 'magyar' });
  const before = a.walks.length; // a parancs maga egyszer átnézi
  for (let i = 0; i < 5; i++) { a.advance(1000); a.tick(); }
  assert.equal(a.walks.length - before, 1, 'ugyanannál a feliratsornál még egyszer, aztán nem');
});
