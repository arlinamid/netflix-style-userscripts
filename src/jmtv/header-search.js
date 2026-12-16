    /* ================= Fejléc + Netflix-kereső ================= */
    function buildHeader() {
      const h = $('#header'); if (!h || $('.nf-nav', h)) return;
      const path = location.pathname;
      const links = [['Kezdőlap', '/'], ['Sorozatok', '/sorozatok/1/1'], ['Filmek', '/filmek/1/1'], ['Véletlen', '/random']];
      const nav = el('nav', { class: 'nf-nav', 'aria-label': 'Fő menü' }, links.map(([t, u]) => {
        const cur = u === '/' ? path === '/' : path.startsWith(u.split('/1')[0]);
        return el('a', { href: u, 'aria-current': cur ? 'page' : null, text: t });
      }));
      const logo = h.querySelector('a.info'); if (logo) logo.after(nav); else h.prepend(nav);
      const form = el('form', { id: 'nf-search-form', role: 'search', onsubmit: e => e.preventDefault() });
      form.innerHTML = ICON.search + '<input id="nf-q" type="search" autocomplete="off" spellcheck="false" placeholder="' + (NF.extras.hasKey() ? 'Címek, szereplők, rendezők' : 'Címek, eredeti címek') + '" aria-label="Keresés címre, szereplőre vagy rendezőre"><button type="button" class="nf-clear" aria-label="Keresés törlése">' + ICON.close + '</button>';
      nav.after(form);
      form.after(NF.gear());
      const f = () => h.classList.toggle('nf-solid', scrollY > 30);
      addEventListener('scroll', f, { passive: true }); f();
      Search.init(form);
    }

    const Search = {
      q: '', ctrl: null, timer: null, cache: new Map(), results: [], shown: 0, pushed: false,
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
          if (e.key === 'Enter') { const c = $('.nf-grid .nf-card', this.panel); if (c) { this.remember(); location.href = c.href; } }
          else if (e.key === 'ArrowDown') { const c = $('.nf-grid .nf-card', this.panel); if (c) { e.preventDefault(); c.focus(); } }
          else if (e.key === 'Escape') { this.close(true); }
        });
        $('.nf-clear', form).addEventListener('click', () => { this.input.value = ''; this.onInput(); this.input.focus(); });
        this.panel.addEventListener('click', e => { if (e.target.closest('.nf-card')) this.remember(); });
        this.panel.addEventListener('keydown', e => this.gridKeys(e));
        addEventListener('keydown', e => {
          const t = e.target;
          if (e.key === '/' && !(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) { e.preventDefault(); this.input.focus(); }
          else if (e.key === 'Escape' && !this.panel.hidden && t !== this.input) this.close(true);
        });
        addEventListener('popstate', () => { if (!this.panel.hidden && !/^#q=/.test(location.hash)) this.close(false); });
        // Kategóriák gyorsítótárazása a javaslatokhoz
        const cats = $$('.kategoriak_hirek a[href*="/mind/"]').map(a => [a.textContent.trim(), new URL(a.href).pathname]);
        if (cats.length) store.set('nf-cats', cats);
        const m = location.hash.match(/^#q=(.+)$/);
        if (m) { this.input.value = decodeURIComponent(m[1]); this.onInput(); }
      },
      open() {
        if (!this.panel.hidden) return;
        this.panel.hidden = false; document.documentElement.classList.add('nf-searching');
        if (!this.input.value.trim()) this.renderIdle();
      },
      close(clearInput) {
        this.panel.hidden = true; document.documentElement.classList.remove('nf-searching');
        if (this.ctrl) this.ctrl.abort();
        if (clearInput) { this.input.value = ''; this.form.classList.remove('nf-has'); this.input.blur(); }
        if (/^#q=/.test(location.hash)) {
          if (this.pushed) { this.pushed = false; history.back(); }
          else history.replaceState(history.state, '', location.pathname + location.search);
        }
      },
      setHash(q) {
        const url = location.pathname + location.search + (q ? '#q=' + encodeURIComponent(q) : '');
        if (q && !this.pushed && !/^#q=/.test(location.hash)) { history.pushState({ nfSearch: 1 }, '', url); this.pushed = true; }
        else history.replaceState(history.state, '', url);
      },
      onInput() {
        const q = this.input.value.trim();
        this.form.classList.toggle('nf-has', !!this.input.value);
        clearTimeout(this.timer);
        if (!q) { this.q = ''; if (document.activeElement === this.input) { this.renderIdle(); this.setHash(''); } else this.close(false); return; }
        this.open(); this.setHash(q);
        if (q.length < 2) { this.renderIdle('Írj legalább 2 karaktert…'); return; }
        this.timer = setTimeout(() => this.run(q), 250);
      },
      async fetchHTML(url, signal) { const r = await fetch(url, { signal, credentials: 'same-origin' }); return decodePage(await r.arrayBuffer()); },
      async run(q) {
        if (this.ctrl) this.ctrl.abort();
        const ctrl = this.ctrl = new AbortController();
        this.q = q;
        const grid = $('.nf-grid', this.panel);
        if (!this.cache.has(q)) {
          $('.nf-s-status', this.panel).textContent = 'Keresés…';
          grid.replaceChildren(...Array.from({ length: 12 }, () => el('div', { class: 'nf-skel' })));
        }
        try {
          let data = this.cache.get(q);
          if (!data) {
            const enc = encHU(q);
            const [rich, plain] = await Promise.all([
              this.fetchHTML('/ajax.php?keres2=' + enc, ctrl.signal),
              this.fetchHTML('/ajax.php?keres=' + enc, ctrl.signal).catch(() => ''),
            ]);
            const d1 = new DOMParser().parseFromString('<div>' + rich + '</div>', 'text/html');
            const d2 = new DOMParser().parseFromString('<div>' + plain + '</div>', 'text/html');
            const items = $$('a', d1).map(parseListItem).filter(Boolean)
              .map(it => ({ ...it, href: new URL(it.href, location.origin).href, img: new URL(it.img, location.origin).href, fallback: new URL(it.fallback, location.origin).href }));
            const titles = $$('a', d2).map(a => a.textContent.replace(/\s+/g, ' ').trim()).filter(t => t && !/^nincs találat/i.test(t));
            data = { items, titles };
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
        const b = el('button', { type: 'button', class: 'nf-chip', role: 'listitem', onclick: () => { this.input.value = text; this.onInput(); this.input.focus(); } });
        b.innerHTML = icon || ''; b.append(text);
        return b;
      },
      renderIdle(msg) {
        $('.nf-pp', this.panel)?.remove(); $('.nfx-sec', this.panel)?.remove(); $('.nf-mk-search', this.panel)?.remove(); $('.nfs-sec', this.panel)?.remove();
        const recent = store.get('nf-recent', []);
        const cats = store.get('nf-cats', []);
        const list = [
          ...recent.map(t => this.chipQuery(t, ICON.clock)),
          ...cats.map(([t, u]) => el('a', { class: 'nf-chip', role: 'listitem', href: u, text: t })),
        ];
        this.chips(recent.length ? 'Legutóbbi keresések és műfajok' : 'Böngéssz műfaj szerint', list);
        $('.nf-s-status', this.panel).textContent = msg || (NF.extras.hasKey() ? 'Kezdj el gépelni – címre, eredeti címre, szereplőre vagy rendezőre keresünk.' : 'Kezdj el gépelni – cím vagy eredeti cím alapján keresünk.');
        $('.nf-grid', this.panel).replaceChildren(...popular().slice(0, 18).map(card));
      },
      render(q, data) {
        const low = q.toLowerCase();
        const cats = store.get('nf-cats', []).filter(([t]) => t.toLowerCase().includes(low));
        const seen = new Set(data.items.slice(0, 3).map(i => i.title.toLowerCase()));
        const sugg = data.titles.filter(t => !seen.has(t.toLowerCase()) && t.toLowerCase() !== low).slice(0, 12);
        this.chips('További javaslatok', [
          ...cats.map(([t, u]) => el('a', { class: 'nf-chip', role: 'listitem', href: u, text: t })),
          ...sugg.map(t => this.chipQuery(t)),
        ]);
        const st = $('.nf-s-status', this.panel), grid = $('.nf-grid', this.panel);
        this.results = data.items; this.shown = 0; grid.replaceChildren();
        // szereplő / rendező a TMDB alapján (ha van kulcs)
        $('.nf-pp', this.panel)?.remove();
        if (NF.extras.hasKey()) st.before(NF.extras.peopleBlock(q, { cardW: 210, card,
          findTitle: async t => { const html = await this.fetchHTML('/ajax.php?keres2=' + encHU(t));
            const d = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html');
            return $$('a', d).map(parseListItem).filter(Boolean).map(it => ({ ...it, href: new URL(it.href, location.origin).href, img: new URL(it.img, location.origin).href, fallback: new URL(it.fallback, location.origin).href })); } },
          () => { if (this.q !== q || data.items.length) return; st.innerHTML = ''; st.append('Cím szerint nincs találat erre: ', el('strong', { text: '„' + q + '”' })); grid.replaceChildren(); }));
        // ami itt nincs meg: a másik oldalon vagy eredeti nyelven (111movies)
        $('.nfx-sec', this.panel)?.remove(); $('.nf-mk-search', this.panel)?.remove(); $('.nfs-sec', this.panel)?.remove();
        const noLocal = () => { if (this.q !== q || data.items.length) return; st.innerHTML = ''; st.append('Ezen az oldalon nincs találat erre: ', el('strong', { text: '„' + q + '”' })); grid.replaceChildren(); };
        grid.after(NF.ext.okBlock(q, noLocal));
        grid.after(NF.ext.searchBlock(q, data.items, noLocal));
        grid.after(Streaming.search(q, noLocal));
        grid.after(Mediaklikk.search(q, noLocal));
        if (!data.items.length) {
          st.innerHTML = ''; st.append('Nincs találat erre: ', el('strong', { text: '„' + q + '”' }), ' – ezek is érdekelhetnek:');
          grid.replaceChildren(...popular().slice(0, 18).map(card));
          return;
        }
        st.innerHTML = ''; st.append(el('strong', { text: data.items.length.toLocaleString('hu-HU') }), ' találat erre: „' + q + '”');
        this.more();
      },
      more() {
        const grid = $('.nf-grid', this.panel);
        $('.nf-more-btn', this.panel)?.remove();
        const next = this.results.slice(this.shown, this.shown + CFG.searchPageSize);
        grid.append(...next.map(it => card({ ...it, sub: it.orig && it.orig !== it.title ? it.orig : '' })));
        this.shown += next.length;
        if (this.shown < this.results.length)
          grid.after(el('button', { type: 'button', class: 'nf-more-btn', text: `További ${Math.min(CFG.searchPageSize, this.results.length - this.shown)} találat`, onclick: () => this.more() }));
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

