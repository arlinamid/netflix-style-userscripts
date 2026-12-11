    /* ================= Főoldal adatai ================= */
    let HOME = null;
    function collectHome() {
      if (HOME) return HOME;
      const rows = $$('.lapozda').map(lp => {
        const head = lp.previousElementSibling && lp.previousElementSibling.matches('a.fooldallapozdalink') ? lp.previousElementSibling : null;
        const seen = new Set(); const items = [];
        for (const a of $$('a', lp)) {
          const img = a.querySelector('img'), b = a.querySelector('b');
          if (!img || !b || seen.has(a.href)) continue; seen.add(a.href);
          items.push({ href: a.href, title: b.textContent.trim(), img: midImg(img.getAttribute('src')) });
        }
        return { title: head ? head.textContent.replace(/:\s*$/, '').trim() : '', more: head ? head.href : null, items };
      }).filter(r => r.items.length);
      const watching = $$('.ajanlott .ajanlottdiv a').map(a => ({ href: a.href, title: (a.querySelector('span') || a).textContent.trim(), img: midImg((a.querySelector('img') || {}).src) }));
      const side = $$('#tartalom a.fckall').map(parseListItem).filter(Boolean);
      const boxes = $$('#hirek > .box');
      const byTitle = t => boxes.find(b => (b.querySelector('h2') || {}).textContent?.trim().startsWith(t));
      const eps = (byTitle('Friss részek')?.querySelectorAll('a') || []);
      const episodes = [...eps].map(a => {
        const t = a.textContent.replace(/\s+/g, ' ').trim(); const m = t.match(/^(.*?)\s*(\d+)\.\s*évad\s*(\d+)\.\s*rész/i);
        return { href: a.href, title: m ? m[1] : t, sub: m ? `${m[2]}. évad · ${m[3]}. rész` : '', badge: 'ÚJ RÉSZ' };
      });
      const films = [...(byTitle('Friss filmek')?.querySelectorAll('a') || [])].map(a => ({ href: a.href, title: a.textContent.trim(), badge: 'ÚJ' }));
      const comments = boxes.filter(b => b.querySelector('a.last_comm')).flatMap(b => $$('a.last_comm', b)).map(a => {
        const bs = $$('b', a); const user = (a.querySelector('b.user') || {}).textContent || '';
        const plain = bs.filter(x => !x.classList.contains('user'));
        const title = plain[0] ? plain[0].textContent.trim() : ''; const when = plain[1] ? plain[1].textContent.trim() : '';
        let txt = a.textContent; [user, title, when].forEach(s => { if (s) txt = txt.replace(s, ''); });
        return { href: a.href, user: user.trim(), title, when, text: txt.replace(/\s+/g, ' ').trim() };
      });
      const actors = $$('#hirek a.lista').map(a => [a.textContent.trim(), a.href]);
      const cats = $$('.kategoriak_hirek a[href*="/mind/"]').map(a => [a.textContent.trim(), a.href]);
      HOME = { rows, watching, side, episodes, films, comments, actors, cats };
      try { sessionStorage.setItem('nf-popular', JSON.stringify((rows[0] ? rows[0].items : []).concat(rows[2] ? rows[2].items : []).slice(0, 24))); } catch (e) {}
      return HOME;
    }
    function popular() {
      if ($('.lapozda')) { const H = collectHome(); return H.rows.flatMap(r => r.items).filter((v, i, a) => a.findIndex(x => x.href === v.href) === i); }
      try { return JSON.parse(sessionStorage.getItem('nf-popular') || '[]'); } catch (e) { return []; }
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
      sec.fill(items);
      return sec;
    }
    function rankCard(it, i) {
      return el('div', { class: 'nf-rank-card' }, [el('span', { class: 'nf-rank', 'aria-hidden': 'true', text: String(i + 1) }), card({ ...it, top: i < 10 })]);
    }
    function commentCard(c) {
      return el('a', { class: 'nf-comment', href: c.href }, [
        el('span', { class: 'nf-cu', text: c.user || 'Vendég' }),
        el('span', { class: 'nf-cx', text: c.text || '…' }),
        el('span', { class: 'nf-cf' }, [el('b', { text: c.title }), el('span', { text: c.when })]),
      ]);
    }

    function buildHome() {
      if (!$('.lapozda') || !$('#hirek') || $('#nf-rows')) return false;
      const H = collectHome();
      document.documentElement.classList.add('nf-home');
      const wrap = el('div', { id: 'nf-rows' });
      const siteWatched = H.side.filter(i => i.watched).map(i => ({ ...i, badge: 'FOLYTATÁS' }));
      Watch.personalRows('all', siteWatched).forEach(r => wrap.append(r));
      wrap.append(Library.row(row));
      NF.extras.homeRows(ADAPTER).forEach(r => wrap.append(r));
      wrap.append(Mediaklikk.homeRow(row));
      H.rows.forEach((r, k) => {
        const isTop = k === 0;
        wrap.append(row({ title: isTop ? 'Top 10 – ' + r.title.toLowerCase() : r.title, more: r.more, items: isTop ? r.items.slice(0, 10) : r.items, top: isTop }));
        if (k === 1 && H.episodes.length) wrap.append(row({ title: 'Friss részek', items: H.episodes }));
        if (k === 3 && H.films.length) wrap.append(row({ title: 'Friss filmek', items: H.films }));
      });
      if (H.watching.length) wrap.append(row({ title: 'Mások most ezt nézik', items: H.watching }));

      // Böngészés: az oldalsáv listája rendezőfülekkel (az eredeti, rejtett gombokat kattintja)
      const sortLinks = $$('#sorozatok-menu-leugro .kategoriak a');
      if (H.side.length) {
        const tabs = el('div', { class: 'nf-tabs', role: 'group', 'aria-label': 'Rendezés' });
        const browse = row({ title: 'Böngészés', items: H.side.filter(i => !i.watched).map(i => ({ ...i, sub: i.orig })), tabs });
        sortLinks.forEach((a, i) => {
          const t = el('button', { type: 'button', class: 'nf-tab', 'aria-pressed': 'false', text: a.textContent.trim() });
          t.addEventListener('click', () => {
            $$('.nf-tab', tabs).forEach(x => x.setAttribute('aria-pressed', String(x === t)));
            browse.track.classList.add('nf-loading');
            a.click();
          });
          tabs.append(t);
        });
        const tart = $('#tartalom');
        if (tart) new MutationObserver(() => {
          clearTimeout(tart._nfT);
          tart._nfT = setTimeout(() => {
            browse.track.classList.remove('nf-loading');
            browse.fill($$('a.fckall', tart).map(parseListItem).filter(Boolean).filter(i => !i.watched).map(i => ({ ...i, sub: i.orig })));
          }, 80);
        }).observe(tart, { childList: true, subtree: true });
        wrap.append(browse);
      }

      if (H.cats.length) {
        const sec = el('section', { class: 'nf-row', 'aria-label': 'Műfajok' }, [el('div', { class: 'nf-row-head' }, [el('h2', { class: 'nf-row-title', text: 'Műfajok' })]),
          el('div', { class: 'nf-genres' }, H.cats.map(([t, u]) => el('a', { href: u, text: t })))]);
        wrap.append(sec);
      }
      if (H.comments.length) wrap.append(row({ title: 'Legutóbbi hozzászólások', items: H.comments, render: commentCard }));
      if (H.actors.length) {
        wrap.append(el('section', { class: 'nf-row', 'aria-label': 'Színészek' }, [el('div', { class: 'nf-row-head' }, [el('h2', { class: 'nf-row-title', text: 'Népszerű színészek' })]),
          el('div', { class: 'nf-genres nf-actors' }, H.actors.map(([t, u]) => el('a', { href: u, text: t })))]));
      }
      const anchor = $('#main'); anchor.before(wrap);
      return true;
    }

    /* ================= Hero ================= */
    function buildHero() {
      if (!CFG.hero || !$('#nf-rows') || $('#nf-hero')) return;
      const H = collectHome(); const src = H.rows[0] || H.rows[1]; if (!src) return;
      const items = src.items.slice(0, CFG.heroCount).map(i => ({ ...i, row: src.title }));
      const hero = createHero(items);
      $('#nf-rows').before(hero);
      document.documentElement.classList.add('nf-has-hero');
    }
    function createHero(items, { badge = i => `TOP ${i + 1}`, inset = false } = {}) {
      const hero = el('section', { id: 'nf-hero', class: inset ? 'nf-hero-inset' : null, 'aria-label': 'Kiemelt' });
      hero.innerHTML = `<div class="nf-hero-bg"></div><div class="nf-hero-bg"></div>
        <div class="nf-hero-content"><div class="nf-hero-kicker"><span class="nf-badge"></span><span class="nf-row-k"></span></div>
        <h1 class="nf-hero-title"></h1><div class="nf-hero-meta"></div><p class="nf-hero-desc"></p>
        <div class="nf-hero-actions"><a class="nf-btn nf-btn-play">${ICON.play}Lejátszás</a><button type="button" class="nf-btn nf-btn-ghost nf-hero-info">${ICON.info}Részletek</button></div></div>
        <div class="nf-hero-dots" role="group" aria-label="Kiemelt elemek"></div>`;
      const bgs = $$('.nf-hero-bg', hero), dots = $('.nf-hero-dots', hero);
      items.forEach((it, i) => dots.append(el('button', { type: 'button', 'aria-label': `${i + 1}. kiemelt: ${it.title}`, onclick: () => { show(i); restart(); } })));
      let cur = -1, layer = 0, timer = null, paused = false, vidT = null, heroVisible = true;
      const bigImg = s => s.replace(/_(mid|lit)\.jpg/, '_big.jpg');
      const muteBtn = Player.muteButton(); muteBtn.hidden = true; hero.append(muteBtn);
      new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; if (!heroVisible && Player.owns(hero)) Player.stop(); }, { threshold: 0.35 }).observe(hero);
      function heroTrailer(i, d) {
        if (!Trailer.auto() || !d.imdbId) return;
        Trailer.find(d.imdbId).then(k => {
          if (!k || cur !== i) return;
          clearTimeout(vidT);
          vidT = setTimeout(() => {
            if (cur !== i || !heroVisible || document.hidden || document.documentElement.classList.contains('nf-modal') || Player.busyElsewhere(hero)) return;
            Player.mount(hero, k, {
              onStart: () => { hero.classList.add('nf-vid-on'); muteBtn.hidden = false; },
              onEnd: () => { hero.classList.remove('nf-vid-on'); muteBtn.hidden = true; show((cur + 1) % items.length); restart(); },
              onStop: () => { hero.classList.remove('nf-vid-on'); muteBtn.hidden = true; },
            });
          }, CFG.trailerDelay);
        });
      }
      function show(i) {
        clearTimeout(vidT); if (Player.owns(hero)) Player.stop();
        cur = i; const it = items[i]; const next = bgs[layer ^ 1], prev = bgs[layer]; const pre = new Image();
        pre.onload = () => { next.style.backgroundImage = `url("${pre.src}")`; next.classList.add('nf-on'); prev.classList.remove('nf-on'); layer ^= 1; };
        pre.onerror = () => { if (pre.src.indexOf(it.img) < 0) pre.src = it.img; };
        pre.src = bigImg(it.img);
        $('.nf-badge', hero).textContent = badge(i); $('.nf-row-k', hero).textContent = it.row;
        $('.nf-hero-title', hero).textContent = it.title; $('.nf-btn-play', hero).href = it.href;
        $('.nf-hero-meta', hero).textContent = ''; $('.nf-hero-desc', hero).textContent = '';
        $$('button', dots).forEach((d, k) => d.setAttribute('aria-current', k === i ? 'true' : 'false'));
        if (CFG.heroDetails) loadDetails(it).then(d => { if (cur === i && d) { fill(d); heroTrailer(i, d); } });
      }
      function fill(d) {
        if (d.play) { const r = Watch.resume(d); $('.nf-btn-play', hero).href = r ? r.href : d.play; }
        const m = $('.nf-hero-meta', hero); m.replaceChildren();
        [[d.imdb && 'IMDb ' + d.imdb, 'nf-imdb'], [d.year], [d.age && d.age + '+', 'nf-age'], [d.orig]].forEach(([t, c]) => { if (t) m.append(el('span', { class: c, text: t })); });
        $('.nf-hero-desc', hero).textContent = d.desc || '';
      }
      function restart() { clearInterval(timer); timer = setInterval(() => { if (!paused && !document.hidden && !hero.classList.contains('nf-vid-on')) show((cur + 1) % items.length); }, CFG.heroInterval); }
      hero.addEventListener('mouseenter', () => paused = true); hero.addEventListener('mouseleave', () => paused = false);
      $('.nf-hero-info', hero).addEventListener('click', () => Modal.open(items[cur].href));
      show(0); restart();
      return hero;
    }
