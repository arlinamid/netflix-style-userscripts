    /* ================= Böngésző: Sorozatok / Filmek / műfaj / évjárat ================= */
    // Állapot a címsor # részében: #racs/k=28.36/m=and/ev=1990-2026/imdb=6.5/r=imdb
    function browseBase() {
      const series = /^\/(sorozatok|series)/.test(P);
      const cat = +((P.match(/^\/(?:category|series)\/(\d+)/) || [])[1] || 0);
      const year = +((P.match(/^\/videos\/(\d{4})/) || [])[1] || 0);
      return { series, cat, year, fresh: P === '/online-filmek' };
    }
    function parseState() {
      const b = browseBase(); const h = location.hash.replace(/^#/, '');
      const st = { series: b.series, cats: b.cat ? [b.cat] : [], mode: 'and', evmin: b.year || 0, evmax: b.year || 0, imdb: 0, sort: 'friss', grid: false };
      if (/^racs/.test(h)) {
        st.grid = true;
        h.split('/').slice(1).forEach(kv => {
          const [k, v = ''] = kv.split('=');
          if (k === 'k') st.cats = v.split('.').map(Number).filter(Boolean).slice(0, 4);
          else if (k === 'm') st.mode = v === 'or' ? 'or' : 'and';
          else if (k === 'ev') { const [a, z] = v.split('-').map(Number); st.evmin = a || 0; st.evmax = z || 0; }
          else if (k === 'imdb') st.imdb = parseFloat(v) || 0;
          else if (k === 'r') st.sort = /^(friss|imdb|ev|cim)$/.test(v) ? v : 'friss';
        });
      }
      if (b.cat || b.year || (P === '/' && Q.has('p'))) st.grid = true;
      return st;
    }
    function stateHash(st) {
      const parts = ['racs'];
      const b = browseBase();
      const sameCats = b.cat ? (st.cats.length === 1 && st.cats[0] === b.cat) : !st.cats.length;
      if (!sameCats) parts.push('k=' + st.cats.join('.'));
      if (st.cats.length > 1 && st.mode === 'or') parts.push('m=or');
      const sameYear = b.year ? (st.evmin === b.year && st.evmax === b.year) : (!st.evmin && !st.evmax);
      if (!sameYear) parts.push(`ev=${st.evmin || ''}-${st.evmax || ''}`);
      if (st.imdb) parts.push('imdb=' + st.imdb);
      if (st.sort !== 'friss') parts.push('r=' + st.sort);
      return '#' + parts.join('/');
    }

    // Forrás: oldalakat tölt be (30 cím/oldal), szűri és visszaadja a találatokat.
    function makeFeed(st) {
      const yNow = new Date().getFullYear();
      const pass = it => (!st.imdb || (+it.imdb || 0) >= st.imdb) && (!st.evmin || (+it.year || 0) >= st.evmin) && (!st.evmax || ((+it.year || 9999) <= st.evmax));
      let sources; // [{ url(p), p, last, done }]
      if (!st.cats.length) {
        if (st.series) sources = [{ url: p => '/sorozatok' + (p > 1 ? '?p=' + p : '') }];
        else if (st.evmin >= 2015 && (st.evmax || yNow) - st.evmin <= 11) { // évjárat-oldalak (a filmi.hu 2015-től listáz évenként)
          sources = []; for (let y = Math.min(st.evmax || yNow, yNow); y >= st.evmin; y--) sources.push({ url: (yy => p => `/videos/${yy}` + (p > 1 ? '?p=' + p : ''))(y), seq: true });
        } else sources = [{ url: p => '/?p=' + p }];
      } else if (st.cats.length === 1 || st.mode === 'or') sources = st.cats.map(c => ({ url: p => catURL(st.series, c, p) }));
      else sources = [{ url: p => catURL(st.series, st.cats[0], p), and: st.cats.slice(1) }];
      sources.forEach(s => { s.p = 0; s.last = Infinity; s.done = false; });
      const seen = new Set(); let scanned = 0;
      const needAnd = sources.some(s => s.and);
      // ÉS-szűrés: a többi kategóriát a cím adatlapjáról ellenőrzi (gyorsítótárazva)
      const andCheck = async items => {
        const out = []; const req = sources[0].and; let i = 0;
        const worker = async () => { while (i < items.length) { const it = items[i++]; const d = await loadDetails(it.href); if (d && req.every(c => d.cats.some(x => x.id === c))) out.push(it); } };
        await Promise.all(Array.from({ length: 8 }, worker));
        return items.filter(x => out.includes(x));
      };
      return {
        get done() { return sources.every(s => s.done); },
        get scanned() { return scanned; },
        async next() {
          // a következő nem kimerült forrás következő oldala (VAGY: körbeforgó; évjárat: sorban)
          const active = sources.filter(s => !s.done); if (!active.length) return [];
          const s = active[0].seq ? active[0] : active.sort((a, b) => a.p - b.p)[0];
          s.p++;
          if (s.p > s.last) { s.done = true; return []; }
          let r; try { r = await pageItems(s.url(s.p)); } catch (e) { s.done = true; return []; }
          s.last = r.last || 1; scanned++;
          if (!r.items.length || s.p >= s.last) s.done = true;
          let items = r.items.filter(it => !seen.has(it.id)); items.forEach(it => seen.add(it.id));
          if (st.series) items = items.map(it => ({ ...it, series: true }));
          items = items.filter(pass);
          if (needAnd && items.length) items = await andCheck(items);
          return items;
        },
      };
    }

    function buildBrowse() {
      if (ROUTE !== 'browse' || $('#nf-browse')) return;
      const st = parseState(); const b = browseBase();
      const mode = st.grid ? 'grid' : 'rows';
      document.documentElement.classList.add('nf-browse');
      const typeName = st.series ? 'Sorozatok' : 'Filmek';
      const catNames = st.cats.map(genreName).join(st.mode === 'or' ? ' / ' : ' + ');
      const go = patch => { Player.stop(); location.hash = stateHash({ ...st, ...patch }); };

      const root = el('section', { id: 'nf-browse', 'aria-label': typeName });
      const h1 = el('h1', { text: typeName });
      if (catNames) h1.append(el('small', { text: catNames }));
      else if (b.year) h1.append(el('small', { text: b.year }));
      else if (b.fresh && mode === 'rows') h1.append(el('small', { text: 'friss feltöltések' }));
      // műfaj-lenyíló (Netflix: „Műfajok”)
      const menu = el('div', { class: 'nf-dd-menu', hidden: '', role: 'menu' }, [
        el('a', { href: st.series ? '/sorozatok' : '/online-filmek', role: 'menuitem', 'aria-current': st.cats.length ? null : 'true', text: 'Összes műfaj' }),
        ...genreOrder().map(([id, n]) => el('a', { href: catURL(st.series, id), role: 'menuitem', 'aria-current': st.cats.length === 1 && st.cats[0] === id ? 'true' : null, text: n })),
      ]);
      const ddBtn = el('button', { type: 'button', 'aria-haspopup': 'true', 'aria-expanded': 'false' }, [catNames || 'Műfajok']);
      ddBtn.insertAdjacentHTML('beforeend', ICON.down);
      ddBtn.addEventListener('click', e => { e.stopPropagation(); menu.hidden = !menu.hidden; ddBtn.setAttribute('aria-expanded', String(!menu.hidden)); });
      document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) { menu.hidden = true; ddBtn.setAttribute('aria-expanded', 'false'); } });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { menu.hidden = true; ddBtn.focus(); } });
      const seg = el('nav', { class: 'nf-seg', 'aria-label': 'Típus' }, [
        el('a', { href: st.cats.length === 1 ? catURL(true, st.cats[0]) : '/sorozatok', 'aria-current': st.series ? 'page' : null, text: 'Sorozatok' }),
        el('a', { href: st.cats.length === 1 ? catURL(false, st.cats[0]) : '/online-filmek', 'aria-current': st.series ? null : 'page', text: 'Filmek' })]);
      const rowsHref = st.series ? '/sorozatok' : '/online-filmek';
      const view = el('nav', { class: 'nf-seg nf-view', 'aria-label': 'Nézet' }, [
        el('a', { href: rowsHref, 'aria-current': mode === 'rows' ? 'page' : null, html: ICON.rows + '<span>Sorok</span>' }),
        el('a', { href: (mode === 'grid' ? location.pathname + location.search + location.hash : rowsHref + '#racs') || '#racs', 'aria-current': mode === 'grid' ? 'page' : null, html: ICON.grid + '<span>Szűrők</span>' }),
      ]);
      root.append(el('div', { class: 'nf-b-head' }, [h1, el('div', { class: 'nf-dd' }, [ddBtn, menu]), el('div', { class: 'nf-b-head-r' }, [seg, view])]));
      $('#main').prepend(root);
      document.title = typeName + (catNames ? ' – ' + catNames : '') + ' · filmi.hu';
      if (mode === 'rows') { buildBrowseRows(root, st); return; }

      const body = el('div', { class: 'nf-b-body' }); root.append(body);
      // Rendezés
      const sorts = [['friss', 'Legfrissebb'], ['imdb', 'IMDb'], ['ev', 'Évjárat'], ['cim', 'Cím (A–Z)']];
      const sortBox = el('div', { class: 'nf-b-sort', role: 'group', 'aria-label': 'Rendezés' }, [el('span', { class: 'nf-b-lbl', text: 'Rendezés' }),
        ...sorts.map(([k, n]) => el('button', { type: 'button', class: 'nf-pill', 'aria-current': st.sort === k ? 'true' : null, text: n, onclick: () => go({ sort: k }) }))]);
      // Csúszkák: IMDb-minimum és évjárat-tartomány
      const yMinLim = 1950, yMaxLim = new Date().getFullYear();
      const sliders = { imdb: st.imdb, evmin: st.evmin || yMinLim, evmax: st.evmax || yMaxLim };
      const apply = () => go({ imdb: sliders.imdb, evmin: sliders.evmin === yMinLim ? 0 : sliders.evmin, evmax: sliders.evmax === yMaxLim ? 0 : sliders.evmax });
      const mkRange = (label, min, max, step, key, fmt) => {
        const r = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(sliders[key]), 'aria-label': label });
        const o = el('output');
        const paint = () => { const v = +r.value; r.style.setProperty('--v', ((v - min) / (max - min)) * 100 + '%'); o.textContent = fmt(v); };
        r.addEventListener('input', () => {
          let v = +r.value;
          if (key === 'evmin' && v > sliders.evmax) v = sliders.evmax; if (key === 'evmax' && v < sliders.evmin) v = sliders.evmin;
          r.value = v; sliders[key] = v; paint();
        });
        r.addEventListener('change', apply); paint();
        return el('label', { class: 'nf-b-imdb' }, [el('span', { class: 'nf-b-lbl', text: label }), r, o]);
      };
      const sliderRow = el('div', { class: 'nf-b-filters' }, [
        mkRange('IMDb min.', 0, 9.5, 0.5, 'imdb', v => v ? v.toFixed(1) + '+' : 'mind'),
        mkRange('Évjárat-tól', yMinLim, yMaxLim, 1, 'evmin', v => String(v)),
        mkRange('Évjárat-ig', yMinLim, yMaxLim, 1, 'evmax', v => String(v)),
      ]);
      if (st.imdb || st.evmin || st.evmax) sliderRow.append(el('button', { type: 'button', class: 'nf-pill', text: 'Csúszkák alaphelyzetbe', onclick: () => go({ imdb: 0, evmin: 0, evmax: 0 }) }));
      // Kategóriák: több is választható (mindegyik vagy bármelyik egyezzen)
      const toggleCat = id => go({ cats: st.cats.includes(id) ? st.cats.filter(c => c !== id) : [...st.cats, id].slice(-4) });
      const genreRow = el('div', { class: 'nf-b-genres', role: 'group', 'aria-label': 'Kategóriák' }, [
        el('span', { class: 'nf-b-lbl', text: 'Kategóriák' }),
        el('button', { type: 'button', 'aria-pressed': st.cats.length ? 'false' : 'true', text: 'Összes', onclick: () => go({ cats: [] }) }),
        ...genreOrder().map(([id, n]) => { const on = st.cats.includes(id); const bt = el('button', { type: 'button', 'aria-pressed': on ? 'true' : 'false', title: on ? 'Kategória eltávolítása' : 'Kategória hozzáadása', html: on ? ICON.check : '', onclick: () => toggleCat(id) }); bt.append(n); return bt; }),
      ]);
      if (st.cats.length > 1) genreRow.append(el('span', { class: 'nf-seg', style: 'margin-left:8px' }, [
        el('a', { href: '#', 'aria-current': st.mode === 'and' ? 'true' : null, text: 'Mindegyik', onclick: e => { e.preventDefault(); go({ mode: 'and' }); } }),
        el('a', { href: '#', 'aria-current': st.mode === 'or' ? 'true' : null, text: 'Bármelyik', onclick: e => { e.preventDefault(); go({ mode: 'or' }); } })]));
      body.append(el('div', { class: 'nf-b-filters' }, [sortBox]), sliderRow, genreRow);

      // Rács + végtelen görgetés
      const grid = el('div', { class: 'nf-b-grid' });
      const more = el('div', { class: 'nf-b-more' });
      body.append(grid, more);
      const feed = makeFeed(st);
      const all = [];
      const sorter = { imdb: (a, b) => (+b.imdb || 0) - (+a.imdb || 0), ev: (a, b) => (+b.year || 0) - (+a.year || 0), cim: (a, b) => a.title.localeCompare(b.title, 'hu') }[st.sort];
      let loading = false;
      const isAnd = st.cats.length > 1 && st.mode === 'and';
      const loadMore = async () => {
        if (loading || feed.done) return; loading = true;
        const note = el('span', { class: 'nf-b-note' });
        more.replaceChildren(el('div', { class: 'nf-spin', role: 'status', 'aria-label': 'Továbbiak betöltése' }), note);
        // rendezett nézetben nagyobb adagot tölt, hogy a sorrend értelmes legyen; ÉS-szűrésnél kevesebb oldalt (adatlapot is ellenőriz)
        const want = sorter ? CFG.gridBatch * 2 : CFG.gridBatch, maxPages = isAnd ? 4 : (sorter ? 10 : 8);
        let got = 0, pages = 0;
        while (got < want && pages < maxPages && !feed.done) {
          let items = []; try { items = await feed.next(); } catch (e) {}
          pages++; got += items.length;
          if (items.length) {
            all.push(...items);
            if (sorter) { all.sort(sorter); grid.replaceChildren(...all.map(card)); } else grid.append(...items.map(card));
          }
          if (isAnd) note.textContent = `${feed.scanned} oldal átnézve · ${all.length} cím felel meg mindegyik kategóriának…`;
        }
        loading = false; more.replaceChildren();
        if (!all.length && feed.done) grid.replaceChildren(el('p', { class: 'nf-b-empty', text: 'Ezekkel a szűrőkkel nincs találat. Próbálj másik műfajt, tágabb évjáratot vagy alacsonyabb IMDb-határt.' }));
        else if (feed.done) more.append(el('span', { class: 'nf-b-lbl', text: 'Ennyi volt – a lista végére értél.' }));
        else {
          if (sorter) more.append(el('span', { class: 'nf-b-note', text: `Rendezve a betöltött ${all.length} cím között.` }));
          else if (!all.length) more.append(el('span', { class: 'nf-b-note', text: `Eddig ${feed.scanned} oldalt néztem át, még nincs találat.` }));
          more.append(el('button', { type: 'button', class: 'nf-more-btn', text: all.length ? 'Továbbiak betöltése' : 'Keresés tovább', onclick: () => loadMore() }));
          if (!sorter && !isAnd && got) requestAnimationFrame(() => { const r = more.getBoundingClientRect(); if (r.top < innerHeight + 900) loadMore(); });
        }
      };
      if (!sorter && !isAnd) new IntersectionObserver(en => { if (en[0].isIntersecting) loadMore(); }, { rootMargin: '900px 0px' }).observe(more);
      loadMore();
    }

    function buildBrowseRows(root, st) {
      const box = el('div', { class: 'nf-b-rows' });
      const series = st.series;
      const base = series ? '/sorozatok' : '/online-filmek';
      root.append(box);
      pageItems(base).then(async r => {
        const first = r.items.map(i => ({ ...i, series: series || i.series }));
        if (CFG.hero && first.length) box.before(createHero(first.slice(0, CFG.heroCount).map(i => ({ ...i, row: series ? 'Új részek' : 'Friss feltöltés' })), { badge: () => 'ÚJ', inset: true }));
        Watch.personalRows(series ? 'series' : 'film').reverse().forEach(rw => box.prepend(rw));
        if (first.length) box.append(row({ title: series ? 'Legújabb sorozatrészek' : 'Friss feltöltések', more: base + '#racs', items: first }));
        const H = await homeData();
        const top = series ? H.series : H.popular.filter(i => !i.series);
        if (top.length) box.append(row({ title: series ? 'Top 10 sorozat ma' : 'Top 10 film ma', items: top.slice(0, 10), top: true }));
        if (!series && H.premier.length) box.append(row({ title: 'Premierek', items: H.premier.filter(i => !i.series) }));
        box.append(lazyRow({ title: 'Legjobbra értékelt', more: base + '#racs/r=imdb', load: async () => {
          const urls = series ? [1, 2, 3, 4].map(p => '/sorozatok' + (p > 1 ? '?p=' + p : '')) : [1, 2, 3, 4].map(p => '/?p=' + p);
          const lists = await Promise.all(urls.map(u => pageItems(u).then(x => x.items).catch(() => [])));
          return uniqBy(lists.flat(), i => i.id).filter(i => +i.imdb > 0).sort((a, b) => b.imdb - a.imdb).map(i => ({ ...i, series: series || i.series }));
        } }));
        genreOrder().forEach(([id, n]) => box.append(lazyRow({ title: n, more: catURL(series, id), load: () => pageItems(catURL(series, id)).then(x => x.items.map(i => ({ ...i, series: series || i.series }))) })));
      }).catch(() => { box.append(el('p', { class: 'nf-b-empty', style: 'padding:40px var(--nf-pad)', text: 'Nem sikerült betölteni a listát. Frissítsd az oldalt.' })); });
    }

