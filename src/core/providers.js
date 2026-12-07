  /* ================= Média: kép a képben részváltással, eredeti nyelv (111movies), felirat (SubtitleCat) =================
     A lejátszó egy másik oldal ablakában fut; a pozíciót és a feliratot a benne futó ügynök kezeli, ez a modul vezérli.
     Kép a képben: Document Picture-in-Picture ablak (Chrome, Edge), benne a lejátszó. Az ablak ehhez a laphoz tartozik,
     ezért a következő résznél a benne lévő lejátszót cseréljük, és az ablak nyitva marad. Ahol ez nincs, külön kis ablak. */
  /* ---- online források (mint a Cinewhale-en): a TMDB-azonosítóval, a 111movies az IMDb-azonosítóval is ----
     { azonosító, név, cím (sorozat?, azonosító, évad, rész, kezdőidő), IMDb-vel is megy, kezdőidőt kap } */
  const pth = (tv, id, s, e) => tv ? `tv/${id}/${s}/${e}` : `movie/${id}`;
  const PROVS = [
    ['111', '111movies', (tv, id, s, e, t0) => `https://111movies.net/${pth(tv, id, s, e)}` + (t0 > 5 ? `?startAt=${Math.floor(t0)}` : ''), 1, 1],
    ['vidlink', 'VidLink', (tv, id, s, e) => `https://vidlink.pro/${pth(tv, id, s, e)}`],
    ['vidsrc', 'Vidsrc', (tv, id, s, e) => `https://vidsrc.sh/embed/${pth(tv, id, s, e)}`],
    ['vidfast', 'Vidfast', (tv, id, s, e) => `https://vidfast.pro/${pth(tv, id, s, e)}`],
    ['videasy', 'Videasy', (tv, id, s, e) => `https://player.videasy.net/${pth(tv, id, s, e)}`],
    ['vidrock', 'Vidrock', (tv, id, s, e) => `https://vidrock.net/${pth(tv, id, s, e)}`],
    ['vidzee', 'Vidzee', (tv, id, s, e) => `https://player.vidzee.wtf/embed/${pth(tv, id, s, e)}`],
    ['vidnest', 'Vidnest', (tv, id, s, e) => `https://vidnest.fun/${pth(tv, id, s, e)}`],
    ['vidfyi', 'Vidfyi', (tv, id, s, e) => `https://vidsrc.fyi/embed/${pth(tv, id, s, e)}`],
    ['vidwtf', 'Vidwtf', (tv, id, s, e) => `https://vidsrc.wtf/api/1/${tv ? 'tv' : 'movie'}/?id=${id}` + (tv ? `&s=${s}&e=${e}` : '')],
    ['multi', 'MultiEmbed', (tv, id, s, e) => `https://multiembed.mov/?video_id=${id}&tmdb=1` + (tv ? `&s=${s}&e=${e}` : '')],
    ['megaplay', 'MegaPlay', (tv, id, s, e) => `https://megaplay.lol/${pth(tv, id, s, e)}`],
  ].map(([id, name, url, imdb, start]) => ({ id, name, url, imdb: !!imdb, start: !!start }));
  // IMDb → TMDB-azonosító (a legtöbb online forrás ezzel megy): TMDB-kulccsal a TMDB-ből, kulcs nélkül a Wikidatából; a talált azonosító megmarad
  const tmdbIdCached = imdb => ((gmGet && gmGet('nf-tmdbid', {})) || {})[imdb] || 0;
  const TID = new Map();
  function tmdbIdOf(imdb) {
    if (!/^tt\d+$/.test(imdb || '')) return Promise.resolve(0);
    const hit = tmdbIdCached(imdb); if (hit) return Promise.resolve(hit);
    if (TID.has(imdb)) return TID.get(imdb);
    const pr = (async () => {
      let id = 0;
      if (Extras.hasKey()) { const m = await Extras.tmdbMeta(imdb); if (m && m.id) id = m.id; }
      if (!id) {
        const j = u => fetch(u, { credentials: 'omit' }).then(r => r.ok ? r.json() : null).catch(() => null);
        // a találatok közül az első, aminek tényleg ez az IMDb-azonosítója és van TMDB-azonosítója (egy IMDb-azonosító több elemen is lehet)
        const q = await j(`https://www.wikidata.org/w/api.php?action=query&list=search&srsearch=haswbstatement:P345=${imdb}&srlimit=3&format=json&origin=*`);
        const qids = ((q && q.query && q.query.search) || []).map(x => x.title);
        if (qids.length) { const w = await j(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${qids.join('|')}&props=claims&format=json&origin=*`);
          for (const qid of qids) {
            const cl = (w && w.entities && w.entities[qid] && w.entities[qid].claims) || {}, v = pid => +((((cl[pid] || [])[0] || {}).mainsnak || {}).datavalue || {}).value || 0;
            if ((cl.P345 || []).some(c => (((c || {}).mainsnak || {}).datavalue || {}).value === imdb) && (id = v('P4983') || v('P4947'))) break;
          } }
      }
      if (id && gmSet) { const c = (gmGet && gmGet('nf-tmdbid', {})) || {}; c[imdb] = id; const ks = Object.keys(c); if (ks.length > 800) ks.slice(0, ks.length - 800).forEach(k => delete c[k]); gmSet('nf-tmdbid', c); }
      return id;
    })().catch(() => 0);
    TID.set(imdb, pr); pr.then(id => { if (!id) TID.delete(imdb); }); return pr;
  }

  /* ---- Netflix-stílusú felület: legördülő menük, gombok, csúszkák ----
     A szkript saját <select> elemei mellé egy Netflix-féle gomb és lista kerül; a natív select rejtve marad, az az igazi érték
     (a meglévő onchange-kezelők, a később hozzáadott vagy átnevezett opciók és a programból állított érték is működik).
     A gombok és csúszkák egységes kinézete egy közös stíluslapból jön, ami mindig a többi után töltődik be. */
