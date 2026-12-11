  /* ================= Átvezetés a videa.hu-ra, ha a feltöltő letiltotta a beágyazást (közös) =================
     attach(): a filmi.hu / JobbMintATv lejátszója fölé panelt tesz („Lejátszás a videa.hu-n”). page(): a videa.hu-s oldalon visszatérő gomb,
     folytatás, előzménymentés, bevezető átugrása és következő rész. */
  const Handoff = (() => {
    const CSS = `
.nfh-ov,.nfh-ov *{box-sizing:border-box;float:none!important}
.nfh-ov{position:absolute;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;padding:24px;background:radial-gradient(ellipse at center,rgba(20,20,20,.985),#000);font-family:Inter,system-ui,sans-serif;text-align:center;color:#fff}
.nfh-box{max-width:560px}
.nfh-k{font:700 12px Inter;letter-spacing:.14em;text-transform:uppercase;color:#e50914;margin-bottom:10px}
.nfh-t{font:800 24px/1.25 Inter;margin:0 0 10px;color:#fff}
.nfh-p{font:400 15px/1.55 Inter;color:#bcbcbc;margin:0 0 22px}
.nfh-a{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.nfh-b{display:inline-flex;align-items:center;gap:9px;height:46px;padding:0 22px;border-radius:6px;background:rgba(255,255,255,.14);color:#fff!important;font:700 15px Inter;border:0;cursor:pointer;text-decoration:none!important}
.nfh-b:hover{background:rgba(255,255,255,.24)}.nfh-b.nfh-pri{background:#fff;color:#000!important}.nfh-b.nfh-pri:hover{background:rgba(255,255,255,.82)}
.nfh-b svg{width:20px;height:20px}
.nfh-alt{margin:0 0 16px;font:500 13px Inter;color:#9a9a9a}
.nfh-alt .nfh-b{margin-bottom:8px}
.nfh-altn{font:500 13px/1.45 Inter;color:#a8a8a8}
/* telefonon a lejátszó doboza alacsony: a panel tömörebb, és görgethető, ha nem fér ki */
@media (max-width:640px){.nfh-ov{padding:12px;overflow-y:auto;align-items:safe center}.nfh-k{margin-bottom:6px}.nfh-t{font-size:17px;margin-bottom:6px}.nfh-p{font-size:13px;line-height:1.45;margin-bottom:12px}.nfh-b{height:40px;padding:0 14px;font-size:14px}}
`, BAR_CSS = `
.nfh-bar,.nfh-bar *{box-sizing:border-box}
.nfh-bar{position:fixed;left:16px;bottom:18px;z-index:2147483600;display:flex;align-items:center;gap:10px;max-width:min(520px,calc(100vw - 32px));height:48px;padding:0 16px 0 6px;border-radius:24px;
  background:rgba(14,14,14,.94);box-shadow:0 8px 30px rgba(0,0,0,.55);backdrop-filter:blur(6px);font-family:Inter,system-ui,sans-serif;color:#fff}
.nfh-bar a.nfh-back{display:inline-flex;align-items:center;gap:6px;flex:none;height:36px;color:#fff!important;font:700 14px Inter;text-decoration:none!important;padding:0 12px 0 8px;border-radius:18px;background:#e50914}
.nfh-bar a.nfh-back:hover{background:#f6121d}
.nfh-bar a.nfh-back svg{width:18px;height:18px}
.nfh-bar .nfh-tt{font:700 14px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
`, PAGE_CSS = `
#nf-toast{position:fixed;left:50%;bottom:34px;transform:translateX(-50%);z-index:2147483601;display:flex;align-items:center;gap:16px;max-width:min(560px,calc(100% - 24px));padding:14px 16px 14px 20px;border-radius:8px;
  background:rgba(24,24,24,.97);color:#e5e5e5;font:400 14px/1.45 Inter,system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.6)}
#nf-toast b{color:#fff}#nf-toast .nf-ta{display:flex;gap:8px;flex:none}
#nf-toast button{height:34px;padding:0 14px;border-radius:5px;border:0;background:rgba(255,255,255,.14);color:#fff;font:700 13px Inter;cursor:pointer}
#nf-toast button.nf-pri{background:#fff;color:#000}
@media (max-width:640px){.nfh-t{font-size:19px}}
#nf-toast{bottom:84px}
`;
    const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L7.5 3.64A1 1 0 0 0 6 4.5z"/></svg>';
    const EXT = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
    const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>';
    const SITE_NAME = { filmi: 'filmi.hu', jmtv: 'JobbMintATv' };
    const get = (k, d) => (gmGet ? gmGet(k, d) : d), set = (k, v) => { if (gmSet) gmSet(k, v); };
    const css = (doc, extra) => { if (!doc.getElementById('nfh-css')) { const st = doc.createElement('style'); st.id = 'nfh-css'; st.textContent = CSS + (extra || ''); (doc.head || doc.documentElement).append(st); } };
    const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
    const fmt = t => { t = Math.max(0, Math.round(t)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
    const normHref = h => String(h || '').replace(/[?#].*$/, '').replace(/\/+$/, '');

    // A kis ablak (külön böngészőablakban a videa.hu-s oldal) és a forrásoldal közti jelzések a szkript közös tárolóján át mennek:
    // nf-hand-alive = az ablak él (2 mp-enként frissül), nf-hand-goto = { url } → az ablak erre vált, { close } → bezárul.
    const WIN = 'nf-videa';
    const winAlive = () => Date.now() - (+get('nf-hand-alive', 0) || 0) < 6000;
    const winFeatures = () => { const w = Math.min(1180, Math.round(screen.availWidth * 0.62)), h = Math.min(860, Math.round(w * 0.72));
      return `popup=yes,width=${w},height=${h},left=${Math.max(0, screen.availWidth - w - 40)},top=${Math.max(0, Math.round((screen.availHeight - h) / 3))}`; };

    /* ---- Ugyanez a rész a másik oldalon (filmi.hu ↔ JobbMintATv) ----
       Ha itt a videó csak a videa.hu-n nézhető, megkeressük a másik oldalon is: ha ott másik feltöltés (más videó vagy más
       lejátszó) van, felajánljuk. A másik oldal saját keresőjét és oldalait olvassuk (GM_xmlhttpRequest, csak olvasás). */
    const gmFetch = (url, cp1250) => new Promise(res => {
      if (typeof GM_xmlhttpRequest !== 'function') return res(null);
      GM_xmlhttpRequest({ method: 'GET', url, timeout: 15000, responseType: 'arraybuffer',
        onload: r => { if (r.status < 200 || r.status >= 300) return res(null);
          let txt = ''; try { txt = new TextDecoder(cp1250 ? 'windows-1250' : 'utf-8').decode(r.response); } catch (e) { txt = r.responseText || ''; }
          res({ url: r.finalUrl || url, doc: new DOMParser().parseFromString(txt, 'text/html') }); },
        onerror: () => res(null), ontimeout: () => res(null) });
    });
    const CP = { 'á': 'E1', 'é': 'E9', 'í': 'ED', 'ó': 'F3', 'ö': 'F6', 'ő': 'F5', 'ú': 'FA', 'ü': 'FC', 'ű': 'FB', 'Á': 'C1', 'É': 'C9', 'Í': 'CD', 'Ó': 'D3', 'Ö': 'D6', 'Ő': 'D5', 'Ú': 'DA', 'Ü': 'DC', 'Ű': 'DB' };
    const enc1250 = s => [...s].map(c => CP[c] ? '%' + CP[c] : c.charCodeAt(0) < 128 ? encodeURIComponent(c) : '').join('');
    const PLAYER_RE = /videa\.hu|ok\.ru|indavideo|videopark|youtube|vkvideo|vk\.com|dailymotion|streamtape|voe\.sx|mixdrop|dood/i;
    const srcKey = src => { try { const u = new URL(src, location.href); const v = u.searchParams.get('v') || u.searchParams.get('f') || u.searchParams.get('id') || u.pathname; return u.hostname.replace(/^www\./, '') + '|' + v; } catch (e) { return String(src || ''); } };
    const hostOf = src => { try { return new URL(src, location.href).hostname.replace(/^(www|embed)\./, ''); } catch (e) { return ''; } };
    // a sorozat adatlapja részenként ugyanaz (a hiányzó részek keresésénél sokszor kell): egyszer töltjük le (a legutóbbi 30 oldal marad meg)
    const PMEM = new Map();
    const pageOnce = (u, cp1250) => { if (!PMEM.has(u)) { const pr = gmFetch(u, cp1250); PMEM.set(u, pr); pr.then(x => { if (!x) PMEM.delete(u); });
        if (PMEM.size > 30) PMEM.delete(PMEM.keys().next().value); } return PMEM.get(u); };
    // A kereső címmel ad jelölteket. Az azonosságot az adatlap IMDb-hivatkozása igazolja.
    const identities = new Map();
    function candidateId(item) {
      const url = new URL(item.href, location.origin);
      const jmtv = JMTV_RE.test(url.hostname);
      if (!jmtv && !FILMI_RE.test(url.hostname)) return Promise.resolve('');
      if (jmtv) {
        const slug = url.pathname.match(/^\/online\/([^/]+)/);
        if (!slug) return Promise.resolve('');
        url.pathname = '/online/' + slug[1] + '/';
      }
      const key = url.href;
      if (!identities.has(key)) {
        const request = pageOnce(key, jmtv).then(page => {
          const box = page && page.doc.querySelector(jmtv ? '#adatlap_menu' : '.movie-datas');
          const link = box && box.querySelector('a[href*="imdb.com/title/"]');
          return link ? (link.getAttribute('href').match(/imdb\.com\/title\/(tt\d+)\b/i) || [])[1] || '' : '';
        });
        identities.set(key, request);
        request.then(id => { if (!id) identities.delete(key); }, () => identities.delete(key));
      }
      return identities.get(key);
    }
    async function matchId(list, imdb) {
      if (!/^tt\d+$/.test(imdb)) return null;
      for (const item of list) {
        if (await candidateId(item) === imdb) return item;
      }
      return null;
    }
    async function indexTitles(list, active) {
      const byId = new Map();
      for (let i = 0; i < list.length && active(); i += 4) {
        const batch = list.slice(i, i + 4);
        const ids = await Promise.all(batch.map(candidateId));
        ids.forEach((id, j) => { if (id && !byId.has(id)) byId.set(id, batch[j]); });
      }
      return byId;
    }
    async function otherTitle(i) {
      if (!i.imdb) return null;
      for (const title of new Set([i.title, i.orig].filter(Boolean))) {
        const match = await matchId(await otherList(title), i.imdb);
        if (match) return match;
      }
      return null;
    }
    async function jmtvList(q) {
      const r = await gmFetch('https://jobbmintatv.pro/ajax.php?keres2=' + enc1250(q), true); if (!r) return [];
      return [...r.doc.querySelectorAll('a[href*="/online/"]')].map(a => {
        const div = a.querySelector('div') || a, b = div.querySelector('b'), sp = div.querySelector('span'), im = a.querySelector('img');
        return { href: new URL(a.getAttribute('href'), 'https://jobbmintatv.pro').href, title: (b ? b.textContent : (im || {}).alt || '').trim(),
          orig: [...div.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).filter(Boolean).join(' '),
          img: im ? new URL(im.getAttribute('src'), 'https://jobbmintatv.pro').href.replace(/_lit\.jpg/, '_mid.jpg') : '',
          year: ((sp ? sp.textContent : '').match(/\b(19|20)\d{2}\b/) || [])[0] || '' };
      });
    }
    async function filmiList(q) {
      const r = await gmFetch('https://filmi.hu/?search=' + encodeURIComponent(q)); if (!r) return [];
      return [...r.doc.querySelectorAll('.row.list .card')].map(c => {
        const a = c.querySelector('a.filename[href], a[href*="/video/"]'); if (!a) return null;
        const ta = c.querySelector('.card-title a') || a; const sm = [...c.querySelectorAll('small')].map(s => s.textContent.trim()); const im = c.querySelector('img');
        return { href: new URL(a.getAttribute('href'), 'https://filmi.hu').href, title: (ta.textContent || '').replace(/\s+/g, ' ').trim(),
          img: im ? new URL(im.getAttribute('data-src') || im.getAttribute('src') || '', 'https://filmi.hu').href : '',
          year: sm.find(t => /^(19|20)\d{2}$/.test(t)) || '', series: sm.some(t => /sorozat/i.test(t)) || !!c.querySelector('.mdi-cube-outline') };
      }).filter(Boolean);
    }
    // a másik oldal keresője (a keresőhöz: ami itt nincs meg, megvan-e ott)
    const OLIST = new Map();
    const otherList = q => { const k = String(q || '').toLowerCase().trim(), hit = OLIST.get(k); if (hit && Date.now() - hit.at < 5 * 6e4) return hit.pr;
      const pr = (SITE === 'filmi' ? jmtvList(q) : filmiList(q)).catch(() => []); OLIST.set(k, { at: Date.now(), pr }); return pr; };
    async function onJmtv(i) {
      const m = await otherTitle(i); if (!m) return null;
      const slug = (m.href.match(/\/online\/([^/]+)/) || [])[1]; if (!slug) return null;
      const url = i.isFilm ? `https://jobbmintatv.pro/online/${slug}/` : `https://jobbmintatv.pro/online/${slug}/${i.s}_evad/${i.e}_resz/`;
      const p = await gmFetch(url, true); if (!p || normHref(p.url) !== normHref(url)) return null; // nem létező rész → főoldalra irányít
      const ifr = [...p.doc.querySelectorAll('#video iframe, #videa_player_iframe, #main_video iframe')].find(f => PLAYER_RE.test(f.getAttribute('src') || ''));
      return ifr ? { url, name: 'JobbMintATv', src: ifr.getAttribute('src') } : null;
    }
    async function onFilmi(i) {
      const m = await otherTitle(i); if (!m) return null;
      let p = await pageOnce(m.href); if (!p) return null;
      let url = m.href;
      if (!i.isFilm) {
        const a = p.doc.querySelector(`#reszekAdat a[data-e="${i.s}"][data-p="${i.e}"]`); if (!a) return null;
        url = new URL(a.getAttribute('href'), 'https://filmi.hu').href;
        if (url.replace(/\/+$/, '') !== m.href.replace(/\/+$/, '')) { p = await gmFetch(url); if (!p) return null; }
      }
      const f = p.doc.querySelector('#movie-frame[data-src], #film-block iframe[src]');
      const src = f && (f.getAttribute('data-src') || f.getAttribute('src'));
      return src ? { url, name: 'filmi.hu', src } : null;
    }
    // i: { title, orig, year, s, e, isFilm, src (itteni lejátszó címe) } → { url, name, host } | null
    function findOther(i) {
      if (!i || !i.title || (!i.isFilm && !(i.s && i.e))) return Promise.resolve(null);
      return (SITE === 'filmi' ? onJmtv(i) : onFilmi(i)).then(r => {
        if (!r || !r.src) return null;
        if (i.src && srcKey(r.src) === srcKey(i.src)) return null; // ugyanaz a feltöltés: ott sem menne
        return { url: r.url, name: r.name, host: hostOf(r.src), sameHost: hostOf(r.src) === hostOf(i.src || '') };
      }).catch(() => null);
    }

    // o: { host, info: () => Promise<{slug, href, title, orig, year, src, s, e, next, nextEp, isFilm, imdb, t}> }
    function attach(o) {
      let shown = false, win = null, overlay = null, originalAudio = false;
      // a kis ablak „Következő rész” jelzése: ez a lap lép tovább (csak ugyanazon az oldalon belüli címre)
      addEventListener('message', e => {
        const m = e.data; if (!m || m.nfHand !== 1 || m.cmd !== 'go' || !/^https:\/\/(www\.)?videa\.hu$/.test(e.origin)) return;
        try { const u = new URL(m.href); if (u.protocol === 'https:' && u.hostname === location.hostname) location.href = u.href; } catch (x) {}
      });
      return {
        // beágyazva is megy: ha nyitva maradt a kis ablak, bezárjuk
        playingHere() { if (!shown && winAlive()) { set('nf-hand-goto', { close: true, at: Date.now() }); set('nf-hand-alive', 0); } },
        sourceChanged(original) {
          originalAudio = original;
          if (overlay) overlay.remove();
          overlay = null;
          shown = false;
        },
        // Törölt vagy nem elérhető videó (a lejátszó hibaüzenetével): ugyanez a rész a másik oldalon, ha ott más feltöltés van
        gone(msg) {
          if (originalAudio || shown || !o.host) return; shown = true;
          css(document);
          if (getComputedStyle(o.host).position === 'static') o.host.style.position = 'relative';
          const ov = overlay = mk('div', 'nfh-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'A videó nem elérhető');
          const box = mk('div', 'nfh-box'), k = mk('div', 'nfh-k', 'Nem elérhető'), t = mk('h3', 'nfh-t'), pp = mk('p', 'nfh-p'), a = mk('div', 'nfh-a');
          const other = SITE === 'filmi' ? 'JobbMintATv' : 'filmi.hu', why = msg ? `A lejátszó üzenete: „${msg}”. ` : '';
          t.textContent = 'Ez a videó nem érhető el';
          pp.textContent = why + `Keresem ezt a részt a ${other}-n…`;
          const close = mk('button', 'nfh-b', 'Bezárás'); close.type = 'button'; close.onclick = () => ov.remove();
          a.append(close); box.append(k, t, pp, a); ov.append(box); o.host.append(ov);
          Promise.resolve(o.info()).then(i => findOther(i)).then(r => {
            if (overlay !== ov || !ov.isConnected) return;
            if (!r) { pp.textContent = why + `A ${other}-n sem találtam másik feltöltést. Az eredeti nyelvű lejátszással (földgömb gomb) még megnézheted.`; return; }
            pp.textContent = why + (r.sameHost ? `A ${r.name}-n megvan, egy másik videa.hu-s feltöltésben.` : `A ${r.name}-n megvan, más lejátszóval (${r.host}).`);
            const b = mk('a', 'nfh-b nfh-pri', PLAY + `<span>Lejátszás a ${r.name}-n</span>`); b.href = r.url; a.prepend(b);
          }).catch(() => { if (overlay === ov) pp.textContent = why + `A ${other}-n nem sikerült keresni.`; });
        },
        show(url) {
          if (originalAudio || shown || !o.host) return; shown = true;
          css(document);
          if (getComputedStyle(o.host).position === 'static') o.host.style.position = 'relative';
          const ov = overlay = mk('div', 'nfh-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'A videó csak a videa.hu-n nézhető');
          const box = mk('div', 'nfh-box'), k = mk('div', 'nfh-k', 'Beágyazás letiltva'), t = mk('h3', 'nfh-t'), pp = mk('p', 'nfh-p'), a = mk('div', 'nfh-a');
          t.textContent = 'Ezt a videót csak a videa.hu-n lehet lejátszani';
          const alt = mk('div', 'nfh-alt'), other = SITE === 'filmi' ? 'JobbMintATv' : 'filmi.hu';
          alt.textContent = `Keresem ezt a részt a ${other}-n is…`;
          box.append(k, t, pp, alt, a); ov.append(box); o.host.append(ov);
          const infoP = Promise.resolve(o.info());
          // ugyanez a rész a másik oldalon, ha ott más feltöltés van
          const altP = infoP.then(i => findOther(i)).then(r => {
            if (!r) { alt.remove(); return null; }
            alt.replaceChildren();
            const b = mk('a', 'nfh-b nfh-pri', PLAY + `<span>Lejátszás a ${r.name}-n</span>`); b.href = r.url;
            const note = mk('div', 'nfh-altn'); note.textContent = r.sameHost ? `Ott egy másik videa.hu-s feltöltés van – lehet, hogy az beágyazva is megy.` : `Ott más lejátszóval (${r.host}) van fent, beágyazva.`;
            alt.append(b, note);
            a.querySelectorAll('.nfh-pri').forEach(x => x.classList.remove('nfh-pri'));
            return r;
          });
          if (!url) {
            pp.textContent = 'A feltöltő letiltotta a beágyazást. A lejátszó saját „Tovább a Videára” gombjával megnyithatod a videa.hu-n.';
            const ok = mk('button', 'nfh-b nfh-pri', 'Rendben'); ok.type = 'button'; ok.onclick = () => ov.remove(); a.append(ok); return;
          }
          let target = url;
          const go = mk('a', 'nfh-b nfh-pri', PLAY + '<span>Lejátszás kis ablakban</span>');
          const tab = mk('a', 'nfh-b', EXT + '<span>Új lapon</span>'); tab.target = '_blank'; tab.rel = 'noopener';
          go.href = tab.href = url;
          const playing = () => {
            k.textContent = 'Kis ablakban'; t.textContent = 'A videó a kis ablakban megy';
            pp.textContent = 'Itt maradhatsz: a rész végén ez a lap lép a következő részre, és ha az is csak a videa.hu-n megy, a kis ablak magától átvált rá.';
            const front = mk('button', 'nfh-b nfh-pri', EXT + '<span>Ablak előtérbe</span>'); front.type = 'button';
            front.onclick = () => { const w = (win && !win.closed) ? win : window.open('', WIN); if (w && w.location && w.location.href === 'about:blank') { try { w.location.href = target; } catch (x) {} } if (w) w.focus(); };
            const again = mk('a', 'nfh-b', '<span>Megnyitás újra</span>'); again.href = target; again.onclick = ev => { ev.preventDefault(); open(); };
            a.replaceChildren(front, again); alt.remove();
          };
          const open = () => {
            win = window.open(target, WIN, winFeatures());
            if (!win) { pp.textContent = 'A böngésző letiltotta a felugró ablakot. Engedélyezd ennél az oldalnál, vagy nyisd meg új lapon.'; return; }
            try { win.focus(); } catch (x) {}
            playing();
          };
          go.addEventListener('click', ev => { ev.preventDefault(); open(); });
          pp.textContent = 'A feltöltő letiltotta a beágyazást, de a videa.hu-s oldalán megy. Megnyitom egy kis ablakban, te itt maradhatsz: menti, hol tartasz, átugorja a bevezetőt, és a végén ez a lap lép a következő részre.';
          a.append(go, tab);
          infoP.then(async i => {
            const p = { site: SITE, back: location.href, slug: i.slug || '', href: i.href || '', title: i.title || '', s: i.s || 0, e: i.e || 0, next: i.next ? new URL(i.next, location.href).href : '',
              nextEp: i.nextEp || null, isFilm: !!i.isFilm, imdb: i.imdb || '', t: Math.round(i.t || 0) };
            const base = url.replace(/#.*$/, '');
            tab.href = base + '#nf=' + encodeURIComponent(JSON.stringify(p));
            target = go.href = base + '#nf=' + encodeURIComponent(JSON.stringify({ ...p, win: 1 }));
            // ha a kis ablak már nyitva van (az előző rész ott ment), kattintás nélkül átvált erre a részre
            // (ha a másik oldalon megvan más feltöltésben, inkább azt ajánljuk, és a kis ablak marad, ahol van)
            if (winAlive()) { const r = await Promise.race([altP, new Promise(x => setTimeout(() => x(null), 8000))]); if (overlay === ov && ov.isConnected && !r && winAlive()) { set('nf-hand-goto', { url: target, at: Date.now() }); playing(); } }
          });
        },
      };
    }

    // A videa.hu-s oldal (csak a filmi.hu / JobbMintATv felől érkezve)
    function page(H) {
      const name = SITE_NAME[H.site];
      const onRoot = fn => { if (document.body) fn(); else document.addEventListener('DOMContentLoaded', fn, { once: true }); };
      onRoot(() => {
        css(document, BAR_CSS + PAGE_CSS);
        const bar = mk('div', 'nfh-bar');
        const back = mk('a', 'nfh-back', BACK + `<span>${H.win ? 'Bezárás' : 'Vissza: ' + name}</span>`); back.href = H.back;
        if (H.win) back.addEventListener('click', ev => { ev.preventDefault(); set('nf-hand-alive', 0); flush(); try { if (window.opener) window.opener.focus(); } catch (x) {} window.close(); });
        const label = H.s ? `${H.title} · ${H.s}. évad ${H.e}. rész` : H.title;
        bar.title = 'A feltöltő csak a videa.hu-n engedi lejátszani';
        bar.append(back, Object.assign(mk('span', 'nfh-tt'), { textContent: label }));
        document.body.append(bar);
        try { document.title = label + ' · videa.hu'; } catch (e) {}
      });
      const toast = (html, actions) => {
        const old = document.getElementById('nf-toast'); if (old) old.remove();
        const t = mk('div'); t.id = 'nf-toast'; t.setAttribute('role', 'status'); const msg = mk('div', '', html); const r = mk('div', 'nf-ta');
        (actions || [['Rendben', null, true]]).forEach(([lbl, fn, pri]) => { const b = mk('button', pri ? 'nf-pri' : ''); b.type = 'button'; b.textContent = lbl; b.onclick = () => { t.remove(); if (fn) fn(); }; r.append(b); });
        t.append(msg, r); document.body.append(t);
        if (!actions) setTimeout(() => t.remove(), 9000);
      };
      // előzmények: ugyanoda ment, ahová a filmi.hu / JobbMintATv lejátszója
      const saveProg = (t, dur) => {
        if (!H.href || !dur) return;
        const p = get('nf-prog', {}) || {}; p[H.href] = { t: Math.round(t), dur: Math.round(dur), u: Date.now() }; set('nf-prog', p);
        if (H.slug) { const w = get('nf-watch', {}) || {}; if (w[H.slug] && normHref(w[H.slug].href) === normHref(H.href)) { w[H.slug] = { ...w[H.slug], t: Math.round(t), dur: Math.round(dur), u: Date.now() }; set('nf-watch', w); } }
      };
      // H.href a forrásoldal kulcsformája: a JobbMintATv perjellel végződő címet használ, a filmi.hu perjel nélkülit – úgy hagyjuk, ahogy jött
      const saved = H.href ? (get('nf-prog', {}) || {})[H.href] : null;
      const resumeAt = saved && saved.t > 30 ? saved.t : H.t;
      let video = null, PB = null, resumed = !(resumeAt > 30), lastSave = 0, last = { t: 0, dur: 0 }, guard = null;
      const findVideo = () => {
        const ifr = document.getElementById('videa_player_iframe') || document.querySelector('iframe[src*="/player"]');
        let doc = null; try { doc = ifr && ifr.contentDocument; } catch (e) {}
        const v = doc ? [...doc.querySelectorAll('video')].filter(x => isFinite(x.duration) && x.duration > 60).sort((a, b) => b.duration - a.duration)[0] : null;
        return v ? { v, ifr } : null;
      };
      const seek = t => { if (video) { try { video.currentTime = Math.max(0, t); } catch (e) {} } };
      const flush = () => { if (last.dur && last.t > 0) saveProg(last.t, last.dur); };
      // kis ablak: életjel a forrásoldalnak, és a forrásoldal kérésére váltás a következő részre vagy bezárás
      if (H.win) {
        const born = Date.now();
        const beat = () => set('nf-hand-alive', Date.now()); beat(); setInterval(beat, 2000);
        setInterval(() => {
          const g = get('nf-hand-goto', null); if (!g || !(g.at > born)) return;
          set('nf-hand-goto', null);
          if (g.close) { flush(); set('nf-hand-alive', 0); window.close(); return; }
          if (typeof g.url === 'string' && /^https:\/\/(www\.)?videa\.hu\/videok\//.test(g.url)) { flush(); location.href = g.url; }
        }, 1000);
        addEventListener('pagehide', () => set('nf-hand-alive', 0));
      }
      // következő rész: kis ablakban a forrásoldal lép tovább (az dönti el, hogy az új rész hol megy), különben ez az ablak megy vissza
      const goNext = () => {
        let sent = false;
        if (H.win && H.next) try { if (window.opener && !window.opener.closed) { window.opener.postMessage({ nfHand: 1, cmd: 'go', href: H.next }, new URL(H.back).origin); sent = true; } } catch (x) {}
        if (sent) toast('<b>Következő rész</b><br>Betöltöm… ha beágyazva is megy, ez az ablak bezárul.');
        else location.href = H.next;
      };
      setInterval(() => {
        if (!video || !video.isConnected) {
          const f = findVideo(); if (!f) return; const first = !video; video = f.v;
          if (first) try { f.ifr.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
          if (!PB && NF.playback) PB = NF.playback.attach({ host: f.ifr.parentElement, href: H.href, imdbP: H.imdb, s: H.s, e: H.e, title: H.title, next: H.next, nextEp: H.nextEp, isFilm: H.isFilm, seek, flush, toast, goNext });
        }
        const v = video, t = v.currentTime, dur = v.duration, playing = !v.paused && !v.ended;
        if (!resumed && v.readyState >= 1) {
          resumed = true; seek(resumeAt); guard = { t: resumeAt, until: Date.now() + 30000 };
          toast(`<b>Folytatás ${fmt(resumeAt)}-tól</b><br>Ott folytatod, ahol legutóbb abbahagytad.`, [['Elölről', () => { guard = null; seek(0); }], ['Rendben', null, true]]);
          setTimeout(() => { const x = document.getElementById('nf-toast'); if (x) x.remove(); }, 9000);
        }
        // a lejátszó az első Play-nél néha 0-ra ugrik vissza
        if (guard && Date.now() < guard.until && playing && t < 5) { seek(guard.t); guard = null; }
        if (!isFinite(dur) || dur < 60) return;
        last = { t, dur };
        if (PB) PB.onPos(t, dur, playing);
        if (playing && t > 0 && Date.now() - lastSave > 4000) { lastSave = Date.now(); saveProg(t, dur); }
      }, 1000);
      addEventListener('pagehide', flush);
      document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
    }
    // egy oldal keresője (a lejátszónézet ajánlóihoz: fent van-e itt vagy a másikon), 5 percig megjegyezve
    const SLIST = new Map();
    const siteList = (site, q) => { const k = site + '|' + String(q || '').toLowerCase().trim(), hit = SLIST.get(k); if (hit && Date.now() - hit.at < 5 * 6e4) return hit.pr;
      const pr = (site === 'filmi' ? filmiList(q) : jmtvList(q)).catch(() => []); SLIST.set(k, { at: Date.now(), pr }); return pr; };
    return { attach, page, otherList, siteList, indexTitles, findOther };
  })();

