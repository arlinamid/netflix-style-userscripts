    /* ================= Előzetesek + háttérképek: TMDB → YouTube ================= */
    const Trailer = {
      key() { return String(GMget('tmdbKey', '') || '').trim(); },
      enabled() { return CFG.trailers && GMget('nf-trailers', true) !== false; },
      ready() { return this.enabled() && !!this.key() && typeof GM_xmlhttpRequest === 'function'; },
      // automatikus indítás csak, ha nincs kérve mozgáscsökkentés / adatforgalom-takarékosság
      auto() { return !MOBILE && this.ready() && !matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData); },
      req(path) {
        const k = this.key(); const v4 = k.length > 40; // a v4 "Read Access Token" hosszú JWT, a v3 kulcs 32 karakter
        const url = 'https://api.themoviedb.org/3' + path + (v4 ? '' : (path.includes('?') ? '&' : '?') + 'api_key=' + encodeURIComponent(k));
        return new Promise((resolve, reject) => GM_xmlhttpRequest({
          method: 'GET', url, timeout: 10000, responseType: 'json',
          headers: v4 ? { Authorization: 'Bearer ' + k, accept: 'application/json' } : { accept: 'application/json' },
          onload: r => { if (r.status >= 200 && r.status < 300) { try { resolve(typeof r.response === 'object' && r.response ? r.response : JSON.parse(r.responseText)); } catch (e) { reject(e); } } else reject(new Error('HTTP ' + r.status)); },
          onerror: () => reject(new Error('hálózati hiba')), ontimeout: () => reject(new Error('időtúllépés')),
        }));
      },
      pending: new Map(),
      cached(imdbId) {
        if (!imdbId || !this.ready()) return null;
        const hit = (GMget('nf-tr', {}) || {})[imdbId];
        return hit && Date.now() - hit.t < ((hit.k || hit.bd) ? 60 : 7) * 864e5 ? hit : null;
      },
      // { k: YouTube-kulcs vagy null, bd: háttérkép útvonala vagy null }
      meta(imdbId) {
        if (!this.ready() || !imdbId) return Promise.resolve(null);
        const hit = this.cached(imdbId); if (hit) return Promise.resolve(hit);
        if (this.pending.has(imdbId)) return this.pending.get(imdbId);
        const pr = (async () => {
          const f = await this.req(`/find/${imdbId}?external_source=imdb_id`);
          const tv = (f.tv_results || [])[0], mv = (f.movie_results || [])[0], ep = (f.tv_episode_results || [])[0];
          let t = tv ? ['tv', tv.id] : mv ? ['movie', mv.id] : ep ? ['tv', ep.show_id] : null;
          let key = null, bd = (tv || mv || {}).backdrop_path || null;
          if (t) {
            const v = await this.req(`/${t[0]}/${t[1]}/videos?include_video_language=hu,en,null`);
            const score = x => (x.iso_639_1 === 'hu' ? 100 : 0) + (x.type === 'Trailer' ? 40 : x.type === 'Teaser' ? 20 : 0) + (x.official ? 10 : 0) + (Date.parse(x.published_at) || 0) / 1e13;
            const best = (v.results || []).filter(x => x.site === 'YouTube' && /^[\w-]{11}$/.test(x.key) && /Trailer|Teaser/.test(x.type)).sort((a, b) => score(b) - score(a))[0];
            key = best ? best.key : null;
            if (!bd && ep) { try { const s = await this.req(`/tv/${ep.show_id}`); bd = s.backdrop_path || null; } catch (e) {} }
          }
          const c2 = GMget('nf-tr', {}) || {}; c2[imdbId] = { k: key, bd, t: Date.now() };
          const ids = Object.keys(c2); if (ids.length > 900) ids.sort((a, b) => c2[a].t - c2[b].t).slice(0, ids.length - 900).forEach(x => delete c2[x]);
          GMset('nf-tr', c2);
          return c2[imdbId];
        })().catch(e => { if (/HTTP 401/.test(e.message)) toast('<b>A TMDB-kulcs érvénytelen.</b> Add meg újra a Beállításokban.', [['Később', null], ['Beállítások', () => NF.openSettings('tmdb'), true]]); return null; })
          .finally(() => this.pending.delete(imdbId));
        this.pending.set(imdbId, pr); return pr;
      },
      askKey() { NF.openSettings('tmdb'); },
    };

    const Player = {
      cur: null,
      muted: GMget('nf-muted', true) !== false,
      owns(host) { return !!(this.cur && this.cur.host === host); },
      busyElsewhere(host) { return !!(this.cur && this.cur.host !== host && this.cur.host.isConnected && this.cur.started); },
      fit(p) {
        const W = p.host.clientWidth, H = p.host.clientHeight; if (!W || !H) return;
        let w = W, h = W * 9 / 16; if (h < H) { h = H; w = H * 16 / 9; }
        const s = W < 520 ? 1.42 : 1.22; // ráközelít, hogy a YouTube felső sávja és ikonjai ne látsszanak
        p.ifr.style.width = Math.ceil(w * s) + 'px'; p.ifr.style.height = Math.ceil(h * s) + 'px';
      },
      mount(host, key, hooks = {}) {
        this.stop();
        const src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(key) +
          '?autoplay=1&mute=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&playsinline=1&rel=0&cc_load_policy=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
        const wrap = el('div', { class: 'nf-vid', 'aria-hidden': 'true' });
        const ifr = el('iframe', { src, title: 'Előzetes', tabindex: '-1', allow: 'autoplay; encrypted-media; picture-in-picture', referrerpolicy: 'strict-origin-when-cross-origin' });
        wrap.append(ifr);
        const anchor = host.querySelector(':scope > .nf-mute, :scope > .nf-d-hero-in, :scope > .nf-hero-content, :scope > .nf-mi-load');
        host.insertBefore(wrap, anchor || null);
        const p = { host, wrap, ifr, ...hooks, started: false, ended: false };
        this.cur = p; this.fit(p);
        p.onResize = () => this.fit(p); addEventListener('resize', p.onResize);
        ifr.addEventListener('load', () => { this.post(p, { event: 'listening', id: 'nf', channel: 'widget' }); });
        // csak akkor jelenik meg, ha a YouTube jelezte, hogy tényleg megy; ha 8 mp alatt sem indul el, marad a kép
        p.safety = setTimeout(() => { if (!p.started && !p.ended) this.finish(p, true); }, 8000);
        return p;
      },
      post(p, msg) { try { p.ifr.contentWindow.postMessage(JSON.stringify(msg), 'https://www.youtube-nocookie.com'); } catch (e) {} },
      cmd(p, func) { this.post(p, { event: 'command', func, args: [] }); },
      start(p) {
        if (p.started || p.ended) return; p.started = true;
        p.wrap.classList.add('nf-on');
        if (!this.muted) this.cmd(p, 'unMute');
        if (p.onStart) p.onStart();
      },
      finish(p, stopped) {
        if (p.ended) return; p.ended = true;
        clearTimeout(p.safety); removeEventListener('resize', p.onResize);
        p.wrap.classList.remove('nf-on'); setTimeout(() => p.wrap.remove(), 900);
        if (this.cur === p) this.cur = null;
        const fn = stopped ? p.onStop : p.onEnd; if (fn) fn();
      },
      stop() { if (this.cur) this.finish(this.cur, true); },
      onMessage(e) {
        const p = this.cur; if (!p || e.origin !== 'https://www.youtube-nocookie.com') return;
        let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (_) { return; }
        if (!d || !d.event) return;
        const st = d.event === 'onStateChange' ? d.info : (d.info && typeof d.info.playerState === 'number' ? d.info.playerState : null);
        if (st === 1) this.start(p);
        else if (st === 0) this.finish(p, false);
        if (d.event === 'onError') this.finish(p, true);
      },
      toggleMute() {
        this.muted = !this.muted; GMset('nf-muted', this.muted);
        if (this.cur) this.cmd(this.cur, this.muted ? 'mute' : 'unMute');
        $$('.nf-mute:not(.nf-replay)').forEach(b => this.paintMute(b));
      },
      paintMute(b) { b.innerHTML = this.muted ? ICON.mute : ICON.vol; b.setAttribute('aria-label', this.muted ? 'Hang bekapcsolása' : 'Némítás'); b.title = b.getAttribute('aria-label'); },
      muteButton() { const b = el('button', { type: 'button', class: 'nf-mute', onclick: e => { e.preventDefault(); e.stopPropagation(); this.toggleMute(); } }); this.paintMute(b); return b; },
    };
    addEventListener('message', e => Player.onMessage(e));
    document.addEventListener('visibilitychange', () => { if (document.hidden) Player.stop(); });

