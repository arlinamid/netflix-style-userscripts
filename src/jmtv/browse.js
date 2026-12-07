    /* ================= Sorozatok / Filmek böngésző ================= */
    // URL: /{sorozatok|filmek|mind}/{rendezés}/{oldal}/{műfaj}/{x}/{y}/{imdbMin}/{évMin}/{évMax}
    function parseBrowseURL(path) {
      const seg = path.replace(/^\/+/, '').split('/');
      const cats = [seg[3], seg[4], seg[5]].filter(Boolean);
      return { type: seg[0], sort: seg[1] || '1', page: seg[2] || '1', cats, kat: cats[0] || '', imdb: seg[6] || '', evmin: seg[7] || '', evmax: seg[8] || '' };
    }
    function browseURL(st) {
      const c = (st.cats || []).slice(0, 3);
      const tail = [c[0] || '', c[1] || '', c[2] || '', st.imdb, st.evmin, st.evmax];
      while (tail.length && !tail[tail.length - 1]) tail.pop();
      return `/${st.type}/${st.sort}/${st.page}/` + (tail.length ? tail.join('/') + '/' : '');
    }
    function parseBrowseItems(doc) {
      return [...doc.querySelectorAll('#listaf .eltesz_lista_bor a.kocka, #listaf a.kocka')].map(a => {
        const img = a.querySelector('img'); const meta = (a.querySelector('.egyebekk') || (a.parentElement && a.parentElement.querySelector('.egyebekk')) || {}).textContent || ''; // a meta a link mellett van
        const m = parseMeta(meta.replace(/imdb:/i, 'imdb: '));
        const src = img ? abs(img.getAttribute('src')) : '';
        return { href: abs(a.getAttribute('href')), title: ((a.querySelector('.cimk') || {}).textContent || (img && img.alt) || '').trim(),
          img: src, fallback: src.replace(/_big\.jpg/, '_mid.jpg'), imdb: m.imdb, year: m.year, badge: /feliratos/i.test(meta) ? 'FELIRATOS' : '' };
      }).filter((v, i, arr) => v.href && arr.findIndex(x => x.href === v.href) === i);
    }
    const nextPageHref = doc => { const a = [...doc.querySelectorAll('#lapozda a[href]')].find(x => /következő/i.test(x.textContent)); return a ? abs(a.getAttribute('href')) : ''; };

    function buildBrowse() {
      const mk = $('#main_kat'); if (!mk || !$('#listaf') || $('#nf-browse')) return;
      const st = parseBrowseURL(location.pathname);
      if (!/^(sorozatok|filmek|mind)$/.test(st.type)) return;
      // Netflix-szerűen alapból sorok; rács, ha szűrsz, rendezel, lapozol vagy a „Szűrők” nézetet kéred (#racs)
      const filtered = !!(st.cats.length || st.imdb || st.evmin || st.evmax || st.sort !== '1' || st.page !== '1');
      const mode = filtered || location.hash === '#racs' ? 'grid' : 'rows';
      document.documentElement.classList.add('nf-browse');
      const typeName = { sorozatok: 'Sorozatok', filmek: 'Filmek', mind: 'Összes cím' }[st.type];
      const genres = $$('#szuroelrejt a.lka').map(a => {
        const lc = parseBrowseURL(new URL(a.href).pathname).cats;
        const added = lc.filter(c => !st.cats.includes(c)), removed = st.cats.filter(c => !lc.includes(c));
        const slug = added[0] || removed[0] || lc[lc.length - 1] || '';
        return { name: a.textContent.trim(), slug, active: st.cats.includes(slug) };
      }).filter(g => g.slug);
      // az aktív kategóriák (az oldal néha nem listázza az aktívat gombként – ilyenkor a slugból írjuk ki)
      const activeGs = st.cats.map(c => genres.find(g => g.slug === c) || { name: c, slug: c, active: true });
      const activeG = activeGs[0] || null;
      const catNames = activeGs.map(g => g.name).join(' + ');
      const toggleCat = slug => { const set = st.cats.includes(slug) ? st.cats.filter(c => c !== slug) : [...st.cats, slug].slice(-3); return browseURL({ ...st, page: '1', cats: set }); };
      const sorts = $$('#szuro a.lmisz').map(a => ({ name: a.textContent.trim(), code: a.getAttribute('href') ? parseBrowseURL(new URL(a.href).pathname).sort : st.sort, active: a.classList.contains('aktiv') }));
      const sortNames = { friss: 'Legfrissebb', 'népszerű': 'Népszerű', 'év': 'Évjárat', 'látogató': 'Látogatók', imdb: 'IMDb', cim: 'Cím (A–Z)' };
      const go = patch => { location.href = browseURL({ ...st, page: '1', ...patch }); };

      const root = el('section', { id: 'nf-browse', 'aria-label': typeName });
      // Fejléc: cím + műfaj lenyíló + típusváltó
      const h1 = el('h1', { text: typeName }); if (activeGs.length) h1.append(el('small', { text: catNames }));
      const menu = el('div', { class: 'nf-dd-menu', hidden: '', role: 'menu' }, [
        el('a', { href: browseURL({ ...st, page: '1', cats: [] }), role: 'menuitem', 'aria-current': activeGs.length ? null : 'true', text: 'Összes műfaj' }),
        ...genres.map(g => el('a', { href: browseURL({ ...st, page: '1', cats: [g.slug] }), role: 'menuitem', 'aria-current': st.cats.length === 1 && st.cats[0] === g.slug ? 'true' : null, text: g.name })),
      ]);
      const ddBtn = el('button', { type: 'button', 'aria-haspopup': 'true', 'aria-expanded': 'false' }, [activeGs.length ? catNames : 'Műfajok']);
      ddBtn.insertAdjacentHTML('beforeend', ICON.down);
      ddBtn.addEventListener('click', e => { e.stopPropagation(); menu.hidden = !menu.hidden; ddBtn.setAttribute('aria-expanded', String(!menu.hidden)); });
      document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) { menu.hidden = true; ddBtn.setAttribute('aria-expanded', 'false'); } });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { menu.hidden = true; ddBtn.focus(); } });
      const seg = el('nav', { class: 'nf-seg', 'aria-label': 'Típus' }, ['sorozatok', 'filmek', 'mind'].map(t =>
        el('a', { href: browseURL({ ...st, type: t, page: '1' }), 'aria-current': t === st.type ? 'page' : null, text: { sorozatok: 'Sorozatok', filmek: 'Filmek', mind: 'Mind' }[t] })));
      const view = el('nav', { class: 'nf-seg nf-view', 'aria-label': 'Nézet' }, [
        el('a', { href: `/${st.type}/1/1/`, 'aria-current': mode === 'rows' ? 'page' : null, html: ICON.rows + '<span>Sorok</span>' }),
        el('a', { href: (filtered ? location.pathname : `/${st.type}/1/1/`) + '#racs', 'aria-current': mode === 'grid' ? 'page' : null, html: ICON.grid + '<span>Szűrők</span>' }),
      ]);
      root.append(el('div', { class: 'nf-b-head' }, [h1, el('div', { class: 'nf-dd' }, [ddBtn, menu]), el('div', { class: 'nf-b-head-r' }, [seg, view])]));
      if (mode === 'rows') {
        buildBrowseRows(root, st, genres);
        mk.before(root);
        document.title = typeName + ' · JobbMintATv';
        return;
      }
      const body = el('div', { class: 'nf-b-body' }); root.append(body);

      // Szűrők: rendezés + IMDb-minimum (+ aktív műfaj törlése)
      const sortBox = el('div', { class: 'nf-b-sort', role: 'group', 'aria-label': 'Rendezés' }, [el('span', { class: 'nf-b-lbl', text: 'Rendezés' }),
        ...sorts.map(x => el('a', { class: 'nf-pill', href: browseURL({ ...st, page: '1', sort: x.code }), 'aria-current': (x.active || x.code === st.sort) ? 'true' : null, text: sortNames[x.name] || x.name }))]);
      // Csúszkák: IMDb-minimum és évjárat-tartomány (az oldal saját szűrői; a határokat az eredeti csúszkákból veszi)
      const yIn = id => $('#' + id); const yMinLim = +(yIn('evmin')?.min || 1930), yMaxLim = +(yIn('evmax')?.max || new Date().getFullYear());
      const sliders = { imdb: parseFloat(st.imdb) || 0, evmin: +st.evmin || yMinLim, evmax: +st.evmax || yMaxLim };
      const apply = () => {
        const def = !sliders.imdb && sliders.evmin === yMinLim && sliders.evmax === yMaxLim;
        go(def ? { imdb: '', evmin: '', evmax: '' } : { imdb: String(sliders.imdb), evmin: String(sliders.evmin), evmax: String(sliders.evmax) });
      };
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
      const filters = el('div', { class: 'nf-b-filters' }, [sortBox]);
      const sliderRow = el('div', { class: 'nf-b-filters nf-b-sliders' }, [
        mkRange('IMDb min.', 0, 10, 0.5, 'imdb', v => v ? v.toFixed(1) + '+' : 'mind'),
        mkRange('Évjárat-tól', yMinLim, yMaxLim, 1, 'evmin', v => String(v)),
        mkRange('Évjárat-ig', yMinLim, yMaxLim, 1, 'evmax', v => String(v)),
      ]);
      if (sliders.imdb || sliders.evmin !== yMinLim || sliders.evmax !== yMaxLim)
        sliderRow.append(el('a', { class: 'nf-pill', href: browseURL({ ...st, page: '1', imdb: '', evmin: '', evmax: '' }), text: 'Csúszkák alaphelyzetbe' }));
      // Kategóriák: mind látszik, mint az eredeti szűrőn
      const genreRow = el('div', { class: 'nf-b-genres', role: 'group', 'aria-label': 'Kategóriák' }, [
        el('span', { class: 'nf-b-lbl', text: 'Kategóriák (max. 3)' }),
        el('a', { href: browseURL({ ...st, page: '1', cats: [] }), 'aria-current': activeGs.length ? null : 'true', text: 'Összes' }),
        ...genres.map(g => el('a', { href: toggleCat(g.slug), 'aria-pressed': g.active ? 'true' : 'false', 'aria-current': g.active ? 'true' : null,
          title: g.active ? 'Kategória eltávolítása' : (st.cats.length >= 3 ? 'Legfeljebb 3 kategória – a legrégebbi kikerül' : 'Kategória hozzáadása'),
          html: (g.active ? ICON.check : '') + '<span></span>' }, [])).map((a, i) => { a.lastChild.textContent = genres[i].name; return a; }),
      ]);
      body.append(filters, sliderRow, genreRow);

      // Rács + végtelen görgetés
      const grid = el('div', { class: 'nf-b-grid' });
      const first = parseBrowseItems(document);
      if (first.length) grid.append(...first.map(card));
      else grid.append(el('p', { class: 'nf-b-empty', text: 'Ezekkel a szűrőkkel nincs találat. Próbálj másik műfajt vagy alacsonyabb IMDb-határt.' }));
      const more = el('div', { class: 'nf-b-more' });
      body.append(grid, more);
      let next = nextPageHref(document), loading = false;
      const seen = new Set(first.map(i => i.href));
      const loadMore = async () => {
        if (loading || !next) return; loading = true; more.replaceChildren(el('div', { class: 'nf-spin', role: 'status', 'aria-label': 'Továbbiak betöltése' }));
        try {
          const doc = await fetchDoc(next);
          const items = parseBrowseItems(doc).filter(i => !seen.has(i.href)); items.forEach(i => seen.add(i.href));
          grid.append(...items.map(card)); next = items.length ? nextPageHref(doc) : '';
        } catch (e) { more.replaceChildren(el('button', { type: 'button', class: 'nf-more-btn', text: 'Újrapróbálás', onclick: () => { loading = false; loadMore(); } })); return; }
        loading = false; more.replaceChildren();
        if (!next) more.append(el('span', { class: 'nf-b-lbl', text: 'Ennyi volt – a lista végére értél.' }));
      };
      if (next) new IntersectionObserver(en => { if (en[0].isIntersecting) loadMore(); }, { rootMargin: '900px 0px' }).observe(more);
      mk.before(root);
      document.title = typeName + (activeGs.length ? ' – ' + catNames : '') + ' · JobbMintATv';
    }

    const cap = t => t ? t.charAt(0).toLocaleUpperCase('hu-HU') + t.slice(1) : t;
    function buildBrowseRows(root, st, genres) {
      const first = parseBrowseItems(document);
      if (CFG.hero && first.length) root.append(createHero(first.slice(0, CFG.heroCount).map(i => ({ ...i, row: 'Legfrissebb' })), { badge: () => 'ÚJ', inset: true }));
      const box = el('div', { class: 'nf-b-rows' });
      Watch.personalRows(st.type === 'sorozatok' ? 'series' : st.type === 'filmek' ? 'film' : 'all').forEach(r => box.append(r));
      if (first.length) box.append(row({ title: 'Legfrissebb', more: `/${st.type}/1/1/#racs`, items: first.slice(0, 30) }));
      const defs = [
        { title: 'Top 10 – most népszerű', sort: '5', top: true },
        { title: 'Legjobbra értékelt', sort: '2' },
        { title: 'A legtöbben nézték', sort: '4' },
        ...genres.map(g => ({ title: cap(g.name), sort: '5', cats: [g.slug] })),
      ];
      defs.forEach(d => box.append(lazyRow(d, st)));
      root.append(box);
    }
    // A sor akkor tölt be, amikor a közelébe görgetsz (nem kér le egyszerre 30 oldalt)
    function lazyRow(def, st) {
      const url = browseURL({ ...st, sort: def.sort, page: '1', cats: def.cats || [], imdb: '', evmin: '', evmax: '' });
      const sec = row({ title: def.title, more: url, items: [], top: def.top });
      sec.track.replaceChildren(...Array.from({ length: 6 }, () => el('div', { class: 'nf-skel' })));
      const io = new IntersectionObserver(async en => {
        if (!en[0].isIntersecting) return; io.disconnect();
        try {
          const items = parseBrowseItems(await fetchDoc(url));
          if (!items.length) { sec.remove(); return; }
          sec.fill(def.top ? items.slice(0, 10) : items.slice(0, 30));
        } catch (e) { sec.remove(); }
      }, { rootMargin: '500px 0px' });
      io.observe(sec);
      return sec;
    }

