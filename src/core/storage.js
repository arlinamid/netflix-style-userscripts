  /* ================= Tárolás =================
     Oldalanként külön névtér (előzmények, pozíciók, gyorsítótár, beállítások); a TMDB-kulcs, az előzetesek
     ki/bekapcsolása és a némítás a két oldalon közös, így a kulcsot elég egyszer megadni. */
  const SHARED = new Set(['tmdbKey', 'tmdbAsked', 'nf-trailers', 'nf-muted', 'nf-ab', STREAM_NF, STREAM_DP, 'nf-st-netflix', 'nf-st-disney']); // nf-ab: a Reklámszűrő (az AdBlock modul közvetlenül is olvassa); nf-stream-*: a Netflix/Disney+ híd (stream-bridge.js)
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

  // Saját lista: ikongomb (könyvjelző) az adatlapon és a „Máshol” lejátszóban, a kezdőlapon egy sor, ha van benne valami
  const Library = (() => {
    const read = () => gmGet ? gmGet('nf-list', {}) : {};
    const event = 'nf-list-change';
    const MARK = fill => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3.5h12a1 1 0 0 1 1 1v16l-7-4.5-7 4.5v-16a1 1 0 0 1 1-1z"/></svg>`;
    function button(item, cls) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = cls;
      const paint = () => {
        const saved = !!read()[item.key], label = saved ? 'Eltávolítás a Saját listámról' : 'Hozzáadás a Saját listámhoz';
        b.innerHTML = MARK(saved); b.title = label;
        b.setAttribute('aria-label', label); b.setAttribute('aria-pressed', String(saved));
      };
      b.onclick = () => {
        const list = read();
        if (list[item.key]) delete list[item.key];
        else list[item.key] = { ...item, u: Date.now() };
        if (gmSet) gmSet('nf-list', list);
        paint(); window.dispatchEvent(new Event(event));
      };
      paint(); return b;
    }
    function detailButton(d) {
      return button({ key: d.slug || d.url, href: d.url, title: d.title, img: d.img, series: !d.isFilm }, 'nf-iconbtn');
    }
    function row(makeRow) {
      const section = makeRow({ title: 'Saját listám', items: [] });
      const refresh = () => {
        const items = Object.values(read()).sort((a, b) => b.u - a.u);
        section.fill(items); section.style.display = items.length ? '' : 'none';
      };
      refresh(); window.addEventListener(event, refresh);
      return section;
    }
    return { button, detailButton, row };
  })();
