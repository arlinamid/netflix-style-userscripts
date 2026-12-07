  const NfUI = (() => {
    const SEL = 'select.nf-d-select,select.nfx-sel,select.nf-mk-sel,select.nf-sel,.nf-set select';
    const CSS = `
.nfs-native{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;margin:0!important;padding:0!important;border:0!important;opacity:0!important;pointer-events:none!important;clip-path:inset(50%)!important}
.nfs-btn{box-sizing:border-box!important;display:inline-flex!important;align-items:center!important;justify-content:space-between!important;gap:16px!important;flex:0 0 auto;float:none!important;height:42px!important;min-width:0!important;max-width:100%!important;margin:0!important;padding:0 14px 0 16px!important;border:1px solid #4d4d4d!important;border-radius:4px!important;background:#242424!important;color:#fff!important;font:500 15px/1 Inter,system-ui,sans-serif!important;letter-spacing:normal!important;text-transform:none!important;text-align:left!important;white-space:nowrap!important;cursor:pointer!important;box-shadow:none!important;transition:border-color .2s,background-color .2s!important}
.nfs-btn:hover{border-color:#8c8c8c!important;background:#2c2c2c!important}
.nfs-btn[aria-expanded="true"]{border-color:#fff!important}
.nfs-btn:focus-visible{outline:2px solid #fff!important;outline-offset:2px!important}
.nfs-btn:disabled{opacity:.45!important;cursor:default!important}
.nfs-btn[hidden]{display:none!important}
.nfs-btn>span{overflow:hidden;text-overflow:ellipsis}
.nfs-btn>i{flex:none;width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid currentColor;transition:transform .2s}
.nfs-btn[aria-expanded="true"]>i{transform:rotate(180deg)}
.nfs-btn.nfs-lg{height:44px!important;gap:32px!important;padding:0 16px 0 18px!important;font-size:18px!important}
.nfs-menu{position:fixed;z-index:2147483646;box-sizing:border-box;min-width:140px;max-width:min(520px,calc(100vw - 24px));overflow-y:auto;margin:0;padding:10px 0;border:1px solid #4d4d4d;border-radius:4px;background:#242424;color:#fff;box-shadow:0 14px 36px rgba(0,0,0,.65);font:500 15px/1.25 Inter,system-ui,sans-serif;text-align:left;outline:0;scrollbar-width:thin;scrollbar-color:#5c5c5c transparent;animation:nfsIn .14s ease-out}
.nfs-menu.nfs-lg{font-size:18px}
.nfs-menu[data-up]{animation-name:nfsUp}
.nfs-menu *{box-sizing:border-box}
.nfs-menu::-webkit-scrollbar{width:8px}.nfs-menu::-webkit-scrollbar-thumb{background:#5c5c5c;border-radius:4px}.nfs-menu::-webkit-scrollbar-track{background:transparent}
.nfs-opt{display:flex;align-items:baseline;gap:10px;padding:9px 18px 9px 14px;white-space:nowrap;cursor:pointer;color:#fff}
.nfs-opt>b{flex:none;width:14px;font-weight:700}
.nfs-opt>span{overflow:hidden;text-overflow:ellipsis}
.nfs-opt small{font-size:.78em;font-weight:400;color:#bcbcbc}
.nfs-opt.nfs-on{background:#424242}
.nfs-opt[aria-selected="true"]{font-weight:700}
.nfs-opt[aria-disabled="true"]{opacity:.4;cursor:default}
.nfs-grp{padding:12px 18px 4px;font:700 11px Inter,system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:#8c8c8c}
.nfs-grp:first-child{padding-top:2px}
@keyframes nfsIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
@keyframes nfsUp{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
/* gombok: elsődleges fehér, másodlagos áttetsző szürke, kerek ikongombok (a Netflix mintájára) */
.nf-btn{transition:background-color .25s,transform .15s!important}
.nf-btn-play:hover{background:rgba(255,255,255,.75)!important}
.nf-btn-ghost{background:rgba(128,128,128,.4)!important}
.nf-btn-ghost:hover{background:rgba(128,128,128,.6)!important}
.nf-hero-actions .nf-btn{border-radius:9999px!important;padding:0 24px 0 20px!important}
.nf-iconbtn{transition:border-color .2s,background-color .2s!important}
.nf-iconbtn:hover{border-color:#fff!important;background:rgba(42,42,42,.6)!important}
.nf-iconbtn.nf-solid-w:hover{background:rgba(255,255,255,.75)!important;border-color:transparent!important}
.nfx-btn,.nf-mk-btn,.nf-pbtn{border-radius:4px!important;background:rgba(128,128,128,.4)!important;transition:background-color .2s,transform .1s!important}
.nfx-btn:hover,.nf-mk-btn:hover,.nf-pbtn:hover{background:rgba(128,128,128,.6)!important}
.nfx-btn.nfx-pri,.nf-mk-btn.nf-mk-pri,.nf-pbtn.nf-pri{background:#fff!important;color:#000!important}
.nfx-btn.nfx-pri:hover,.nf-mk-btn.nf-mk-pri:hover,.nf-pbtn.nf-pri:hover{background:rgba(255,255,255,.75)!important}
.nfx-btn:active,.nf-mk-btn:active,.nf-pbtn:active,.nf-sbtn:active{transform:scale(.97)}
#nf-player-tools>button,#nf-player-tools>a{border-radius:4px;background:rgba(128,128,128,.32);transition:background-color .2s}
#nf-player-tools>button:hover,#nf-player-tools>a:hover{background:rgba(128,128,128,.55)}
#nf-player-tools>button.nfm-globe{border-radius:4px 0 0 4px}#nf-player-tools>button.nfm-chev{border-radius:0 4px 4px 0}
.nf-sbtn{border-radius:4px!important;transition:background-color .2s,transform .1s}
.nf-sbtn:not(.nf-pri):not(.nf-danger){background:rgba(128,128,128,.4)!important}.nf-sbtn:not(.nf-pri):not(.nf-danger):hover{background:rgba(128,128,128,.6)!important}
.nf-sbtn.nf-pri:hover{background:rgba(255,255,255,.75)!important}
.nf-more-btn{border-radius:4px!important;border-color:rgba(255,255,255,.5)!important}.nf-more-btn:hover{border-color:#fff!important}
#nf-toast button{border-radius:4px!important;background:rgba(128,128,128,.4)!important}#nf-toast button:hover{background:rgba(128,128,128,.6)!important}
#nf-toast button.nf-pri{background:#fff!important;color:#000!important}#nf-toast button.nf-pri:hover{background:rgba(255,255,255,.75)!important}
/* a böngészés szűrőgombja és menüje: fekete doboz, fehér keret, háromszög (mint a Netflix műfajválasztója) */
.nf-dd>button{border-radius:2px!important;background:#000!important;border:1px solid rgba(255,255,255,.9)!important}
.nf-dd>button:hover{background:rgba(255,255,255,.1)!important}
.nf-dd-menu{background:rgba(0,0,0,.92)!important;border:1px solid rgba(255,255,255,.15)!important;border-radius:2px!important}
.nf-dd-menu a:hover{background:transparent!important;text-decoration:underline!important}
/* a forrásválasztó menü (földgömb melletti nyíl) ugyanilyen */
.nfm-menu{padding:10px 0!important;border:1px solid #4d4d4d;border-radius:4px!important;background:#242424!important}
.nfm-mi{border-radius:0!important;padding:9px 18px 9px 14px!important;color:#fff!important}
.nfm-mi:hover,.nfm-mi:focus-visible{background:#424242!important}
.nfm-menu h4{margin:10px 18px 4px!important;font-family:Inter,system-ui,sans-serif!important}.nfm-mi small{font-family:Inter,system-ui,sans-serif!important}.nfm-sep{margin:8px 0!important;background:#4d4d4d!important}
/* csúszkák: piros kitöltés, fehér gomb, ami fölé víve megnő */
.nf-b-imdb input[type=range]{height:4px!important;background:linear-gradient(90deg,#e50914 var(--v,0%),rgba(255,255,255,.25) var(--v,0%))!important;cursor:pointer}
.nf-b-imdb input[type=range]::-webkit-slider-thumb{width:14px!important;height:14px!important;background:#e50914!important;box-shadow:none!important;transition:transform .15s}
.nf-b-imdb input[type=range]:hover::-webkit-slider-thumb,.nf-b-imdb input[type=range]:focus-visible::-webkit-slider-thumb{transform:scale(1.35)}
.nf-b-imdb input[type=range]::-moz-range-thumb{width:14px!important;height:14px!important;background:#e50914!important;transition:transform .15s}
.nf-b-imdb input[type=range]:hover::-moz-range-thumb{transform:scale(1.35)}
.nf-b-imdb input[type=range]:focus-visible{outline:2px solid #fff;outline-offset:6px}
.nf-b-imdb output{color:#fff!important}
`;
    const P = HTMLSelectElement.prototype, dV = Object.getOwnPropertyDescriptor(P, 'value'), dI = Object.getOwnPropertyDescriptor(P, 'selectedIndex');
    let open = null, uid = 0;
    // a választható elem szövege: a „ · ” utáni rész (pl. „· máshol”, „· eredeti nyelven”) halványabban, mint a Netflixen az „(8 rész)”
    const label = (o, into) => { const t = o.label || o.text || '', i = t.indexOf(' · ');
      into.replaceChildren(i > 0 ? t.slice(0, i) : t); if (i > 0) { const s = document.createElement('small'); s.textContent = t.slice(i + 3); into.append(' ', s); } };
    function close(focus) {
      if (!open) return; const { menu, btn, off } = open; open = null; off(); menu.remove(); btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus();
    }
    function choose(sel, i) {
      if (i < 0 || sel.options[i].disabled) return;
      const ch = sel.selectedIndex !== i; dI.set.call(sel, i); sel.__nfs.sync();
      if (ch) { sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    function openMenu(sel) {
      const btn = sel.__nfs.btn; close();
      const menu = document.createElement('div'), id = 'nfs-' + (++uid);
      menu.className = 'nfs-menu' + (btn.classList.contains('nfs-lg') ? ' nfs-lg' : ''); menu.id = id; menu.setAttribute('role', 'listbox'); menu.tabIndex = -1;
      menu.setAttribute('aria-label', sel.getAttribute('aria-label') || sel.title || '');
      const rows = [];
      [...sel.children].forEach(n => {
        const add = o => { const r = document.createElement('div'), i = o.index; r.className = 'nfs-opt'; r.id = id + '-' + i; r.setAttribute('role', 'option');
          r.setAttribute('aria-selected', String(i === sel.selectedIndex)); if (o.disabled) r.setAttribute('aria-disabled', 'true'); if (o.hidden) return;
          const b = document.createElement('b'), s = document.createElement('span'); b.textContent = i === sel.selectedIndex ? '✓' : ''; label(o, s); r.append(b, s); r.__i = i; rows.push(r); menu.append(r); };
        if (n.tagName === 'OPTGROUP') { const g = document.createElement('div'); g.className = 'nfs-grp'; g.textContent = n.label; g.setAttribute('role', 'presentation'); menu.append(g); [...n.children].forEach(add); }
        else if (n.tagName === 'OPTION') add(n);
      });
      (document.fullscreenElement || document.body).append(menu);
      let act = -1;
      const go = k => { if (!rows.length) return; k = Math.max(0, Math.min(rows.length - 1, k)); if (rows[act]) rows[act].classList.remove('nfs-on');
        act = k; rows[k].classList.add('nfs-on'); menu.setAttribute('aria-activedescendant', rows[k].id); rows[k].scrollIntoView({ block: 'nearest' }); };
      // hely: a gomb alá, ha nem fér, fölé; a lista legalább a gomb széles
      const r = btn.getBoundingClientRect(), below = innerHeight - r.bottom - 12, above = r.top - 12;
      menu.style.minWidth = Math.ceil(r.width) + 'px';
      const h = menu.scrollHeight + 2, up = h > below && above > below;
      menu.style.maxHeight = Math.max(120, Math.min(440, up ? above - 6 : below - 6)) + 'px';
      if (up) { menu.dataset.up = ''; menu.style.bottom = (innerHeight - r.top + 6) + 'px'; } else menu.style.top = (r.bottom + 6) + 'px';
      const left = Math.min(r.left, innerWidth - menu.offsetWidth - 12); menu.style.left = Math.max(12, left) + 'px';
      go(Math.max(0, rows.findIndex(x => x.__i === sel.selectedIndex)));
      let typed = '', tt = 0;
      menu.addEventListener('pointermove', e => { const t = e.target.closest('.nfs-opt'); if (t && rows.indexOf(t) !== act) go(rows.indexOf(t)); });
      menu.addEventListener('click', e => { const t = e.target.closest('.nfs-opt'); if (!t || t.getAttribute('aria-disabled')) return; close(true); choose(sel, t.__i); });
      menu.addEventListener('keydown', e => {
        const k = e.key, page = Math.max(1, Math.floor(menu.clientHeight / 40));
        if (k === 'ArrowDown') go(act + 1); else if (k === 'ArrowUp') go(act - 1); else if (k === 'Home') go(0); else if (k === 'End') go(rows.length - 1);
        else if (k === 'PageDown') go(act + page); else if (k === 'PageUp') go(act - page);
        else if (k === 'Enter' || k === ' ') { const i = rows[act] && rows[act].__i; close(true); if (i != null) choose(sel, i); }
        else if (k === 'Escape') close(true); else if (k === 'Tab') { close(true); return; }
        else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { clearTimeout(tt); typed += k.toLowerCase(); tt = setTimeout(() => { typed = ''; }, 700);
          const n = rows.length, from = typed.length === 1 ? act + 1 : act; for (let j = 0; j < n; j++) { const x = rows[(from + j) % n]; if (x.textContent.replace('✓', '').trim().toLowerCase().startsWith(typed)) { go((from + j) % n); break; } } }
        else return;
        e.preventDefault(); e.stopPropagation();
      });
      const outside = e => { if (!menu.contains(e.target) && !btn.contains(e.target)) close(); };
      const away = e => { if (!menu.contains(e.target)) close(); };
      const shut = () => close();
      document.addEventListener('pointerdown', outside, true); addEventListener('scroll', away, true); addEventListener('resize', shut); addEventListener('blur', shut);
      open = { sel, menu, btn, off: () => { document.removeEventListener('pointerdown', outside, true); removeEventListener('scroll', away, true); removeEventListener('resize', shut); removeEventListener('blur', shut); } };
      btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-controls', id); menu.focus({ preventScroll: true });
    }
    function enhance(sel) {
      if (sel.__nfs) { if (sel.nextElementSibling !== sel.__nfs.btn) sel.after(sel.__nfs.btn); return; }
      if (sel.multiple || sel.size > 1) return;
      const btn = document.createElement('button'), lbl = document.createElement('span'), car = document.createElement('i');
      btn.type = 'button'; btn.className = 'nfs-btn' + (sel.classList.contains('nf-d-select') ? ' nfs-lg' : ''); btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
      btn.append(lbl, car);
      const sync = () => {
        const o = sel.options[sel.selectedIndex]; if (o) label(o, lbl); else lbl.textContent = '';
        const a = sel.getAttribute('aria-label'); if (a) btn.setAttribute('aria-label', a + (o ? ': ' + o.text : '')); else btn.removeAttribute('aria-label');
        if (sel.title) btn.title = sel.title; btn.hidden = sel.hidden || sel.style.display === 'none'; btn.disabled = sel.disabled;
      };
      sel.__nfs = { btn, sync };
      Object.defineProperty(sel, 'value', { configurable: true, get() { return dV.get.call(this); }, set(v) { dV.set.call(this, v); sync(); } });
      Object.defineProperty(sel, 'selectedIndex', { configurable: true, get() { return dI.get.call(this); }, set(v) { dI.set.call(this, v); sync(); } });
      sel.classList.add('nfs-native'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
      sel.addEventListener('change', sync);
      new MutationObserver(() => { sync(); if (open && open.sel === sel) openMenu(sel); })
        .observe(sel, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'style', 'disabled', 'title', 'aria-label', 'label', 'selected'] });
      btn.addEventListener('click', () => { if (open && open.sel === sel) close(); else openMenu(sel); });
      btn.addEventListener('keydown', e => {
        if (open && open.sel === sel && e.key === 'Escape') { close(true); e.preventDefault(); e.stopPropagation(); return; }
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key) || (e.altKey && e.key === 'ArrowDown')) { e.preventDefault(); e.stopPropagation(); openMenu(sel); }
      });
      sel.after(btn); sync();
    }
    const scan = root => { if (root.nodeType !== 1) return; if (root.matches(SEL)) enhance(root); else if (root.firstElementChild) root.querySelectorAll(SEL).forEach(enhance); };
    let started = false;
    function start() {
      if (started) return; started = true;
      const st = document.createElement('style'); st.id = 'nf-ui-css'; st.textContent = CSS;
      // a stíluslap mindig a többi után jön, hogy a később betöltött modulstílusok se írják felül: a <html> utolsó gyereke,
      // így a <head>-be tett stílusok után áll; ha a <html> végére kerül egy újabb, újra a végére tesszük
      const last = () => { if (document.documentElement.lastElementChild !== st) document.documentElement.append(st); };
      const boot = () => {
        last(); scan(document.documentElement);
        new MutationObserver(ms => { for (const m of ms) { if (m.target === document.head || m.target === document.documentElement) { if ([...m.addedNodes].some(n => n !== st && (n.tagName === 'STYLE' || n.tagName === 'LINK'))) last(); if (m.target === document.head) continue; }
          m.addedNodes.forEach(scan);
          m.removedNodes.forEach(n => { if (n.nodeType !== 1) return; (n.tagName === 'SELECT' ? [n] : n.firstElementChild ? [...n.querySelectorAll('select')] : []).forEach(s => {
            if (s.__nfs && !s.isConnected) { if (open && open.sel === s) close(); s.__nfs.btn.remove(); } }); }); } })
          .observe(document.documentElement, { childList: true, subtree: true });
      };
      if (document.documentElement) boot(); else { const mo = new MutationObserver(() => { if (document.documentElement) { mo.disconnect(); boot(); } }); mo.observe(document, { childList: true }); }
    }
    return { start, enhance, close };
  })();

