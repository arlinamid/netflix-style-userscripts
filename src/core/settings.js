  /* ================= Beállítások panel (közös a két oldalon) =================
     Felugró kérdések helyett egy helyen: TMDB-kulcs, előzetesek, hang, lejátszás, előzmények.
     A fejléc fogaskerék ikonja és a Tampermonkey menü „Beállítások” pontja nyitja meg. */
  const Settings = (() => {
    const ICO = {
      gear: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
      close: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    };
    const CSS = `
.nf-gear{width:40px;height:40px;border-radius:50%;border:0;background:transparent;display:inline-flex;align-items:center;justify-content:center;color:#fff;opacity:.85;cursor:pointer;flex:0 0 auto;position:relative;padding:0}
.nf-gear:hover{opacity:1;background:rgba(255,255,255,.1)}.nf-gear svg{width:21px;height:21px}
.nf-gear.nf-dot::after{content:"";position:absolute;top:8px;right:8px;width:8px;height:8px;border-radius:50%;background:#e50914;box-shadow:0 0 0 2px #141414}
#nf-settings,#nf-settings *{box-sizing:border-box;float:none!important}
#nf-settings h2,#nf-settings h3{clear:both;width:auto!important}
.nf-set section,.nf-set-row,.nf-set-foot{width:100%!important;clear:both}
#nf-settings{position:fixed;inset:0;z-index:2100;background:rgba(0,0,0,.72);display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:48px 16px;font-family:Inter,ui-sans-serif,system-ui,sans-serif}
#nf-settings[hidden]{display:none}
.nf-set{position:relative;width:min(620px,100%);background:#181818;color:#e5e5e5;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,.7);padding:30px 32px 26px;animation:nfSetPop .22s cubic-bezier(.2,.8,.2,1)}
@keyframes nfSetPop{from{transform:scale(.95);opacity:0}to{transform:none;opacity:1}}
.nf-set h2{font:800 28px/1.1 Inter!important;color:#fff!important;margin:0 0 4px!important;letter-spacing:-.02em;background:none!important;border:0!important;padding:0!important}
.nf-set .nf-set-sub{font:500 14px Inter;color:#8c8c8c;margin:0 0 18px}
.nf-set-x{position:absolute;top:16px;right:16px;width:38px;height:38px;border-radius:50%;border:0;background:#2a2a2a;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}
.nf-set-x svg{width:20px;height:20px}.nf-set-x:hover{background:#3a3a3a}
.nf-set section{border-top:1px solid #2f2f2f;padding:18px 0 6px}
.nf-set h3{font:700 13px Inter!important;letter-spacing:.12em;text-transform:uppercase;color:#a3a3a3!important;margin:0 0 12px!important;background:none!important;border:0!important;padding:0!important}
.nf-set-row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:10px 0}
.nf-set-row>div:first-child{min-width:0}
.nf-set-l{font:600 15px Inter;color:#fff}
.nf-set-d{font:400 13px/1.45 Inter;color:#9a9a9a;margin-top:3px}
.nf-set-d a{color:#d0d0d0!important;text-decoration:underline!important}
.nf-sw{position:relative;flex:0 0 auto;width:46px;height:26px;border-radius:13px;border:0;background:#4d4d4d;cursor:pointer;transition:background .2s;padding:0}
.nf-sw::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s}
.nf-sw[aria-checked="true"]{background:#e50914}.nf-sw[aria-checked="true"]::after{transform:translateX(20px)}
.nf-set select{appearance:none;-webkit-appearance:none;flex:0 0 auto;background:#2a2a2a url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M7 10l5 5 5-5z'/%3E%3C/svg%3E") no-repeat right 8px center/20px;
  border:1px solid #4d4d4d!important;border-radius:6px!important;color:#fff!important;font:600 14px Inter!important;padding:8px 34px 8px 12px!important;cursor:pointer;height:auto!important;width:auto!important}
.nf-key{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
.nf-key input{flex:1 1 240px;min-width:0;height:42px!important;background:#2a2a2a!important;border:1px solid #4d4d4d!important;border-radius:6px!important;color:#fff!important;font:500 14px ui-monospace,Consolas,monospace!important;padding:0 12px!important;margin:0!important}
.nf-key input:focus{border-color:#fff!important;outline:none}
.nf-sbtn{height:42px;padding:0 16px;border-radius:6px;border:0;font:700 14px Inter;cursor:pointer;background:#2f2f2f;color:#fff;white-space:nowrap}
.nf-sbtn:hover{background:#3d3d3d}.nf-sbtn.nf-pri{background:#fff;color:#000}.nf-sbtn.nf-pri:hover{background:#ddd}
.nf-sbtn.nf-danger{background:transparent;border:1px solid #e50914;color:#ff6b6b}.nf-sbtn.nf-danger:hover{background:#e50914;color:#fff}
.nf-sbtn[disabled]{opacity:.5;cursor:default}
.nf-st{font:600 13px Inter;margin-top:8px;min-height:18px;color:#9a9a9a}
.nf-st.ok{color:#46d369}.nf-st.err{color:#ff6b6b}
.nf-set-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-top:1px solid #2f2f2f;padding-top:18px;margin-top:10px}
.nf-reload{font:600 13px Inter;color:#f5c518}
.nf-reload[hidden]{display:none}
@media (max-width:560px){.nf-set{padding:24px 18px 20px}}
.nf-ab-intro{font:400 13px/1.45 Inter;color:#9a9a9a;margin:-4px 0 6px}
.nf-ab details{border-top:1px solid #262626}
.nf-ab details:first-of-type{border-top:0}
.nf-ab summary{list-style:none;display:flex;align-items:center;gap:8px;padding:12px 0;cursor:pointer;font:700 16px Inter;color:#fff;-webkit-tap-highlight-color:transparent}
.nf-ab summary::-webkit-details-marker{display:none}
.nf-ab summary small{font:600 13px Inter;color:#8c8c8c}
.nf-ab summary svg{width:16px;height:16px;color:#8c8c8c;transition:transform .2s}
.nf-ab details[open] summary svg{transform:rotate(180deg)}
.nf-ab-note{font:400 12.5px/1.4 Inter;color:#8c8c8c;margin:-6px 0 4px}
.nf-ab label{display:flex;align-items:flex-start;gap:12px;padding:9px 0;cursor:pointer}
.nf-ab input[type=checkbox]{flex:0 0 auto;width:20px!important;height:20px!important;margin:1px 0 0!important;accent-color:#e50914;cursor:pointer}
`;
    let box = null, needReload = false;
    const h = (tag, props = {}, kids = []) => {
      const e = document.createElement(tag);
      Object.entries(props).forEach(([k, v]) => { if (v == null || v === false) return; if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); });
      [].concat(kids).forEach(c => c != null && e.append(c)); return e;
    };
    const get = (k, d) => (gmGet ? gmGet(k, d) : d);
    const set = (k, v) => { if (gmSet) gmSet(k, v); };
    const keyReq = key => new Promise((res, rej) => {
      if (typeof GM_xmlhttpRequest !== 'function') return rej(new Error('a Tampermonkey nem enged hálózati kérést'));
      const v4 = key.length > 40;
      GM_xmlhttpRequest({ method: 'GET', timeout: 10000, url: 'https://api.themoviedb.org/3/configuration' + (v4 ? '' : '?api_key=' + encodeURIComponent(key)),
        headers: v4 ? { Authorization: 'Bearer ' + key, accept: 'application/json' } : { accept: 'application/json' },
        onload: r => r.status >= 200 && r.status < 300 ? res() : rej(new Error(r.status === 401 ? 'érvénytelen kulcs' : 'HTTP ' + r.status)),
        onerror: () => rej(new Error('hálózati hiba')), ontimeout: () => rej(new Error('időtúllépés')) });
    });
    const sw = (label, desc, on, onChange) => {
      const b = h('button', { type: 'button', class: 'nf-sw', role: 'switch', 'aria-checked': String(!!on), 'aria-label': label });
      b.addEventListener('click', () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); onChange(v); });
      return h('div', { class: 'nf-set-row' }, [h('div', {}, [h('div', { class: 'nf-set-l', text: label }), desc ? h('div', { class: 'nf-set-d', html: desc }) : null]), b]);
    };
    const sel = (label, desc, value, options, onChange) => {
      const s = h('select', { 'aria-label': label }, options.map(([v, t]) => h('option', { value: v, text: t, selected: v === value ? '' : null })));
      s.addEventListener('change', () => onChange(s.value));
      return h('div', { class: 'nf-set-row' }, [h('div', {}, [h('div', { class: 'nf-set-l', text: label }), desc ? h('div', { class: 'nf-set-d', html: desc }) : null]), s]);
    };
    // Reklámszűrő: csoportonként lenyitható lista, a csoport címében a bekapcsolt szűrők száma (pl. 3/3)
    const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
    function adblockSection() {
      const sec = h('section', { class: 'nf-ab' }, [h('h3', { text: 'Reklámszűrő' }),
        h('div', { class: 'nf-ab-intro', text: 'Mindkét oldalon és a beágyazott lejátszókban is érvényes. A változás az oldal frissítése után lép életbe.' })]);
      AdBlock.GROUPS.forEach(g => {
        const items = AdBlock.ITEMS.filter(it => it.group === g.id); if (!items.length) return;
        const count = h('small');
        const upd = () => { count.textContent = `${items.filter(it => AdBlock.on(it.id)).length}/${items.length}`; };
        const det = h('details', { open: '' }, [h('summary', {}, [h('span', { text: g.title }), count, h('span', { html: CHEV })]), g.note ? h('div', { class: 'nf-ab-note', text: g.note }) : null]);
        items.forEach(it => {
          const cb = h('input', { type: 'checkbox', checked: AdBlock.on(it.id) ? '' : null, 'aria-describedby': 'nf-ab-d-' + it.id });
          cb.addEventListener('change', () => { AdBlock.set(it.id, cb.checked); upd(); markReload(); });
          det.append(h('label', {}, [cb, h('div', {}, [h('div', { class: 'nf-set-l', text: it.label }), h('div', { class: 'nf-set-d', id: 'nf-ab-d-' + it.id, text: it.desc })])]));
        });
        upd(); sec.append(det);
      });
      return sec;
    }
    const markReload = () => { needReload = true; const r = box && box.querySelector('.nf-reload'); if (r) r.hidden = false; };
    function build(focus) {
      const site = SITE === 'filmi' ? 'filmi.hu' : 'JobbMintATv';
      const panel = h('div', { class: 'nf-set', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'nf-set-t' });
      panel.append(h('button', { type: 'button', class: 'nf-set-x', 'aria-label': 'Bezárás', html: ICO.close, onclick: close }),
        h('h2', { id: 'nf-set-t', text: 'Beállítások' }),
        h('p', { class: 'nf-set-sub', text: `Netflix-stílus · ${site} · a beállítások csak ebben a böngészőben tárolódnak` }));
      // TMDB
      const key = String(get('tmdbKey', '') || '');
      const inp = h('input', { type: 'password', autocomplete: 'off', spellcheck: 'false', placeholder: 'API Key (32 karakter) vagy Read Access Token', 'aria-label': 'TMDB API-kulcs', value: key });
      const st = h('div', { class: 'nf-st', role: 'status', text: key ? 'Kulcs megadva.' : 'Nincs kulcs megadva – kulcs nélkül a képek állók maradnak.' });
      const showB = h('button', { type: 'button', class: 'nf-sbtn', text: 'Mutat', onclick: () => { inp.type = inp.type === 'password' ? 'text' : 'password'; showB.textContent = inp.type === 'password' ? 'Mutat' : 'Elrejt'; } });
      const saveB = h('button', { type: 'button', class: 'nf-sbtn nf-pri', text: 'Mentés és ellenőrzés' });
      saveB.addEventListener('click', async () => {
        const k = inp.value.trim();
        set('tmdbKey', k); set('nf-tr', {}); set('tmdbAsked', true); markReload();
        if (!k) { st.className = 'nf-st'; st.textContent = 'A kulcs törölve, az előzetesek kikapcsolva.'; return; }
        st.className = 'nf-st'; st.textContent = 'Ellenőrzés…'; saveB.disabled = true;
        try { await keyReq(k); st.className = 'nf-st ok'; st.textContent = 'A kulcs működik. Frissítsd az oldalt, és indulnak az előzetesek.'; }
        catch (e) { st.className = 'nf-st err'; st.textContent = 'Nem sikerült ellenőrizni (' + e.message + '). Nézd meg, pontosan másoltad-e.'; }
        saveB.disabled = false;
        document.querySelectorAll('.nf-gear').forEach(g => g.classList.toggle('nf-dot', !k));
      });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') saveB.click(); });
      const tmdb = h('section', {}, [h('h3', { text: 'Előzetesek és háttérképek' }),
        h('div', { class: 'nf-set-row', style: 'display:block' }, [h('div', { class: 'nf-set-l', text: 'TMDB API-kulcs' }),
          h('div', { class: 'nf-set-d', html: 'Ingyenes: regisztrálj a <a href="https://www.themoviedb.org/signup" target="_blank" rel="noopener">themoviedb.org</a> oldalon, majd a <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noopener">Beállítások → API</a> oldalon igényelj kulcsot (Developer, személyes használat). Mindkét oldalon működik.' }),
          h('div', { class: 'nf-key' }, [inp, showB, saveB]), st]),
        sw('Előzetesek', 'Kulccsal a kiemelt sávban, a mini-kártyán és a részletek ablakban elindul a hivatalos előzetes.', get('nf-trailers', true) !== false, v => { set('nf-trailers', v); markReload(); }),
        sw('Előzetesek hanggal', 'Kikapcsolva némítva indulnak (a hangszóró gombbal bármikor hangosíthatod).', get('nf-muted', true) === false, v => { set('nf-muted', !v); markReload(); })]);
      panel.append(tmdb);
      // Lejátszás (filmi.hu)
      panel.append(h('section', {}, [h('h3', { text: 'Lejátszás' }),
        sel('Bevezető átugrása', 'A <a href="https://theintrodb.org" target="_blank" rel="noopener">TheIntroDB</a> közösségi időpontjai alapján. A magyar változat néha eltér az eredetitől, ezért a gomb a biztosabb.', (() => { const m = get('nf-skipintro', 'button'); return /^(button|auto|off)$/.test(m) ? m : 'button'; })(),
          [['button', 'Gomb a lejátszón'], ['auto', 'Automatikus'], ['off', 'Kikapcsolva']], v => set('nf-skipintro', v)),
        sw('Következő rész automatikusan', 'A stáblistánál 10 másodperc visszaszámlálás után indul a következő rész, és a lejátszó magától elindul. Telefonon némítva indul, ha a böngésző hanggal nem engedi: a hangot a lejátszó bal felső gombjával kapcsolhatod be.', get('nf-autonext', true) !== false, v => set('nf-autonext', v))]));
      panel.append(Streaming.section(h, sw));
      panel.append(adblockSection());
      // Előzmények
      const delB = h('button', { type: 'button', class: 'nf-sbtn nf-danger', text: 'Előzmények törlése' });
      let armed = false;
      delB.addEventListener('click', () => {
        if (!armed) { armed = true; delB.textContent = 'Biztosan törlöd? Kattints újra'; setTimeout(() => { armed = false; delB.textContent = 'Előzmények törlése'; }, 4000); return; }
        set('nf-watch', {}); set('nf-prog', {}); set('nf-extprog', {}); armed = false; delB.textContent = 'Törölve'; delB.disabled = true; markReload();
      });
      const cnt = Object.keys(get('nf-watch', {}) || {}).length + Object.keys(Ext.historyEntries()).length;
      panel.append(h('section', {}, [h('h3', { text: 'Előzmények' }),
        h('div', { class: 'nf-set-row' }, [h('div', {}, [h('div', { class: 'nf-set-l', text: `${cnt} cím a „Folytasd” és a „Saját előzményeim” sorban` }),
          h('div', { class: 'nf-set-d', text: `Csak a(z) ${site} előzményeit törli, a pozíciókkal együtt. Egy-egy címet a kártya × gombjával is eltávolíthatsz.` })]), delB])]));
      panel.append(h('div', { class: 'nf-set-foot' }, [h('span', { class: 'nf-reload', hidden: needReload ? null : '', text: 'Néhány változás az oldal frissítése után lép életbe.' }),
        h('div', { style: 'display:flex;gap:8px;margin-left:auto' }, [h('button', { type: 'button', class: 'nf-sbtn', text: 'Oldal frissítése', onclick: () => location.reload() }), h('button', { type: 'button', class: 'nf-sbtn nf-pri', text: 'Kész', onclick: close })])]));
      box.replaceChildren(panel);
      setTimeout(() => (focus === 'tmdb' ? inp : panel.querySelector('.nf-set-x')).focus(), 30);
    }
    function open(focus) {
      if (!box) {
        const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
        box = h('div', { id: 'nf-settings', hidden: '' });
        box.addEventListener('click', e => { if (e.target === box) close(); });
        box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
        document.body.append(box);
      }
      build(focus); box.hidden = false; document.documentElement.style.overflow = 'hidden';
    }
    function close() { if (!box || box.hidden) return; box.hidden = true; document.documentElement.style.overflow = ''; }
    // fogaskerék a fejlécbe; piros pötty, ha még nincs TMDB-kulcs
    function gear() {
      const g = h('button', { type: 'button', class: 'nf-gear' + (get('tmdbKey', '') ? '' : ' nf-dot'), 'aria-label': 'Beállítások', title: 'Beállítások', html: ICO.gear, onclick: () => open() });
      if (!document.getElementById('nf-gear-css')) { const st = document.createElement('style'); st.id = 'nf-gear-css'; st.textContent = CSS.split('#nf-settings,')[0]; (document.head || document.documentElement).append(st); }
      return g;
    }
    if (typeof GM_registerMenuCommand === 'function') GM_registerMenuCommand('Beállítások', () => open());
    return { open, gear };
  })();

