    /* ================= Mini-kártya (Netflix hover) ================= */
    const Mini = {
      box: null, timer: null, hideT: null, card: null,
      init() {
        if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        this.box = el('div', { id: 'nf-mini', hidden: '' });
        document.body.append(this.box);
        // Megbízható bezárás: minden egérmozgásnál megnézi, hogy a mutató a mini-kártyán (vagy a saját kártyáján) van-e még
        document.addEventListener('mousemove', e => {
          if (this.box.hidden) return;
          const inside = this.box.contains(e.target) || (this.card && this.card.contains(e.target));
          if (inside) { clearTimeout(this.hideT); this.hideT = null; } else if (!this.hideT) this.hideSoon();
        }, { passive: true });
        document.documentElement.addEventListener('mouseleave', () => this.hide());
        addEventListener('blur', () => this.hide());
        document.addEventListener('mouseover', e => {
          const c = e.target.closest(CARD_SEL);
          if (!c || c === this.card || c.closest('#nf-modal')) return;
          clearTimeout(this.timer);
          if (Trailer.auto() && isVideoHref(c.href)) loadDetails(c.href).then(d => { if (d && d.imdbId) Trailer.meta(d.imdbId); }); // előtöltés, mire a kártya megnyílik
          this.timer = setTimeout(() => this.show(c), 450);
        });
        document.addEventListener('mouseout', e => {
          const c = e.target.closest(CARD_SEL); if (!c) return;
          if (this.box.contains(e.relatedTarget) || c.contains(e.relatedTarget)) return;
          clearTimeout(this.timer);
        });
        addEventListener('scroll', () => this.hide(), { passive: true, capture: true });
        addEventListener('resize', () => this.hide());
      },
      hideSoon() { clearTimeout(this.hideT); this.hideT = setTimeout(() => { this.hideT = null; this.hide(); }, 140); },
      hide() { if (!this.box) return; clearTimeout(this.timer); clearTimeout(this.vidT); clearTimeout(this.hideT); this.hideT = null; if (Player.cur && this.box.contains(Player.cur.host)) Player.stop(); this.box.hidden = true; this.card = null; },
      show(c) {
        if (document.documentElement.classList.contains('nf-modal') || document.documentElement.classList.contains('nf-searching') && !c.closest('#nf-search')) return;
        const r = c.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
        this.card = c;
        const W = Math.round(Math.max(r.width * 2.1, 320)), left = Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2));
        const href = c.href, img = (c.querySelector('img') || {}).src || '';
        const title = (c.querySelector('.nf-ct span') || {}).textContent || '';
        const sub = (c.getAttribute('aria-label') || '').split(', ').slice(1).join(', ');
        const direct = !!c.dataset.play;
        const play = el('a', { class: 'nf-iconbtn nf-solid-w', href, 'aria-label': 'Lejátszás', html: ICON.play });
        const ctrl = el('div', { class: 'nf-mi-ctrl' }, [play]);
        ctrl.append(el('button', { type: 'button', class: 'nf-iconbtn nf-mi-x', 'aria-label': 'Részletek', title: 'Részletek', html: ICON.down, onclick: () => Modal.open(href) }));
        const meta = el('div', { class: 'nf-mi-m' }), genres = el('div', { class: 'nf-mi-g' });
        if (sub) meta.append(el('span', { text: sub }));
        const imgEl = el('a', { class: 'nf-mi-img nf-poster-mode', href, 'aria-label': title, style: img ? `background-image:url("${img}")` : '' });
        imgEl.addEventListener('click', e => { if (!e.ctrlKey && !e.metaKey && !direct) { e.preventDefault(); Modal.open(href); } });
        this.box.replaceChildren(imgEl, el('div', { class: 'nf-mi-body' }, [ctrl, el('div', { class: 'nf-mi-t', text: title }), meta, genres]));
        this.box.style.width = W + 'px'; this.box.style.left = left + 'px';
        this.box.hidden = false;
        const H = this.box.offsetHeight;
        this.box.style.top = Math.max(8, Math.min(innerHeight - H - 8, r.top + r.height / 2 - H / 2)) + 'px';
        loadDetails(href).then(d => {
          if (!d || this.card !== c) return;
          if (!direct) { const rr = Watch.resume(d); play.href = rr ? rr.href : d.play; if (rr) play.setAttribute('aria-label', rr.label); }
          if (d.imdbId && Trailer.ready()) Trailer.meta(d.imdbId).then(m => {
            if (!m || this.card !== c) return;
            if (m.bd) { imgEl.style.backgroundImage = `url("${TMDB_IMG(m.bd, 'w780')}")`; imgEl.classList.remove('nf-poster-mode'); }
            if (!m.k || !Trailer.auto()) return;
            clearTimeout(this.vidT);
            this.vidT = setTimeout(() => {
              if (this.card !== c || this.box.hidden) return;
              const mute = Player.muteButton(); mute.hidden = true; imgEl.append(mute);
              const bar = el('span', { class: 'nf-mi-load', 'aria-hidden': 'true' }); imgEl.append(bar);
              Player.mount(imgEl, m.k, { onStart: () => { mute.hidden = false; bar.remove(); }, onEnd: () => { mute.remove(); bar.remove(); }, onStop: () => { mute.remove(); bar.remove(); } });
            }, 200);
          });
          meta.replaceChildren();
          if (direct && sub) meta.append(el('strong', { text: sub, style: 'color:#fff' }));
          if (d.imdb) meta.append(el('span', { class: 'nf-imdb', text: 'IMDb ' + d.imdb }));
          if (d.age) meta.append(el('span', { class: 'nf-tag', text: d.age + '+' }));
          if (!d.isFilm && d.seasons.length) meta.append(el('span', { text: d.seasons.length + ' évad' }));
          else if (d.year) meta.append(el('span', { text: d.year }));
          meta.append(el('span', { class: 'nf-tag', text: 'HD' }));
          if (!d.isFilm) $('.nf-mi-t', this.box).textContent = d.title;
          genres.replaceChildren(); d.cats.slice(0, 3).forEach((g, i) => { if (i) genres.append(el('i', { text: '•' })); genres.append(cap(g.name)); });
        });
      },
    };

