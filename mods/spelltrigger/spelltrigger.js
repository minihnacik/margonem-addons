/* Spell Trigger – warunkowanie ruchów w walce (moduł MargoPanel).
 *
 * Warstwy:
 *  1) LOGIKA (czysta, testowalna w node): warunki użycia, wybór celu, zestawy ruchów, kolejka.
 *  2) ADAPTER silnika (ST.adapter): odczyt stanu walki i wykonanie ruchu. Domyślne ścieżki w Engine są ZGADYWANE –
 *     do kalibracji służą ST.probe() (zrzut struktury walki) i ST.learn() (podsłuch komend wysyłanych przez grę).
 *  3) UI w zakładce panelu: zestawy ruchów, kolejka, ustawienia.
 */
(() => {
  'use strict';
  if (window.__ST_LOADED) return; window.__ST_LOADED = true;

  // =============== 1. LOGIKA ===============
  // Wojownik (znormalizowany): { id, name, ally, prof:'m|h|t|w|p|b', lvl, hp, mana, energy (0-100), effects:{klucz:ile}, armorBroken, combo, disabled, preparing:{name,phase}|null, alive }
  const PROFS = { m: 'mag', h: 'łowca', t: 'tropiciel', w: 'wojownik', p: 'paladyn', b: 'tancerz ostrzy' };
  const EFFECTS = ['combination', 'prepare', 'glare', 'curse', 'distract', 'stun', 'slow', 'haste', 'beast_mark', 'heal_debuff', 'heal_target', 'heal_all', 'last_heal', 'res_shield', 'holy_touch'];
  const COND_TYPES = {                       // klucz → [etykieta, parametry]
    none: ['brak', []], random: ['losowo', ['pct']],
    hp_below: ['zdrowie poniżej', ['pct', 'min']], hp_above: ['zdrowie powyżej', ['pct', 'min']],
    effect: ['aktywny efekt', ['effect', 'min']], no_effect: ['brak efektu', ['effect', 'min']],
    armor: ['pancerz', ['armor', 'min']], combo: ['punkty kombinacji', ['value', 'min']],
    disabled: ['unieszkodliwiony', ['min']], preparing: ['przygotowuje atak', ['attack']],
    has_prof: ['istnieje profesja', ['profs', 'count']], no_prof: ['brak profesji', ['profs', 'count']]
  };
  const TARGET_TYPES = {
    priority: ['priorytet', ['profs']], hp_below: ['zdrowie poniżej', ['pct']], hp_above: ['zdrowie powyżej', ['pct']],
    mana_below: ['mana poniżej', ['pct']], mana_above: ['mana powyżej', ['pct']], energy_below: ['energia poniżej', ['pct']], energy_above: ['energia powyżej', ['pct']],
    armor: ['pancerz', ['armor']], lvl_min: ['najniższy poziom', []], lvl_max: ['najwyższy poziom', []],
    id: ['id', ['id']], name: ['nazwa', ['name']], interrupt: ['przerwij atak', []]
  };
  const alive = list => list.filter(w => w.alive !== false);
  const pool = (state, group) => alive(group === 'ally' ? state.allies : group === 'enemy' ? state.enemies : state.allies.concat(state.enemies));
  const num = (v, d) => (v === undefined || v === null || v === '' || isNaN(+v) ? d : +v);

  function condMet(cond, state, rnd) {                         // cond: { type, group:'ally|enemy|all', pct, min, effect, armor, value, attack, profs, count }
    const c = cond || { type: 'none' }, min = num(c.min, 1), ws = pool(state, c.group || 'enemy'), pct = num(c.pct, 0);
    const cnt = f => ws.filter(f).length;
    switch (c.type || 'none') {
      case 'none': return true;
      case 'random': return (rnd ? rnd() : Math.random()) * 100 < pct;
      case 'hp_below': return cnt(w => w.hp < pct) >= min;
      case 'hp_above': return cnt(w => w.hp > pct) >= min;
      case 'effect': return cnt(w => (w.effects && w.effects[c.effect]) > 0) >= min;
      case 'no_effect': return cnt(w => !(w.effects && w.effects[c.effect] > 0)) >= min;
      case 'armor': return cnt(w => !!w.armorBroken === (c.armor !== false && c.armor !== 'false' && c.armor !== 0)) >= min;
      case 'combo': return cnt(w => num(w.combo, 0) >= num(c.value, 1)) >= min;
      case 'disabled': return cnt(w => !!w.disabled) >= min;
      case 'preparing': return cnt(w => w.preparing && (c.attack ? w.preparing.name === c.attack : w.preparing.phase !== 100)) >= 1;
      case 'has_prof': { const n = cnt(w => !c.profs || c.profs.includes(w.prof)); return n >= num(c.count, 1); }
      case 'no_prof': { const n = cnt(w => !c.profs || c.profs.includes(w.prof)); return n < num(c.count, 1); }
    }
    return false;
  }
  function pickTarget(method, group, state) {                  // → wojownik | null (pierwszy spełniający warunek wg metody)
    const m = method || { type: 'priority' }, ws = pool(state, group), pct = num(m.pct, 50);
    const by = (f, cmp) => { const c = ws.filter(f); return c.length ? c.sort(cmp)[0] : null; };
    switch (m.type || 'priority') {
      case 'priority': { const p = m.profs || ''; const idx = w => { const i = p.indexOf(w.prof); return i < 0 ? 99 : i; }; return ws.length ? ws.slice().sort((a, b) => idx(a) - idx(b))[0] : null; }
      case 'hp_below': return by(w => w.hp < pct, (a, b) => a.hp - b.hp);
      case 'hp_above': return by(w => w.hp > pct, (a, b) => b.hp - a.hp);
      case 'mana_below': return by(w => num(w.mana, 100) < pct, (a, b) => a.mana - b.mana);
      case 'mana_above': return by(w => num(w.mana, 0) > pct, (a, b) => b.mana - a.mana);
      case 'energy_below': return by(w => num(w.energy, 100) < pct, (a, b) => a.energy - b.energy);
      case 'energy_above': return by(w => num(w.energy, 0) > pct, (a, b) => b.energy - a.energy);
      case 'armor': return by(w => !!w.armorBroken === (m.armor !== false && m.armor !== 'false' && m.armor !== 0), (a, b) => 0);
      case 'lvl_min': return by(() => true, (a, b) => a.lvl - b.lvl);
      case 'lvl_max': return by(() => true, (a, b) => b.lvl - a.lvl);
      case 'id': return ws.find(w => String(w.id) === String(m.id)) || null;
      case 'name': return ws.find(w => (w.name || '').toLowerCase() === String(m.name || '').toLowerCase()) || null;
      case 'interrupt': return ws.find(w => w.preparing) || ws[0] || null;
    }
    return null;
  }
  // Zestaw: { id, name, moves:[{ skill, cooldown, limit, cond:{…}, group:'ally|enemy', method:{…} }] }
  // mem: { turn, used:{idx:n}, last:{idx:turn} } – pamięć tej walki
  function chooseFromSet(set, state, mem, can, rnd) {          // → { skill, target, idx } | { yield:true } | null
    for (let i = 0; i < set.moves.length; i++) {
      const mv = set.moves[i]; if (!mv.skill) continue;
      if (mv.limit > 0 && (mem.used[i] || 0) >= mv.limit) continue;
      if (mv.cooldown > 0 && mem.last[i] !== undefined && mem.turn - mem.last[i] < mv.cooldown) continue;   // odnowienie addonu liczone w turach
      if (!condMet(mv.cond, state, rnd)) continue;
      if (mv.method && mv.method.type === 'interrupt') return { yield: true, idx: i };                       // „przerwij atak”: oddaj ruch graczowi
      const t = pickTarget(mv.method, mv.group || 'enemy', state); if (!t) continue;
      if (can && !can(mv.skill, t)) continue;                                                               // zasięg, mana, energia, cooldown gry…
      return { skill: mv.skill, target: t, idx: i };
    }
    return null;
  }
  function newMem() { return { turn: 0, used: {}, last: {} }; }
  function recordUse(mem, idx) { mem.used[idx] = (mem.used[idx] || 0) + 1; mem.last[idx] = mem.turn; }

  // kolejka: [{ skill, target? }]  – wyższy priorytet niż zestaw
  function nextFromQueue(queue, state, can, repeat) {          // → { skill, target } | null (po porażce ruch idzie do gracza; przy „powtarzaj” wędruje na koniec)
    if (!queue.length) return null;
    const q = queue[0], t = (q.target && pool(state, 'all').find(w => String(w.id) === String(q.target))) || pickTarget({ type: 'priority' }, 'enemy', state);
    const ok = t && (!can || can(q.skill, t));
    queue.shift(); if (repeat) queue.push(q);
    return ok ? { skill: q.skill, target: t } : null;
  }
  const Logic = { PROFS, EFFECTS, COND_TYPES, TARGET_TYPES, condMet, pickTarget, chooseFromSet, newMem, recordUse, nextFromQueue };

  // =============== 2. ADAPTER SILNIKA (do kalibracji) ===============
  const E = () => window.Engine;
  const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
  const first = (o, paths) => { for (const p of paths) { const v = get(o, p); if (v !== undefined && v !== null) return v; } return undefined; };
  const adapter = {
    cfg: { warriors: ['battle.warriorsList', 'battle.warriors'], castCmd: null },      // ścieżki/komendy ustawiane po kalibracji (zapis w localStorage przez moduł)
    inBattle() { const e = E(); return !!(e && e.battle && (e.battle.show || e.battle.isBattle || first(e, ['battle.warriorsList']))); },
    read() {                                                                             // → { allies, enemies, me, turn, myTurn }  (NIEZWERYFIKOWANE)
      const e = E(); const list = first(e, this.cfg.warriors) || {};
      const arr = Object.values(list).map(w => { const d = w.d || w; return {
        id: d.id, name: d.name, ally: d.team === 1 || d.team === 'ally' || d.friend === true, prof: (d.prof || '').toString().toLowerCase(), lvl: d.lvl || 0,
        hp: d.hpp !== undefined ? d.hpp : (d.maxhp ? 100 * d.hp / d.maxhp : 100), mana: d.manap, energy: d.energyp, effects: d.buffs || d.effects || {}, armorBroken: !!d.armorBroken, combo: d.combo || 0,
        disabled: !!(d.stun || d.glare || d.distract), preparing: d.preparing || null, alive: d.hp === undefined || d.hp > 0, _raw: w }; });
      const me = arr.find(w => String(w.id) === String(get(e, 'hero.d.id'))) || null;
      return { allies: arr.filter(w => w.ally), enemies: arr.filter(w => !w.ally), me, myTurn: !!first(e, ['battle.myTurn', 'battle.isMyTurn']), turn: first(e, ['battle.turn', 'battle.round']) };
    },
    skills() { return []; },                                                             // → [{ id, name }]; do uzupełnienia po kalibracji
    can() { return true; },
    cast(skill, target) {                                                                 // NIE WYKONUJE nic, dopóki nie nauczymy się komendy (ST.learn)
      const tpl = adapter.cfg.castCmd; if (!tpl || typeof window._g !== 'function') return false;
      window._g(tpl.replace('{skill}', skill).replace('{target}', target.id)); return true;
    }
  };

  // =============== 3. MODUŁ + UI ===============
  const store = { sets: [], selected: null, repeat: false, active: false, pvp: 'keep', pve: 'keep', opacity: 90, showInBattle: true, queue: [] };
  let api = null, mem = newMem(), lastTurn = null, logEl = null;
  const save = () => { if (api) api.storage.set('state', { sets: store.sets, selected: store.selected, repeat: store.repeat, active: store.active, pvp: store.pvp, pve: store.pve, opacity: store.opacity, showInBattle: store.showInBattle, castCmd: adapter.cfg.castCmd }); };
  const log = (...a) => { console.log('[ST]', ...a); if (logEl) { logEl.textContent = a.join(' ') + '\n' + logEl.textContent.split('\n').slice(0, 6).join('\n'); } };

  function step() {                                                                       // wywoływane co ~300 ms
    if (!store.active || !adapter.inBattle()) { lastTurn = null; return; }
    const st = adapter.read(); if (!st.myTurn) return;
    const key = String(st.turn); if (key === lastTurn) return; lastTurn = key; mem.turn = Number.isFinite(+st.turn) ? +st.turn : mem.turn + 1;
    const can = (s, t) => adapter.can(s, t);
    let mv = nextFromQueue(store.queue, st, can, store.repeat);
    if (!mv) { const set = store.sets.find(s => s.id === store.selected); if (set) { mv = chooseFromSet(set, st, mem, can); if (mv && mv.yield) { log('przerwij atak – ruch gracza'); return; } if (mv) recordUse(mem, mv.idx); } }
    if (!mv) { log('brak ruchu – decyduje gracz'); return; }
    log('ruch:', mv.skill, '→', mv.target.name || mv.target.id);
    if (!adapter.cast(mv.skill, mv.target)) log('(wykonanie niedostępne – uruchom ST.learn() i wykonaj ruch ręcznie)');
  }

  function probe() {                                                                      // zrzut struktury walki do kalibracji adaptera
    const e = E(), out = {};
    const keys = o => { const k = new Set(); let p = o; for (let i = 0; p && i < 3; i++, p = Object.getPrototypeOf(p)) Object.getOwnPropertyNames(p).forEach(x => k.add(x)); return [...k].filter(x => x !== 'constructor'); };
    const short = v => { try { const s = JSON.stringify(v, (k, x) => (typeof x === 'function' ? '[fn]' : x), 0); return s && s.length > 600 ? s.slice(0, 600) + '…' : s; } catch (err) { return '[cykl]'; } };
    out.engineKeys = e ? Object.keys(e) : null;
    out.battleKeys = e && e.battle ? keys(e.battle) : null;
    if (e && e.battle) {
      out.battleValues = {}; Object.keys(e.battle).slice(0, 60).forEach(k => { const v = e.battle[k]; out.battleValues[k] = typeof v === 'function' ? '[fn]' : short(v); });
      const wl = e.battle.warriorsList || e.battle.warriors; if (wl) { const ids = Object.keys(wl); out.warriorCount = ids.length; out.warriorSample = ids.slice(0, 2).map(id => ({ id, keys: keys(wl[id]), d: short(wl[id].d || wl[id]) })); }
    }
    out.heroSkillKeys = e && e.hero ? keys(e.hero).filter(k => /skill|spell|magic/i.test(k)) : null;
    out.skillsSample = e && e.skills ? { keys: keys(e.skills), sample: short(e.skills.getSkillList ? e.skills.getSkillList() : e.skills) } : null;
    out.globals = ['_g', 'g', 'getBattle', 'fight'].map(k => k + ':' + typeof window[k]);
    console.log('[ST probe]', out); return JSON.stringify(out, null, 1);
  }
  let learning = null;
  function learn(on) {                                                                    // podsłuch komend wysyłanych do serwera (np. przy ruchu w walce)
    if (on === false) { if (learning) { window._g = learning.orig; learning = null; } return 'wyłączono'; }
    if (learning || typeof window._g !== 'function') return learning ? 'już działa' : '_g niedostępne';
    const orig = window._g, seen = [];
    window._g = function (...a) { try { const s = String(a[0]); if (/fight|battle|walka|skill/i.test(s)) { seen.push(s); console.log('[ST learn]', s); log('komenda:', s); } } catch (err) {} return orig.apply(this, a); };
    learning = { orig, seen };
    return 'podsłuch włączony – wykonaj ruch w walce ręcznie; komendy: ST.learned()';
  }
  const learned = () => (learning ? learning.seen.slice() : []);

  // ---- UI ----
  const el = (t, text, onClick, css) => { const n = document.createElement(t); if (text != null) n.textContent = text; if (onClick) n.addEventListener('click', onClick); if (css) n.style.cssText = css; return n; };
  const uid = () => Math.random().toString(36).slice(2, 9);
  const selectOf = (opts, val, onChange) => { const s = document.createElement('select'); opts.forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; s.appendChild(o); }); s.value = val; s.addEventListener('change', () => onChange(s.value)); return s; };
  const inputOf = (val, onChange, w, ph) => { const i = document.createElement('input'); i.value = val == null ? '' : val; if (ph) i.placeholder = ph; i.style.cssText = 'width:' + (w || 60) + 'px;font:11px sans-serif'; i.addEventListener('change', () => onChange(i.value)); return i; };
  const PARAM_LABEL = { pct: '%', min: 'min. celów', effect: 'efekt', armor: 'zniszczony', value: 'wartość', attack: 'nazwa ataku', profs: 'profesje (mhtwpb)', count: 'liczba', id: 'id', name: 'nazwa' };

  function paramFields(obj, keys, rerender) {
    const wrap = el('span', null, null, 'display:inline-flex;gap:4px;flex-wrap:wrap');
    keys.forEach(k => {
      if (k === 'effect') wrap.appendChild(selectOf(EFFECTS.map(x => [x, x]), obj.effect || EFFECTS[0], v => { obj.effect = v; save(); }));
      else if (k === 'armor') wrap.appendChild(selectOf([['true', 'tak'], ['false', 'nie']], String(obj.armor !== false && obj.armor !== 'false'), v => { obj.armor = v === 'true'; save(); }));
      else wrap.appendChild(inputOf(obj[k], v => { obj[k] = v; save(); }, k === 'profs' || k === 'attack' || k === 'name' ? 80 : 44, PARAM_LABEL[k]));
    });
    return wrap;
  }
  function moveEditor(set, mv, i, rerender) {
    const box = el('div', null, null, 'border:1px solid #fff2;border-radius:4px;padding:4px;margin:4px 0;display:flex;flex-direction:column;gap:3px');
    const dl = 'st-skills'; const top = el('div', null, null, 'display:flex;gap:4px;align-items:center;flex-wrap:wrap');
    top.append(el('b', (i + 1) + '.'), inputOf(mv.skill, v => { mv.skill = v; save(); }, 90, 'umiejętność'), el('span', 'odn.'), inputOf(mv.cooldown, v => { mv.cooldown = num(v, 0); save(); }, 28), el('span', 'limit'), inputOf(mv.limit, v => { mv.limit = num(v, 0); save(); }, 28));
    top.append(el('button', '↑', () => { if (i > 0) { set.moves.splice(i - 1, 0, set.moves.splice(i, 1)[0]); save(); rerender(); } }), el('button', '↓', () => { if (i < set.moves.length - 1) { set.moves.splice(i + 1, 0, set.moves.splice(i, 1)[0]); save(); rerender(); } }), el('button', '✕', () => { set.moves.splice(i, 1); save(); rerender(); }));
    mv.cond = mv.cond || { type: 'none', group: 'enemy' }; mv.method = mv.method || { type: 'priority' };
    const cr = el('div', null, null, 'display:flex;gap:4px;align-items:center;flex-wrap:wrap'); cr.append(el('span', 'warunek:'),
      selectOf(Object.keys(COND_TYPES).map(k => [k, COND_TYPES[k][0]]), mv.cond.type, v => { mv.cond.type = v; save(); rerender(); }),
      selectOf([['enemy', 'wrogowie'], ['ally', 'sojusznicy'], ['all', 'wszyscy']], mv.cond.group || 'enemy', v => { mv.cond.group = v; save(); }), paramFields(mv.cond, COND_TYPES[mv.cond.type][1]));
    const tr = el('div', null, null, 'display:flex;gap:4px;align-items:center;flex-wrap:wrap'); tr.append(el('span', 'cel:'),
      selectOf([['enemy', 'wróg'], ['ally', 'sojusznik (też ja)']], mv.group || 'enemy', v => { mv.group = v; save(); }),
      selectOf(Object.keys(TARGET_TYPES).map(k => [k, TARGET_TYPES[k][0]]), mv.method.type, v => { mv.method.type = v; save(); rerender(); }), paramFields(mv.method, TARGET_TYPES[mv.method.type][1]));
    box.append(top, cr, tr); return box;
  }
  function build(root) {
    root.style.cssText = 'font:11px sans-serif;color:#ddd';
    const st = document.createElement('style'); st.textContent = '.st-root button{font:11px sans-serif;padding:1px 6px;cursor:pointer}.st-root select,.st-root input{background:#111;color:#ddd;border:1px solid #fff3;border-radius:3px}'; document.head.appendChild(st);
    root.classList.add('st-root');
    const view = el('div'); root.appendChild(view);
    logEl = el('pre', '', null, 'margin:6px 0 0;white-space:pre-wrap;opacity:.7;font:10px monospace');
    function render() {
      view.textContent = '';
      const top = el('div', null, null, 'display:flex;gap:6px;align-items:center;flex-wrap:wrap');
      const act = el('label'); const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = store.active; cb.addEventListener('change', () => { store.active = cb.checked; save(); }); act.append(cb, ' aktywny'); top.appendChild(act);
      top.append(el('span', 'zestaw:'), selectOf([['', '— brak —']].concat(store.sets.map(s => [s.id, s.name])), store.selected || '', v => { store.selected = v || null; save(); }));
      const rep = el('label'); const rc = document.createElement('input'); rc.type = 'checkbox'; rc.checked = store.repeat; rc.addEventListener('change', () => { store.repeat = rc.checked; save(); }); rep.append(rc, ' powtarzaj'); top.appendChild(rep);
      top.append(el('button', 'Wyczyść kolejkę', () => { store.queue.length = 0; render(); }));
      view.appendChild(top);
      // kolejka
      const q = el('div', null, null, 'margin:6px 0');
      q.appendChild(el('b', 'Kolejka ruchów (' + store.queue.length + ')'));
      store.queue.forEach((it, i) => q.appendChild(el('div', (i + 1) + '. ' + it.skill + (it.target ? ' → ' + it.target : ''), () => { store.queue.splice(i, 1); render(); }, 'cursor:pointer;padding:1px 4px;border-bottom:1px solid #fff1')));
      const add = el('div', null, null, 'display:flex;gap:4px;margin-top:3px'); const qi = inputOf('', () => {}, 100, 'umiejętność'); add.append(qi, el('button', '+ do kolejki', () => { if (qi.value) { store.queue.push({ skill: qi.value }); render(); } })); q.appendChild(add);
      q.appendChild(el('div', 'Kliknij pozycję, aby ją usunąć. (Dodawanie PPM na pasku umiejętności – po kalibracji.)', null, 'opacity:.5;margin-top:2px'));
      view.appendChild(q);
      // zestawy
      const sw = el('div', null, null, 'margin:6px 0'); sw.appendChild(el('b', 'Zestawy ruchów'));
      store.sets.forEach(set => {
        const d = el('details', null, null, 'border-top:1px solid #fff2;margin-top:4px'); d.open = store.selected === set.id;
        const sum = el('summary', set.name + ' (' + set.moves.length + ')', null, 'cursor:pointer'); d.appendChild(sum);
        const nm = el('div', null, null, 'display:flex;gap:4px;margin:3px 0'); nm.append(inputOf(set.name, v => { set.name = v || set.name; save(); sum.textContent = set.name + ' (' + set.moves.length + ')'; }, 120), el('button', 'Usuń zestaw', () => { store.sets = store.sets.filter(s => s !== set); if (store.selected === set.id) store.selected = null; save(); render(); })); d.appendChild(nm);
        set.moves.forEach((mv, i) => d.appendChild(moveEditor(set, mv, i, render)));
        d.appendChild(el('button', '+ Dodaj ruch', () => { set.moves.push({ skill: '', cooldown: 0, limit: 0, cond: { type: 'none', group: 'enemy' }, group: 'enemy', method: { type: 'priority' } }); save(); render(); }));
        sw.appendChild(d);
      });
      sw.appendChild(el('button', '+ Nowy zestaw', () => { const s = { id: uid(), name: 'Zestaw ' + (store.sets.length + 1), moves: [] }; store.sets.push(s); store.selected = store.selected || s.id; save(); render(); }, 'margin-top:6px'));
      view.appendChild(sw);
      // ustawienia
      const se = el('details', null, null, 'border-top:1px solid #fff2;margin-top:6px'); se.appendChild(el('summary', 'Ustawienia', null, 'cursor:pointer'));
      const modes = [['keep', 'bez zmian'], ['on', 'włącz'], ['off', 'wyłącz']];
      se.append(el('div', 'Przed walką PvP:'), selectOf(modes, store.pvp, v => { store.pvp = v; save(); }), el('div', 'Przed walką PvE:'), selectOf(modes, store.pve, v => { store.pve = v; save(); }));
      view.appendChild(se);
      // kalibracja
      const cal = el('details', null, null, 'border-top:1px solid #fff2;margin-top:6px'); cal.appendChild(el('summary', 'Kalibracja (diagnostyka walki)', null, 'cursor:pointer'));
      cal.append(el('div', '1) W trakcie walki kliknij „Zrzut walki” i wklej wynik z konsoli (F12) autorowi. 2) „Podsłuch” zapisuje komendy, które gra wysyła przy ręcznym ruchu.', null, 'opacity:.7;margin:3px 0'),
        el('button', 'Zrzut walki', () => { const r = probe(); log('zrzut w konsoli; ST.probe() zwraca JSON'); try { navigator.clipboard.writeText(r); } catch (err) {} }),
        el('button', 'Podsłuch ON/OFF', () => log(learning ? learn(false) : learn(true))), el('button', 'Pokaż komendy', () => log(JSON.stringify(learned()))));
      view.append(cal, logEl);
    }
    render();
  }

  const ST = window.SpellTrigger = { logic: Logic, adapter, store, probe, learn, learned, step };
  const start = (a) => {
    api = a;
    const saved = api.storage.get('state', null);
    if (saved) { Object.assign(store, saved); if (saved.castCmd) adapter.cfg.castCmd = saved.castCmd; }
    build(api.container); setInterval(() => { try { step(); } catch (err) { console.warn('[ST]', err); } }, 300);
  };
  if (window.MargoPanel) window.MargoPanel.register({ id: 'spelltrigger', name: 'Spell Trigger', version: '0.1', description: 'Warunkowanie ruchów w walce: zestawy, kolejka, warunki i cele.', init: start });
  else if (typeof module !== 'undefined') module.exports = Logic;
})();
