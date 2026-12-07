    /* ================= Főoldal adatai ================= */
    function parseHome(doc) {
      const H = { popular: [], premier: [], series: [], watching: [], all: [], cats: [] };
      doc.querySelectorAll('#main h2').forEach(h => {
        const title = h.textContent.replace(/\s+/g, ' ').trim();
        if (/kategóri/i.test(title)) { H.cats = uniqBy([...h.parentElement.querySelectorAll('a[href*="/category/"]')].map(a => [a.textContent.replace(/\s+/g, ' ').trim(), a.getAttribute('href')]), x => x[1]); return; }
        let sec = h.parentElement, hops = 0;
        while (sec && sec.querySelectorAll('.card').length < 2 && hops < 5) { sec = sec.parentElement; hops++; }
        if (!sec) return;
        const items = parseCards(sec);
        if (/legnépszerűbb/i.test(title)) H.popular = items;
        else if (/premier/i.test(title)) H.premier = items;
        else if (/sorozat/i.test(title)) H.series = items.map(i => ({ ...i, series: true }));
        else if (/online nézik|nézik/i.test(title)) H.watching = items;
      });
      H.all = listItems(doc);
      return H;
    }
    let HOME_P = null;
    function homeData() {
      if (HOME_P) return HOME_P;
      if (ROUTE === 'home') { const H = parseHome(document); ss.set('nf-home', H); return (HOME_P = Promise.resolve(H)); }
      const c = ss.get('nf-home', null);
      if (c) return (HOME_P = Promise.resolve(c));
      return (HOME_P = fetchDoc('/').then(d => { const H = parseHome(d); ss.set('nf-home', H); return H; }).catch(() => ({ popular: [], premier: [], series: [], watching: [], all: [], cats: [] })));
    }

    /* ================= Sorok ================= */
    function row({ title, more, items, top, tabs, render }) {
      const sec = el('section', { class: 'nf-row' + (top ? ' nf-top' : ''), 'aria-label': title });
      const h = el('h2', { class: 'nf-row-title' }, [title]);
      if (more) h.append(el('a', { class: 'nf-more', href: more, text: 'Összes ›' }));
      const head = el('div', { class: 'nf-row-head' }, [h]);
      if (tabs) head.append(tabs);
      const track = el('div', { class: 'nf-track' });
      const prev = el('button', { type: 'button', class: 'nf-arrow prev', 'aria-label': 'Előző', html: ICON.left, disabled: '' });
      const next = el('button', { type: 'button', class: 'nf-arrow next', 'aria-label': 'Következő', html: ICON.right });
      const upd = () => { prev.disabled = track.scrollLeft < 8; next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8; };
      prev.addEventListener('click', () => track.scrollBy({ left: -track.clientWidth * 0.9 }));
      next.addEventListener('click', () => track.scrollBy({ left: track.clientWidth * 0.9 }));
      track.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd);
      sec.fill = list => { track.replaceChildren(...list.map(render || ((it, i) => top ? rankCard(it, i) : card(it)))); track.scrollLeft = 0; requestAnimationFrame(upd); };
      sec.track = track;
      sec.append(head, el('div', { class: 'nf-row-wrap' }, [prev, track, next]));
      sec.fill(items || []);
      return sec;
    }
    function rankCard(it, i) {
      return el('div', { class: 'nf-rank-card' }, [el('span', { class: 'nf-rank', 'aria-hidden': 'true', text: String(i + 1) }), card({ ...it, top: i < 10, noKind: true })]);
    }
    // A sor akkor tölt be, amikor a közelébe görgetsz
    function lazyRow(def) {
      const sec = row({ title: def.title, more: def.more, items: [], top: def.top });
      sec.track.replaceChildren(...Array.from({ length: 8 }, () => el('div', { class: 'nf-skel' })));
      const io = new IntersectionObserver(async en => {
        if (!en[0].isIntersecting) return; io.disconnect();
        try {
          const items = await def.load();
          if (!items.length) { sec.remove(); return; }
          sec.fill(def.top ? items.slice(0, 10) : items.slice(0, 30));
        } catch (e) { sec.remove(); }
      }, { rootMargin: '600px 0px' });
      io.observe(sec);
      return sec;
    }
    const PCACHE = new Map();
    function pageItems(url) {
      if (!PCACHE.has(url)) {
        const c = ss.get('nfp:' + url, null);
        PCACHE.set(url, c ? Promise.resolve(c) : fetchDoc(url).then(doc => { const r = { items: listItems(doc), last: lastPage(doc) }; ss.set('nfp:' + url, r); return r; }));
        PCACHE.get(url).catch(() => PCACHE.delete(url));
      }
      return PCACHE.get(url);
    }
    const catURL = (series, id, p = 1) => `/${series ? 'series' : 'category'}/${id}` + (p > 1 ? '?p=' + p : '');
    const genreOrder = () => XMAS ? GENRES : [...GENRES.slice(1), GENRES[0]];

    function buildHome() {
      if (ROUTE !== 'home' || $('#nf-rows')) return false;
      const H = parseHome(document); ss.set('nf-home', H); HOME_P = Promise.resolve(H);
      if (!H.popular.length && !H.all.length) return false;
      const wrap = el('div', { id: 'nf-rows' });
      Watch.personalRows('all').forEach(r => wrap.append(r));
      NF.extras.homeRows(ADAPTER).forEach(r => wrap.append(r));
      wrap.append(Mediaklikk.homeRow(row));
      if (H.popular.length) wrap.append(row({ title: 'Top 10 – most a legnépszerűbb', items: H.popular.slice(0, 10), top: true }));
      if (H.premier.length) wrap.append(row({ title: 'Premier filmek és sorozatok', more: '/?p=1', items: H.premier }));
      if (H.series.length) wrap.append(row({ title: 'Népszerű sorozatok', more: '/sorozatok', items: H.series }));
      if (XMAS) wrap.append(lazyRow({ title: 'Karácsonyi hangulat', more: '/category/56', load: () => pageItems('/category/56').then(r => r.items) }));
      wrap.append(lazyRow({ title: 'Friss feltöltések', more: '/online-filmek', load: () => pageItems('/online-filmek').then(r => r.items.map(i => ({ ...i, badge: 'ÚJ' }))) }));
      if (H.watching.length) wrap.append(row({ title: 'Mások most ezt nézik', items: H.watching }));
      wrap.append(lazyRow({ title: 'Új sorozatrészek', more: '/sorozatok', load: () => pageItems('/sorozatok').then(r => r.items.map(i => ({ ...i, series: true }))) }));
      genreOrder().filter(([id]) => id !== 56).slice(0, 12).forEach(([id, n]) => wrap.append(lazyRow({ title: n, more: catURL(false, id), load: () => pageItems(catURL(false, id)).then(r => r.items) })));
      if (H.all.length) wrap.append(row({ title: 'Teljes filmek magyarul', more: '/?p=1', items: H.all }));
      wrap.append(el('section', { class: 'nf-row', 'aria-label': 'Műfajok' }, [el('div', { class: 'nf-row-head' }, [el('h2', { class: 'nf-row-title', text: 'Műfajok' })]),
        el('div', { class: 'nf-genres' }, genreOrder().map(([id, n]) => el('a', { href: catURL(false, id), text: n })))]));
      $('#main').before(wrap);
      if (CFG.hero && H.popular.length) wrap.before(createHero(H.popular.slice(0, CFG.heroCount).map(i => ({ ...i, row: 'Most népszerű' }))));
      else wrap.style.marginTop = 'calc(var(--nf-head) + 10px)';
      return true;
    }

    /* ================= Hero ================= */
    const TMDB_IMG = (p, size = 'w1280') => p ? `https://image.tmdb.org/t/p/${size}${p}` : '';
    function createHero(items, { badge = i => `TOP ${i + 1}`, inset = false } = {}) {
      const hero = el('section', { id: 'nf-hero', class: inset ? 'nf-hero-inset' : null, 'aria-label': 'Kiemelt' });
      hero.innerHTML = `<div class="nf-hero-bg"></div><div class="nf-hero-bg"></div><div class="nf-hero-poster"></div>
        <div class="nf-hero-content"><div class="nf-hero-kicker"><span class="nf-badge"></span><span class="nf-row-k"></span></div>
        <h1 class="nf-hero-title"></h1><div class="nf-hero-meta"></div><p class="nf-hero-desc"></p>
        <div class="nf-hero-actions"><a class="nf-btn nf-btn-play">${ICON.play}Lejátszás</a><button type="button" class="nf-btn nf-btn-ghost nf-hero-info">${ICON.info}Részletek</button></div></div>
        <div class="nf-hero-dots" role="group" aria-label="Kiemelt elemek"></div>`;
      const bgs = $$('.nf-hero-bg', hero), dots = $('.nf-hero-dots', hero), poster = $('.nf-hero-poster', hero);
      items.forEach((it, i) => dots.append(el('button', { type: 'button', 'aria-label': `${i + 1}. kiemelt: ${it.title}`, onclick: () => { show(i); restart(); } })));
      let cur = -1, layer = 0, timer = null, paused = false, vidT = null, heroVisible = true;
      const muteBtn = Player.muteButton(); muteBtn.hidden = true; hero.append(muteBtn);
      new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; if (!heroVisible && Player.owns(hero)) Player.stop(); }, { threshold: 0.35 }).observe(hero);
      // háttér: TMDB-háttérkép, ha van; különben az álló plakát elmosva + élesen jobb oldalt
      function paint(i, url, blur) {
        const pre = new Image();
        pre.onload = () => {
          if (cur !== i) return;
          const next = bgs[layer ^ 1], prev = bgs[layer];
          next.style.backgroundImage = `url("${pre.src}")`; next.classList.toggle('nf-blur', !!blur);
          next.classList.add('nf-on'); prev.classList.remove('nf-on'); layer ^= 1;
          hero.classList.toggle('nf-blurmode', !!blur);
        };
        pre.src = url;
      }
      function heroTrailer(i, k) {
        if (!k || !Trailer.auto()) return;
        clearTimeout(vidT);
        vidT = setTimeout(() => {
          if (cur !== i || !heroVisible || document.hidden || document.documentElement.classList.contains('nf-modal') || Player.busyElsewhere(hero)) return;
          Player.mount(hero, k, {
            onStart: () => { hero.classList.add('nf-vid-on'); muteBtn.hidden = false; },
            onEnd: () => { hero.classList.remove('nf-vid-on'); muteBtn.hidden = true; show((cur + 1) % items.length); restart(); },
            onStop: () => { hero.classList.remove('nf-vid-on'); muteBtn.hidden = true; },
          });
        }, CFG.trailerDelay);
      }
      function show(i) {
        clearTimeout(vidT); if (Player.owns(hero)) Player.stop();
        cur = i; const it = items[i];
        poster.style.backgroundImage = it.img ? `url("${it.img}")` : '';
        $('.nf-badge', hero).textContent = badge(i); $('.nf-row-k', hero).textContent = it.row || '';
        $('.nf-hero-title', hero).textContent = it.title; $('.nf-btn-play', hero).href = it.href;
        const m = $('.nf-hero-meta', hero); m.replaceChildren();
        [[it.imdb && 'IMDb ' + it.imdb, 'nf-imdb'], [it.year], [it.series ? 'Sorozat' : '']].forEach(([t, c]) => { if (t) m.append(el('span', { class: c, text: t })); });
        $('.nf-hero-desc', hero).textContent = '';
        $$('button', dots).forEach((d, k) => d.setAttribute('aria-current', k === i ? 'true' : 'false'));
        const tm = Trailer.cached(it.imdbId);
        if (tm && tm.bd) paint(i, TMDB_IMG(tm.bd)); else if (it.img) paint(i, it.img, true);
        loadDetails(it.href).then(async d => {
          if (cur !== i || !d) return;
          fill(d);
          if (!d.imdbId) return;
          const meta = await Trailer.meta(d.imdbId);
          if (cur !== i || !meta) return;
          if (meta.bd && !(tm && tm.bd)) paint(i, TMDB_IMG(meta.bd));
          heroTrailer(i, meta.k);
        });
      }
      function fill(d) {
        const r = Watch.resume(d); $('.nf-btn-play', hero).href = r ? r.href : d.play;
        if (r) $('.nf-btn-play', hero).lastChild.textContent = r.e ? 'Folytatás' : 'Folytatás';
        else $('.nf-btn-play', hero).lastChild.textContent = 'Lejátszás';
        const m = $('.nf-hero-meta', hero); m.replaceChildren();
        [[d.imdb && 'IMDb ' + d.imdb, 'nf-imdb'], [d.year], [d.age && d.age + '+', 'nf-age'], [!d.isFilm && d.seasons.length ? d.seasons.length + ' évad' : ''], [d.cats.slice(0, 2).map(c => cap(c.name)).join(' · ')]]
          .forEach(([t, c]) => { if (t) m.append(el('span', { class: c, text: t })); });
        $('.nf-hero-desc', hero).textContent = d.desc || '';
        if (!d.isFilm) $('.nf-hero-title', hero).textContent = d.title;
      }
      function restart() { clearInterval(timer); timer = setInterval(() => { if (!paused && !document.hidden && !hero.classList.contains('nf-vid-on')) show((cur + 1) % items.length); }, CFG.heroInterval); }
      hero.addEventListener('mouseenter', () => paused = true); hero.addEventListener('mouseleave', () => paused = false);
      $('.nf-hero-info', hero).addEventListener('click', () => Modal.open(items[cur].href));
      show(0); restart();
      return hero;
    }

