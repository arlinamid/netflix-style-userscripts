  const Media = (() => {
    const get = (k, d) => (gmGet ? gmGet(k, d) : d), set = (k, v) => { if (gmSet) gmSet(k, v); };
    const mk = (doc, tag, cls, html) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
    const ICO = {
      chev: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
      pip: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="2"/><rect x="12" y="11.5" width="7.5" height="6" rx="1" fill="currentColor"/></svg>',
      cc: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M10.5 10.2a2.4 2.4 0 1 0 0 3.6M17.5 10.2a2.4 2.4 0 1 0 0 3.6"/></svg>',
      globe: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.8 3.9 6 3.9 9.5S14.6 18.7 12 21.5C9.4 18.7 8.1 15.5 8.1 12S9.4 5.3 12 2.5z"/></svg>',
      next: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M5 4.8v14.4a.8.8 0 0 0 1.2.7L16.5 13a1.2 1.2 0 0 0 0-2L6.2 4.1A.8.8 0 0 0 5 4.8zM18 4h2v16h-2z"/></svg>',
      back: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
      tv: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="13" rx="2"/><path d="M8 21h8M12 17.5V21"/></svg>',
      full: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
      x: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    };
    const pad2 = n => String(n).padStart(2, '0');

    /* ---- keretek: üzenet egy lejátszó-ablaknak és a beágyazott ablakainak ---- */
    const walkPost = (w, msg) => { const go = (x, d) => { try { x.postMessage(msg, '*'); } catch (e) {} if (d > 3) return; try { for (let i = 0; i < x.frames.length; i++) go(x.frames[i], d + 1); } catch (e) {} }; if (w) go(w, 0); };
    const inTree = (w, src) => { const go = (x, d) => { if (x === src) return true; if (d > 3) return false; try { for (let i = 0; i < x.frames.length; i++) if (go(x.frames[i], d + 1)) return true; } catch (e) {} return false; }; return !!(w && src && go(w, 0)); };

    /* ---- letöltés (a Tampermonkey kérése: más oldalról is olvashat) ---- */
    const gmText = (url, opt = {}) => new Promise((res, rej) => {
      if (typeof GM_xmlhttpRequest !== 'function') return rej(new Error('nincs GM_xmlhttpRequest'));
      GM_xmlhttpRequest({ method: opt.method || 'GET', url, timeout: opt.timeout || 20000, responseType: 'arraybuffer', headers: opt.headers || {}, data: opt.data,
        onload: r => {
          if (r.status < 200 || r.status >= 300) return rej(new Error('HTTP ' + r.status));
          let t = ''; try { const b = r.response; t = new TextDecoder('utf-8').decode(b); if (opt.srt && /�/.test(t)) t = new TextDecoder('windows-1250').decode(b); } catch (e) { t = r.responseText || ''; }
          res(t);
        }, onerror: () => rej(new Error('hálózati hiba')), ontimeout: () => rej(new Error('időtúllépés')) });
    });

    /* ---- SRT ---- */
    const tsec = s => { const m = String(s).trim().replace(',', '.').match(/(?:(\d+):)?(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?/); return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + +(m[4] || '0').padEnd(3, '0').slice(0, 3) / 1000 : null; };
    function parseSrt(text) {
      const out = [];
      String(text || '').replace(/^\uFEFF/, '').replace(/\r/g, '').split(/\n\s*\n/).forEach(b => {
        const L = b.split('\n'); const i = L.findIndex(l => /-->/.test(l)); if (i < 0) return;
        const m = L[i].match(/(.+?)\s*-->\s*(.+)/); const st = tsec(m[1]), en = tsec(m[2]); if (st == null || en == null || en <= st) return;
        const tx = L.slice(i + 1).join('\n').replace(/\{\\an\d\}/gi, '').replace(/<\/?(font|i|b|u)[^>]*>/gi, '').trim();
        if (tx) out.push([Math.round(st * 1000) / 1000, Math.round(en * 1000) / 1000, tx]);
      });
      return out.sort((a, b) => a[0] - b[0]);
    }

    /* ---- SubtitleCat: keresés, nyelvek, letöltés; ha nincs kész magyar, gépi fordítás (mint az oldal saját fordítója) ---- */
    const SC = 'https://www.subtitlecat.com';
    const LANG = { hu: 'Magyar', en: 'Angol', de: 'Német', es: 'Spanyol', fr: 'Francia', it: 'Olasz', tr: 'Török', ro: 'Román', sk: 'Szlovák', cs: 'Cseh', pl: 'Lengyel', hr: 'Horvát', sr: 'Szerb' };
    const strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
    async function scSearch(q) {
      const html = await gmText(`${SC}/index.php?search=${encodeURIComponent(q)}`);
      const out = [], seen = new Set(), re = /<a[^>]+href="(\/?subs\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi; let m;
      while ((m = re.exec(html)) && out.length < 30) {
        const path = '/' + m[1].replace(/^\//, ''); if (seen.has(path)) continue; seen.add(path);
        const tr = html.slice(html.lastIndexOf('<tr', m.index), html.indexOf('</tr>', m.index));
        const tds = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(x => strip(x[1]));
        out.push({ path, title: strip(m[2]), dl: +((tds.find(t => /download/i.test(t)) || '').match(/\d+/) || [0])[0], langs: +((tds.find(t => /language/i.test(t)) || '').match(/\d+/) || [0])[0] });
      }
      return out;
    }
    async function scPage(path) {
      const html = await gmText(SC + path);
      const ready = {}; let m; const re = /href="([^"]+?-([a-z]{2}(?:-[A-Za-z]{2})?)\.srt)"/g;
      while ((m = re.exec(html))) if (!ready[m[2]]) ready[m[2]] = new URL(m[1], SC + path).href;
      const tr = html.match(/translate_from_server_folder\(\s*'[^']*'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*\)/);
      return { ready, orig: tr ? new URL(tr[2].replace(/\/?$/, '/') + tr[1], SC + '/').href : '' };
    }
    async function gtx(text) {
      const r = await gmText('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=hu&dt=t&q=' + encodeURIComponent(text), { timeout: 15000 });
      const j = JSON.parse(r); if (!Array.isArray(j && j[0])) throw new Error('fordítás');
      return j[0].map(x => (x && x[0]) || '').join('');
    }
    async function translateSrt(srt, onProg) {
      const lines = String(srt).replace(/^\uFEFF/, '').replace(/\r/g, '').split('\n');
      const meta = l => /^[0-9 ]*$/.test(l) || /-->/.test(l);
      const batches = []; let cur = [], len = 0;
      lines.forEach((l, i) => { if (meta(l)) return; const piece = l.replace(/<\/?font[^>]*>/gi, '').replace(/&/g, 'and'); if (len + piece.length > 1400 && cur.length) { batches.push(cur); cur = []; len = 0; } cur.push([i, piece]); len += piece.length + 1; });
      if (cur.length) batches.push(cur);
      let done = 0;
      const work = async b => {
        let t = ''; for (let a = 0; a < 3; a++) { try { t = await gtx(b.map(x => x[1]).join('\n')); break; } catch (e) { if (a === 2) throw e; await new Promise(r => setTimeout(r, 500 * (a + 1))); } }
        const parts = t.split('\n'); b.forEach(([i], k) => { lines[i] = parts[k] != null ? parts[k] : lines[i]; });
        done++; if (onProg) onProg(Math.round(done / batches.length * 100));
      };
      let k = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (k < batches.length) await work(batches[k++]); }));
      return lines.join('\n');
    }
    // felirat-szöveg (gyorsítótár: az utolsó 25)
    async function subText(sel, onProg) {
      const key = sel.path + '|' + sel.lang + (sel.mt ? '|mt' : '');
      const c = get('nf-subtxt', {}) || {}; if (c[key] && c[key].s) return c[key].s;
      let s;
      if (sel.mt) { const src = await gmText(sel.url, { srt: true }); if (!/-->/.test(src)) throw new Error('a forrásfelirat nem elérhető'); s = await translateSrt(src, onProg); }
      else { s = await gmText(sel.url, { srt: true }); if (!/-->/.test(s)) throw new Error('üres felirat'); }
      const c2 = get('nf-subtxt', {}) || {}; c2[key] = { s, t: Date.now() };
      const ks = Object.keys(c2); if (ks.length > 25) ks.sort((a, b) => c2[a].t - c2[b].t).slice(0, ks.length - 25).forEach(x => delete c2[x]);
      set('nf-subtxt', c2); return s;
    }
    const subQuery = ctx => `${ctx.orig || ctx.title}${!ctx.isFilm && ctx.s ? ` S${pad2(ctx.s)}E${pad2(ctx.e)}` : ''}`;
    // a következő rész előtöltött feliratai: nf-subpre[sorozat|évad|rész] = { hu, en, t } (a hivatkozás oldalanként másképp normalizált, ezért nem az a kulcs)
    const epKey = (c, s = c.s, e = c.e) => !c.isFilm && s && e ? `${c.slug || nrmT(c.orig || c.title)}|${s}|${e}` : '';
    const nrmT = t => String(t || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const preOf = c => { const k = epKey(c), x = k && (get('nf-subpre', {}) || {})[k]; return x && Date.now() - x.t < 3 * 864e5 ? x : null; };
    // automatikus választás egy részhez: a keresés első olyan találata, amelyben van kész magyar (vagy gépi fordításra alkalmas)
    async function autoPick(ctx) {
      const want = (get('nf-subauto', {}) || {})[ctx.slug]; if (!want) return null;
      const pre = preOf(ctx); if (pre && pre[want]) return pre[want]; // az előző rész alatt már megkeresve és letöltve
      const list = await scSearch(subQuery(ctx)).catch(() => []);
      const tag = !ctx.isFilm && ctx.s ? new RegExp(`s0?${ctx.s}\\s*e0?${ctx.e}(?!\\d)`, 'i') : null;
      for (const r of list.filter(x => !tag || tag.test(x.title)).slice(0, 4)) {
        const pg = await scPage(r.path).catch(() => null); if (!pg) continue;
        if (pg.ready[want]) return { path: r.path, name: r.title, lang: want, url: pg.ready[want], off: 0 };
        if (want === 'hu' && pg.orig) return { path: r.path, name: r.title, lang: 'hu', url: pg.orig, mt: 1, off: 0 };
      }
      return null;
    }
    // A következő rész magyar és angol feliratának előtöltése, amíg az aktuálisat nézed: keresés, letöltés, a magyarnál szükség esetén
    // gépi fordítás (ez a lassú rész). A szöveg a felirat-gyorsítótárba (subText) kerül, a választás az nf-subpre-be: a következő rész
    // automatikus felirata és a Felirat panel „Előtöltve” gombjai innen azonnal dolgoznak. Egy részt egyszerre egyszer.
    const PRE_RUN = new Map();
    function preloadNext(c) {
      const s = c.nextEp && c.nextEp.s, e = c.nextEp && c.nextEp.e, k = c.next && epKey(c, s, e);
      if (!k) return Promise.resolve(null);
      const n = { ...c, s, e, href: c.next };
      if (preOf(n)) return Promise.resolve(preOf(n));
      if (!PRE_RUN.has(k)) PRE_RUN.set(k, (async () => {
        const list = await scSearch(subQuery(n)).catch(() => []);
        const tag = new RegExp(`s0?${s}\\s*e0?${e}(?!\\d)`, 'i'), out = { hu: null, en: null };
        let huMt = null;
        for (const r of list.filter(x => tag.test(x.title)).slice(0, 4)) {
          const pg = await scPage(r.path).catch(() => null); if (!pg) continue;
          const sel = (lang, url, mt) => ({ path: r.path, name: r.title, lang, url, off: 0, ...(mt ? { mt: 1 } : {}) });
          if (!out.hu && pg.ready.hu) out.hu = sel('hu', pg.ready.hu);
          if (!out.en && pg.ready.en) out.en = sel('en', pg.ready.en);
          if (!huMt && pg.orig) huMt = sel('hu', pg.orig, true);
          if (out.hu && out.en) break;
        }
        if (!out.hu) out.hu = huMt;
        for (const l of ['en', 'hu']) if (out[l]) await subText(out[l]).catch(() => { out[l] = null; }); // egymás után: a lejátszás mellett kíméletesen
        if (!out.hu && !out.en) return null;
        const all = get('nf-subpre', {}) || {}; all[k] = { ...out, t: Date.now() };
        const ks = Object.keys(all); if (ks.length > 40) ks.sort((a, b) => all[a].t - all[b].t).slice(0, ks.length - 40).forEach(x => delete all[x]);
        set('nf-subpre', all); return all[k];
      })().catch(() => null).finally(() => PRE_RUN.delete(k)));
      return PRE_RUN.get(k);
    }
    // mikor induljon: ha feliratot használsz ennél a címnél (most be van kapcsolva, vagy automatikus), és már legalább 90 mp-et néztél
    const preWanted = (c, subsOn, t) => !c.isFilm && !!c.next && t >= 90 && (subsOn || !!(get('nf-subauto', {}) || {})[c.slug]);

    /* ---- eredeti nyelv: online forrás (alapból 111movies, IMDb-azonosítóval; a többi TMDB-azonosítóval) ----
       nf-orig: címenként a forrás azonosítója (a régi 1-es érték = 111movies); nf-orig-def: a legutóbb választott forrás */
    const Orig = {
      on: slug => !!(slug && (get('nf-orig', {}) || {})[slug]),
      prov: slug => PROVS.find(x => x.id === (get('nf-orig', {}) || {})[slug]) || PROVS.find(x => x.id === get('nf-orig-def', '111')) || PROVS[0],
      set(slug, v) { const o = get('nf-orig', {}) || {}; if (v) o[slug] = typeof v === 'string' ? v : Orig.prov(slug).id; else delete o[slug]; set('nf-orig', o); if (typeof v === 'string') set('nf-orig-def', v); },
      url: (ctx, t) => { if (!ctx.imdb) return ''; let p = Orig.prov(ctx.slug), id = p.imdb ? ctx.imdb : tmdbIdCached(ctx.imdb);
        if (!id) { p = PROVS[0]; id = ctx.imdb; } return p.url(!ctx.isFilm, id, ctx.s || 1, ctx.e || 1, t); },
    };
    const srcFor = (ctx, t) => (Orig.on(ctx.slug) && ctx.imdb ? Orig.url(ctx, t) : ctx.src) || '';

    /* ---- stílus ---- */
    const CSS = `
.nfm-pop,.nfm-pop *{box-sizing:border-box;float:none!important}
.nfm-pop{position:fixed;z-index:2147483000;right:max(16px,calc(50% - 640px));top:calc(var(--nf-head,68px) + 12px);width:min(460px,calc(100vw - 32px));max-height:calc(100vh - 120px);overflow:auto;
  background:#181818;color:#e5e5e5;border-radius:10px;box-shadow:0 18px 60px rgba(0,0,0,.75);font:400 14px/1.45 Inter,system-ui,sans-serif;padding:18px 18px 16px;text-align:left}
.nfm-pop h3{display:flex;align-items:center;justify-content:space-between;margin:0 0 12px!important;font:800 18px Inter!important;color:#fff!important;padding:0!important;background:none!important;border:0!important}
.nfm-x{width:32px;height:32px;border:0;border-radius:50%;background:transparent;color:#fff;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}.nfm-x:hover{background:rgba(255,255,255,.12)}.nfm-x svg{width:18px;height:18px}
.nfm-row{display:flex;gap:8px;margin:0 0 10px}
.nfm-in{flex:1;min-width:0;height:40px;padding:0 12px;border-radius:6px;border:1px solid #3a3a3a;background:#0f0f0f;color:#fff;font:500 14px Inter}
.nfm-b{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:40px;padding:0 14px;border-radius:6px;border:0;background:rgba(255,255,255,.12);color:#fff;font:700 13px Inter;cursor:pointer;white-space:nowrap}
.nfm-b svg{width:18px;height:18px;flex:none}.nfm-b:hover{background:rgba(255,255,255,.22)}.nfm-b.nfm-pri{background:#fff;color:#000}.nfm-b.nfm-pri:hover{background:rgba(255,255,255,.82)}.nfm-b[disabled]{opacity:.5;cursor:default}
.nfm-list{display:flex;flex-direction:column;gap:6px;margin:6px 0 4px}
.nfm-it{display:block;width:100%;text-align:left;padding:9px 12px;border-radius:6px;border:0;background:#232323;color:#e5e5e5;cursor:pointer;font:600 13px/1.35 Inter;word-break:break-word}
.nfm-it:hover,.nfm-it.nfm-on{background:#333;color:#fff}.nfm-it small{display:block;font:500 12px Inter;color:#9a9a9a;margin-top:2px}
.nfm-st{font:500 13px Inter;color:#a3a3a3;margin:8px 0 0;min-height:18px}
.nfm-chk{display:flex;align-items:center;gap:8px;margin:12px 0 0;font:500 13px Inter;color:#ccc;cursor:pointer}
.nfm-ov,.nfm-ov *{box-sizing:border-box;float:none!important}
.nfm-ov{position:absolute;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;background:#000;color:#fff;font-family:Inter,system-ui,sans-serif;text-align:center;padding:20px}
.nfm-ov h3{font:800 22px Inter!important;margin:0 0 8px!important;color:#fff!important;background:none!important;border:0!important;padding:0!important}.nfm-ov p{margin:0 0 18px;color:#aaa;font:400 14px/1.5 Inter}
.nfm-on-btn{box-shadow:inset 0 0 0 2px #fff}
#nf-player-tools>button.nfm-globe{border-radius:6px 0 0 6px}#nf-player-tools>button.nfm-chev{width:22px;margin-left:-5px;border-radius:0 6px 6px 0}#nf-player-tools>button.nfm-chev svg{width:14px;height:14px}
.nfm-menu,.nfm-menu *{box-sizing:border-box;float:none!important}
.nfm-menu{position:fixed;z-index:2147483000;min-width:230px;max-height:min(460px,calc(100vh - 24px));overflow:auto;padding:6px;border-radius:8px;background:#181818;box-shadow:0 14px 44px rgba(0,0,0,.75);font:500 14px Inter,system-ui,sans-serif;text-align:left}
.nfm-menu h4{margin:6px 10px 6px!important;font:700 11px Inter!important;letter-spacing:.06em;text-transform:uppercase;color:#8c8c8c!important;padding:0!important;background:none!important;border:0!important}
.nfm-mi{display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border:0;border-radius:5px;background:transparent;color:#e5e5e5;cursor:pointer;font:500 14px Inter,system-ui,sans-serif;text-align:left}
.nfm-mi:hover,.nfm-mi:focus-visible{background:#2e2e2e;color:#fff;outline:0}.nfm-mi i{width:16px;font-style:normal;color:#fff;flex:none}.nfm-mi small{margin-left:auto;color:#8c8c8c;font:500 12px Inter}
.nfm-sep{height:1px;margin:6px 4px;background:#2e2e2e}
`;
    const PIP_BASE = `
#nfp-wrap{position:fixed;inset:0}
#nfp-wrap iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000}
#nfp-bar{position:absolute;left:0;right:0;top:0;z-index:40;display:flex;align-items:center;gap:8px;padding:8px 10px;background:linear-gradient(180deg,rgba(0,0,0,.85),transparent);color:#fff;opacity:0;transition:opacity .2s;pointer-events:none}
#nfp-bar .t{flex:1;min-width:0;font:700 13px/1.2 Inter,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#nfp-bar button{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px;border-radius:15px;border:0;background:rgba(255,255,255,.16);color:#fff;font:700 12px Inter,system-ui,sans-serif;cursor:pointer}
#nfp-bar button:hover{background:rgba(255,255,255,.3)}#nfp-bar svg{width:16px;height:16px}
#nfp-msg{position:absolute;inset:0;z-index:35;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;background:#000;color:#ddd;text-align:center;font:500 14px/1.45 Inter,system-ui,sans-serif}
#nfp-msg[hidden]{display:none}
#nfp-msg button{height:34px;padding:0 14px;border-radius:6px;border:0;background:#fff;color:#000;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}
`;
    const PIP_CSS = `html,body{margin:0;height:100%;background:#000;overflow:hidden;font-family:Inter,"Segoe UI",system-ui,sans-serif}${PIP_BASE}
body:hover #nfp-bar,#nfp-bar:focus-within{opacity:1;pointer-events:auto}`;
    /* tévé mód: ugyanez a lapon belül, egy teljes képernyős rétegben. Az egér a beágyazott lejátszó fölött nem látszik a lapnak,
       ezért a felső sáv csak akkor jelenik meg, ha az egér a sáv fölé ér, a megnyitáskor és részváltáskor pedig pár másodpercre. */
    const TV_CSS = `#nf-tv{position:fixed;inset:0;z-index:2147483600;background:#000;font-family:Inter,"Segoe UI",system-ui,sans-serif}
#nf-tv #nfp-wrap{position:absolute}${PIP_BASE}
#nf-tv #nfp-bar{pointer-events:auto;padding-bottom:22px}
#nf-tv #nfp-bar:hover,#nf-tv #nfp-bar:focus-within,#nf-tv.nf-tv-show #nfp-bar{opacity:1}`;
    let cssDone = false;
    const css = () => { if (cssDone) return; cssDone = true; const st = document.createElement('style'); st.textContent = CSS; (document.head || document.documentElement).append(st); };

    /* ================= vezérlő egy lejátszó oldalhoz =================
       S: { ctx, frame(): <iframe>, host(): elem, resolve(url) → ctx, save(ctx,t,dur), prog(href) → {t,dur}, seek(t,exact), toast, btn(icon,label,onclick) → elem,
            mount(buttons[]) } — oldalanként (filmi / JobbMintATv) adja meg a futtató. */
    function controller(S) {
      css();
      let ctx = S.ctx, last = { t: 0, dur: 0 }, subs = null; // subs: { sel, cues, off }
      const seenSrc = new WeakSet(); let pendingSeek = null, preFor = '';
      const mainWin = () => { const f = S.frame(); return f && f.contentWindow; };
      const sendSubs = w => walkPost(w, subs ? { nfCmd: 1, cmd: 'subs', cues: subs.cues, off: subs.off, label: LANG[subs.sel.lang] || subs.sel.lang } : { nfCmd: 1, cmd: 'subs', cues: null });
      // az ügynök üzenetei a lapon lévő lejátszóból: új ablak (újratöltés, forrásváltás) → felirat újraküldése, várakozó tekerés
      addEventListener('message', e => {
        const m = e.data; if (!m || m.nfAgent !== 1 || !inTree(mainWin(), e.source)) return;
        if (!seenSrc.has(e.source)) { seenSrc.add(e.source); if (subs) setTimeout(() => sendSubs(mainWin()), 300); }
        if (m.kind === 'pos' && m.dur > 60) {
          last = { t: +m.t || 0, dur: +m.dur || 0 };
          if (pendingSeek != null) { const t = pendingSeek; pendingSeek = null; S.seek(t, true); }
          if (preFor !== ctx.href && preWanted(ctx, !!subs, last.t)) { preFor = ctx.href; preloadNext(ctx); }
        }
      });
      const btns = {};
      /* ---- felirat ---- */
      const subSel = () => (get('nf-subsel', {}) || {})[ctx.href] || null;
      const saveSel = sel => { const o = get('nf-subsel', {}) || {}; if (sel) o[ctx.href] = { ...sel, t: Date.now() }; else delete o[ctx.href];
        const ks = Object.keys(o); if (ks.length > 400) ks.sort((a, b) => o[a].t - o[b].t).slice(0, ks.length - 400).forEach(k => delete o[k]); set('nf-subsel', o); };
      async function applySel(sel, onProg) {
        const txt = await subText(sel, onProg); const cues = parseSrt(txt); if (!cues.length) throw new Error('nem sikerült értelmezni a feliratot');
        subs = { sel, cues, off: sel.off || 0 }; sendSubs(mainWin()); if (pip) pip.subs(); paint(); return cues.length;
      }
      const subsOff = () => { subs = null; saveSel(null); sendSubs(mainWin()); if (pip) pip.subs(); paint(); };
      function paint() {
        if (btns.cc) btns.cc.classList.toggle('nfm-on-btn', !!subs);
        if (btns.orig) btns.orig.classList.toggle('nfm-on-btn', Orig.on(ctx.slug));
      }
      function subPanel() {
        const old = document.querySelector('.nfm-pop'); if (old) { old.remove(); return; }
        const pop = mk(document, 'div', 'nfm-pop'); pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Felirat');
        const close = mk(document, 'button', 'nfm-x', ICO.x); close.type = 'button'; close.setAttribute('aria-label', 'Bezárás'); close.onclick = () => pop.remove();
        const h = mk(document, 'h3'); h.append('Felirat (SubtitleCat)', close);
        const inp = mk(document, 'input', 'nfm-in'); inp.type = 'search'; inp.value = subQuery(ctx); inp.setAttribute('aria-label', 'Felirat keresése');
        const go = mk(document, 'button', 'nfm-b nfm-pri', 'Keresés'); go.type = 'button';
        const row1 = mk(document, 'div', 'nfm-row'); row1.append(inp, go);
        const list = mk(document, 'div', 'nfm-list'), st = mk(document, 'p', 'nfm-st');
        st.setAttribute('aria-live', 'polite');
        // időeltolás + kikapcsolás, ha már van felirat
        const tools = mk(document, 'div', 'nfm-row'); tools.style.marginTop = '10px';
        const offTxt = mk(document, 'span'); offTxt.style.cssText = 'align-self:center;font:600 13px Inter;color:#ccc;min-width:92px;text-align:center';
        const shift = d => { if (!subs) return; subs.off = Math.round((subs.off + d) * 10) / 10; subs.sel.off = subs.off; saveSel(subs.sel); sendSubs(mainWin()); if (pip) pip.subs(); offTxt.textContent = `Eltolás: ${subs.off > 0 ? '+' : ''}${subs.off.toFixed(1)} mp`; };
        const minus = mk(document, 'button', 'nfm-b', '−0,5 mp'), plus = mk(document, 'button', 'nfm-b', '+0,5 mp'), offB = mk(document, 'button', 'nfm-b', 'Kikapcsolás');
        [minus, plus, offB].forEach(b => { b.type = 'button'; });
        minus.onclick = () => shift(-0.5); plus.onclick = () => shift(0.5); offB.onclick = () => { subsOff(); refreshTools(); st.textContent = 'Felirat kikapcsolva.'; };
        tools.append(minus, offTxt, plus, offB);
        const refreshTools = () => { tools.hidden = !subs; if (subs) offTxt.textContent = `Eltolás: ${subs.off > 0 ? '+' : ''}${subs.off.toFixed(1)} mp`; };
        const auto = mk(document, 'label', 'nfm-chk'); const cb = mk(document, 'input'); cb.type = 'checkbox';
        cb.checked = !!(get('nf-subauto', {}) || {})[ctx.slug];
        cb.onchange = () => { const o = get('nf-subauto', {}) || {}; if (cb.checked) o[ctx.slug] = (subs && subs.sel.lang) || 'hu'; else delete o[ctx.slug]; set('nf-subauto', o); };
        auto.append(cb, ctx.isFilm ? 'Emlékezzen erre a filmhez' : 'A sorozat többi részéhez is keressen automatikusan');
        const choose = async r => {
          [...list.children].forEach(x => x.classList.toggle('nfm-on', x.dataset.p === r.path));
          st.textContent = 'Nyelvek betöltése…';
          let pg; try { pg = await scPage(r.path); } catch (e) { st.textContent = 'Nem sikerült megnyitni a feliratot.'; return; }
          const opts = [];
          if (pg.ready.hu) opts.push(['Magyar (kész)', { lang: 'hu', url: pg.ready.hu }]);
          else if (pg.orig) opts.push(['Magyar (gépi fordítás)', { lang: 'hu', url: pg.orig, mt: 1 }]);
          ['en', 'de', 'es', 'fr', 'it'].forEach(l => { if (pg.ready[l]) opts.push([LANG[l] + ' (kész)', { lang: l, url: pg.ready[l] }]); });
          if (!opts.length) { st.textContent = 'Ehhez nincs letölthető felirat.'; return; }
          st.replaceChildren('Nyelv: ');
          opts.forEach(([label, o]) => {
            const b = mk(document, 'button', 'nfm-b', label); b.type = 'button'; b.style.margin = '4px 6px 0 0';
            b.onclick = async () => {
              const sel = { path: r.path, name: r.title, off: 0, ...o };
              st.textContent = o.mt ? 'Fordítás magyarra… 0%' : 'Letöltés…';
              try { const n = await applySel(sel, p => { st.textContent = `Fordítás magyarra… ${p}%`; }); saveSel(sel);
                if (cb.checked) cb.onchange();
                st.textContent = `Bekapcsolva: ${LANG[o.lang] || o.lang}${o.mt ? ' (gépi fordítás)' : ''}, ${n} felirat-sor.`; refreshTools();
              } catch (e) { st.textContent = 'Hiba: ' + (e && e.message || e); }
            };
            st.append(b);
          });
        };
        const search = async () => {
          const q = inp.value.trim(); if (!q) return;
          list.replaceChildren(); st.textContent = 'Keresés…';
          let res = []; try { res = await scSearch(q); } catch (e) { st.textContent = 'A SubtitleCat nem érhető el.'; return; }
          if (!res.length) { st.textContent = 'Nincs találat. Próbáld rövidebben (pl. csak a címmel).'; return; }
          st.textContent = 'Válassz feliratot:';
          res.slice(0, 12).forEach(r => { const b = mk(document, 'button', 'nfm-it'); b.type = 'button'; b.dataset.p = r.path; b.append(r.title);
            b.append(mk(document, 'small', '', [r.langs ? r.langs + ' nyelv' : '', r.dl ? r.dl + ' letöltés' : ''].filter(Boolean).join(' · '))); b.onclick = () => choose(r); list.append(b); });
        };
        go.onclick = search; inp.addEventListener('keydown', e => { if (e.key === 'Enter') search(); if (e.key === 'Escape') pop.remove(); });
        // az előző rész alatt előtöltött feliratok: egy kattintás, letöltés és fordítás nélkül
        const pre = preOf(ctx), quick = mk(document, 'div', 'nfm-row');
        if (pre) {
          quick.style.cssText = 'align-items:center;flex-wrap:wrap';
          quick.append(mk(document, 'span', '', 'Előtöltve:'));
          [['hu', 'Magyar'], ['en', 'Angol']].forEach(([l, label]) => { const sel = pre[l]; if (!sel) return;
            const b = mk(document, 'button', 'nfm-b' + (subs && subs.sel.url === sel.url ? ' nfm-pri' : ''), label + (sel.mt ? ' (gépi)' : '')); b.type = 'button';
            b.onclick = async () => { try { const n = await applySel({ ...sel }); saveSel(sel); if (cb.checked) cb.onchange();
              st.textContent = `Bekapcsolva: ${LANG[l]}${sel.mt ? ' (gépi fordítás)' : ''}, ${n} felirat-sor.`; refreshTools();
              [...quick.querySelectorAll('.nfm-b')].forEach(x => x.classList.toggle('nfm-pri', x === b)); } catch (e) { st.textContent = 'Hiba: ' + (e && e.message || e); } };
            quick.append(b); });
        }
        pop.append(h, ...(pre ? [quick] : []), row1, list, st, tools, auto, mk(document, 'div', 'nfm-st', 'Feliratok: SubtitleCat · gépi fordítás: Google Fordító'));
        refreshTools(); document.body.append(pop); inp.focus();
        if (subs) st.textContent = `Most: ${subs.sel.name} · ${LANG[subs.sel.lang] || subs.sel.lang}`; else search();
      }
      /* ---- eredeti nyelv ---- */
      async function setOrig(v, pid) {
        if (!ctx.imdb) { S.toast('<b>Eredeti nyelv</b><br>Ehhez a címhez nem találtam IMDb-azonosítót, ezért nem tudom megkeresni.'); return; }
        if (v) { // a TMDB-azonosítós forráshoz előbb az azonosító kell
          const p = pid ? PROVS.find(x => x.id === pid) : Orig.prov(ctx.slug);
          if (p && !p.imdb && !(await tmdbIdOf(ctx.imdb))) { S.toast(`<b>${p.name}</b><br>Ehhez a címhez nem találtam TMDB-azonosítót, ezért ez a forrás nem használható. Próbáld a 111movies-t.`); return; }
        }
        Orig.set(ctx.slug, v ? (pid || true) : false); paint();
        const f = S.frame(); if (!f) return;
        S.sourceChanged(v);
        const t = last.t > 5 ? last.t : ((S.prog(ctx.href) || {}).t || 0);
        const url = v ? Orig.url(ctx, 0) : ctx.src;
        if (f.hasAttribute('data-src')) f.setAttribute('data-src', url);
        if (f.getAttribute('src') && f.getAttribute('src') !== 'about:blank') { f.src = url; if (t > 5) pendingSeek = t; }
        S.toast(v ? `<b>Eredeti nyelv</b><br>A ${Orig.prov(ctx.slug).name} lejátszója az eredeti hanggal. A sorozat többi részénél is így marad. Ha nem indul el, a földgömb melletti nyíllal másik forrást választhatsz.` : '<b>Magyar változat</b><br>Visszaváltottam az oldal saját lejátszójára.');
        setTimeout(() => { const x = document.getElementById('nf-toast'); if (x) x.remove(); }, 6000);
      }
      // a földgömb melletti nyíl: forrásválasztó menü
      function origMenu() {
        const old = document.querySelector('.nfm-menu'); if (old) { old.remove(); return; }
        const m = mk(document, 'div', 'nfm-menu'); m.setAttribute('role', 'menu'); m.setAttribute('aria-label', 'Forrás');
        const on = Orig.on(ctx.slug), cur = on ? Orig.prov(ctx.slug).id : '';
        const item = (label, sel, fn, note) => { const b = mk(document, 'button', 'nfm-mi'); b.type = 'button'; b.setAttribute('role', 'menuitemradio'); b.setAttribute('aria-checked', String(sel));
          b.append(mk(document, 'i', '', sel ? '✓' : ''), label); if (note) b.append(mk(document, 'small', '', note)); b.onclick = () => { close(); fn(); }; return b; };
        m.append(item('Az oldal lejátszója', !on, () => { if (on) setOrig(false); }, 'magyar'), mk(document, 'div', 'nfm-sep'), mk(document, 'h4', '', 'Eredeti nyelven'));
        PROVS.forEach(p => m.append(item(p.name, cur === p.id, () => setOrig(true, p.id))));
        const r = btns.chev.getBoundingClientRect(); document.body.append(m);
        const h = m.offsetHeight, below = innerHeight - r.bottom - 18; // lent, ha elfér; különben a gomb fölött
        m.style.top = (h <= below || r.top - 18 < h ? Math.max(12, Math.min(r.bottom + 6, innerHeight - h - 12)) : r.top - 6 - h) + 'px'; m.style.left = Math.max(12, Math.min(r.right - m.offsetWidth, innerWidth - m.offsetWidth - 12)) + 'px';
        const close = () => { m.remove(); removeEventListener('pointerdown', out, true); removeEventListener('keydown', esc, true); };
        const out = e => { if (!m.contains(e.target) && e.target !== btns.chev && !btns.chev.contains(e.target)) close(); };
        const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); btns.chev.focus(); } };
        addEventListener('pointerdown', out, true); addEventListener('keydown', esc, true);
        (m.querySelector('[aria-checked="true"]') || m.querySelector('.nfm-mi')).focus();
      }
      /* ---- kép a képben ---- */
      let pip = null;
      async function openPip(tv) {
        if (pip) { pip.close(); return; }
        pip = await Pip(ctx, { ...S, seekWhenReady: t => { pendingSeek = t; }, lastT: () => last.t }, { getSubs: () => subs, setCtx: c => { ctx = c; }, onClose: () => { pip = null; } }, tv === true);
      }
      const openTv = () => openPip(true);
      /* ---- gombok ---- */
      btns.cc = S.btn(ICO.cc, 'Felirat', subPanel); btns.cc.dataset.action = 'cc';
      if (!S.noOrig) { btns.orig = S.btn(ICO.globe, 'Eredeti nyelv', () => setOrig(!Orig.on(ctx.slug))); btns.orig.classList.add('nfm-globe');
        btns.chev = S.btn(ICO.chev, 'Forrás választása', origMenu); btns.chev.classList.add('nfm-chev'); btns.chev.setAttribute('aria-haspopup', 'menu'); }
      btns.pip = S.btn(ICO.pip, 'Kép a képben', () => openPip(false)); btns.pip.dataset.action = 'pip';
      btns.tv = S.btn(ICO.tv, 'Tévé mód (teljes képernyő, a részek oldalbetöltés nélkül váltanak: tévére küldéshez)', openTv); btns.tv.dataset.action = 'tv';
      S.mount([btns.cc, btns.orig, btns.chev, btns.pip, btns.tv].filter(Boolean));
      paint();
      addEventListener('keydown', e => {
        const t = e.target; if (e.ctrlKey || e.metaKey || e.altKey || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
        if (document.documentElement.classList.contains('nf-searching') || document.documentElement.classList.contains('nf-modal')) return;
        if (e.key.toLowerCase() === 'i') { e.preventDefault(); openPip(false); }
        else if (e.key.toLowerCase() === 'f') { e.preventDefault(); openTv(); }
      });
      // betöltéskor: eredeti nyelv, ha a címnél be van kapcsolva; mentett vagy automatikus felirat
      if (!S.noOrig && Orig.on(ctx.slug) && ctx.imdb) (async () => {
        if (!Orig.prov(ctx.slug).imdb) await tmdbIdOf(ctx.imdb); // a TMDB-azonosítós forráshoz (ha nincs meg, a 111movies indul)
        const f = S.frame(); const url = Orig.url(ctx, 0); if (f) { S.sourceChanged(true); if (f.hasAttribute('data-src')) f.setAttribute('data-src', url); if (f.getAttribute('src')) f.src = url; }
      })();
      (async () => {
        const sel = subSel() || await autoPick(ctx).catch(() => null);
        if (sel) { try { await applySel(sel); saveSel(sel); } catch (e) {} }
      })();
      return { get ctx() { return ctx; } };
    }

    /* ================= kép a képben ablak, részváltással ================= */
    /* tv: tévé mód. A kép a képben ablak helyett a lapon nyílik egy teljes képernyős réteg, és a részek ebben cserélődnek, oldalbetöltés
       nélkül. A lapváltás kiléptet a teljes képernyőből, és a Chrome „Küldés” (Cast) képét is megszakítja (fekete kép, elakadás a tévén):
       így a lap és a teljes képernyő végig ugyanaz marad. A teljes képernyőt még az első várakozás előtt kérjük, a kattintás idejében. */
    async function Pip(ctx0, S, H, tv) {
      let win = null, D = null, root = null;
      const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
      const goFull = () => { const rq = root.requestFullscreen || root.webkitRequestFullscreen; try { const p = rq && rq.call(root, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
      if (tv) {
        win = window; D = document;
        if (!D.getElementById('nf-tv-css')) { const st = mk(D, 'style'); st.id = 'nf-tv-css'; st.textContent = TV_CSS; (D.head || D.documentElement).append(st); }
        root = mk(D, 'div'); root.id = 'nf-tv'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Tévé mód'); D.body.append(root);
        goFull();
      } else {
        const w0 = Math.min(720, Math.round(screen.availWidth * 0.36)), h0 = Math.round(w0 * 9 / 16);
        try { if (window.documentPictureInPicture && documentPictureInPicture.requestWindow) win = await documentPictureInPicture.requestWindow({ width: w0, height: h0 }); } catch (e) { win = null; }
        if (!win) win = window.open('', 'nf-pip', `popup=yes,width=${w0},height=${h0},left=${screen.availWidth - w0 - 30},top=${screen.availHeight - h0 - 80}`);
        if (!win) { S.toast('<b>Kép a képben</b><br>A böngésző letiltotta az ablakot. Engedélyezd a felugró ablakokat ennél az oldalnál.'); H.onClose(); return null; }
        D = win.document;
        D.title = 'Kép a képben';
        const st = D.createElement('style'); st.textContent = PIP_CSS; D.head.append(st);
        D.body.replaceChildren(); root = D.body;
      }
      const title0 = document.title;
      const wrap = mk(D, 'div'); wrap.id = 'nfp-wrap';
      // tévé módban a beágyazott lejátszó nem léphet saját teljes képernyőre: a réteg már az, és a keret cseréjekor a böngésző
      // a teljes képernyő egészéből kiléptetne
      const ifr = mk(D, 'iframe'); ifr.allow = tv ? 'autoplay; encrypted-media; picture-in-picture' : 'autoplay; fullscreen; encrypted-media; picture-in-picture'; if (!tv) ifr.setAttribute('allowfullscreen', ''); ifr.referrerPolicy = 'origin';
      const bar = mk(D, 'div'); bar.id = 'nfp-bar';
      const title = mk(D, 'div', 't');
      const nextB = mk(D, 'button', '', ICO.next + '<span>Következő</span>'); nextB.type = 'button';
      const fullB = tv ? mk(D, 'button', '', ICO.full + '<span>Teljes képernyő</span>') : null; if (fullB) { fullB.type = 'button'; fullB.hidden = true; fullB.onclick = goFull; }
      const backB = mk(D, 'button', '', ICO.back + '<span>' + (tv ? 'Kilépés' : 'Vissza a lapra') + '</span>'); backB.type = 'button';
      const msg = mk(D, 'div'); msg.id = 'nfp-msg'; msg.hidden = true;
      bar.append(...[title, nextB, fullB, backB].filter(Boolean)); wrap.append(ifr, msg, bar); root.append(wrap);
      let showT = null; const flash = () => { if (!tv) return; root.classList.add('nf-tv-show'); clearTimeout(showT); showT = setTimeout(() => root.classList.remove('nf-tv-show'), 4000); };
      // a lapon lévő lejátszót megállítjuk, és jelezzük, hogy kép a képben fut
      const mf = S.frame(), host = S.host();
      const mainSrc = mf ? mf.getAttribute('src') : '';
      if (mf && mainSrc) mf.src = 'about:blank';
      let ov = null;
      if (host && !tv) {
        if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
        ov = mk(document, 'div', 'nfm-ov'); const box = mk(document, 'div');
        const bb = mk(document, 'button', 'nfm-b nfm-pri', ICO.back + '<span>Visszahozás</span>'); bb.type = 'button'; bb.onclick = () => close();
        box.append(Object.assign(mk(document, 'h3'), { textContent: 'Kép a képben ablakban megy' }), Object.assign(mk(document, 'p'), { textContent: 'Ezt a lapot nyitva kell hagynod: a következő résznél a kis ablak magától vált.' }), bb);
        ov.append(box); host.append(ov);
      }
      let ctx = ctx0, last = { t: 0, dur: 0 }, PB = null, resumed = true, lastSave = 0, seen = new WeakSet(), closed = false, subs = null, preFor = '';
      const pipSeek = (t, exact) => walkPost(ifr.contentWindow, { nfCmd: 1, cmd: 'seek', t, exact: !!exact });
      const sendSubs = () => walkPost(ifr.contentWindow, subs ? { nfCmd: 1, cmd: 'subs', cues: subs.cues, off: subs.off, label: LANG[subs.sel.lang] || '' } : { nfCmd: 1, cmd: 'subs', cues: null });
      const pipToast = (html, actions) => { /* a kis ablakban nincs hely felugró üzenetnek: csak a fő lapon; tévé módban a rétegbe kerül, különben a teljes képernyő eltakarná */
        S.toast(html, actions); const t = tv && document.getElementById('nf-toast'); if (t && t.parentNode !== root) root.append(t); };
      const save = () => { if (last.dur && last.t > 0) S.save(ctx, last.t, last.dur); };
      async function load(c, startAt) {
        ctx = c; H.setCtx(c); last = { t: 0, dur: 0 }; seen = new WeakSet();
        const label = c.isFilm || !c.s ? c.title : `${c.title} · ${c.s}. évad ${c.e}. rész`;
        title.textContent = label; D.title = label; nextB.hidden = !c.next; msg.hidden = true; flash();
        const saved = S.prog(c.href); const t0 = startAt != null ? startAt : (saved && saved.t > 30 && (!saved.dur || saved.t < saved.dur - 60) ? saved.t : 0);
        resumed = !(t0 > 5); c._t0 = t0;
        const src = srcFor(c, 0); if (!src) { msg.replaceChildren('Ehhez a részhez nem találtam lejátszót.'); msg.hidden = false; return; }
        ifr.src = src + (/videa\.hu|ok\.ru|vkvideo|vk\.com|indavideo/.test(src) && !/[?&]autoplay=/.test(src) ? (src.includes('?') ? '&' : '?') + 'autoplay=1' : '');
        // tévé módban a lap saját ablakában fut: a lejátszó-ügynök nyugtázza a „play” parancsot, így az új rész magától indul
        if (tv) NF.playback.autostart(m => walkPost(ifr.contentWindow, m));
        if (PB) PB.destroy();
        PB = NF.playback.attach({ host: wrap, doc: D, href: c.href, imdbP: c.imdb, s: c.s, e: c.e, title: c.title, next: c.next, nextEp: c.nextEp, isFilm: c.isFilm, seek: pipSeek, flush: save, goNext, toast: pipToast });
        // felirat: a lapon választott (ha ugyanez a rész), vagy a sorozatnál bekapcsolt automatikus
        const cur = H.getSubs();
        subs = cur && c === ctx0 ? cur : null;
        if (!subs) { const sel = (get('nf-subsel', {}) || {})[c.href] || await autoPick(c).catch(() => null);
          if (sel && ctx === c) { try { const cues = parseSrt(await subText(sel)); if (cues.length) subs = { sel, cues, off: sel.off || 0 }; } catch (e) {} } }
        if (ctx === c) sendSubs();
      }
      async function goNext() {
        if (!ctx.next || closed) return;
        save(); msg.replaceChildren('Következő rész betöltése…'); msg.hidden = false;
        let n = null; try { n = await S.resolve(ctx.next); } catch (e) {}
        if (!n) { msg.replaceChildren('Nem sikerült betölteni a következő részt.'); return; }
        load(n, null);
      }
      nextB.onclick = goNext;
      backB.onclick = () => close();
      const onMsg = e => {
        const m = e.data; if (!m || m.nfAgent !== 1 || !inTree(ifr.contentWindow, e.source)) return;
        if (!seen.has(e.source)) { seen.add(e.source); if (subs) setTimeout(sendSubs, 300); }
        if (m.kind === 'noembed' || m.kind === 'gone') {
          msg.replaceChildren(Object.assign(mk(D, 'div'), { textContent: m.kind === 'gone' ? 'Ez a rész nem érhető el (törölték). A lapon megkeresem a másik oldalon.' : 'Ezt a részt a feltöltő csak a videa.hu-n engedi lejátszani.' }));
          const a = mk(D, 'button', '', 'Megnyitás a lapon'); a.type = 'button'; a.onclick = () => close(); msg.append(a);
          if (ctx.next) { const b = mk(D, 'button', '', 'Következő rész'); b.type = 'button'; b.onclick = goNext; msg.append(b); }
          msg.hidden = false; return;
        }
        if (m.kind !== 'pos' || !(m.dur > 60)) return;
        msg.hidden = true;
        last = { t: +m.t || 0, dur: +m.dur || 0 };
        if (!resumed) { resumed = true; pipSeek(ctx._t0); }
        if (PB) PB.onPos(last.t, last.dur, !!m.playing);
        if (preFor !== ctx.href && preWanted(ctx, !!subs, last.t)) { preFor = ctx.href; preloadNext(ctx); }
        if (m.playing && last.t > 0 && Date.now() - lastSave > 4000) { lastSave = Date.now(); save(); }
      };
      win.addEventListener('message', onMsg);
      function close() {
        if (closed) return; closed = true; save();
        if (tv) {
          removeEventListener('message', onMsg); document.removeEventListener('fullscreenchange', onFs); document.removeEventListener('webkitfullscreenchange', onFs); removeEventListener('keydown', onKey, true);
          clearTimeout(showT); ifr.src = 'about:blank'; document.title = title0;
          if (fsEl() === root) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} }
          root.remove();
        } else { try { win.close(); } catch (e) {} }
        H.onClose();
        if (ov) ov.remove();
        const here = String(location.href).replace(/[?#].*$/, '').replace(/\/+$/, ''), there = String(ctx.href).replace(/[?#].*$/, '').replace(/\/+$/, '');
        if (there && there !== here) { location.href = ctx.href; return; }
        if (mf && mainSrc) { mf.src = srcFor(ctx, 0) || mainSrc; if (last.t > 5) setTimeout(() => S.seekWhenReady(last.t), 0); }
      }
      // tévé mód: Esc (kilépés a teljes képernyőből) bezárja. Ha a böngésző nem engedte a teljes képernyőt, a réteg az ablakot tölti ki,
      // és a sávon a „Teljes képernyő” gombbal lehet újra kérni.
      let wasFull = false;
      function onFs() { const f = fsEl() === root; if (fullB) fullB.hidden = f; if (f) wasFull = true; else if (wasFull && !closed) close(); }
      function onKey(e) { if (e.key === 'Escape' && !fsEl() && !closed) { e.preventDefault(); e.stopPropagation(); close(); } }
      if (tv) {
        document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs); addEventListener('keydown', onKey, true);
        wasFull = fsEl() === root; // ha a teljes képernyő már a figyelő előtt bekapcsolt
        setTimeout(() => { if (!closed && fsEl() !== root && fullB) fullB.hidden = false; }, 1500);
      } else {
        win.addEventListener('pagehide', () => { if (!closed) close(); });
        const iv = setInterval(() => { if (win.closed) { clearInterval(iv); if (!closed) close(); } }, 700);
      }
      // az első rész: az épp nézett pozíciótól
      const startT = S.lastT ? S.lastT() : 0;
      load(ctx0, startT > 5 ? startT : null);
      return { tv: !!tv, close, subs() { subs = H.getSubs(); sendSubs(); } };
    }

    return { controller, Orig, srcFor, parseSrt, walkPost, inTree, gtx };
  })();

