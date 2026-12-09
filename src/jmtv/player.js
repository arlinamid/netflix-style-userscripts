    /* ================= Lejátszó ================= */
    function buildPlayer() {
      const mv = $('#main_video'); if (!mv) return;
      document.documentElement.classList.add('nf-player'); mv.parentElement.classList.add('nf-player-wrap');
      const vc = $('#video_cim'), nav = $('#navigacio');
      if (vc && nav && !$('#nf-titlebar')) {
        const up = vc.querySelector('a');
        const raw = [...vc.childNodes].filter(n => n !== up).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
        const m = raw.match(/^(.*?)\s*(\d+)\.\s*évad\s*(\d+)\.\s*rész/i);
        const left = el('div', {}, [el('h1', { text: m ? m[1] : raw })]);
        if (m) { left.append(el('div', { class: 'nf-ep' }, [el('strong', { text: `${m[2]}. évad` }), el('strong', { text: `${m[3]}. rész` })])); document.title = `${m[1]} · É${m[2]} R${m[3]}`; }
        const bar = el('div', { id: 'nf-titlebar' }, [left]);
        if (up) bar.append(el('div', { class: 'nf-uploader' }, ['Feltöltő: ', up.cloneNode(true)]));
        nav.before(bar);
      }
      const nc = $('#navcont');
      const natives = nc ? $$('a', nc) : [];
      const prev = natives.find(a => /előző/i.test(a.getAttribute('info') || ''));
      const next = nc?.querySelector('#kovetkezo-gyors, .kovetkezo, .elso');
      const detail = nc?.querySelector('.adatlap'), random = nc?.querySelector('.random'), upload = nc?.querySelector('.feltolt');
      const auto = nc?.querySelector('#aut_play'), sleep = nc?.querySelector('#lapozmen');
      const actions = { details: detail?.href || (() => $('#nf-vdetail')?.scrollIntoView({ behavior: 'smooth' })), theater: toggleTheater };
      if (/_resz\/?$/.test(location.pathname)) Object.assign(actions, {
        prev: prev?.href || null, next: next?.href || null,
        episodes: () => ($('#nf-vdetail .nf-d-eps') || $('#navigacio3'))?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
        random: random?.href || null, auto: auto ? () => auto.click() : null, sleep: sleep ? () => sleep.click() : null,
      });
      else if (next?.href) actions.next = next.href;
      if (upload?.href) actions.upload = upload.href;
      const tools = playerToolbar(actions);
      const titlebar = $('#nf-titlebar');
      if (titlebar) titlebar.append(tools); else (nav || mv).after(tools);
      for (const [key, node] of Object.entries({ prev, next, details: detail, random, auto, sleep, upload })) {
        if (!node || !actions[key]) continue;
        node.dataset.nfDelegate = '';
        if (key !== 'auto' && key !== 'sleep') continue;
        const button = tools.querySelector(`[data-action="${key}"]`);
        const sync = () => {
          const state = node.textContent.trim();
          button.title = node.getAttribute('info') || (key === 'auto' ? 'Automatikus lejátszás' : 'Alvó mód');
          button.setAttribute('aria-label', (key === 'sleep' ? 'Alvó mód – ' : '') + button.title);
          if (key === 'sleep' && /^[1-3]$/.test(state)) button.dataset.count = state; else delete button.dataset.count;
          button.setAttribute('aria-pressed', String(key === 'sleep' ? !!button.dataset.count : state === 'A'));
        };
        sync(); new MutationObserver(sync).observe(node, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['info'] });
      }
      if (nc) nc.append(el('div', { class: 'nf-keys', html: '<kbd>N</kbd> következő &nbsp; <kbd>P</kbd> előző &nbsp; <kbd>T</kbd> mozi mód &nbsp; <kbd>/</kbd> keresés' }));
      if (store.get('nf-theater', false)) document.documentElement.classList.add('nf-theater');
      buildPlayerDetail();
      const findNav = re => $$('#navcont a').find(a => re.test((a.getAttribute('info') || '') + ' ' + a.className + ' ' + a.textContent));
      addEventListener('keydown', e => {
        const t = e.target;
        if (document.documentElement.classList.contains('nf-searching') || document.documentElement.classList.contains('nf-modal') || e.ctrlKey || e.metaKey || e.altKey || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
        const k = e.key.toLowerCase();
        if (k === 'n') { const a = $('#kovetkezo-gyors') || findNav(/következő/i); if (a && a.href) { NF.playback.markAutoplay(a.href); location.href = a.href; } }
        else if (k === 'p') { const a = findNav(/előző/i); if (a && a.href) { NF.playback.markAutoplay(a.href); location.href = a.href; } }
        else if (k === 't') toggleTheater();
        else if (k === 'escape' && document.documentElement.classList.contains('nf-theater')) toggleTheater();
      });
    }
    // a lejátszó alatti adatblokk: filmnél az oldal saját adatlapjából, résznél a sorozat adatlapjából (gyorsítótárból)
    function buildPlayerDetail() {
      if ($('#nf-vdetail')) return;
      const filmBox = $('#sorozat_adatlap_film');
      const m = location.pathname.match(/^\/online\/([^/]+)\/\d+_evad\//);
      const dp = filmBox ? Promise.resolve(parseDetails(document, location.href)) : m ? loadDetails(`/online/${m[1]}/`) : Promise.resolve(null);
      dp.then(d => {
        if (!d || $('#nf-vdetail')) return;
        const anchor = $('#navigacio3') || $('#navigacio') || $('#video'); if (!anchor) return;
        if (filmBox && !$('#nf-titlebar')) {
          const left = el('div', {}, [el('h1', { text: d.title })]);
          const meta = [d.year, d.imdb ? 'IMDb ' + d.imdb : ''].filter(Boolean);
          if (meta.length) left.append(el('div', { class: 'nf-ep' }, meta.map(t => el('strong', { text: t }))));
          const bar = el('div', { id: 'nf-titlebar' }, [left]);
          // a gombsor már kint van (a buildPlayer a navigáció után tette, mert akkor még nem volt címsor): ide, a cím mellé
          const tools = $('#nf-player-tools'); if (tools) bar.append(tools);
          ($('#navigacio') || anchor).before(bar);
          document.title = d.title + ' · JobbMintATv';
        }
        anchor.after(el('div', { id: 'nf-vdetail' }, [renderDetail(d, { page: true, currentHref: location.href, inPlayer: true })]));
        document.documentElement.classList.add('nf-vdet');
      }).catch(() => {});
    }
    function toggleTheater() {
      const on = document.documentElement.classList.toggle('nf-theater');
      store.set('nf-theater', on);
      if (on) scrollTo({ top: 0, behavior: 'smooth' });
    }

