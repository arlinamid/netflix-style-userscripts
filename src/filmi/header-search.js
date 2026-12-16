    /* ================= Fejléc + Netflix-kereső ================= */
    function buildHeader() {
      if ($('#nf-head')) return;
      const logoImg = $('#header .nav-brand img');
      const logo = el('a', { class: 'nf-logo', href: '/', 'aria-label': 'filmi.hu – kezdőlap' }, [logoImg ? el('img', { src: logoImg.getAttribute('src'), alt: 'filmi.hu' }) : el('b', { text: 'FILMI' })]);
      const p = P, cid = +((p.match(/^\/(?:category|series)\/(\d+)/) || [])[1] || 0);
      const links = [['Kezdőlap', '/', p === '/' && ROUTE === 'home'],
        ['Sorozatok', '/sorozatok', /^\/(sorozatok|series)/.test(p)],
        ['Filmek', '/online-filmek', /^\/(online-filmek|videos)/.test(p) || (/^\/category/.test(p) && cid !== 39 && cid !== 56) || (p === '/' && Q.has('p'))],
        ['Rajzfilmek', '/category/39', cid === 39]];
      if (XMAS) links.push(['Karácsonyi', '/category/56', cid === 56]);
      const nav = el('nav', { class: 'nf-nav', 'aria-label': 'Fő menü' }, links.map(([t, u, cur]) => el('a', { href: u, 'aria-current': cur ? 'page' : null, text: t })));
      const form = el('form', { id: 'nf-search-form', role: 'search', onsubmit: e => e.preventDefault() });
      form.innerHTML = ICON.search + '<input id="nf-q" type="search" autocomplete="off" spellcheck="false" placeholder="' + (NF.extras.hasKey() ? 'Filmek, sorozatok, szereplők' : 'Filmek, sorozatok') + '" aria-label="Keresés címre, szereplőre vagy rendezőre"><button type="button" class="nf-clear" aria-label="Keresés törlése">' + ICON.close + '</button>';
      const accA = $$('#header a[href*="signin"], #header a[href*="profil"], #header a[href*="logout"]')[0];
      const acc = el('a', { class: 'nf-acc', href: accA ? accA.getAttribute('href') : '/signin/', 'aria-label': 'Fiók', title: 'Fiók', html: ICON.user });
      const head = el('header', { id: 'nf-head' }, [logo, nav, form, NF.gear(), acc]);
      document.body.prepend(head);
      const f = () => head.classList.toggle('nf-solid', scrollY > 30);
      addEventListener('scroll', f, { passive: true }); f();
      Search.init(form);
    }

    const Search = {
      q: '', ctrl: null, timer: null, cache: new Map(), pushed: false, page: 1, pages: 1,
      init(form) {
        this.form = form; this.input = $('#nf-q', form);
        this.panel = el('section', { id: 'nf-search', hidden: '', 'aria-label': 'Keresési találatok' });
        this.panel.innerHTML = '<p class="nf-s-label"></p><div class="nf-chips" role="list"></div><p class="nf-s-status" aria-live="polite"></p><div class="nf-grid"></div>';
        document.body.append(this.panel);
        this.input.addEventListener('input', () => this.onInput());
        this.input.addEventListener('focus', () => { if (!this.input.value.trim()) this.open(); });
        this.input.addEventListener('blur', () => setTimeout(() => {
          if (!this.input.value.trim() && !this.panel.contains(document.activeElement)) this.close(false);
        }, 150));
        this.input.addEventListener('keydown', e => {
          if (e.key === 'Enter') { const c = $('.nf-grid .nf-card', this.panel); if (c) { this.remember(); c.click(); } }
          else if (e.key === 'ArrowDown') { const c = $('.nf-grid .nf-card', this.panel); if (c) { e.preventDefault(); c.focus(); } }
          else if (e.key === 'Escape') { this.close(true); }
        });
        $('.nf-clear', form).addEventListener('click', () => { this.input.value = ''; this.onInput(); this.input.focus(); });
        this.panel.addEventListener('click', e => { if (e.target.closest('.nf-card')) this.remember(); });
        this.panel.addEventListener('keydown', e => this.gridKeys(e));
        addEventListener('keydown', e => {
          const t = e.target;
          if (e.key === '/' && !(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) { e.preventDefault(); this.input.focus(); }
          else if (e.key === 'Escape' && !this.panel.hidden && t !== this.input && !document.documentElement.classList.contains('nf-modal')) this.close(true);
        });
        addEventListener('popstate', () => { if (!this.panel.hidden && !/^#q=/.test(location.hash) && ROUTE !== 'search') this.close(false); });
        const m = location.hash.match(/^#q=(.+)$/);
        if (ROUTE === 'search') { this.input.value = Q.get('search') || ''; this.onInput(true); }
        else if (m) { this.input.value = decodeURIComponent(m[1]); this.onInput(); }
      },
      open() {
        if (!this.panel.hidden) return;
        this.panel.hidden = false; document.documentElement.classList.add('nf-searching');
        if (!this.input.value.trim()) this.renderIdle();
      },
      close(clearInput) {
        if (ROUTE === 'search') { location.href = '/'; return; }
        this.panel.hidden = true; document.documentElement.classList.remove('nf-searching');
        if (this.ctrl) this.ctrl.abort();
        if (clearInput) { this.input.value = ''; this.form.classList.remove('nf-has'); this.input.blur(); }
        if (/^#q=/.test(location.hash)) {
          if (this.pushed) { this.pushed = false; history.back(); }
          else history.replaceState(history.state, '', location.pathname + location.search);
        }
      },
      setHash(q) {
        if (ROUTE === 'search') { history.replaceState(history.state, '', '/?search=' + encodeURIComponent(q)); return; }
        const url = location.pathname + location.search + (q ? '#q=' + encodeURIComponent(q) : '');
        if (q && !this.pushed && !/^#q=/.test(location.hash)) { history.pushState({ nfSearch: 1 }, '', url); this.pushed = true; }
        else history.replaceState(history.state, '', url);
      },
      onInput(now) {
        const q = this.input.value.trim();
        this.form.classList.toggle('nf-has', !!this.input.value);
        clearTimeout(this.timer);
        if (!q) { this.q = ''; if (document.activeElement === this.input || ROUTE === 'search') { this.open(); this.renderIdle(); if (ROUTE !== 'search') this.setHash(''); } else this.close(false); return; }
        this.open(); this.setHash(q);
        if (q.length < 2) { this.renderIdle('Írj legalább 2 karaktert…'); return; }
        this.timer = setTimeout(() => this.run(q), now ? 0 : 280);
      },
      async run(q) {
        if (this.ctrl) this.ctrl.abort();
        const ctrl = this.ctrl = new AbortController();
        this.q = q;
        const grid = $('.nf-grid', this.panel);
        if (!this.cache.has(q)) {
          $('.nf-s-status', this.panel).textContent = 'Keresés…';
          grid.replaceChildren(...Array.from({ length: 14 }, () => el('div', { class: 'nf-skel' })));
        }
        try {
          let data = this.cache.get(q);
          if (!data) {
            const doc = await fetchDoc('/?search=' + encodeURIComponent(q), ctrl.signal);
            const total = +(((doc.querySelector('h1') || {}).textContent || '').match(/(\d[\d\s.]*)\s*találat/) || [0, '0'])[1].replace(/\D/g, '');
            data = { items: listItems(doc), total, pages: lastPage(doc) };
            this.cache.set(q, data);
          }
          if (ctrl.signal.aborted || q !== this.q) return;
          this.render(q, data);
        } catch (e) {
          if (e.name !== 'AbortError') $('.nf-s-status', this.panel).textContent = 'Hiba történt a keresés közben. Próbáld újra.';
        }
      },
      chips(label, list) {
        $('.nf-s-label', this.panel).textContent = label;
        $('.nf-chips', this.panel).replaceChildren(...list);
        $('.nf-s-label', this.panel).hidden = $('.nf-chips', this.panel).hidden = !list.length;
      },
      chipQuery(text, icon) {
        const b = el('button', { type: 'button', class: 'nf-chip', role: 'listitem', onclick: () => { this.input.value = text; this.onInput(true); this.input.focus(); } });
        b.innerHTML = icon || ''; b.append(text);
        return b;
      },
      genreChips(filter) {
        return GENRES.filter(([, n]) => !filter || n.toLowerCase().includes(filter)).slice(0, filter ? 6 : 14)
          .map(([id, n]) => el('a', { class: 'nf-chip', role: 'listitem', href: '/category/' + id, text: n }));
      },
      async renderIdle(msg) {
        $('.nf-pp', this.panel)?.remove(); $('.nfx-sec', this.panel)?.remove(); $('.nf-mk-search', this.panel)?.remove(); $('.nfs-sec', this.panel)?.remove();
        const recent = store.get('nf-recent', []);
        this.chips(recent.length ? 'Legutóbbi keresések és műfajok' : 'Böngéssz műfaj szerint', [...recent.map(t => this.chipQuery(t, ICON.clock)), ...this.genreChips()]);
        $('.nf-s-status', this.panel).textContent = msg || (NF.extras.hasKey() ? 'Kezdj el gépelni – címre, szereplőre vagy rendezőre keresünk. Népszerű most:' : 'Kezdj el gépelni – film vagy sorozat címére keresünk. Népszerű most:');
        const H = await homeData();
        if (this.q || this.input.value.trim().length >= 2) return;
        $('.nf-grid', this.panel).replaceChildren(...(H.popular || []).concat(H.series || []).slice(0, 21).map(card));
      },
      render(q, data) {
        const low = q.toLowerCase();
        this.chips('Műfajok', this.genreChips(low));
        const st = $('.nf-s-status', this.panel), grid = $('.nf-grid', this.panel);
        grid.replaceChildren(); $('.nf-more-btn', this.panel)?.remove();
        this.page = 1; this.pages = data.pages;
        // szereplő / rendező a TMDB alapján (ha van kulcs)
        $('.nf-pp', this.panel)?.remove();
        let ppHit = false;
        if (NF.extras.hasKey()) st.before(NF.extras.peopleBlock(q, { cardW: 160, card,
          findTitle: async t => { const doc = await fetchDoc('/?search=' + encodeURIComponent(t)); return listItems(doc); } },
          () => { if (this.q !== q || data.items.length) return; ppHit = true; st.innerHTML = ''; st.append('Cím szerint nincs találat erre: ', el('strong', { text: '„' + q + '”' })); grid.replaceChildren(); }));
        // ami itt nincs meg: a másik oldalon vagy eredeti nyelven (111movies)
        $('.nfx-sec', this.panel)?.remove(); $('.nf-mk-search', this.panel)?.remove(); $('.nfs-sec', this.panel)?.remove();
        const noLocal = () => { if (this.q !== q || data.items.length) return; ppHit = true; st.innerHTML = ''; st.append('Ezen az oldalon nincs találat erre: ', el('strong', { text: '„' + q + '”' })); grid.replaceChildren(); };
        grid.after(NF.ext.okBlock(q, noLocal));
        grid.after(NF.ext.searchBlock(q, data.items, noLocal));
        grid.after(Streaming.search(q, noLocal));
        grid.after(Mediaklikk.search(q, noLocal));
        if (!data.items.length) {
          st.innerHTML = ''; st.append('Nincs találat erre: ', el('strong', { text: '„' + q + '”' }), ' – ezek is érdekelhetnek:');
          homeData().then(H => { if (this.q === q && !ppHit) grid.replaceChildren(...(H.popular || []).slice(0, 14).map(card)); });
          return;
        }
        st.innerHTML = ''; st.append(el('strong', { text: (data.total || data.items.length).toLocaleString('hu-HU') }), ' találat erre: „' + q + '”');
        grid.append(...data.items.map(card));
        this.moreBtn(q);
      },
      moreBtn(q) {
        $('.nf-more-btn', this.panel)?.remove();
        if (this.page >= this.pages) return;
        const b = el('button', { type: 'button', class: 'nf-more-btn', text: 'További találatok', onclick: async () => {
          b.disabled = true; b.textContent = 'Betöltés…';
          try {
            const doc = await fetchDoc('/?search=' + encodeURIComponent(q) + '&p=' + (this.page + 1));
            if (this.q !== q) return;
            this.page++;
            const have = new Set($$('.nf-grid .nf-card', this.panel).map(c => vidId(c.href)));
            $('.nf-grid', this.panel).append(...listItems(doc).filter(i => !have.has(i.id)).map(card));
            this.moreBtn(q);
          } catch (e) { b.disabled = false; b.textContent = 'Újrapróbálás'; }
        } });
        $('.nf-grid', this.panel).after(b);
      },
      remember() {
        const q = this.input.value.trim(); if (q.length < 2) return;
        store.set('nf-recent', [q, ...store.get('nf-recent', []).filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 8));
      },
      gridKeys(e) {
        const cur = e.target.closest('.nf-grid .nf-card'); if (!cur || !/^Arrow/.test(e.key)) return;
        const cards = $$('.nf-grid .nf-card', this.panel); const i = cards.indexOf(cur);
        const cols = cards.filter(c => c.offsetTop === cards[0].offsetTop).length || 1;
        const j = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols }[e.key];
        e.preventDefault();
        if (j < 0) { this.input.focus(); return; }
        if (cards[j]) cards[j].focus();
      },
    };

