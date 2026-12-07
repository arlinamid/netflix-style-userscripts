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
      theater: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M7 9 4.5 12 7 15M17 9l2.5 3-2.5 3"/></svg>',
      search: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
      close: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
      left: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
      right: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
      info: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
      down: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
      check: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
      vol: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
      mute: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="m17 9 5 6M22 9l-5 6"/></svg>',
      replay: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
      rows: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="5" rx="1"/><rect x="3" y="14" width="18" height="5" rx="1"/></svg>',
      grid: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
      clock: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
      user: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
      list: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
    };
    const store = {
      get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
      set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    };
    const ss = {
      get(k, d) { try { const v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
      set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    };
    const abs = h => { try { return new URL(h, location.origin).href; } catch (e) { return h; } };
    const vidId = h => +((String(h || '').match(/\/video\/(\d+)/) || [])[1] || 0);
    const isVideoHref = h => !!vidId(h);
    const cap = t => t ? t.charAt(0).toLocaleUpperCase('hu-HU') + t.slice(1) : t;
    const decodeEnt = s => { if (!s || !/&[#\w]+;/.test(s)) return s || ''; const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };
    const uniqBy = (arr, f) => { const seen = new Set(); return arr.filter(x => { const k = f(x); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
    const GMget = (k, d) => { try { return typeof GM_getValue === 'function' ? GM_getValue(k, d) : store.get(k, d); } catch (e) { return d; } };
    const GMset = (k, v) => { try { if (typeof GM_setValue === 'function') GM_setValue(k, v); else store.set(k, v); } catch (e) {} };

    async function fetchDoc(url, signal) {
      const r = await fetch(url, { credentials: 'same-origin', signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return new DOMParser().parseFromString(await r.text(), 'text/html'); // inert: nem futtat szkriptet, nem tölt képet
    }

    // Az oldal kártyája: <div class="card tip"> plakát + <small> évjárat / ★ értékelés / SOROZAT
    function parseCard(c) {
      const a = c.querySelector('a.filename[href], a[href*="/video/"]'); if (!a) return null;
      const href = abs(a.getAttribute('href')); if (!isVideoHref(href)) return null;
      const img = c.querySelector('img');
      const titleA = c.querySelector('.card-title a') || a;
      const it = { id: vidId(href), href, title: (titleA.textContent || titleA.getAttribute('title') || (img && img.alt) || '').replace(/\s+/g, ' ').trim(),
        img: img ? abs(img.getAttribute('data-src') || img.getAttribute('src') || '') : '', year: '', imdb: '', series: false };
      c.querySelectorAll('small').forEach(s => {
        const t = s.textContent.replace(/\s+/g, ' ').trim();
        if (/^(19|20)\d{2}$/.test(t)) it.year = t;
        else if (/^\d{1,2}([.,]\d)?$/.test(t)) it.imdb = t.replace(',', '.');
        else if (/sorozat/i.test(t) || s.querySelector('.mdi-cube-outline')) it.series = true;
      });
      if (!it.series && /\d+\.\s*évad|\d+\.\s*rész/i.test(it.title)) it.series = true;
      return it;
    }
    const parseCards = root => uniqBy([...root.querySelectorAll('.card')].map(parseCard).filter(Boolean), i => i.id);
    const listItems = doc => uniqBy([...doc.querySelectorAll('.row.list .card')].map(parseCard).filter(Boolean), i => i.id);
    const lastPage = doc => [...doc.querySelectorAll('.pagination a[href]')].map(a => +(new URL(a.getAttribute('href'), location.origin).searchParams.get('p') || a.textContent) || 0).reduce((m, x) => Math.max(m, x), 1);

    /* ================= Kártya ================= */
    function card(it) {
      const a = el('a', { class: 'nf-card' + (it.badge ? ' nf-has-badge' : ''), href: it.href, 'aria-label': it.title + (it.sub ? ', ' + it.sub : ''), 'data-play': it.play ? '1' : null });
      const t = el('div', { class: 'nf-ct' }, [el('span', { text: it.title })]);
      if (it.img) {
        const img = el('img', { alt: '', loading: 'lazy', decoding: 'async', src: it.img });
        img.addEventListener('error', () => { img.remove(); a.classList.add('nf-noimg'); }, { once: true });
        a.append(img);
      } else a.classList.add('nf-noimg');
      const meta = [];
      if (it.imdb) meta.push(el('span', { class: 'nf-imdb', text: '★ ' + it.imdb }));
      if (it.year) meta.push(el('span', { text: it.year }));
      if (it.sub) meta.push(el('span', { text: it.sub }));
      if (meta.length) t.append(el('div', { class: 'nf-cm' }, meta));
      a.append(t);
      if (it.series && !it.badge && !it.noKind) a.append(el('span', { class: 'nf-kind', html: '<b>S</b> SOROZAT' }));
      if (it.badge) a.append(el('span', { class: 'nf-badge-s', text: it.badge }));
      if (it.top) a.append(el('span', { class: 'nf-top10', html: 'TOP<b>10</b>' }));
      if (it.progress > 0) { a.classList.add('nf-has-prog'); a.append(el('span', { class: 'nf-prog', 'aria-hidden': 'true' }, [el('i', { style: `width:${Math.min(100, Math.max(3, it.progress * 100)).toFixed(1)}%` })])); }
      return a;
    }

