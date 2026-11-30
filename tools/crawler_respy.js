// Uruchom w konsoli na stronie https://www.margoworld.pl/npc/heros
// Po zakończeniu (kilkadziesiąt sekund) wpisz OSOBNO w konsoli:  copy(JSON.stringify(window.HHR))
(async () => {
  const links = [...new Set([...document.querySelectorAll('a[href*="/npc/view/"]')].map(a => a.href))];
  const names = {};
  document.querySelectorAll('a[href*="/npc/view/"]').forEach(a => { const t = a.textContent.trim(); if (t && !names[a.href]) names[a.href] = t; });
  const out = {};
  for (const u of links) {
    try {
      const html = await (await fetch(u)).text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const name = names[u] || (doc.querySelector('h1') || {}).textContent.trim();
      const lvl = +((/-(\d+)lvl/.exec(u) || [])[1] || 0);
      const spots = {};
      let cur = null, started = false;
      const w = doc.createTreeWalker(doc.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (n.nodeType === 3) {
          if (/Miejsca respawnu/i.test(n.nodeValue)) { started = true; continue; }
          if (!started || cur === null) continue;
          for (const m of n.nodeValue.matchAll(/\((\d+)\s*,\s*(\d+)\)/g)) (spots[cur] = spots[cur] || []).push([+m[1], +m[2]]);
        } else if (started && n.tagName === 'A') {
          const m = /\/world\/view\/(\d+)/.exec(n.getAttribute('href') || '');
          if (m) { cur = m[1]; spots[cur] = spots[cur] || []; }
        }
      }
      Object.keys(spots).forEach(k => { if (!spots[k].length) delete spots[k]; });
      out[name] = { lvl, maps: Object.keys(spots).map(Number), spots };
      console.log(name, lvl, Object.keys(spots).length + ' map, ' + Object.values(spots).reduce((a, v) => a + v.length, 0) + ' respów');
    } catch (e) { console.log('BŁĄD', u, e.message); }
    await new Promise(r => setTimeout(r, 600));
  }
  window.HHR = { heroes: out };
  console.log('GOTOWE. Teraz wpisz: copy(JSON.stringify(window.HHR))');
})();
