// ==UserScript==
// @name         JobbMintATv – Netflix-stílus
// @namespace    https://github.com/arlinamid
// @version      2.8.0
// @description  KIVEZETVE – beolvadt az egyesített „Netflix-stílus – filmi.hu és JobbMintATv” szkriptbe. Ez a verzió csak átadja az előzményeidet az új szkriptnek, és megmutatja, honnan telepítsd.
// @author       Rózsavölgyi János
// @homepageURL  https://github.com/arlinamid/netflix-style-userscripts
// @supportURL   https://github.com/arlinamid/netflix-style-userscripts/issues
// @updateURL    https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/jobbmintatv/jobbmintatv-netflix.user.js
// @downloadURL  https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/jobbmintatv/jobbmintatv-netflix.user.js
// @license      PolyForm-Noncommercial-1.0.0
// @match        https://jobbmintatv.pro/*
// @match        https://www.jobbmintatv.pro/*
// @run-at       document-start
// @grant        GM_getValue
// ==/UserScript==

// Ez a szkript beolvadt az egyesített változatba: https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/netflix-style.user.js
// Az utolsó verzió az előzményeket és a beállításokat az oldal saját tárolójába (localStorage, „nf-migrate-v1”) menti,
// ahonnan az egyesített szkript első indításkor egyszer átveszi őket. A TMDB-kulcsot biztonsági okból nem adja át.
(function () {
  'use strict';
  if (window.top !== window) return;
  const data = {};
  ['nf-watch', 'nf-prog', 'nf-skipad', 'nf-skipintro', 'nf-autonext'].forEach(k => {
    try { const v = GM_getValue(k, undefined); if (v !== undefined) data[k] = v; } catch (e) {}
  });
  try { if (Object.keys(data).length && !localStorage.getItem('nf-migrate-v1')) localStorage.setItem('nf-migrate-v1', JSON.stringify({ v: 1, from: 'jmtv', t: Date.now(), data })); } catch (e) {}
  const show = () => {
    const merged = !!document.documentElement.dataset.nfMerged;
    const box = document.createElement('div');
    box.setAttribute('role', 'status');
    box.style.cssText = 'position:fixed;left:20px;bottom:20px;z-index:2147483000;max-width:420px;background:#232323;color:#e5e5e5;border-radius:10px;padding:16px 18px;box-shadow:0 12px 40px rgba(0,0,0,.7);font:500 14px/1.5 Inter,system-ui,sans-serif';
    box.innerHTML = merged
      ? '<b style="color:#fff">A régi „JobbMintATv – Netflix-stílus” szkript még be van kapcsolva.</b><br>Az egyesített szkript már fut és átvette az előzményeidet, ezt a régit nyugodtan törölheted a Tampermonkey Vezérlőpulton.'
      : '<b style="color:#fff">A „JobbMintATv – Netflix-stílus” beolvadt az egyesített szkriptbe.</b><br>Telepítsd az újat (az előzményeidet átveszi), utána ezt a régit töröld a Tampermonkey Vezérlőpulton.<br><a href="https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/netflix-style.user.js" style="display:inline-block;margin-top:10px;background:#fff;color:#000;font-weight:700;padding:8px 14px;border-radius:4px;text-decoration:none">Egyesített szkript telepítése</a>';
    const x = document.createElement('button'); x.textContent = '×'; x.setAttribute('aria-label', 'Bezárás');
    x.style.cssText = 'position:absolute;top:6px;right:10px;background:none;border:0;color:#aaa;font-size:20px;cursor:pointer';
    x.onclick = () => box.remove(); box.append(x); document.body.append(box);
  };
  const go = () => setTimeout(show, 1500);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
