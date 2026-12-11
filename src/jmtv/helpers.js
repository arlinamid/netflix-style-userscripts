    /* ================= Segédek ================= */
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const el = (tag, props = {}, kids = []) => {
      const e = document.createElement(tag);
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v;
        else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
      }
      for (const c of [].concat(kids)) if (c != null) e.append(c);
      return e;
    };
    const ICON = {
      play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L7.5 3.64A1 1 0 0 0 6 4.5z"/></svg>',
      shuffle: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
      theater: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M7 9 4.5 12 7 15M17 9l2.5 3-2.5 3"/></svg>',
      search: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
      close: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
      left: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
      right: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
      info: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
      down: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
      plus: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
      check: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
      vol: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
      mute: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="m17 9 5 6M22 9l-5 6"/></svg>',
      replay: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
      rows: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="5" rx="1"/><rect x="3" y="14" width="18" height="5" rx="1"/></svg>',
      grid: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
      clock: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    };
    const midImg = src => (src || '').replace(/_(lit|big)\.jpg/, '_mid.jpg');
    const slugImg = href => { const m = (href || '').match(/\/online\/([^/?#]+)/); return m ? `/borito/sorozat/${m[1]}_mid.jpg` : ''; };
    const store = {
      get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
      set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    };

    // A szerver windows-1250 / ISO-8859-2 kódolású lekérdezést vár – UTF-8-cal az ékezetes szavakra "Nincs találat!" jön.
    const CP1250 = { 'á':'E1','é':'E9','í':'ED','ó':'F3','ö':'F6','ő':'F5','ú':'FA','ü':'FC','ű':'FB','Á':'C1','É':'C9','Í':'CD','Ó':'D3','Ö':'D6','Ő':'D5','Ú':'DA','Ü':'DC','Ű':'DB','ä':'E4','Ä':'C4','ß':'DF','č':'E8','š':'9A','ž':'9E' };
    const encHU = s => [...s].map(c => CP1250[c] ? '%' + CP1250[c] : (c.charCodeAt(0) < 128 ? encodeURIComponent(c) : '')).join('');
    const decodePage = buf => { try { return new TextDecoder(document.characterSet || 'windows-1250').decode(buf); } catch (e) { return new TextDecoder().decode(buf); } };

    // Kártya
    function card(it) {
      const a = el('a', { class: 'nf-card' + (it.badge ? ' nf-has-badge' : ''), href: it.href, 'aria-label': it.title + (it.sub ? ', ' + it.sub : ''), 'data-play': it.play ? '1' : null });
      const img = el('img', { alt: '', loading: 'lazy', decoding: 'async', src: it.img || slugImg(it.href) });
      img.addEventListener('error', () => { if (it.fallback && img.src.indexOf(it.fallback) < 0) img.src = it.fallback; }, { once: true });
      const t = el('div', { class: 'nf-ct' }, [it.title]);
      const meta = [];
      if (it.imdb) meta.push(el('span', { class: 'nf-imdb', text: 'IMDb ' + it.imdb }));
      if (it.year) meta.push(el('span', { text: it.year }));
      if (it.sub) meta.push(el('span', { text: it.sub }));
      if (it.views) meta.push(el('span', { text: it.views }));
      if (meta.length) t.append(el('div', { class: 'nf-cm' }, meta));
      a.append(img, t);
      if (it.badge) a.append(el('span', { class: 'nf-badge-s', text: it.badge }));
      if (it.top) a.append(el('span', { class: 'nf-top10', html: 'TOP<b>10</b>' }));
      if (it.progress > 0) { a.classList.add('nf-has-prog'); a.append(el('span', { class: 'nf-prog', 'aria-hidden': 'true' }, [el('i', { style: `width:${Math.min(100, Math.max(3, it.progress * 100)).toFixed(1)}%` })])); }
      return a;
    }

    function parseMeta(s) {
      s = (s || '').replace(/\s+/g, ' ');
      return {
        imdb: (s.match(/imdb:\s*([\d.]+)/i) || [])[1] || '',
        year: (s.match(/\b(19|20)\d{2}\b/) || [])[0] || '',
        views: ((s.match(/([\d\s]+)\s*megtekint/) || [])[1] || '').trim(),
        when: (s.match(/^\s*([^[]+?)\s*\[/) || [])[1] || '',
      };
    }

    // A sidebar / keres2 elemszerkezete: <a><div><img alt><b>Cím</b><br>Eredeti<br><span>meta</span></div></a>
    function parseListItem(a) {
      const img = a.querySelector('img'); if (!img) return null;
      const div = a.querySelector('div') || a;
      const b = div.querySelector('b'); const span = div.querySelector('span');
      const orig = [...div.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).filter(Boolean).join(' ');
      const metaTxt = span ? span.textContent : '';
      const m = parseMeta(metaTxt);
      return {
        href: a.href || a.getAttribute('href'), title: (img.getAttribute('alt') || (b ? b.textContent : '')).trim(),
        orig, img: midImg(img.getAttribute('src')), fallback: img.getAttribute('src'),
        imdb: m.imdb, year: m.year, views: m.views ? m.views + ' megtekintés' : '', watched: /[tr]oljára\s+megtekintve/i.test(metaTxt), // az oldal néha elgépelve írja: "uroljára"
        extra: span ? [...span.querySelectorAll('*')].map(x => x.textContent.trim()).join(' ') : '',
      };
    }

