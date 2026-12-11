    /* ================= Folytatás: utoljára nézett rész + pozíció ================= */
    const fmtTime = t => { t = Math.max(0, Math.round(t)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
    const Watch = {
      all() { return GMget('nf-watch', {}) || {}; },            // sorozatonként/filmenként az utolsó rész
      prog() { return GMget('nf-prog', {}) || {}; },            // részenként a pozíció
      norm: h => abs(h).replace(/[?#].*$/, '').replace(/\/+$/, ''),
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
        if (finished && w.next) { const n = w.nextEp; return { href: w.next, progress: 0, e: n, label: n ? `Következő: É${n.s}:R${n.e}` : 'Következő rész', sub: n ? `Következő: ${n.s}. évad ${n.e}. rész` : 'Következő rész' }; }
        if (finished && !w.next) return null;
        const e = w.s ? { s: w.s, e: w.e } : null;
        return { href: w.href, progress: w.dur ? w.t / w.dur : 0, e, label: e ? `Folytatás É${e.s}:R${e.e}` : 'Folytatás', sub: e ? `${e.s}. évad ${e.e}. rész` + (w.t > 30 ? ` · ${fmtTime(w.t)}` : '') : (w.t > 30 ? fmtTime(w.t) : '') };
      },
      resume(d) { return d && d.slug ? this.resumeOf(this.all()[d.slug] || (d.slug.startsWith('x:') ? NF.ext.historyEntries()[d.slug] : null)) : null; },
      continueList(kind = 'all') {
        return Object.entries({ ...this.all(), ...NF.ext.historyEntries() }).sort((a, b) => b[1].u - a[1].u)
          .filter(([, w]) => kind === 'all' || (kind === 'film' ? w.film : !w.film)).slice(0, 24).map(([slug, w]) => {
            const r = this.resumeOf(w); if (!r) return null;
            return { slug, href: r.href, title: w.title || '?', img: w.img, sub: r.sub, progress: r.progress, play: true, series: !w.film, noKind: true };
          }).filter(Boolean);
      },
      // „Folytasd a nézést” + „Saját előzményeim” sorok; kind: 'all' | 'series' | 'film'
      personalRows(kind = 'all') {
        const out = [];
        const cw = this.continueList(kind);
        if (cw.length) {
          const cwRow = row({ title: 'Folytasd a nézést', items: cw, render: it => this.continueCard(it, () => { if (!cwRow.track.children.length) cwRow.remove(); }) });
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
      // Saját előzmények: minden megnézett cím egyszer, a legutóbbi elöl
      historyList(kind = 'all') {
        const ago = u => { const d = Math.floor((Date.now() - u) / 864e5); return d <= 0 ? 'ma' : d === 1 ? 'tegnap' : d < 7 ? d + ' napja' : d < 30 ? Math.floor(d / 7) + ' hete' : Math.floor(d / 30) + ' hónapja'; };
        return Object.entries({ ...this.all(), ...NF.ext.historyEntries() }).sort((a, b) => b[1].u - a[1].u)
          .filter(([, w]) => kind === 'all' || (kind === 'film' ? w.film : !w.film)).slice(0, 40)
          .map(([slug, w]) => {
            const pr = w.dur ? w.t / w.dur : 0;
            return { slug, href: w.href, title: w.title || '?', img: w.img, series: !w.film, noKind: true,
              sub: (w.s ? `Utoljára: É${w.s}:R${w.e}` : 'Film') + ' · ' + ago(w.u), progress: pr >= 0.97 ? 1 : pr, badge: pr >= 0.97 ? 'MEGNÉZVE' : '' };
          });
      },
      continueCard(it, onEmpty) {
        const wrapEl = el('div', { class: 'nf-cw' }, [card(it)]);
        wrapEl.append(el('button', { type: 'button', class: 'nf-rm', 'aria-label': `${it.title} eltávolítása a listából`, title: 'Eltávolítás a listából', html: ICON.close,
          onclick: e => { e.preventDefault(); e.stopPropagation(); this.remove(it.slug); Mini.hide(); wrapEl.remove(); if (onEmpty) onEmpty(); } }));
        return wrapEl;
      },
    };

    // Üzenet a lejátszó-ablaknak és annak beágyazott ablakainak
    const playerFrame = () => $('#movie-frame') || $('#film-block iframe');
    function postToPlayerFrames(msg) {
      const ifr = playerFrame(); if (!ifr || !ifr.contentWindow) return;
      const walk = (w, depth) => { try { w.postMessage(msg, '*'); } catch (e) {} if (depth > 3) return; try { for (let i = 0; i < w.frames.length; i++) walk(w.frames[i], depth + 1); } catch (e) {} };
      walk(ifr.contentWindow, 0);
    }
    function isPlayerFrame(src) {
      const ifr = playerFrame(); if (!ifr || !src || !ifr.contentWindow) return false;
      const walk = (w, depth) => { if (w === src) return true; if (depth > 3) return false; try { for (let i = 0; i < w.frames.length; i++) if (walk(w.frames[i], depth + 1)) return true; } catch (e) {} return false; };
      return walk(ifr.contentWindow, 0);
    }

