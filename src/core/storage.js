  /* ================= Tárolás =================
     Oldalanként külön névtér (előzmények, pozíciók, gyorsítótár, beállítások); a TMDB-kulcs, az előzetesek
     ki/bekapcsolása és a némítás a két oldalon közös, így a kulcsot elég egyszer megadni. */
  const SHARED = new Set(['tmdbKey', 'tmdbAsked', 'nf-trailers', 'nf-muted', 'nf-ab']); // nf-ab: a Reklámszűrő (az AdBlock modul közvetlenül is olvassa)
  const nsKey = k => SHARED.has(k) ? k : SITE + ':' + k;
  const rawGet = typeof GM_getValue === 'function' ? GM_getValue : null;
  const rawSet = typeof GM_setValue === 'function' ? GM_setValue : null;
  const gmGet = rawGet ? (k, d) => rawGet(nsKey(k), d) : undefined;
  const gmSet = rawSet ? (k, v) => rawSet(nsKey(k), v) : undefined;

  // Átköltözés a régi, külön szkriptekből: azok utolsó verziója az oldal saját tárolójába (localStorage) menti
  // az előzményeket és a beállításokat, innen egyszer átvesszük őket.
  (function migrate() {
    if (!rawGet || !rawSet || window.top !== window) return;
    let pack = null; try { pack = JSON.parse(localStorage.getItem('nf-migrate-v1') || 'null'); } catch (e) {}
    if (!pack || !pack.data || gmGet('nf-migrated', false)) return;
    const merge = (a, b) => { const out = { ...(b || {}) }; Object.entries(a || {}).forEach(([k, v]) => { if (!out[k] || (v && v.u > (out[k].u || 0))) out[k] = v; }); return out; };
    ['nf-watch', 'nf-prog'].forEach(k => { if (pack.data[k]) gmSet(k, merge(pack.data[k], gmGet(k, {}))); });
    ['nf-skipad', 'nf-skipintro', 'nf-autonext'].forEach(k => { if (pack.data[k] !== undefined && gmGet(k, undefined) === undefined) gmSet(k, pack.data[k]); });
    gmSet('nf-migrated', true);
    try { localStorage.removeItem('nf-migrate-v1'); } catch (e) {}
  })();
  const markMerged = () => { if (document.documentElement) document.documentElement.dataset.nfMerged = '3'; else setTimeout(markMerged, 20); };
  markMerged();


