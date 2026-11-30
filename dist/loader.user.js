// ==UserScript==
// @name         Margonem Addons – instalator
// @namespace    margonem.addons
// @version      1.0
// @description  Krótki instalator: pobiera panel dodatków i moduły z repozytorium (aktualizacje bez ponownej instalacji)
// @match        https://*.margonem.pl/*
// @match        https://*.margonem.com/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(async () => {
  'use strict';
  const URL = 'https://raw.githubusercontent.com/minihnacik/margonem-addons/main/dist/margonem-addons.user.js';          // ustaw ...@<commit>/dist/... aby przypiąć konkretną wersję
  const KEY = 'margonem_addons_cache';
  let code = null;
  try { const r = await fetch(URL, { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); code = await r.text(); try { localStorage.setItem(KEY, code); } catch (e) {} }
  catch (err) { console.warn('[Margonem Addons] pobieranie nieudane, używam kopii z pamięci:', err); try { code = localStorage.getItem(KEY); } catch (e) {} }
  if (!code) return console.error('[Margonem Addons] brak kodu (brak sieci i kopii)');
  try { (0, eval)(code); }
  catch (err) { const s = document.createElement('script'); s.textContent = code; document.head.appendChild(s); s.remove(); }
})();
