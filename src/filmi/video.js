    /* ================= Videóoldal: lejátszó + adatlap ================= */
    function buildVideoPage() {
      if (ROUTE !== 'video') return null;
      const fb = $('#film-block'); if (!fb || $('#nf-titlebar')) return null;
      const d = parseDetails(document, location.href); if (!d) return null;
      ss.set('nfd1:' + d.url, d); DCACHE.set(d.url, Promise.resolve(d));
      document.documentElement.classList.add('nf-player');
      const left = el('div', {}, [el('h1', { text: d.title })]);
      if (d.cur) {
        left.append(el('div', { class: 'nf-ep' }, [el('strong', { text: `${d.cur.s}. évad` }), el('strong', { text: `${d.cur.e}. rész` }), el('span', { text: `· ${d.episodes.length} rész összesen` })]));
        document.title = `${d.title} · É${d.cur.s} R${d.cur.e} · filmi.hu`;
      } else {
        const m = [d.year, d.imdb && 'IMDb ' + d.imdb, d.cats.slice(0, 3).map(c => cap(c.name)).join(', ')].filter(Boolean);
        if (m.length) left.append(el('div', { class: 'nf-ep' }, m.map(t => el('span', { text: t }))));
        document.title = `${d.title} · filmi.hu`;
      }
      const href = Watch.norm(location.href);
      const choices = d.episodes.filter(ep => ep.id !== vidId(location.href));
      const actions = { details: () => $('#nf-vdetail')?.scrollIntoView({ behavior: 'smooth' }), theater: toggleTheater };
      if (!d.isFilm) Object.assign(actions, {
        prev: d.prev || null, next: d.next || null,
        episodes: () => $('#nf-eps')?.scrollIntoView({ behavior: 'smooth' }),
        random: choices.length ? () => { const to = choices[Math.floor(Math.random() * choices.length)].href; NF.playback.markAutoplay(to); location.href = to; } : null,
        auto: d.next ? () => { GMset('nf-autonext', GMget('nf-autonext', true) === false); paint(); } : null,
        sleep: d.next ? () => { NF.playback.setSleep(href, (NF.playback.sleepLeft(href) + 1) % 4); paint(); } : null,
      });
      const btns = playerToolbar(actions);
      function paint() {
        const auto = btns.querySelector('[data-action="auto"]'), sleep = btns.querySelector('[data-action="sleep"]');
        if (!auto) return;
        const on = GMget('nf-autonext', true) !== false, left = NF.playback.sleepLeft(href);
        auto.setAttribute('aria-pressed', String(on)); auto.title = 'Automatikus továbblépés: ' + (on ? 'be' : 'ki');
        sleep.title = left ? `Megállás ${left} rész után` : 'Alvó mód: ki';
        sleep.setAttribute('aria-label', sleep.title); sleep.setAttribute('aria-pressed', String(!!left));
        if (left) sleep.dataset.count = String(left); else delete sleep.dataset.count;
      }
      paint(); btns.addEventListener('focusin', paint);
      const bar = el('div', { id: 'nf-titlebar' }, [left, btns, el('div', { class: 'nf-keys', html: (d.isFilm ? '' : '<kbd>N</kbd> következő &nbsp; <kbd>P</kbd> előző &nbsp; ') + '<kbd>T</kbd> mozi mód &nbsp; <kbd>/</kbd> keresés' })]);
      // részváltás (előző / következő / részlista): az új oldalon a lejátszó magától indul
      if (!d.isFilm) { const eps = new Set([d.next, d.prev, ...d.episodes.map(ep => ep.href)].filter(Boolean).map(h => abs(h).replace(/[?#].*$/, '')));
        NF.playback.markEpisodeLinks(h => eps.has(String(h).replace(/[?#].*$/, ''))); }
      const holder = fb.parentElement; // .body
      fb.after(bar);
      const det = el('div', { id: 'nf-vdetail' }, [renderDetail(d, { page: true, currentHref: location.href })]);
      (holder.closest('.container') || holder).append(det);
      if (store.get('nf-theater', false)) document.documentElement.classList.add('nf-theater');
      addEventListener('keydown', e => {
        const t = e.target;
        if (document.documentElement.classList.contains('nf-searching') || document.documentElement.classList.contains('nf-modal') || e.ctrlKey || e.metaKey || e.altKey || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
        const k = e.key.toLowerCase();
        if (k === 'n' && d.next) { NF.playback.markAutoplay(d.next); location.href = d.next; }
        else if (k === 'p' && d.prev) { NF.playback.markAutoplay(d.prev); location.href = d.prev; }
        else if (k === 't') toggleTheater();
        else if (k === 'escape' && document.documentElement.classList.contains('nf-theater')) toggleTheater();
      });
      return d;
    }
    // Lejátszó előtti reklám: a dobozt elrejti, a reklámvideót kiüríti, a film iframe-jét azonnal betölti.
    // Amint a lejátszó elemei megvannak (még az oldal betöltése előtt), mert az oldal reklámszkriptje akkor indít, amikor a lejátszó
    // félig látszik: ha a film kerete addigra nem kapott címet, a szkript a saját „A videó betöltése…” rétegét teszi rá, ami
    // telefonon, lassú betöltésnél 10 mp után „nem sikerült” hibára vált, és eltakarja a már működő lejátszót.
    // A reklámvideó forráscímét (data-src) is elvesszük, így az oldal szkriptje később sem tudja elindítani (rejtve sem tölt adatot).
    let prerollDone = false;
    function skipPreroll() {
      if (!SKIP_AD || prerollDone) return;
      const fr = $('#movie-frame'), v = $('#ad-video'); if (!fr) return;
      prerollDone = true;
      const kill = () => {
        if (!v) return;
        if (!v.paused) { try { v.pause(); } catch (e) {} }
        v.muted = true; v.removeAttribute('data-src');
        if (v.getAttribute('src') || v.querySelector('source')) { try { v.removeAttribute('src'); v.querySelectorAll('source').forEach(x => x.remove()); v.load(); } catch (e) {} }
      };
      const show = () => {
        if (!fr.getAttribute('src') && fr.getAttribute('data-src')) fr.setAttribute('src', fr.getAttribute('data-src'));
        fr.style.display = 'block';
        const box = $('#ad-box'); if (box) box.style.display = 'none';
        const ld = $('#film-loader'); if (ld) ld.style.display = 'none';
      };
      kill(); show();
      if (v) new MutationObserver(kill).observe(v, { attributes: true, attributeFilter: ['src', 'data-src'], childList: true });
      let n = 0; const iv = setInterval(() => { show(); if (++n >= 24) clearInterval(iv); }, 500);
    }
    // már az oldal felépülése közben: amint a film kerete megjelenik
    if (ROUTE === 'video' && SKIP_AD) {
      const early = () => { if ($('#movie-frame')) { skipPreroll(); return true; } return false; };
      if (!early()) { const mo = new MutationObserver(() => { if (early()) mo.disconnect(); }); mo.observe(document, { childList: true, subtree: true });
        document.addEventListener('DOMContentLoaded', () => mo.disconnect(), { once: true }); }
    }
    function toggleTheater() {
      const on = document.documentElement.classList.toggle('nf-theater');
      store.set('nf-theater', on);
      if (on) scrollTo({ top: 0, behavior: 'smooth' });
    }

