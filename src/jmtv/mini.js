    /* ================= Mini-kártya (Netflix hover) ================= */
    const Mini = {
      box: null, timer: null, hideT: null, card: null,
      init() {
        if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        this.box = el('div', { id: 'nf-mini', hidden: '' });
        document.body.append(this.box);
        // Megbízható bezárás: minden egérmozgásnál megnézi, hogy a mutató a mini-kártyán (vagy a saját kártyáján) van-e még.
        // (Korábban egy szomszéd kártya érintése törölte a bezárást, és a mini + az előzetes nyitva maradt.)
        document.addEventListener('mousemove', e => {
          if (this.box.hidden) return;
          const inside = this.box.contains(e.target) || (this.card && this.card.contains(e.target));
          if (inside) { clearTimeout(this.hideT); this.hideT = null; } else if (!this.hideT) this.hideSoon();
        }, { passive: true });
        document.documentElement.addEventListener('mouseleave', () => this.hide()); // az egér elhagyta az ablakot
        addEventListener('blur', () => this.hide());
        document.addEventListener('mouseover', e => {
          const c = e.target.closest('#nf-rows .nf-card, #nf-search .nf-card, #nf-browse .nf-card');
          if (!c || c === this.card) return;
          clearTimeout(this.timer);
          if (Trailer.auto() && isDetailHref(c.href)) loadDetails(c.href).then(d => { if (d && d.imdbId) Trailer.find(d.imdbId); }); // előtöltés, mire a kártya megnyílik
          this.timer = setTimeout(() => this.show(c), 450);
        });
        document.addEventListener('mouseout', e => {
          const c = e.target.closest('#nf-rows .nf-card, #nf-search .nf-card, #nf-browse .nf-card'); if (!c) return;
          if (this.box.contains(e.relatedTarget) || c.contains(e.relatedTarget)) return;
          clearTimeout(this.timer); // még meg sem nyílt mini: ne nyíljon meg
        });
        addEventListener('scroll', () => this.hide(), { passive: true, capture: true });
        addEventListener('resize', () => this.hide());
      },
      hideSoon() { clearTimeout(this.hideT); this.hideT = setTimeout(() => { this.hideT = null; this.hide(); }, 140); },
      hide() { if (!this.box) return; clearTimeout(this.timer); clearTimeout(this.vidT); clearTimeout(this.hideT); this.hideT = null; if (Player.cur && this.box.contains(Player.cur.host)) Player.stop(); this.box.hidden = true; this.card = null; },
      show(c) {
        if (document.documentElement.classList.contains('nf-modal')) return;
        const r = c.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
        this.card = c;
        const W = Math.round(r.width * 1.5), left = Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2));
        const href = c.href, img = (c.querySelector('img') || {}).src || '';
        const title = c.querySelector('.nf-ct') ? c.querySelector('.nf-ct').firstChild.textContent : '';
        const sub = (c.getAttribute('aria-label') || '').split(', ').slice(1).join(', ');
        const ep = href.match(/\/(\d+)_evad\/(\d+)_resz/);
        const detail = isDetailHref(href);
        const play = el('a', { class: 'nf-iconbtn nf-solid-w', href, 'aria-label': 'Lejátszás', html: ICON.play });
        const ctrl = el('div', { class: 'nf-mi-ctrl' }, [play]);
        if (detail) ctrl.append(el('button', { type: 'button', class: 'nf-iconbtn nf-mi-x', 'aria-label': 'Részletek', title: 'Részletek', html: ICON.down, onclick: () => Modal.open(href) }));
        const meta = el('div', { class: 'nf-mi-m' }), genres = el('div', { class: 'nf-mi-g' });
        if (ep) meta.append(el('strong', { text: `É${ep[1]}:R${ep[2]}`, style: 'color:#fff' }));
        else if (sub) meta.append(el('span', { text: sub }));
        const imgEl = el('a', { class: 'nf-mi-img', href, 'aria-label': title, style: `background-image:url("${img}")` });
        if (detail) imgEl.addEventListener('click', e => { if (!e.ctrlKey && !e.metaKey) { e.preventDefault(); Modal.open(href); } });
        this.box.replaceChildren(imgEl, el('div', { class: 'nf-mi-body' }, [ctrl, el('div', { class: 'nf-mi-t', text: title }), meta, genres]));
        this.box.style.width = W + 'px'; this.box.style.left = left + 'px';
        this.box.hidden = false;
        const H = this.box.offsetHeight;
        this.box.style.top = Math.max(8, Math.min(innerHeight - H - 8, r.top - (W * 9 / 16 - r.height) / 2 - 6)) + 'px';
        loadDetails(href).then(d => {
          if (!d || this.card !== c) return;
          if (d.play && detail) { const r = Watch.resume(d); play.href = r ? r.href : d.play; if (r) play.setAttribute('aria-label', r.label); }
          if (Trailer.auto() && d.imdbId) Trailer.find(d.imdbId).then(k => {
            if (!k || this.card !== c) return;
            clearTimeout(this.vidT);
            this.vidT = setTimeout(() => {
              if (this.card !== c || this.box.hidden) return;
              const mute = Player.muteButton(); mute.hidden = true; imgEl.append(mute);
              const bar = el('span', { class: 'nf-mi-load', 'aria-hidden': 'true' }); imgEl.append(bar);
              Player.mount(imgEl, k, { onStart: () => { mute.hidden = false; bar.remove(); }, onEnd: () => { mute.remove(); bar.remove(); }, onStop: () => { mute.remove(); bar.remove(); } });
            }, 200);
          });
          meta.replaceChildren();
          if (ep) meta.append(el('strong', { text: `É${ep[1]}:R${ep[2]}`, style: 'color:#fff' }));
          if (d.imdb) meta.append(el('span', { class: 'nf-imdb', text: 'IMDb ' + d.imdb }));
          if (d.age) meta.append(el('span', { class: 'nf-tag', text: d.age + '+' }));
          if (!d.isFilm && d.seasons.length) meta.append(el('span', { text: d.seasons.length + ' évad' }));
          else if (d.year) meta.append(el('span', { text: d.year }));
          meta.append(el('span', { class: 'nf-tag', text: 'HD' }));
          genres.replaceChildren(); d.cats.slice(0, 3).forEach((g, i) => { if (i) genres.append(el('i', { text: '•' })); genres.append(g.name); });
        });
      },
    };

