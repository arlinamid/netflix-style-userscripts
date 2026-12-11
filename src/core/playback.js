  /* ================= Lejátszás: bevezető átugrása (TheIntroDB) és automatikus következő rész (közös) =================
     A filmi.hu-oldal ugyanezt a saját lejátszójában használja; ezt a közös változatot a JobbMintATv lejátszója kapja. */
  const Playback = (() => {
    const CSS = `
.nfp-skip{position:absolute;right:28px;bottom:78px;z-index:30;display:flex;align-items:center;gap:8px;height:46px;padding:0 22px;border-radius:4px;border:2px solid rgba(255,255,255,.85);
  background:rgba(20,20,20,.72);color:#fff;font:700 16px Inter,system-ui,sans-serif;cursor:pointer;backdrop-filter:blur(4px);box-shadow:0 6px 24px rgba(0,0,0,.5);float:none!important}
.nfp-skip:hover,.nfp-skip:focus-visible{background:#fff;color:#000;border-color:#fff}
.nfp-skip svg{width:18px;height:18px}
.nfp-skip[hidden],.nfp-next[hidden]{display:none!important}
.nfp-next,.nfp-next *{box-sizing:border-box;float:none!important}
.nfp-next{position:absolute;right:28px;bottom:78px;z-index:31;width:min(380px,calc(100% - 56px));padding:18px 18px 16px;border-radius:8px;background:rgba(18,18,18,.94);
  box-shadow:0 14px 44px rgba(0,0,0,.7);backdrop-filter:blur(6px);overflow:hidden;font-family:Inter,system-ui,sans-serif;text-align:left}
.nfp-k{font:700 12px Inter;letter-spacing:.14em;text-transform:uppercase;color:#a3a3a3}
.nfp-t{font:800 20px/1.2 Inter;color:#fff;margin:6px 0 14px}
.nfp-a{display:flex;gap:8px;flex-wrap:wrap}
.nfp-b{display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 16px;border-radius:6px;background:rgba(255,255,255,.12);color:#fff!important;font:700 14px Inter;border:0;cursor:pointer;text-decoration:none!important}
.nfp-b:hover{background:rgba(255,255,255,.22)}.nfp-b.nfp-pri{background:#fff;color:#000!important}.nfp-b.nfp-pri:hover{background:rgba(255,255,255,.8)}
.nfp-b svg{width:18px;height:18px}
.nfp-bar{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(255,255,255,.15)}
.nfp-bar i{display:block;height:100%;width:0;background:#e50914}
@media (max-width:640px){.nfp-skip,.nfp-next{right:12px;bottom:60px}.nfp-skip{height:40px;padding:0 14px;font-size:14px}}
`;
    const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L7.5 3.64A1 1 0 0 0 6 4.5z"/></svg>';
    const RIGHT = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>';
    const get = (k, d) => (gmGet ? gmGet(k, d) : d), set = (k, v) => { if (gmSet) gmSet(k, v); };
    const mode = () => { const m = get('nf-skipintro', 'button'); return /^(button|auto|off)$/.test(m) ? m : 'button'; };
    const sleepLeft = href => {
      const stop = get('nf-sleep', null);
      return stop && stop.href === href ? stop.left : 0;
    };
    const setSleep = (href, left) => set('nf-sleep', left ? { href, left } : null);
    const autoNext = href => get('nf-autonext', true) !== false && (!href || sleepLeft(href) !== 1);
    const advanceSleep = (href, next) => {
      const left = href && sleepLeft(href);
      if (left > 1) setSleep(next, left - 1);
    };
    /* Részváltás után a következő oldal lejátszója magától induljon. Az új oldal a böngésző szemében „kattintás nélkül” nyílik meg,
       ezért telefonon a beágyazott lejátszó nem indul el. A részváltás előtt megjelöljük a következő rész címét (2 percig érvényes);
       az új oldal ebből tudja, hogy „play” parancsot küldjön a lejátszó-ügynöknek (az kell, hanggal vagy némítva elindítja). */
    const apKey = h => { try { const u = new URL(h, location.href); return u.host + u.pathname.replace(/\/+$/, ''); } catch (e) { return ''; } };
    const markAutoplay = href => { const k = href && apKey(href); if (k) set('nf-autoplay', { h: k, at: Date.now() }); };
    const wantAutoplay = () => {
      const a = get('nf-autoplay', null); if (!a || a.h !== apKey(location.href)) return false;
      set('nf-autoplay', null); return Date.now() - a.at < 120000;
    };
    // post(msg): üzenet a lejátszó-ablak(ok)nak. Másodpercenként ismétli, amíg az ügynök nem nyugtázza (a keret lassan tölthet be).
    function autostart(post) {
      let acked = false; const t0 = Date.now();
      const onMsg = e => { const m = e.data; if (m && m.nfAgent === 1 && m.kind === 'autoplay') acked = true; };
      addEventListener('message', onMsg);
      (function tick() {
        if (acked || Date.now() - t0 > 45000) { removeEventListener('message', onMsg); return; }
        post({ nfCmd: 1, cmd: 'play' }); setTimeout(tick, 1000);
      })();
    }
    // a lejátszónézet részlinkjei (előző / következő / részlista): kattintáskor megjelöli a célt
    function markEpisodeLinks(isEpisode) {
      document.addEventListener('click', e => {
        if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
        const a = e.target && e.target.closest && e.target.closest('a[href]');
        if (a && a.target !== '_blank' && isEpisode(a.href)) markAutoplay(a.href);
      }, true);
    }
    function segments(imdb, s, e) {
      if (!imdb || typeof GM_xmlhttpRequest !== 'function') return Promise.resolve(null);
      const key = imdb + (s ? `:${s}:${e}` : '');
      const hit = (get('nf-seg', {}) || {})[key];
      if (hit && Date.now() - hit.t < (hit.d ? 14 : 3) * 864e5) return Promise.resolve(hit.d);
      return new Promise(res => GM_xmlhttpRequest({ method: 'GET', timeout: 10000, responseType: 'json', headers: { accept: 'application/json' },
        url: 'https://api.theintrodb.org/v2/media?imdb_id=' + encodeURIComponent(imdb) + (s ? `&season=${s}&episode=${e}` : ''),
        onload: r => {
          let j = r.response; try { if (!j || typeof j !== 'object') j = JSON.parse(r.responseText); } catch (x) { j = null; }
          const d = r.status === 200 && j && !j.error ? { intro: j.intro || [], recap: j.recap || [], credits: j.credits || [], preview: j.preview || [] } : null;
          if (r.status === 200 || r.status === 404) { const c = get('nf-seg', {}) || {}; c[key] = { d, t: Date.now() };
            const ks = Object.keys(c); if (ks.length > 2000) ks.sort((a, b) => c[a].t - c[b].t).slice(0, ks.length - 2000).forEach(k => delete c[k]); set('nf-seg', c); }
          res(d);
        }, onerror: () => res(null), ontimeout: () => res(null) }));
    }
    // o: { host, imdbP, s, e, title, next, nextEp, isFilm, seek(t), flush(), goNext(), toast(html, actions) }
    function attach(o) {
      if (!o.host) return { onPos() {}, destroy() {} };
      const D = o.doc || document; // a kép a képben ablak saját dokumentuma is lehet
      if (!D.getElementById('nfp-css')) { const st = D.createElement('style'); st.id = 'nfp-css'; st.textContent = CSS; D.head.append(st); }
      if ((D.defaultView || window).getComputedStyle(o.host).position === 'static') o.host.style.position = 'relative';
      const mk = (tag, cls, html) => { const e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
      const skipBtn = mk('button', 'nfp-skip'); skipBtn.type = 'button'; skipBtn.hidden = true;
      const nextBox = mk('div', 'nfp-next'); nextBox.hidden = true; nextBox.setAttribute('role', 'dialog'); nextBox.setAttribute('aria-label', 'Következő rész');
      o.host.append(skipBtn, nextBox);
      let segs = null, dismissed = false, cdT = null;
      const done = new Set();
      Promise.resolve(o.imdbP).then(id => segments(id, o.s, o.e)).then(x => { segs = x; });
      const LABEL = { intro: 'Bevezető átugrása', recap: 'Előzmények átugrása', preview: 'Előzetes átugrása' };
      const ranges = dur => { const out = [];
        const custom = o.customIntro?.();
        ['recap', 'intro', 'preview'].forEach(k => (k === 'intro' && custom ? [{ start_ms: custom.start * 1000, end_ms: custom.end * 1000 }] : segs?.[k] || []).forEach((x, i) => { const st = (x.start_ms || 0) / 1000, en = Math.min(x.end_ms == null ? dur : x.end_ms / 1000, dur - 1); if (en - st >= 3 && st < dur - 5) out.push({ id: k + i, k, st, en, label: LABEL[k] }); }));
        return out; };
      const creditsAt = dur => { const c = segs && segs.credits && segs.credits[0]; const st = c && c.start_ms != null ? c.start_ms / 1000 : 0; return st && st < dur - 8 && st > dur * 0.6 ? st : dur - 20; };
      const hideNext = () => { if (nextBox.hidden) return; nextBox.hidden = true; clearTimeout(cdT); cdT = null; };
      const startCd = () => { const bar = nextBox.querySelector('.nfp-bar i'); clearTimeout(cdT); bar.style.transition = 'none'; bar.style.width = '0';
        requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = 'width 10s linear'; bar.style.width = '100%'; }));
        cdT = setTimeout(() => { if (!nextBox.hidden && !dismissed && autoNext(o.href)) { advanceSleep(o.href, o.next); markAutoplay(o.next); if (o.flush) o.flush(); if (o.goNext) o.goNext(); else location.href = o.next; } }, 10000); };
      const showNext = playing => {
        const auto = autoNext(o.href) && playing;
        if (!nextBox.hidden) { if (!auto && cdT) { clearTimeout(cdT); cdT = null; const b = nextBox.querySelector('.nfp-bar i'); b.style.transition = 'none'; b.style.width = '0'; } else if (auto && !cdT) startCd(); return; }
        const label = o.nextEp ? `${o.nextEp.s}. évad ${o.nextEp.e}. rész` : 'Következő rész';
        nextBox.replaceChildren(mk('div', 'nfp-k', 'Következik'), Object.assign(mk('div', 'nfp-t'), { textContent: `${o.title} · ${label}` }));
        const a = mk('div', 'nfp-a');
        const go = mk('a', 'nfp-b nfp-pri', PLAY + '<span>Következő rész</span>'); go.href = o.next; go.addEventListener('click', ev => { markAutoplay(o.next); if (o.flush) o.flush(); if (o.goNext) { ev.preventDefault(); hideNext(); dismissed = true; o.goNext(); } });
        const stay = mk('button', 'nfp-b', 'Stáblista nézése'); stay.type = 'button'; stay.addEventListener('click', () => { dismissed = true; hideNext(); });
        a.append(go, stay); nextBox.append(a, mk('div', 'nfp-bar', '<i></i>'));
        nextBox.hidden = false; if (auto) startCd();
      };
      return {
        destroy() { clearTimeout(cdT); skipBtn.remove(); nextBox.remove(); },
        onPos(t, dur, playing) {
          if (!dur) return;
          const m = mode(); let r = null;
          if (m !== 'off') r = ranges(dur).find(x => t >= x.st - 0.5 && t < x.en - 1.5 && !done.has(x.id)) || null;
          if (r && m === 'auto') {
            done.add(r.id); skipBtn.hidden = true; o.seek(r.en, true); const back = r.st;
            if (o.toast) { o.toast(`<b>${r.k === 'intro' ? 'Bevezető' : r.k === 'recap' ? 'Előzmények' : 'Előzetes'} átugorva</b>`, [['Vissza', () => o.seek(back, true)], ['Rendben', null, true]]); setTimeout(() => { const tt = D.getElementById('nf-toast'); if (tt) tt.remove(); }, 6000); }
          } else if (r) {
            if (skipBtn.hidden || skipBtn.dataset.id !== r.id) { skipBtn.dataset.id = r.id; skipBtn.innerHTML = r.label + RIGHT; skipBtn.hidden = false; skipBtn.onclick = () => { done.add(r.id); skipBtn.hidden = true; o.seek(r.en, true); }; }
          } else skipBtn.hidden = true;
          if (!o.isFilm && o.next && !dismissed) { if (t >= creditsAt(dur) && t < dur - 0.5) showNext(playing); else hideNext(); }
        },
      };
    }
    return { attach, sleepLeft, setSleep, autoNext, advanceSleep, markAutoplay, wantAutoplay, autostart, markEpisodeLinks };
  })();

