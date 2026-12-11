    /* ================= Folytatás: utoljára nézett rész + pozíció ================= */
    const fmtTime = t => { t = Math.max(0, Math.round(t)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
    const epOf = href => { const m = (href || '').match(/\/(\d+)_evad\/(\d+)_resz/); return m ? { s: +m[1], e: +m[2] } : null; };
    const Watch = {
      all() { return GMget('nf-watch', {}) || {}; },            // sorozatonként/filmenként az utolsó rész
      prog() { return GMget('nf-prog', {}) || {}; },            // részenként a pozíció
      norm: h => abs(h).replace(/[?#].*$/, '').replace(/\/?$/, '/'),
      progressOf(href) { const p = this.prog()[this.norm(href)]; return p && p.dur ? p.t / p.dur : 0; },
      save(slug, entry) {
        const w = this.all(); w[slug] = { ...(w[slug] || {}), ...entry, u: Date.now() };
        const ks = Object.keys(w); if (ks.length > 300) ks.sort((a, b) => w[a].u - w[b].u).slice(0, ks.length - 300).forEach(k => delete w[k]);
        GMset('nf-watch', w);
      },
      saveProg(href, t, dur) {
        const p = this.prog(); p[this.norm(href)] = { t: Math.round(t), dur: Math.round(dur), u: Date.now() };
        const keys = Object.keys(p); if (keys.length > 1500) keys.sort((a, b) => p[a].u - p[b].u).slice(0, keys.length - 1500).forEach(k => delete p[k]);
        GMset('nf-prog', p);
      },
      remove(slug) { if (slug.startsWith('x:')) return NF.ext.removeHistory(slug); const w = this.all(); delete w[slug]; GMset('nf-watch', w); },
      // Hova vigyen a „Folytatás”: a félbehagyott részre, vagy ha végignézted, a következőre
      resumeOf(w) {
        if (!w) return null;
        const finished = w.dur && w.t >= w.dur - 90;
        if (finished && w.next) { const n = w.nextEp || epOf(w.next); return { href: w.next, progress: 0, label: n ? `Következő: É${n.s}:R${n.e}` : 'Következő rész', sub: n ? `Következő: ${n.s}. évad ${n.e}. rész` : 'Következő rész' }; }
        if (finished && !w.next) return null;
        const e = (w.s ? { s: w.s, e: w.e } : epOf(w.href));
        return { href: w.href, progress: w.dur ? w.t / w.dur : 0, label: e ? `Folytatás É${e.s}:R${e.e}` : 'Folytatás', sub: e ? `${e.s}. évad ${e.e}. rész` + (w.t > 30 ? ` · ${fmtTime(w.t)}` : '') : (w.t > 30 ? fmtTime(w.t) : '') };
      },
      resume(d) { return d && d.slug ? this.resumeOf(this.all()[d.slug] || (d.slug.startsWith('x:') ? NF.ext.historyEntries()[d.slug] : null)) : null; },
      continueList(kind = 'all') {
        return Object.entries({ ...this.all(), ...NF.ext.historyEntries() }).sort((a, b) => b[1].u - a[1].u)
          .filter(([, w]) => kind === 'all' || (kind === 'film' ? w.film : !w.film)).slice(0, 24).map(([slug, w]) => {
          const r = this.resumeOf(w); if (!r) return null;
          // a Máshol-címek folytatása közvetlenül indul (data-play), nem az adatlapot nyitja
          return { slug, href: r.href, title: w.title || slug, img: w.img || `/borito/sorozat/${slug}_mid.jpg`, sub: r.sub, progress: r.progress, play: slug.startsWith('x:') };
        }).filter(Boolean);
      },
      // „Folytasd a nézést” + „Saját előzményeim” sorok; kind: 'all' | 'series' | 'film'
      personalRows(kind = 'all', extraContinue = []) {
        const out = [];
        const cw = this.continueList(kind);
        const slugs = new Set(cw.map(i => i.slug));
        const extra = extraContinue.filter(i => !slugs.has((i.href.match(/\/online\/([^/]+)/) || [])[1]));
        if (cw.length || extra.length) {
          const cwRow = row({ title: 'Folytasd a nézést', items: [...cw, ...extra], render: it => it.slug ? this.continueCard(it, () => { if (!cwRow.track.children.length) cwRow.remove(); }) : card(it) });
          out.push(cwRow);
        }
        if (this.historyList(kind).length) {
          const tabs = kind === 'all' ? el('div', { class: 'nf-tabs', role: 'group', 'aria-label': 'Előzmények szűrése' }) : null;
          const hRow = row({ title: 'Saját előzményeim', items: this.historyList(kind), tabs,
            render: it => this.continueCard(it, () => { if (!hRow.track.children.length) hRow.remove(); }) });
          if (tabs) [['all', 'Mind'], ['series', 'Sorozatok'], ['film', 'Filmek']].forEach(([k, label]) => {
            const b = el('button', { type: 'button', class: 'nf-tab', 'aria-pressed': k === 'all' ? 'true' : 'false', text: label });
            b.addEventListener('click', () => { $$('.nf-tab', tabs).forEach(x => x.setAttribute('aria-pressed', String(x === b))); const list = this.historyList(k);
              hRow.fill(list); if (!list.length) hRow.track.replaceChildren(el('p', { class: 'nf-b-lbl', style: 'padding:30px 0', text: k === 'film' ? 'Még nem néztél filmet.' : 'Még nem néztél sorozatot.' })); });
            tabs.append(b);
          });
          out.push(hRow);
        }
        return out;
      },
      // Saját előzmények: minden megnézett cím egyszer, a legutóbbi elöl (sorozat + film)
      historyList(kind = 'all') {
        const ago = u => { const d = Math.floor((Date.now() - u) / 864e5); return d <= 0 ? 'ma' : d === 1 ? 'tegnap' : d < 7 ? d + ' napja' : d < 30 ? Math.floor(d / 7) + ' hete' : Math.floor(d / 30) + ' hónapja'; };
        return Object.entries({ ...this.all(), ...NF.ext.historyEntries() }).sort((a, b) => b[1].u - a[1].u)
          .filter(([, w]) => kind === 'all' || (kind === 'film' ? w.film : !w.film)).slice(0, 40)
          .map(([slug, w]) => {
            const e = (w.s ? { s: w.s, e: w.e } : epOf(w.href)); const pr = w.dur ? w.t / w.dur : 0;
            return { slug, href: w.film || slug.startsWith('x:') ? w.href : `/online/${slug}/`, title: w.title || slug, img: w.img || `/borito/sorozat/${slug}_mid.jpg`,
              sub: (e ? `Utoljára: É${e.s}:R${e.e}` : 'Film') + ' · ' + ago(w.u), progress: pr >= 0.97 ? 1 : pr, badge: pr >= 0.97 ? 'MEGNÉZVE' : '' };
          });
      },
      continueCard(it, onEmpty) {
        const wrapEl = el('div', { class: 'nf-cw' }, [card(it)]);
        wrapEl.append(el('button', { type: 'button', class: 'nf-rm', 'aria-label': `${it.title} eltávolítása a listából`, title: 'Eltávolítás a listából', html: ICON.close,
          onclick: e => { e.preventDefault(); e.stopPropagation(); this.remove(it.slug); Mini.hide(); wrapEl.remove(); if (onEmpty) onEmpty(); } }));
        return wrapEl;
      },
    };

    // Híd a Videa-lejátszóhoz: az oldal saját `videaPlayer` objektumát egy oldal-kontextusú kis szkript éri el (a userscript-sandbox nem látja közvetlenül)
    const VP = {
      ready: false, seq: 0, wait: new Map(),
      inject() {
        if (this.ready) return; this.ready = true;
        addEventListener('nf-vp-res', e => { try { const r = JSON.parse(e.detail); const f = this.wait.get(r.id); if (f) { this.wait.delete(r.id); f(r); } } catch (_) {} });
        const code = `(function(){function P(){try{return typeof videaPlayer!=='undefined'?videaPlayer:null}catch(e){return null}}
          window.addEventListener('nf-vp-cmd',function(e){var d={};try{d=JSON.parse(e.detail)}catch(x){}var p=P(),r={id:d.id};
          try{if(!p){r.err='nop'}else if(d.cmd==='state'){r.t=+p.getCurrentTime()||0;r.dur=+p.getDuration()||0;r.playing=!!p.isPlaying()}
          else if(d.cmd==='seek'){p.seekTo(d.v);r.ok=1}}catch(x){r.err=String(x)}
          window.dispatchEvent(new CustomEvent('nf-vp-res',{detail:JSON.stringify(r)}))});})();`;
        const sc = document.createElement('script'); sc.textContent = code; (document.head || document.documentElement).append(sc); sc.remove();
      },
      call(cmd, v) {
        this.inject(); const id = ++this.seq;
        return new Promise(res => { this.wait.set(id, res); setTimeout(() => { if (this.wait.delete(id)) res(null); }, 800);
          dispatchEvent(new CustomEvent('nf-vp-cmd', { detail: JSON.stringify({ id, cmd, v }) })); });
      },
    };

    // Üzenet a lejátszó-ablaknak és annak beágyazott ablakainak (a nem saját domainű ablakok `frames` listája is bejárható)
    function postToPlayerFrames(msg) {
      const ifr = $('#video iframe'); if (!ifr || !ifr.contentWindow) return;
      const walk = (w, depth) => { try { w.postMessage(msg, '*'); } catch (e) {} if (depth > 3) return; try { for (let i = 0; i < w.frames.length; i++) walk(w.frames[i], depth + 1); } catch (e) {} };
      walk(ifr.contentWindow, 0);
    }
    function isPlayerFrame(src) {
      const ifr = $('#video iframe'); if (!ifr || !src) return false;
      const walk = (w, depth) => { if (w === src) return true; if (depth > 3) return false; try { for (let i = 0; i < w.frames.length; i++) if (walk(w.frames[i], depth + 1)) return true; } catch (e) {} return false; };
      return walk(ifr.contentWindow, 0);
    }

    function trackPlayer() {
      if (!$('#main_video')) return;
      const m = location.pathname.match(/^\/online\/([^/]+)\/?(?:(\d+)_evad\/(\d+)_resz\/?)?$/); if (!m) return;
      const slug = m[1], href = Watch.norm(location.href), ep = m[2] ? { s: +m[2], e: +m[3] } : null;
      const vc = $('#video_cim'); const raw = vc ? [...vc.childNodes].filter(n => n.nodeName !== 'A').map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim() : '';
      const filmH1 = $('#sorozat_adatlap_film h1');
      const title = ((raw.match(/^(.*?)\s*\d+\.\s*évad/i) || [])[1] || (filmH1 && filmH1.textContent) || raw || document.title).trim();
      const nextA = $('#kovetkezo-gyors'); const next = nextA && nextA.href && /_resz/.test(nextA.href) ? Watch.norm(nextA.href) : '';
      const ifr = $('#video iframe'); let host = ''; try { host = ifr ? new URL(ifr.src).host : ''; } catch (e) {}
      const saved = Watch.prog()[href];
      Watch.save(slug, { slug, href, title, img: `/borito/sorozat/${slug}_mid.jpg`, next, t: saved ? saved.t : 0, dur: saved ? saved.dur : 0, film: !ep, host });
      // ajánlóhoz: a cím műfajai és szereplői
      loadDetails(ep ? `/online/${slug}/` : location.href).then(d => { if (d) Watch.save(slug, { root: d.url, cats: d.cats.slice(0, 6).map(c => ({ ref: c.href, name: c.name, href: c.href })), cast: d.cast.slice(0, 5) }); });

      let resumed = !(saved && saved.t > 30 && (!saved.dur || saved.t < saved.dur - 60));
      let last = { t: 0, dur: 0, at: 0 }, lastSaved = 0, PB = null;
      const record = (t, dur, playing) => {
        if (!dur || dur < 60) return;
        last = { t, dur, at: Date.now() };
        if (!resumed) doResume(t);
        if (playing && t > 3) HO.playingHere();
        if (PB) PB.onPos(t, dur, playing);
        if (playing && t > 0 && Date.now() - lastSaved > 4000) { lastSaved = Date.now(); Watch.saveProg(href, t, dur); Watch.save(slug, { t: Math.round(t), dur: Math.round(dur) }); }
      };
      const seekAll = (t, exact) => { VP.call('seek', t); postToPlayerFrames({ nfCmd: 1, cmd: 'seek', t, exact: !!exact }); };
      const doResume = () => {
        resumed = true; seekAll(saved.t);
        toast(`<b>Folytatás ${fmtTime(saved.t)}-tól</b><br>Ott folytatod, ahol legutóbb abbahagytad.`, [['Elölről', () => seekAll(0)], ['Rendben', null, true]]);
        setTimeout(() => $('#nf-toast') && $('#nf-toast').remove(), 9000);
      };

      // 1) Videa: az oldal saját API-ja (híd)
      if (/videa\.hu$/.test(host)) {
        let tries = 0;
        const tick = async () => {
          const r = await VP.call('state');
          if (r && !r.err && r.dur) record(r.t, r.dur, r.playing);
          else if (++tries > 120) return;
          setTimeout(tick, r && r.dur ? 5000 : 1000);
        };
        setTimeout(tick, 1500);
      }
      // 2) Minden lejátszó (Videa, ok.ru, Indavideo, videopark, YouTube): a beágyazott ablakban futó ügynök üzenetei
      addEventListener('message', e => {
        const d = e.data; if (!d || d.nfAgent !== 1 || !isPlayerFrame(e.source)) return;
        if (d.kind === 'pos') record(+d.t || 0, +d.dur || 0, !!d.playing);
        else if (d.kind === 'gone') HO.gone(typeof d.msg === 'string' ? d.msg.slice(0, 160) : '');
        else if (d.kind === 'noembed') HO.show(typeof d.url === 'string' && /^https:\/\/(www\.)?videa\.hu\/videok\//.test(d.url) ? d.url : '');
      });
      // „csak a videa.hu-n nézhető” videók: átvezetés a videa.hu-s oldalra
      const HO = NF.handoff.attach({ host: (ifr && ifr.parentElement) || $('#video') || $('#main_video'), info: async () => {
        const dd = await Promise.race([loadDetails(ep ? `/online/${slug}/` : location.href), new Promise(r => setTimeout(r, 2500))]).catch(() => null);
        const nm2 = next.match(/\/(\d+)_evad\/(\d+)_resz/);
        return { slug, href, title, orig: (dd && dd.orig) || '', year: (dd && dd.year) || '', src: ifr ? ifr.src : '', s: ep ? ep.s : 0, e: ep ? ep.e : 0, next, nextEp: nm2 ? { s: +nm2[1], e: +nm2[2] } : null, isFilm: !ep, imdb: (dd && dd.imdbId) || '', t: (Watch.prog()[href] || {}).t || 0 };
      } });
      // kilépéskor az utolsó ismert pozíció mentése (szinkron, nem kell várni a lejátszóra)
      const flush = () => { if (last.dur && last.t > 0) { Watch.saveProg(href, last.t, last.dur); Watch.save(slug, { t: Math.round(last.t), dur: Math.round(last.dur) }); } };
      addEventListener('pagehide', flush);
      document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
      // részváltás után: a lejátszó magától indul (telefonon némítva, ha a böngésző hanggal nem engedi)
      if (NF.playback.wantAutoplay()) NF.playback.autostart(postToPlayerFrames);
      if (ep) NF.playback.markEpisodeLinks(h => { try { const u = new URL(h); return u.host === location.host && /^\/online\/([^/]+)\/\d+_evad\/\d+_resz\/?$/.test(u.pathname) && u.pathname.split('/')[2] === slug; } catch (e) { return false; } });
      // Bevezető átugrása + automatikus következő rész (közös modul)
      const nm = next.match(/\/(\d+)_evad\/(\d+)_resz/);
      PB = NF.playback.attach({ host: (ifr && ifr.parentElement) || $('#video') || $('#main_video'), imdbP: loadDetails(ep ? `/online/${slug}/` : location.href).then(d => d && d.imdbId),
        s: ep ? ep.s : 0, e: ep ? ep.e : 0, title, next, nextEp: nm ? { s: +nm[1], e: +nm[2] } : null, isFilm: !ep, seek: seekAll, flush, toast });

      // kép a képben (részváltással), eredeti nyelv (111movies), felirat (SubtitleCat)
      const frame = () => $('#video iframe');
      const epOf = u => { const x = String(u).match(/\/online\/([^/]+)\/?(?:(\d+)_evad\/(\d+)_resz)?/); return x ? { slug: x[1], s: x[2] ? +x[2] : 0, e: x[3] ? +x[3] : 0 } : null; };
      const nextEpOf = u => { const x = String(u || '').match(/\/(\d+)_evad\/(\d+)_resz/); return x ? { s: +x[1], e: +x[2] } : null; };
      const resolve = async url => {
        const u = abs(url), doc = await fetchDoc(u), p = epOf(u); if (!p) return null;
        const f = [...doc.querySelectorAll('#video iframe, #videa_player_iframe')].find(x => x.getAttribute('src')); const nA = doc.querySelector('#kovetkezo-gyors');
        const vcd = doc.querySelector('#video_cim'); const rawT = vcd ? [...vcd.childNodes].filter(n => n.nodeName !== 'A').map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim() : '';
        const dd = await loadDetails(p.s ? `/online/${p.slug}/` : u).catch(() => null);
        const nx = nA && nA.getAttribute('href') && /_resz/.test(nA.getAttribute('href')) ? Watch.norm(abs(nA.getAttribute('href'))) : '';
        return { href: Watch.norm(u), slug: p.slug, title: (dd && dd.title) || ((rawT.match(/^(.*?)\s*\d+\.\s*évad/i) || [])[1]) || rawT || p.slug, orig: (dd && dd.orig) || '', s: p.s, e: p.e, isFilm: !p.s,
          next: nx, nextEp: nextEpOf(nx), imdb: (dd && dd.imdbId) || '', img: `/borito/sorozat/${p.slug}_mid.jpg`, src: f ? abs(f.getAttribute('src')) : '' };
      };
      Promise.race([loadDetails(ep ? `/online/${slug}/` : location.href), new Promise(r => setTimeout(r, 3000))]).catch(() => null).then(dd => {
        NF.media.controller({
          sourceChanged: HO.sourceChanged,
          ctx: { href, slug, title, orig: (dd && dd.orig) || '', s: ep ? ep.s : 0, e: ep ? ep.e : 0, isFilm: !ep, next, nextEp: nextEpOf(next), imdb: (dd && dd.imdbId) || '', img: `/borito/sorozat/${slug}_mid.jpg`, src: ifr ? ifr.src : '' },
          frame, host: () => (frame() && frame().parentElement) || $('#video'), resolve,
          save: (c, t, dur) => { Watch.saveProg(c.href, t, dur); Watch.save(c.slug, { slug: c.slug, href: c.href, title: c.title, img: c.img, next: c.next, film: c.isFilm, t: Math.round(t), dur: Math.round(dur) }); },
          prog: h => Watch.prog()[Watch.norm(h)] || null, seek: seekAll, toast,
          ...toolbarMedia,
        });
      });
    }

    function toast(html, actions) {
      $('#nf-toast')?.remove();
      const t = el('div', { id: 'nf-toast', role: 'status', html: '<div></div>' }); t.firstChild.innerHTML = html;
      const row = el('div', { class: 'nf-ta' });
      (actions || [['Rendben', null, true]]).forEach(([label, fn, pri]) => row.append(el('button', { type: 'button', class: pri ? 'nf-pri' : '', text: label, onclick: () => { t.remove(); if (fn) fn(); } })));
      t.append(row); document.body.append(t);
      if (!actions) setTimeout(() => t.remove(), 9000);
    }
    function setupTrailers() {
      if (Trailer.ready()) ['https://www.youtube-nocookie.com', 'https://i.ytimg.com', 'https://www.google.com'].forEach(h => {
        if (!document.querySelector(`link[rel=preconnect][href="${h}"]`)) document.head.append(el('link', { rel: 'preconnect', href: h, crossorigin: '' }));
      });
      // TMDB forrásmegjelölés (kötelező)
      const f = $('#footer');
      if (f && Trailer.ready() && !$('.nf-tmdb', f)) f.append(el('div', { class: 'nf-tmdb' }, [
        el('img', { src: 'https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg', alt: 'TMDB' }),
        'This product uses the TMDB API but is not endorsed or certified by TMDB.',
      ]));
    }

