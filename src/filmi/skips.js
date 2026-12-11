    /* ================= Átugrási időpontok: TheIntroDB (bevezető, előzmények, stáblista, előzetes) ================= */
    const Skip = {
      mode() { const m = GMget('nf-skipintro', 'button'); return /^(button|auto|off)$/.test(m) ? m : 'button'; }, // gomb | automatikus | ki
      get(imdb, s, e) {
        if (!imdb || typeof GM_xmlhttpRequest !== 'function') return Promise.resolve(null);
        const key = imdb + (s ? `:${s}:${e}` : '');
        const hit = (GMget('nf-seg', {}) || {})[key];
        if (hit && Date.now() - hit.t < (hit.d ? 14 : 3) * 864e5) return Promise.resolve(hit.d);
        return new Promise(res => GM_xmlhttpRequest({
          method: 'GET', timeout: 10000, responseType: 'json', headers: { accept: 'application/json' },
          url: 'https://api.theintrodb.org/v2/media?imdb_id=' + encodeURIComponent(imdb) + (s ? `&season=${s}&episode=${e}` : ''),
          onload: r => {
            let j = r.response; try { if (!j || typeof j !== 'object') j = JSON.parse(r.responseText); } catch (x) { j = null; }
            const d = r.status === 200 && j && !j.error ? { intro: j.intro || [], recap: j.recap || [], credits: j.credits || [], preview: j.preview || [] } : null;
            if (r.status === 200 || r.status === 404) { // csak a végleges választ tárolja (hálózati hibát, 429-et nem)
              const c = GMget('nf-seg', {}) || {}; c[key] = { d, t: Date.now() };
              const ks = Object.keys(c); if (ks.length > 2000) ks.sort((a, b) => c[a].t - c[b].t).slice(0, ks.length - 2000).forEach(k => delete c[k]);
              GMset('nf-seg', c);
            }
            res(d);
          },
          onerror: () => res(null), ontimeout: () => res(null),
        }));
      },
    };

    function trackPlayer(d) {
      if (!d || !$('#film-block')) return;
      const href = Watch.norm(location.href);
      const saved = Watch.prog()[href];
      Watch.save(d.slug, { root: d.play, cats: d.cats.filter(c => c.id).slice(0, 6).map(c => ({ ref: 'c' + c.id, id: c.id, name: c.name })), cast: d.cast.slice(0, 5) });
      Watch.save(d.slug, { href, title: d.title, img: d.img, s: d.cur ? d.cur.s : 0, e: d.cur ? d.cur.e : 0, next: d.next ? Watch.norm(d.next) : '', nextEp: d.nextEp,
        t: saved ? saved.t : 0, dur: saved ? saved.dur : 0, film: d.isFilm, host: d.host });
      let resumed = !(saved && saved.t > 30 && (!saved.dur || saved.t < saved.dur - 60));
      let last = { t: 0, dur: 0 }, lastSaved = 0;
      const seekAll = (t, exact) => postToPlayerFrames({ nfCmd: 1, cmd: 'seek', t, exact: !!exact });
      const doResume = () => {
        resumed = true; seekAll(saved.t);
        toast(`<b>Folytatás ${fmtTime(saved.t)}-tól</b><br>Ott folytatod, ahol legutóbb abbahagytad.`, [['Elölről', () => seekAll(0)], ['Rendben', null, true]]);
        setTimeout(() => $('#nf-toast') && $('#nf-toast').remove(), 9000);
      };
      const record = (t, dur, playing) => {
        if (!dur || dur < 60) return;
        last = { t, dur };
        if (!resumed) doResume();
        if (playing && t > 3) HO.playingHere();
        onPos(t, dur, playing);
        if (playing && t > 0 && Date.now() - lastSaved > 4000) { lastSaved = Date.now(); Watch.saveProg(href, t, dur); Watch.save(d.slug, { t: Math.round(t), dur: Math.round(dur) }); }
      };
      // ok.ru, Videa, Indavideo: a beágyazott ablakban futó ügynök üzenetei
      addEventListener('message', e => {
        const m = e.data; if (!m || m.nfAgent !== 1 || !isPlayerFrame(e.source)) return;
        if (m.kind === 'pos') record(+m.t || 0, +m.dur || 0, !!m.playing);
        else if (m.kind === 'gone') HO.gone(typeof m.msg === 'string' ? m.msg.slice(0, 160) : '');
        else if (m.kind === 'noembed') HO.show(typeof m.url === 'string' && /^https:\/\/(www\.)?videa\.hu\/videok\//.test(m.url) ? m.url : '');
      });
      const flush = () => { if (last.dur && last.t > 0) { Watch.saveProg(href, last.t, last.dur); Watch.save(d.slug, { t: Math.round(last.t), dur: Math.round(last.dur) }); } };
      // részváltás után: a lejátszó magától indul (telefonon némítva, ha a böngésző hanggal nem engedi)
      if (NF.playback.wantAutoplay()) NF.playback.autostart(postToPlayerFrames);
      // „csak a videa.hu-n nézhető” videók: átvezetés a videa.hu-s oldalra
      const HO = NF.handoff.attach({ host: $('#film-block'), info: () => ({ slug: d.slug, href, title: d.title, orig: d.orig || '', year: d.year || '',
        src: (() => { const f = playerFrame(); return f ? (f.getAttribute('src') || f.getAttribute('data-src') || '') : ''; })(), s: d.cur ? d.cur.s : 0, e: d.cur ? d.cur.e : 0,
        next: d.next ? Watch.norm(d.next) : '', nextEp: d.nextEp, isFilm: d.isFilm, imdb: d.imdbId || '', t: (Watch.prog()[href] || {}).t || 0 }) });
      // kép a képben (részváltással), eredeti nyelv (111movies), felirat (SubtitleCat)
      const toCtx = (dd, url) => ({ href: Watch.norm(url), slug: dd.slug, title: dd.title, orig: dd.orig || '', s: dd.cur ? dd.cur.s : 0, e: dd.cur ? dd.cur.e : 0, isFilm: dd.isFilm,
        next: dd.next ? Watch.norm(dd.next) : '', nextEp: dd.nextEp, imdb: dd.imdbId || '', img: dd.img || '', src: dd.src || '' });
      const curSrc = (() => { const f = playerFrame(); const v = f ? (f.getAttribute('data-src') || f.getAttribute('src') || '') : ''; try { return v ? new URL(v, location.origin).href : ''; } catch (e) { return ''; } })();
      NF.media.controller({
        ctx: { ...toCtx(d, location.href), src: curSrc || d.src || '' }, sourceChanged: HO.sourceChanged, frame: playerFrame, host: () => $('#film-block'),
        resolve: async url => { let dd = await loadDetails(url); if (!dd || !dd.src) { const doc = await fetchDoc(abs(url)); dd = parseDetails(doc, abs(url)); } return dd ? toCtx(dd, url) : null; },
        save: (c, t, dur) => { Watch.saveProg(c.href, t, dur); Watch.save(c.slug, { href: c.href, title: c.title, img: c.img || undefined, s: c.s, e: c.e, next: c.next, nextEp: c.nextEp, film: c.isFilm, t: Math.round(t), dur: Math.round(dur) }); },
        prog: h => Watch.prog()[Watch.norm(h)] || null, seek: seekAll, toast,
        ...toolbarMedia,
      });

      // Átugrás-gomb és „Következő rész” doboz a lejátszó fölött
      const fb = $('#film-block');
      const skipBtn = el('button', { type: 'button', class: 'nf-skip', hidden: '' });
      const nextBox = el('div', { class: 'nf-next', hidden: '', role: 'dialog', 'aria-label': 'Következő rész' });
      fb.append(skipBtn, nextBox);
      let segs = null, nextDismissed = false, countdownT = null;
      const done = new Set();
      Skip.get(d.imdbId, d.cur ? d.cur.s : 0, d.cur ? d.cur.e : 0).then(x => { segs = x; });
      const LABEL = { intro: 'Bevezető átugrása', recap: 'Előzmények átugrása', preview: 'Előzetes átugrása' };
      function ranges(dur) {
        if (!segs) return [];
        const out = [];
        ['recap', 'intro', 'preview'].forEach(k => (segs[k] || []).forEach((x, i) => {
          const st = (x.start_ms || 0) / 1000, en = Math.min(x.end_ms == null ? dur : x.end_ms / 1000, dur - 1);
          if (en - st >= 3 && st < dur - 5) out.push({ id: k + i, k, st, en, label: LABEL[k] });
        }));
        return out;
      }
      // a magyar feltöltés néha rövidebb az eredetinél: ha a stáblista ideje nem fér bele, az utolsó 20 mp a jelzés
      function creditsAt(dur) {
        const c = segs && segs.credits && segs.credits[0];
        const st = c && c.start_ms != null ? c.start_ms / 1000 : 0;
        return st && st < dur - 8 && st > dur * 0.6 ? st : dur - 20;
      }
      function onPos(t, dur, playing) {
        const mode = Skip.mode();
        let r = null;
        if (mode !== 'off') r = ranges(dur).find(x => t >= x.st - 0.5 && t < x.en - 1.5 && !done.has(x.id)) || null;
        if (r && mode === 'auto') {
          done.add(r.id); skipBtn.hidden = true; seekAll(r.en, true);
          const back = r.st;
          toast(`<b>${r.k === 'intro' ? 'Bevezető' : r.k === 'recap' ? 'Előzmények' : 'Előzetes'} átugorva</b>`, [['Vissza', () => seekAll(back, true)], ['Rendben', null, true]]);
          setTimeout(() => $('#nf-toast') && $('#nf-toast').remove(), 6000);
        } else if (r) {
          if (skipBtn.hidden || skipBtn.dataset.id !== r.id) {
            skipBtn.dataset.id = r.id; skipBtn.innerHTML = r.label + ICON.right; skipBtn.hidden = false;
            skipBtn.onclick = () => { done.add(r.id); skipBtn.hidden = true; seekAll(r.en, true); };
          }
        } else skipBtn.hidden = true;
        if (!d.isFilm && d.next && !nextDismissed) {
          if (t >= creditsAt(dur) && t < dur - 0.5) showNext(playing); else hideNext();
        }
      }
      function showNext(playing) {
        const auto = NF.playback.autoNext(href) && playing;
        if (!nextBox.hidden) { if (!auto && countdownT) { clearTimeout(countdownT); countdownT = null; const b = $('.nf-next-bar i', nextBox); if (b) { b.style.transition = 'none'; b.style.width = '0'; } } else if (auto && !countdownT) startCountdown(); return; }
        const label = d.nextEp ? `${d.nextEp.s}. évad ${d.nextEp.e}. rész` : 'Következő rész';
        nextBox.replaceChildren(el('div', { class: 'nf-next-k', text: 'Következik' }), el('div', { class: 'nf-next-t', text: `${d.title} · ${label}` }),
          el('div', { class: 'nf-next-a' }, [el('a', { class: 'nf-pbtn nf-pri', href: d.next, html: ICON.play + '<span>Következő rész</span>', onclick: () => { NF.playback.markAutoplay(d.next); flush(); } }),
            el('button', { type: 'button', class: 'nf-pbtn', text: 'Stáblista nézése', onclick: () => { nextDismissed = true; hideNext(); } })]),
          el('div', { class: 'nf-next-bar' }, [el('i')]));
        nextBox.hidden = false;
        if (auto) startCountdown();
      }
      function startCountdown() {
        const bar = $('.nf-next-bar i', nextBox); clearTimeout(countdownT);
        bar.style.transition = 'none'; bar.style.width = '0';
        requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = 'width 10s linear'; bar.style.width = '100%'; }));
        countdownT = setTimeout(() => { if (!nextBox.hidden && !nextDismissed && NF.playback.autoNext(href)) { NF.playback.advanceSleep(href, Watch.norm(d.next)); NF.playback.markAutoplay(d.next); flush(); location.href = d.next; } }, 10000);
      }
      function hideNext() { if (nextBox.hidden) return; nextBox.hidden = true; clearTimeout(countdownT); countdownT = null; }
      addEventListener('pagehide', flush);
      document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
    }

    function toast(html, actions) {
      $('#nf-toast')?.remove();
      const t = el('div', { id: 'nf-toast', role: 'status', html: '<div></div>' }); t.firstChild.innerHTML = html;
      const r = el('div', { class: 'nf-ta' });
      (actions || [['Rendben', null, true]]).forEach(([label, fn, pri]) => r.append(el('button', { type: 'button', class: pri ? 'nf-pri' : '', text: label, onclick: () => { t.remove(); if (fn) fn(); } })));
      t.append(r); document.body.append(t);
      if (!actions) setTimeout(() => t.remove(), 9000);
    }
    function setupTrailers() {
      if (Trailer.ready()) ['https://www.youtube-nocookie.com', 'https://i.ytimg.com', 'https://image.tmdb.org'].forEach(h => {
        if (!document.querySelector(`link[rel=preconnect][href="${h}"]`)) document.head.append(el('link', { rel: 'preconnect', href: h, crossorigin: '' }));
      });
      // TMDB forrásmegjelölés (kötelező)
      const f = $('#footer');
      if (f && ROUTE === 'video' && !$('.nf-tidb', f)) f.append(el('div', { class: 'nf-tmdb nf-tidb' }, ['Átugrási időpontok: ', el('a', { href: 'https://theintrodb.org', target: '_blank', rel: 'noopener', text: 'TheIntroDB' }), ' (közösségi adatbázis)']));
      if (f && Trailer.ready() && !$('.nf-tmdb:not(.nf-tidb)', f)) f.append(el('div', { class: 'nf-tmdb' }, [
        el('img', { src: 'https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg', alt: 'TMDB' }),
        'This product uses the TMDB API but is not endorsed or certified by TMDB.',
      ]));
    }

