  /* ================= ok.ru: felhasználói feltöltések (régi magyar filmek) =================
     Az ok.ru nyilvános videókeresője (JSON, süti nélkül). Csak a teljes hosszú, beágyazható (saját feltöltésű) videók számítanak. */
  const Okru = (() => {
    const API = 'https://ok.ru/web-api/v2/video/fetchSearchResult';
    const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const MIN = 40 * 60; // ennél rövidebb videó nem film
    const MEM = new Map();
    function search(q) {
      const k = fold(q); if (!k) return Promise.resolve([]);
      if (MEM.has(k)) return MEM.get(k);
      const pr = new Promise(res => {
        if (typeof GM_xmlhttpRequest !== 'function') return res([]);
        GM_xmlhttpRequest({ method: 'POST', url: API, anonymous: true, timeout: 12000, headers: { 'Content-Type': 'application/json', accept: 'application/json' },
          data: JSON.stringify({ id: 1, parameters: { searchQuery: q, currentStateId: 'video', durationType: 'ANY', hd: false } }),
          onerror: () => res([]), ontimeout: () => res([]),
          onload(r) {
            let j = null; try { j = JSON.parse(r.responseText); } catch (e) {}
            const list = (j && j.success && j.result && j.result.videos && j.result.videos.list) || [];
            res(list.map(v => v && v.movie).filter(m => m && /^\d+$/.test(String(m.id)) && !m.blocked && m.provider === 'UploadedODKL').map(m => {
              const v = { id: String(m.id), raw: String(m.title || '').trim(), dur: Math.round((+m.duration || 0) / 1000), views: +m.totalViews || 0,
                img: (m.thumbnail && (m.thumbnail.big || m.thumbnail.small)) || '' };
              return Object.assign(v, parseTitle(v.raw));
            }));
          } });
      });
      MEM.set(k, pr); pr.then(l => { if (!l.length) MEM.delete(k); });
      return pr;
    }
    // „Meseautó (Gaál Béla,1934)_HD_WEB” → { name: 'Meseautó', year: 1934, title: 'Meseautó (Gaál Béla,1934)' }
    function parseTitle(raw) {
      const title = raw.replace(/\.(mkv|mp4|avi)\.?$/i, '').replace(/_+/g, ' ').replace(/\([^)]*\d\s*fps[^)]*\)/gi, '').replace(/[\s,–-]*\bteljes\s+film\b/gi, '')
        .replace(/\(\s*(?:\d{3,4}p|full\s*hd|hd|web(?:-?dl)?)\s*\)/gi, '').replace(/\b(?:full\s*hd|hd|\d{3,4}p|web(?:-?dl)?|dvdrip|tvrip)\b/gi, '')
        .replace(/\s{2,}/g, ' ').replace(/[\s\-–_.,(]+$/, '').replace(/[\s\-–]+teljes$/i, '').trim();
      const ym = title.match(/(?:^|[^\d])(19[0-9]{2}|20[0-2][0-9])(?!\d)/);
      let name = ym ? title.slice(0, ym.index + ym[0].indexOf(ym[1])) : title;
      name = name.replace(/\s*\([^)]*$/, '').replace(/[\s\-–_.,:(]+$/, '').trim() || title;
      return { title, name, year: ym ? +ym[1] : 0 };
    }
    const JUNK = /\b(elozetes|trailer|reszlet|reszletek|jelenet|interju|werbung)\b/;
    const isFilm = v => v.dur >= MIN && !/[Ѐ-ӿ]/.test(v.raw) && !JUNK.test(fold(v.raw));
    // egy ismert film ({title, orig, year}) feltöltései, a legjobb elöl
    async function matches(f) {
      const names = [f.title, f.orig].filter(Boolean).map(fold).filter((n, i, a) => n && a.indexOf(n) === i);
      if (!names.length) return [];
      const fy = +f.year || 0, out = new Map();
      for (const q of [f.title, f.orig].filter((t, i, a) => t && a.findIndex(x => fold(x) === fold(t)) === i)) {
        for (const v of await search(q)) {
          if (out.has(v.id) || !isFilm(v)) continue;
          const nm = fold(v.name), all = fold(v.title);
          const exact = names.includes(nm), loose = names.some(n => all === n || all.startsWith(n + ' '));
          if (!exact && !loose) continue;
          if (fy && v.year && Math.abs(v.year - fy) > 1) continue; // pl. a 2000-es Meseautó nem az 1934-es
          if (!exact && fy && !v.year) continue;
          const score = (fy && v.year ? 4 : 0) + (exact ? 2 : 0) + Math.log10(v.views + 1) * 0.4 - (/szinezett|colorized/.test(all) ? 1.5 : 0);
          out.set(v.id, { ...v, score });
        }
        if (out.size) break;
      }
      return [...out.values()].sort((a, b) => b.score - a.score);
    }
    const MEMF = new Map();
    const find = f => { const k = fold(f.title) + '|' + fold(f.orig) + '|' + (f.year || ''); if (!MEMF.has(k)) MEMF.set(k, matches(f).then(l => l[0] || null).catch(() => null)); return MEMF.get(k); };
    // szabad keresés (cím vagy szereplő): filmhosszú találatok, egy film több feltöltéséből a legnézettebb
    async function films(q) {
      const words = fold(q).split(' ').filter(w => w.length > 1);
      if (!words.length) return [];
      const groups = new Map();
      for (const v of await search(q)) {
        if (!isFilm(v)) continue;
        const all = ' ' + fold(v.raw) + ' ';
        if (!words.every(w => all.includes(' ' + w) )) continue;
        const k = fold(v.name) + '|' + (v.year || '');
        const g = groups.get(k); if (!g || v.views > g.views) groups.set(k, v);
      }
      return [...groups.values()];
    }
    const fmtDur = s => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} ó ${m} p` : `${m} p`; };
    return { search, matches, find, films, fmtDur, embed: id => `https://ok.ru/videoembed/${id}?autoplay=1` };
  })();

