  const toolbarActions = [
    ['prev', 'Előző rész (P)', 'm14 5-7 7 7 7'],
    ['next', 'Következő rész (N)', 'm10 5 7 7-7 7'],
    ['episodes', 'Részek', 'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1'],
    ['details', 'Adatlap', 'M3 4h18v16H3zM7 9h10M7 14h6'],
    ['random', 'Véletlen rész', 'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 4-2 5-5m3-5c1-1 2-2 4-2h3m-3-3 3 3-3 3'],
    ['auto', 'Automatikus lejátszás', 'M5 8a8 8 0 1 1-1 7M2 5v5h5m3-2 6 4-6 4z'],
    ['sleep', 'Alvó mód', 'M20 15a9 9 0 0 1-11-12 9 9 0 1 0 11 12z'],
    ['theater', 'Mozi mód (T)', 'M2 5h20v14H2zM8 9l-3 3 3 3m8-6 3 3-3 3'],
    ['upload', 'Új rész feltöltése', 'M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5'],
  ];
  function toolbarButton(icon, label, action) {
    const b = document.createElement('button');
    b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); b.innerHTML = icon;
    if (action) b.addEventListener('click', action);
    return b;
  }
  function playerToolbar(actions) {
    const bar = document.createElement('div');
    bar.id = 'nf-player-tools'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Lejátszóvezérlők');
    const style = document.createElement('style');
    style.textContent = `
      #nf-player-tools{display:flex;flex-flow:row wrap;align-items:center;gap:6px;max-width:100%}
      #nf-player-tools>button,#nf-player-tools>a{box-sizing:border-box;position:relative;display:inline-flex;align-items:center;justify-content:center;float:none;margin:0;padding:0;width:42px;height:42px;min-width:0;border:0;border-radius:6px;background:#282828;color:#fff;cursor:pointer}
      #nf-player-tools>button:hover,#nf-player-tools>a:hover{background:#444}
      #nf-player-tools>:focus-visible{outline:2px solid white;outline-offset:2px}
      #nf-player-tools>button:disabled{opacity:.4;cursor:default}
      #nf-player-tools>[aria-pressed=true]{box-shadow:inset 0 0 0 2px white}
      #nf-player-tools svg{width:20px;height:20px;pointer-events:none}
      #nf-player-tools [data-count]::after{content:attr(data-count);position:absolute;right:3px;bottom:2px;font:700 11px/1 system-ui}
      #navcont>[data-nf-delegate]{display:none!important}`;
    document.head.append(style);
    for (const [id,label,path] of toolbarActions) {
      const action = actions[id];
      if (action === undefined) continue;
      const icon = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
      let control;
      if (typeof action === 'string' && action) {
        control = document.createElement('a'); control.href = action; control.title = label;
        control.setAttribute('aria-label', label); control.innerHTML = icon;
      } else {
        control = toolbarButton(icon, label, action); control.disabled = !action;
      }
      control.dataset.action = id; bar.append(control);
    }
    return bar;
  }
  const toolbarMedia = {
    btn: toolbarButton,
    mount(list) { document.getElementById('nf-player-tools')?.prepend(...list); },
  };

  const NF = { openSettings: f => Settings.open(f), gear: () => Settings.gear(), extras: Extras, playback: Playback, handoff: Handoff, media: Media, ext: Ext };

  NfUI.start();
  /* @mobile-layer */
  if (!HAND) AdBlock.guardTop();
  if (HAND) Handoff.page(HAND);
  else if (SITE === 'filmi') runFilmi(gmGet, gmSet, NF);
  else runJobbMintATv(gmGet, gmSet, NF);

