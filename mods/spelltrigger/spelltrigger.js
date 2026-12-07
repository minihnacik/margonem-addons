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
  const EFFECTS = ['slow', 'haste', 'poison', 'burn', 'shock', 'thaw', 'wound', 'deep_wound', 'crit_deep_wound', 'combination', 'prepare', 'glare', 'curse', 'distract', 'stun', 'beast_mark', 'heal_debuff', 'heal_target', 'heal_all', 'last_heal', 'res_shield', 'holy_touch'];
  const EFFECT_LABEL = { slow: 'slow – spowolnienie', haste: 'haste – przyspieszenie', poison: 'poison – zatrucie', burn: 'burn – podpalenie', shock: 'shock – porażenie', thaw: 'thaw – odmrożenie', wound: 'wound – zranienie', deep_wound: 'deep_wound – głęboka rana', crit_deep_wound: 'crit_deep_wound – krytyczna głęboka rana' };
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
  const pool = (state, group) => alive(group === 'self' ? (state.me ? [state.me] : []) : group === 'ally' ? state.allies : group === 'enemy' ? state.enemies : state.allies.concat(state.enemies));   // self = postać gracza
  const num = (v, d) => (v === undefined || v === null || v === '' || isNaN(+v) ? d : +v);

  const canInterrupt = w => !!(w && w.preparing && !(+w.preparing.phase >= 100));          // przygotowuje atak i nie jest jeszcze załadowany na 100%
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
      case 'preparing': return cnt(w => canInterrupt(w) && (!c.attack || w.preparing.name === c.attack)) >= 1;      // atak załadowany w 100% nie da się już przerwać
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
      case 'interrupt': return ws.find(canInterrupt) || ws[0] || null;
    }
    return null;
  }
  // Zestaw: { id, name, moves:[{ skill, cooldown, limit, cond:{…}, group:'ally|enemy', method:{…} }] }
  // mem: { turn, used:{idx:n}, last:{idx:turn} } – pamięć tej walki
  // Warunek z „Czasem trwania” N (tury celu): gra nie podaje, kto nałożył status (np. spowolnienie z krytyka wygląda jak Szadź), więc własny efekt śledzimy sami –
  // „brak efektu”: cel wymaga ruchu, gdy nie ma statusu LUB nasz poprzedni rzut na niego jest starszy niż N tur celu (albo go nie było);
  // „aktywny efekt”: cel ma status ORAZ nasz rzut jest młodszy niż N tur celu.
  function condOk(mv, i, state, mem, rnd) {
    const c = mv.cond || { type: 'none' }, dur = num(c.turns, 0);
    if (dur > 0 && c.type === 'no_effect') {                                   // „Min. efektów” = ile naszych efektów (od różnych graczy, np. 2 magów) ma być na wrogu; rozróżniamy, który jest MÓJ
      const ws = pool(state, c.group || 'enemy'), min = num(c.min, 1), mk = (mem.mark && mem.mark[i]) || {}, myId = state.me ? String(state.me.id) : null, sk = String(mv.skill);
      const act = w => (w.src || []).filter(x => String(x.skill) === sk && ((w.turns || 0) - x.at) < dur);
      const mineLog = w => !!myId && act(w).some(x => String(x.caster) === myId), mineMark = w => mk[w.id] !== undefined && ((w.turns || 0) - mk[w.id]) < dur;   // znacznik z własnego rzutu pokrywa czas do pojawienia się linii w logu
      const mine = w => mineLog(w) || mineMark(w), has = w => !!(w.effects && w.effects[c.effect] > 0);
      const total = w => { const cs = {}; act(w).forEach(x => { cs[String(x.caster)] = 1; }); if (mineMark(w) && myId) cs[myId] = 1; return Object.keys(cs).length; };
      return ws.filter(w => !has(w) || (!mine(w) && total(w) < min)).length >= 1;
    }
    return condMet(c, state, rnd);
  }
  function chooseFromSet(set, state, mem, can, rnd) {          // → { skill, target, idx } | { yield:true } | null
    for (let i = 0; i < set.moves.length; i++) {
      const mv = set.moves[i]; if (!mv.skill) continue;
      if (mv.limit > 0 && (mem.used[i] || 0) >= mv.limit) continue;
      if (mv.cooldown > 0 && mem.last[i] !== undefined && mem.turn - mem.last[i] <= mv.cooldown) continue;   // cooldown dodatku = tyle KOLEJNYCH ruchów gracza zablokowanych (cd 3 → użycie w turze 1, wolne dopiero w turze 5)
      if (!condOk(mv, i, state, mem, rnd)) continue;
      if (mv.method && mv.method.type === 'interrupt') return { yield: true, idx: i };                       // „przerwij atak”: oddaj ruch graczowi
      const t = pickTarget(mv.method, mv.group || 'enemy', state); if (!t) continue;
      if (can && !can(mv.skill, t)) continue;                                                               // zasięg, mana, energia, cooldown gry…
      return { skill: mv.skill, target: t, idx: i };
    }
    return null;
  }
  function newMem() { return { turn: 0, used: {}, last: {}, mark: {} }; }
  function recordUse(mem, idx) { mem.used[idx] = (mem.used[idx] || 0) + 1; mem.last[idx] = mem.turn; }
  // Czas trwania efektu liczy się w turach CELU (nie gracza – gracz może mieć kilka ruchów na turę wroga). Przy użyciu ruchu zapamiętujemy licznik tur każdego wojownika z grupy warunku.
  function markCast(mem, idx, mv, state) { const c = (mv && mv.cond) || {}; mem.mark = mem.mark || {}; const m = mem.mark[idx] = {}; pool(state, c.group || 'enemy').forEach(w => { m[w.id] = w.turns || 0; }); }

  // kolejka: [{ skill, target? }]  – wyższy priorytet niż zestaw
  function nextFromQueue(queue, state, can, repeat) {          // → { skill, target } | null (po porażce ruch idzie do gracza; przy „powtarzaj” wędruje na koniec)
    if (!queue.length) return null;
    const q = queue[0], t = (q.target && pool(state, 'all').find(w => String(w.id) === String(q.target))) || pickTarget({ type: 'priority' }, 'enemy', state);
    const ok = t && (!can || can(q.skill, t));
    queue.shift(); if (repeat) queue.push(q);
    return ok ? { skill: q.skill, target: t } : null;
  }
  // Log walki (d.m): serwer rozstrzyga odpowiedzi wroga w tym samym pakiecie co ruch gracza i nie zawsze woła newTurn(wróg).
  // Akcja wroga = linia „<wróg>=hp;<cel>=hp;…” (tspell + kolejna linia o tej samej parze to jedna akcja); „txt=<nazwa> - utrata tury” = tura bez akcji.
  // Rzut gracza/sojusznika = linia z „tspell=…;skillId=N” (allslow_per = na wszystkich wrogów) – źródło efektu, do liczenia „kto rzucił”.
  function parseLog(lines, ctx) {
    let prev = null;
    (lines || []).forEach(raw => { const line = String(raw), m = /^(-?\d+)=[\d.]+;(-?\d+)=[\d.]+/.exec(line);
      if (m) { const a = m[1], b = m[2], same = prev && prev.a === a && prev.b === b && prev.spell, sp = /tspell=/.test(line), sk = /skillId=(-?\d+)/.exec(line);
        if (sp && sk && !same && !ctx.isEnemy(a) && ctx.onCast) ctx.onCast({ caster: a, target: b, skill: sk[1], all: /\ball[a-z]*_per=/.test(line) });
        if (ctx.isEnemy(a) && !same && ctx.onTurn) ctx.onTurn(a);
        prev = { a, b, spell: sp }; }
      else { prev = null; const t = /txt=(.+?) - utrata tury/.exec(line); if (t && ctx.onTurn) { const id = ctx.idByName && ctx.idByName(t[1]); if (id != null) ctx.onTurn(id); } } });
  }
  function enemyActions(lines, isEnemy, idByName) { const out = {}; parseLog(lines, { isEnemy, idByName, onTurn: id => { out[id] = (out[id] || 0) + 1; } }); return out; }
  const Logic = { prepOf: w => prepOf(w), PROFS, EFFECTS, COND_TYPES, TARGET_TYPES, condMet, condOk, markCast, pickTarget, chooseFromSet, newMem, recordUse, nextFromQueue, enemyActions, parseLog };

  // =============== 2. ADAPTER SILNIKA (do kalibracji) ===============
  const E = () => window.Engine;
  const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
  const first = (o, paths) => { for (const p of paths) { const v = get(o, p); if (v !== undefined && v !== null) return v; } return undefined; };
  // buffs wojownika w grze = 9-bitowa maska ikon (updateWarriorBuffs: r>>c&1, c=0..8). Nazwy potwierdzone ST.buffNames() w grze:
  // 0 Głęboka rana, 1 Zranienie, 2 Krytyczna głęboka rana, 3 Zatrucie, 4 Podpalenie, 5 Spowolnienie, 6 Przyspieszenie, 7 Odmrożenie, 8 Porażenie.
  // Pozostałe efekty (stun, glare, curse, distract, prepare, combination, beast_mark, heal_*, res_shield, holy_touch) NIE są w tej masce – brak odczytu.
  const BUFF_BITS = ['deep_wound', 'wound', 'crit_deep_wound', 'poison', 'burn', 'slow', 'haste', 'thaw', 'shock'];
  function prepOf(w) {                                                                    // przygotowywany atak wroga: gra trzyma go w polu super_cast {name, turn, total_turns} (null poza przygotowaniem)
    const sc = w && w.super_cast; if (!sc || !sc.name) return null;
    const total = +sc.total_turns || 0, turn = +sc.turn || 0;
    return { name: String(sc.name), turn, total, phase: total ? Math.min(100, Math.round(100 * turn / total)) : 0 };
  }
  function decodeBuffs(mask) {
    if (mask && typeof mask === 'object') return mask;                                    // już obiekt {klucz: ile}
    const o = {}, m = +mask || 0; for (let c = 0; c < BUFF_BITS.length; c++) if (m >> c & 1) o[BUFF_BITS[c]] = 1; return o;
  }
  const adapter = {
    cfg: { turnFn: (b, me) => { try { const w = me && me._raw; if (!w || !w.$) return false; return !!(w.$.find ? w.$.find('.current-arrow').length : (w.$[0] || w.$).querySelector('.current-arrow')); } catch (err) { return false; } }, warriors: ['battle.warriorsList', 'battle.warriors'], castCmd: 'fight&a=spell&s={skill}&id={target}' },      // ścieżki/komendy ustawiane po kalibracji (zapis w localStorage przez moduł)
    inBattle() { const b = get(E(), 'battle'); return !!(b && b.warriorsList && Object.keys(b.warriorsList).length && b.show !== false && !b.endBattle); },
    read() {                                                                             // → { allies, enemies, me, turn, myTurn }  (pola potwierdzone zrzutem; format buffs i znacznik tury – do kalibracji)
      const e = E(), b = e.battle, list = b.warriorsList || {}, myteam = b.myteam;
      const pct = (v, m) => (v == null || !m ? undefined : Math.round(100 * v / m));
      const arr = Object.keys(list).map(k => { const w = list[k], d = w.d || w; let hpp; try { hpp = typeof w.getHpp === 'function' ? w.getHpp() : undefined; } catch (err) {}
        if (hpp != null && hpp <= 1 && !Number.isInteger(hpp)) hpp *= 100;
        return { id: w.id != null ? w.id : k, name: w.name, ally: w.team === myteam, prof: String(w.prof || '').toLowerCase(), lvl: +w.lvl || 0, npc: !!w.npc,
          hp: hpp != null ? hpp : (w.hp != null ? +w.hp : 100), mana: pct(w.mana, w.mana0), energy: pct(w.energy, w.energy0),
          turns: adapter.turnOf[String(w.id != null ? w.id : k)] || 0, src: adapter.src[String(w.id != null ? w.id : k)] || [], effects: decodeBuffs(w.buffs), buffMask: typeof w.buffs === 'number' ? w.buffs : null, armorBroken: !!(w.ac && w.ac.destroyed), combo: 0, disabled: false, preparing: prepOf(w), alive: typeof w.hasZeroHpp === 'function' ? !w.hasZeroHpp() : true, _raw: w }; });
      const hid = String(get(e, 'hero.d.id')); const me = arr.find(w => { try { return w._raw.isHero(); } catch (err) { return false; } }) || arr.find(w => String(w.id) === hid || String(w._raw.originalId) === hid) || null;
      if (me) { try { me.combo = +b.getComboPoints() || 0; } catch (err) {} }
      return { allies: arr.filter(w => w.ally && w.alive), enemies: arr.filter(w => !w.ally && w.alive), me, myTurn: this.cfg.turnFn ? !!this.cfg.turnFn(b, me) : false, turn: b.turn };
    },
    skills() { return readSkills(); },                                                   // → [{ id, name, icon, lvl, max }] – umiejętności postaci (Engine, a w razie braku okno umiejętności)
    hook() {                                                                             // podsłuch cooldownów gry: manageCooldowns([[id, left], …])
      const b = get(E(), 'battle'); if (!b || b.__stHooked || typeof b.manageCooldowns !== 'function') return; b.__stHooked = true;
      const o = b.manageCooldowns; b.manageCooldowns = function (cd) { try { adapter.cd = {}; adapter.cdTurn = {}; (cd || []).forEach(x => { adapter.cd[String(x[0])] = +x[1] || 0; adapter.cdTurn[String(x[0])] = mem.turn || 0; }); adapter.cdAt = Date.now(); } catch (err) {} return o.apply(this, arguments); };
      const um = b.updateMoveTime; if (typeof um === 'function') b.updateMoveTime = function (t) { try { if (adapter.mtLast != null && +t > adapter.mtLast) { adapter.flag = true; adapter.sig.mt++; } adapter.mtLast = +t; } catch (err) {} return um.apply(this, arguments); };
      const ud = b.updateData; if (typeof ud === 'function') b.updateData = function (d) {       // utracona tura wroga (Klątwa, ogłuszenie…) = tura w liczeniu efektów, ale gra nie woła newTurn – śladem jest linia logu „txt=<nazwa> - utrata tury”
        try { const wl = get(E(), 'battle.warriorsList') || {}, my = get(E(), 'battle.myteam'), ids = Object.keys(wl);
          const isEnemy = id => { const w = wl[id] || ids.map(k => wl[k]).find(x => x && String(x.id) === String(id)); return !!w && w.team !== my; };
          const byName = nm => { const k = ids.find(x => wl[x] && wl[x].name === nm && wl[x].team !== my); return k == null ? null : String(wl[k].id != null ? wl[k].id : k); };
          const enemyIds = ids.filter(k => wl[k] && wl[k].team !== my).map(k => String(wl[k].id != null ? wl[k].id : k));
          parseLog((d && d.m) || [], { isEnemy, idByName: byName,
            onTurn: id => { adapter.turnOf[id] = (adapter.turnOf[id] || 0) + 1; adapter.pend[id] = true; adapter.seq = (adapter.seq + 'W').slice(-90); },
            onCast: c => { (c.all ? enemyIds : isEnemy(c.target) ? [String(c.target)] : []).forEach(t => { const arr = (adapter.src[t] = (adapter.src[t] || []).filter(x => !(x.skill === c.skill && x.caster === c.caster))); arr.push({ skill: c.skill, caster: c.caster, at: adapter.turnOf[t] || 0 }); }); } }); } catch (err) {}
        return ud.apply(this, arguments); };
      const nt = b.newTurn; if (typeof nt === 'function') b.newTurn = function (id) { try { adapter.flag = true; adapter.sig.nt++; if (id != null) { const k = String(id), wl = get(E(), 'battle.warriorsList') || {}, w = wl[k]; adapter.curId = k; if (w && typeof w.isHero === 'function' && w.isHero()) adapter.seq = (adapter.seq + 'G').slice(-90); } } catch (err) {} return nt.apply(this, arguments); };   // newTurn: sygnał „nowa tura” dla gracza; tury wrogów liczy log walki (enemyActions)
    },
    cd: {}, cdTurn: {}, cdAt: 0, cdLeft(id) { const l = this.cd[String(id)]; return l > 0 ? l : 0; },     // gra wysyła pełną listę cooldownów po każdej akcji (liczone w ruchach gracza)
    turnOf: {}, src: {}, pend: {}, slowBase: {}, slowOwn: {}, seq: '', curId: null, flag: false, mtLast: null, poolLast: null, sig: { mt: 0, nt: 0, pool: 0 },
    can(skill, target) { return this.canWhy(skill, target) === 'ok'; },
    canWhy(skill, target) {                                                               // 'ok' albo powód odrzucenia (koszt, cooldown gry, wyłączona, zasięg)
      const e = E(), b = get(e, 'battle'); if (!b) return 'brak walki'; const id = String(skill);
      if (id === '-2') { try { const rd = this.read(), me = rd.me; if (me && me._raw && rd.enemies.some(x => x._raw && !(x._raw.y - me._raw.y >= 2))) return 'krok zbędny – wróg jest już w zasięgu walki wręcz'; } catch (err) {} }
      if (id === '-1' && target && !target.ally) { try { const me = this.read().me; if (me && me._raw && target._raw && /^[pwb]$/.test(me.prof) && !(target._raw.y - me._raw.y < 2)) return 'cel za daleko – zwykły atak walczącego wręcz wymaga podejścia'; } catch (err) {} }
      if (id === '-1' && target && target.ally) return 'zwykły atak działa tylko na wroga (w ruchu ustawiono cel: gracz/sojusznik)';
      if (this.cdLeft(id) > 0) return 'cooldown gry (zostało ' + this.cdLeft(id) + ' ruchów)';
      try { if (typeof b.checkDisabled === 'function' && b.checkDisabled(id)) return 'umiejętność wyłączona w walce'; } catch (err) {}
      let sk; try { const all = b.getAllBattleSkill(); sk = all && all[id]; } catch (err) {}
      if (!sk) return (id === '-1' || id === '-2') ? 'ok' : 'brak umiejętności w walce (nieopanowana / nie ma jej na pasku?)';
      let en = 0, mn = 0; String(sk.cost || '').replace(/(\d+)\s*([em])/g, (m, n, t) => { if (t === 'e') en += +n; else mn += +n; });
      if (en > (+b.heroEnergy || 0)) return 'za mało energii (' + en + ' > ' + b.heroEnergy + ')';
      if (mn > (+b.heroMana || 0)) return 'za mało many (' + mn + ' > ' + b.heroMana + ')';
      if (id !== '-2' && target && (+sk.attr & 2)) { const me = this.read().me; if (me && target._raw && !target.ally && !(target._raw.y - me._raw.y < 2)) return 'cel za daleko'; }
      return 'ok';
    },
    last: null,
    requests() {                                                                          // komendy umiejętności z paska gry: Engine.battle.showedSkills = [[$el, komenda, id], …] (jak w doSkillAction)
      const out = {}, ss = get(E(), 'battle.showedSkills'); const list = Array.isArray(ss) ? ss : (ss && typeof ss === 'object' ? Object.values(ss) : []);
      list.forEach(x => { if (x && typeof x[1] === 'string' && x[2] != null) out[String(x[2])] = x[1]; }); return out;
    },
    cast(skill, target) {                                                                 // komenda z paska gry (+ id celu, chyba że to krok); w razie braku: spell potwierdzony podsłuchem
      if (typeof window._g !== 'function') return false; const id = String(skill), tid = target && target.id, b = get(E(), 'battle'); let cmd;
      const req = this.requests()[id];
      if (req) { let one = false; try { one = !!(b && b.isOneStepId && b.isOneStepId(+id)); } catch (err) {} cmd = req + (one ? '' : tid); }
      else if (id === '-2') cmd = 'fight&a=move';
      else if (id === '-1') cmd = 'fight&a=strike&id=' + tid;                              // zwykły atak (komenda z kodu gry), gdy brak go na pasku
      else { const tpl = adapter.cfg.castCmd; if (!tpl) return false; cmd = tpl.replace('{skill}', id).replace('{target}', tid); }
      this.last = cmd; window._g(cmd, function () {}); return true;
    }
  };

  // ---- odczyt umiejętności postaci (NIEZWERYFIKOWANE – ścieżki zgadywane, kalibracja: ST.skillsProbe()) ----
  const SKILL_ROOTS = ['skills', 'hero.skills', 'hero.d.skills', 'skillsManager', 'heroSkills'];
  const skillCache = { list: [], at: 0 };
  function normSkill(o, key) {
    if (!o || typeof o !== 'object') return null; const d = o.d || o;
    const id = d.id != null ? d.id : (d.skillId != null ? d.skillId : key); const name = d.name || d.n || d.title;
    if (id == null || !name) return null;
    const lvl = +(d.lvl != null ? d.lvl : (d.level != null ? d.level : (d.points != null ? d.points : 0))) || 0, max = +(d.maxLvl || d.maxLevel || d.max || 0) || 0;
    return { id: String(id), name: String(name), icon: d.icon || d.img || d.iconUrl || '', lvl, max, learned: d.learned !== undefined ? !!d.learned : lvl > 0 };
  }
  function fromEngine() {                                                                 // WSZYSTKIE aktywne umiejętności profesji (także nieopanowane): getSkills() + getBasicSkills(), typ 'active'
    const e = E(), sk = e && e.skills; if (!sk || typeof sk.getSkills !== 'function') return [];
    let all = {}, basic = {}; try { all = sk.getSkills() || {}; } catch (err) {} try { basic = typeof sk.getBasicSkills === 'function' ? sk.getBasicSkills() || {} : {}; } catch (err) {}
    const conv = (id, d, rank) => {
      const m = /(\d+)\s*\/\s*(\d+)/.exec(String(d.lvl || '')), lvl = m ? +m[1] : (+d.cLvl || 0), max = m ? +m[2] : (+d.mLvl || 0);
      const tile = document.getElementById('skill_' + id), ic = tile && tile.querySelector('.skill-icon'), bg = ic ? /url\(["']?([^"')]+)/.exec(getComputedStyle(ic).backgroundImage || '') : null;
      return { id: String(d.id != null ? d.id : id), name: String(d.name), icon: bg ? bg[1] : '', lvl, max, learned: lvl > 0, desc: d.desc || '', stats: d.allStats || null, rank };
    };
    const out = Object.keys(basic).filter(k => basic[k] && basic[k].name).map((k, i) => conv(basic[k].id, basic[k], i));
    const act = Object.keys(all).filter(k => all[k] && all[k].name && all[k].type === 'active').map(k => conv(all[k].id != null ? all[k].id : k.replace('skill_', ''), all[k], 1000 + (+all[k].grp || 0) * 100 + (+all[k].xy || 0)));
    act.sort((x, y) => x.rank - y.rank); return out.concat(act);
  }
  function fromDom() {                                                                    // okno umiejętności/mistrzostwa: <div class="skill active" id="skill_<id>"> z ikoną icon-N i poziomem x/y
    const tiles = [...document.querySelectorAll('.skills-window .skill')]; const out = [], seen = new Set();
    tiles.forEach(t => {
      const m = /^skill_(-?\d+)$/.exec(t.id || ''); if (!m || seen.has(m[1])) return; seen.add(m[1]);
      const lab = t.querySelector('label'), lv = lab && /(\d+)\s*\/\s*(\d+)/.exec(lab.textContent), ic = t.querySelector('.skill-icon'), cm = ic && /icon-(-?\d+)/.exec(ic.className);
      const bg = ic ? /url\(["']?([^"')]+)/.exec(getComputedStyle(ic).backgroundImage || '') : null;
      out.push({ id: m[1], name: t.getAttribute('data-name') || ('Umiejętność ' + m[1]), icon: bg ? bg[1] : '', iconCls: cm ? 'icon-' + cm[1] : '', lvl: lv ? +lv[1] : 0, max: lv ? +lv[2] : 0, learned: lv ? +lv[1] > 0 : true, tip: t.getAttribute('tip-id') });
    });
    return out;
  }
  const profKey = () => 'skills_' + String(get(E(), 'hero.d.prof') || '');
  function readSkills(force) {                                                            // pamięć podręczna per profesja – lista jest dostępna także poza walką i bez okna umiejętności
    if (!force && skillCache.list.length && Date.now() - skillCache.at < 5000) return skillCache.list;
    let l = []; try { l = fromEngine(); } catch (err) {} if (!l.length) { try { l = fromDom(); } catch (err) {} }
    if (l.length) { skillCache.list = l; skillCache.at = Date.now(); try { api && api.storage.set(profKey(), l); } catch (err) {} }
    else if (!skillCache.list.length && api) { try { skillCache.list = api.storage.get(profKey(), []) || []; } catch (err) {} }
    return skillCache.list;
  }
  function skillsProbe() {                                                                // zrzut do kalibracji: otwórz okno umiejętności i wywołaj SpellTrigger.skillsProbe()
    const e = E(), out = {}; const short = v => { try { const s = JSON.stringify(v, (k, x) => (typeof x === 'function' ? '[fn]' : x)); return s && s.length > 700 ? s.slice(0, 700) + '…' : s; } catch (err) { return '[cykl]'; } };
    out.engineRoots = SKILL_ROOTS.map(p => { const v = e && get(e, p); return { path: p, type: v === undefined ? 'brak' : typeof v, keys: v && typeof v === 'object' ? Object.getOwnPropertyNames(Object.getPrototypeOf(v) || {}).concat(Object.keys(v)).slice(0, 40) : null, sample: v && typeof v === 'object' ? short(v) : null }; });
    out.getters = {}; ['getActiveSkills', 'getSkills', 'getBasicSkills', 'getGroupedSkills'].forEach(f => { try { const r = e && e.skills && typeof e.skills[f] === 'function' ? e.skills[f]() : undefined; out.getters[f] = r === undefined ? 'brak' : short(r); } catch (err) { out.getters[f] = 'błąd: ' + err.message; } });
    try { const sk = e && e.skills, a = sk && sk.getActiveSkills && sk.getActiveSkills(); const one = a && (Array.isArray(a) ? a[0] : a[Object.keys(a)[0]]); out.tipSample = one && sk.getTipSkill ? String(sk.getTipSkill(one)).slice(0, 600) : null; } catch (err) { out.tipSample = 'błąd: ' + err.message; }
    out.heroKeys = e && e.hero ? Object.keys(e.hero).filter(k => /skill|spell|class|prof/i.test(k)) : null;
    out.heroD = e && e.hero && e.hero.d ? { prof: e.hero.d.prof, lvl: e.hero.d.lvl, skillKeys: Object.keys(e.hero.d).filter(k => /skill|spell/i.test(k)) } : null;
    const win = document.querySelector('.skills-window');
    out.domWindow = win ? win.className : 'brak (otwórz okno umiejętności)';
    const t = win ? win.querySelector('.skill, [class*="skill"]') : null; out.domTileSample = t ? t.outerHTML.slice(0, 900) : null;
    out.parsed = readSkills(true).slice(0, 5);
    console.log('[ST skillsProbe]', out); return JSON.stringify(out, null, 1);
  }

  // =============== 3. MODUŁ + UI ===============
  const store = { sets: [], selected: null, editing: null, repeat: false, active: false, pvp: 'keep', pve: 'keep', opacity: 100, showInBattle: true, widgetOpen: true, minimized: false, pos: null, queue: [] };
  let api = null, mem = newMem(), lastTurn = null, logEl = null;
  const save = () => { if (api) api.storage.set('state', { sets: store.sets, selected: store.selected, repeat: store.repeat, active: store.active, pvp: store.pvp, pve: store.pve, opacity: store.opacity, showInBattle: store.showInBattle, widgetOpen: store.widgetOpen, minimized: store.minimized, pos: store.pos, castCmd: adapter.cfg.castCmd }); };
  const log = (...a) => { console.log('[ST]', ...a); if (logEl) { logEl.textContent = a.join(' ') + '\n' + logEl.textContent.split('\n').slice(0, 6).join('\n'); } };

  function condText(cond, st, idx, prevMark) {                                                           // czytelna ocena warunku: jakie wartości odczytano i czy spełniony
    const c = cond || { type: 'none' }, t = c.type || 'none'; if (t === 'none') return 'warunek: brak';
    const g = c.group || 'enemy', ws = pool(st, g), fm = w => w.name + ':' + (t === 'armor' ? (w.armorBroken ? 'zniszczony' : 'cały') : t === 'combo' ? w.combo : (t === 'effect' || t === 'no_effect') ? '[' + Object.keys(w.effects || {}).join(',') + '] maska=' + w.buffMask : t === 'disabled' ? w.disabled : Math.round(w.hp) + '%');
    const par = ['pct', 'min', 'effect', 'armor', 'value', 'profs', 'count'].filter(k => c[k] !== undefined && c[k] !== '').map(k => k + '=' + c[k]).join(' ');
    return 'warunek ' + t + ' [' + g + '] ' + par + ' | odczyt: ' + (ws.map(fm).join(', ') || 'brak celów w grupie') + ' → ' + (condOk({ cond: c }, idx, st, { mark: { [idx]: prevMark } }, () => 0) ? 'SPEŁNIONY' : 'niespełniony');
  }
  let tries = 0, castDone = false, castAt = 0, rearmAt = 0;
  const hist = [];                                                                         // rejestr decyzji (ST.history()) – działa w tle, bez zatrzymywania dodatku
  function buffDump() {                                                                   // diagnostyka: skąd gra bierze efekty na wrogu (ikony, tooltipy, pola obiektu) → copy(JSON.stringify(ST.buffDump(), null, 1))
    const b = get(E(), 'battle'), out = {}; if (!b || !b.warriorsList) return 'brak walki';
    Object.keys(b.warriorsList).forEach(k => { const w = b.warriorsList[k], o = out[k] = { name: w.name, team: w.team, buffs: w.buffs, pola: {}, dom: [] };
      try { Object.keys(w).forEach(f => { if (/buff|effect|slow|turn|stack|debuff|status|aura|dur/i.test(f)) { let v = w[f]; try { v = JSON.parse(JSON.stringify(v, (kk, vv) => (typeof vv === 'function' || (vv && (vv.nodeType || vv.jquery))) ? undefined : vv)); } catch (e2) { v = String(v).slice(0, 120); } o.pola[f] = v; } }); } catch (err) {}
      try { const $w = w.$ && (w.$.jquery ? w.$ : window.$(w.$)); if ($w) $w.find('[class*="buff"],[class*="effect"],[class*="icon"]').each(function () { const t = this; o.dom.push({ cls: t.className, tip: t.getAttribute('tip') || t.getAttribute('data-tip') || t.getAttribute('tip-id') || (window.$(t).data && window.$(t).data('tip')) || null, txt: (t.textContent || '').trim().slice(0, 60), html: t.outerHTML.slice(0, 300) }); }); } catch (err) {}
    });
    return out;
  }
  const durCache = {};
  function skillDur(id) {                                                                 // „na 8 tur” z opisu umiejętności w grze (0 = brak informacji)
    id = String(id); if (durCache[id] !== undefined) return durCache[id];
    let d = 0; try { const sk = (readSkills() || []).find(x => String(x.id) === id); if (sk) {
      const st = sk.stats, arr = Array.isArray(st) ? st : st ? Object.keys(st).map(k => st[k]) : [], row = String(arr[Math.max(0, Math.min(arr.length - 1, (+sk.lvl || 1) - 1))] || arr[0] || '');   // statystyki: „allslow_per=14@8;mana=…” → @8 = 8 tur
      const m = /[a-z_0-9]+=[^;@]*@(\d+)/i.exec(row); if (m) d = +m[1]; else { const t = String(sk.desc || '').replace(/<[^>]*>/g, ' '), mm = /(\d+)\s*(?:tur\b|tury\b|turę|turach)/i.exec(t); if (mm) d = +mm[1]; }
      if (arr.length || sk.desc) durCache[id] = d; } } catch (err) {}
    return d;
  }
  const hlog = (st, txt) => { hist.push('[' + new Date().toLocaleTimeString() + '] tura ' + mem.turn + ' | kolejność tur (G=gracz, W=wróg): ' + adapter.seq + ' | tury wrogów: ' + st.enemies.map(w => (w.name || w.id) + '=' + w.turns).join(', ') + ' | ' + txt); if (hist.length > 80) hist.shift(); };
  function whyNot(set, st) {                                                              // lista powodów, dla których żaden ruch z zestawu nie wszedł
    const out = []; (set.moves || []).forEach((mv, i) => {
      const tag = '#' + (i + 1) + ' ' + (mv.skill || '(pusty)'); if (!mv.skill) return out.push(tag + ': nie wybrano umiejętności');
      if (mv.limit > 0 && (mem.used[i] || 0) >= mv.limit) return out.push(tag + ': limit użyć');
      if (mv.cooldown > 0 && mem.last[i] !== undefined && mem.turn - mem.last[i] <= mv.cooldown) return out.push(tag + ': cooldown dodatku');
      if (!condOk(mv, i, st, mem, () => 0)) return out.push(tag + ': ' + condText(mv.cond, st) + (num(mv.cond && mv.cond.turns, 0) > 0 ? ' | czas trwania ' + mv.cond.turns + ' tur celu; znaczniki: ' + JSON.stringify(mem.mark && mem.mark[i] || {}) + ' tury celów: ' + JSON.stringify(st.enemies.map(w => w.id + ':' + w.turns)) : ''));
      const t = pickTarget(mv.method, mv.group || 'enemy', st); if (!t) return out.push(tag + ': brak celu (' + (st.enemies.length) + ' wrogów, ' + (st.allies.length) + ' sojuszników)');
      const w = adapter.canWhy(mv.skill, t); out.push(tag + ' → ' + (t.name || t.id) + ': ' + w + ' | ' + condText(mv.cond, st));
    }); return out;
  }
  function why() {                                                                        // SpellTrigger.why() – dlaczego dodatek nie wykonuje ruchu
    const o = { aktywny: store.active, wWalce: adapter.inBattle() }; if (!o.wWalce) return JSON.stringify(Object.assign(o, { uwaga: 'nie wykryto walki' }), null, 1);
    const st = adapter.read(), b = get(E(), 'battle'), set = store.sets.find(s => s.id === store.selected);
    Object.assign(o, { auto: !!(b && b.isAuto), mojaTura: st.myTurn, znalezionoMnie: !!st.me, sojusznicy: st.allies.length, wrogowie: st.enemies.length, energia: b && b.heroEnergy, mana: b && b.heroMana, zestaw: set ? set.name : 'NIE WYBRANO ZESTAWU', ruchowWZestawie: set ? set.moves.length : 0, kolejka: store.queue.length, ruchy: set ? whyNot(set, st) : [], ruchyRaw: set ? JSON.stringify(set.moves.map(m => ({ s: m.skill, cd: m.cooldown, lim: m.limit, cond: m.cond, grp: m.group, met: m.method }))) : null, gracz: st.me ? { hp: Math.round(st.me.hp), mana: st.me.mana, energia: st.me.energy } : null, wrogowieStan: st.enemies.map(w => w.name + ' hp ' + Math.round(w.hp) + '% pancerz ' + (w.armorBroken ? 'zniszczony' : 'cały') + ' efekty [' + Object.keys(w.effects || {}).join(',') + '] maska=' + w.buffMask), graczEfekty: st.me ? Object.keys(st.me.effects || {}) : null, cooldownyGry: adapter.cd, cooldownyGryTury: adapter.cdTurn, ostatniaKomenda: adapter.last, komendyZPaska: adapter.requests(), sygnalyTury: adapter.sig, turyWojownikow: adapter.turnOf, numerTury: mem.turn, uzycia: mem.used, ostatnieUzycie: mem.last });
    console.log('[ST why]', o); return JSON.stringify(o, null, 1);
  }
  function step() {                                                                       // wywoływane co ~300 ms
    if (!store.active || !adapter.inBattle()) { lastTurn = null; return; }
    adapter.hook(); const st = adapter.read();
    try { const pl = st.me && st.me._raw.poolTime && +st.me._raw.poolTime.left; if (pl != null && adapter.poolLast != null && pl > adapter.poolLast) { adapter.flag = true; adapter.sig.pool++; } if (pl != null) adapter.poolLast = pl; } catch (err) {}
    const newTurnSignal = adapter.flag; adapter.flag = false;                              // nowa tura (licznik ruchu / newTurn / pula czasu wzrosły) – nawet gdy strzałka zostaje na graczu
    if (!st.myTurn) { lastTurn = null; tries = 0; castDone = false; rearmAt = 0; return; }
    if (castDone && newTurnSignal && !rearmAt) rearmAt = Date.now() + 250;                // sygnał po moim ruchu = gra poszła dalej; krótka zwłoka, by strzałka zdążyła się zaktualizować
    if (castDone && rearmAt && Date.now() >= rearmAt) { castDone = false; lastTurn = null; rearmAt = 0; }
    if (castDone) return;
    if (lastTurn !== 'mine') { lastTurn = 'mine'; tries = 0; mem.turn = (mem.turn || 0) + 1; }
    if (tries >= 6) return; tries++;                                                      // powtórki przez ~2 s: energia/cooldowny mogą odświeżyć się chwilę po pojawieniu się strzałki
    const can = (s, t) => adapter.can(s, t);
    store.sets.forEach(x => (x.moves || []).forEach(m => { if (m.cond && (m.cond.type === 'no_effect' || m.cond.type === 'effect')) { const d = skillDur(m.skill); if (d > 0) m.cond.turns = d; else delete m.cond.turns; } }));   // czas trwania efektu = z opisu umiejętności („na N tur”), liczony w turach wroga
    const prevMarks = JSON.parse(JSON.stringify(mem.mark || {}));                          // znaczniki sprzed decyzji (do rejestru)
    let mv = nextFromQueue(store.queue, st, can, store.repeat), set = store.sets.find(s => s.id === store.selected);
    if (!mv) { if (set) { const snap = JSON.stringify([mem.used, mem.last]); mv = chooseFromSet(set, st, mem, can); if (mv && mv.yield) { castDone = true; log('przerwij atak – ruch gracza'); return; } if (mv) { recordUse(mem, mv.idx); markCast(mem, mv.idx, set.moves[mv.idx], st); } } }
    if (!mv) { if (tries === 6) hlog(st, 'BRAK RUCHU – ' + (set ? whyNot(set, st).join('; ') : 'nie wybrano zestawu')); if (tries === 6) log(set ? 'brak ruchu – ' + whyNot(set, st).join('; ') : 'brak ruchu – nie wybrano zestawu'); return; }
    hlog(st, 'RUCH ' + mv.skill + ' → ' + (mv.target.name || mv.target.id) + (set && set.moves[mv.idx] ? ' | ' + condText(set.moves[mv.idx].cond, st, mv.idx, prevMarks[mv.idx]) : '') + (set && set.moves[mv.idx] && set.moves[mv.idx].cond && set.moves[mv.idx].cond.turns ? ' | znaczniki (poprzedni rzut, tury wroga): ' + JSON.stringify(prevMarks[mv.idx] || 'brak – pierwszy rzut') : ''));
    log('ruch:', mv.skill, '→', mv.target.name || mv.target.id, '|', condText((set && set.moves[mv.idx] ? set.moves[mv.idx].cond : null), st));
    castDone = true; castAt = Date.now(); rearmAt = 0; adapter.flag = false; if (!adapter.cast(mv.skill, mv.target)) log('(wykonanie niedostępne – uruchom ST.learn() i wykonaj ruch ręcznie)');
  }

  function probe() {                                                                      // zrzut struktury walki do kalibracji adaptera
    const e = E(), out = {};
    const keys = o => { const k = new Set(); let p = o; for (let i = 0; p && i < 3; i++, p = Object.getPrototypeOf(p)) Object.getOwnPropertyNames(p).forEach(x => k.add(x)); return [...k].filter(x => x !== 'constructor'); };
    const short = v => { try { const s = JSON.stringify(v, (k, x) => (typeof x === 'function' ? '[fn]' : x), 0); return s && s.length > 600 ? s.slice(0, 600) + '…' : s; } catch (err) { return '[cykl]'; } };
    out.engineKeys = e ? Object.keys(e).length + ' kluczy' : null;
    out.battleLike = { engine: e ? Object.keys(e).filter(k => /battle|fight|warrior|combat/i.test(k)) : null, window: Object.keys(window).filter(k => /battle|fight|warrior|combat/i.test(k)).slice(0, 20) };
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
  // ---- kalibracja walki: porównanie stanu w mojej turze i poza nią, zrzut walczących ----
  const snaps = {};
  const flat = (o, pre, out, depth) => { if (!o || depth > 2) return out; Object.keys(o).forEach(k => { let v; try { v = o[k]; } catch (err) { return; } const t = typeof v;
    if (t === 'function' || v === undefined || (v && (v.nodeType || v === window))) return; if (v === null || t !== 'object') out[pre + k] = String(v).slice(0, 80); else if (Array.isArray(v)) out[pre + k] = 'arr(' + v.length + ')' + JSON.stringify(v).slice(0, 80); else if (depth < 2 && Object.keys(v).length < 40) flat(v, pre + k + '.', out, depth + 1); }); return out; };
  function battleSnap(name) {                                                             // np. SpellTrigger.battleSnap('moja') w mojej turze i battleSnap('cudza') poza nią
    const b = get(E(), 'battle'); if (!b) return 'brak Engine.battle'; const hid = String(get(E(), 'hero.d.id')), w = b.warriorsList && (b.warriorsList[hid] || Object.values(b.warriorsList).find(x => String(x.originalId) === hid));
    const o = flat(b, 'battle.', {}, 0); if (w) Object.assign(o, flat(w, 'hero.', {}, 0));
    try { o['battle.$class'] = (b.$ && b.$[0] && b.$[0].className) || ''; o['dom.controller'] = (document.querySelector('.battle-controller') || {}).className || ''; } catch (err) {}
    snaps[name] = o; return Object.keys(o).length + ' pól zapisano jako ' + name;
  }
  function battleDiff(a, b) { const x = snaps[a], y = snaps[b]; if (!x || !y) return 'brak snapów'; const out = {}; new Set([...Object.keys(x), ...Object.keys(y)]).forEach(k => { if (x[k] !== y[k]) out[k] = [x[k], y[k]]; }); return JSON.stringify(out, null, 1); }
  // ciągły podgląd zmian: SpellTrigger.battleWatch() → wykonaj ruch → SpellTrigger.battleWatch(false) → copy(SpellTrigger.battleWatchLog())
  let watchT = null, watchLog = [], watchPrev = null; const NOISE = /^battle\.(warriorsList|warriors)\.|xPos|tmpHpp|frame|Frame|sequence|poolTime|\.y$|cursor|zoom|time/i;
  function battleWatch(on) {
    if (on === false) { clearInterval(watchT); watchT = null; return 'zatrzymano, wpisów: ' + watchLog.length; }
    if (watchT) return 'już działa'; watchLog = []; watchPrev = null; const t0 = Date.now();
    watchT = setInterval(() => { const b = get(E(), 'battle'); if (!b) return; const cur = flat(b, 'battle.', {}, 0), hid = String(get(E(), 'hero.d.id'));
      Object.keys(b.warriorsList || {}).forEach(k => { const w = b.warriorsList[k]; const o = flat(w, 'w' + k + '.', {}, 0); Object.keys(o).forEach(x => { if (!/^w[^.]+\.(\$|ctx|sprite|icon)/.test(x)) cur[x] = o[x]; }); });
      cur['dom.ctrl'] = (document.querySelector('.battle-controller, .battle-controller-wrapper') || {}).className || '';
      if (watchPrev) Object.keys(cur).forEach(k => { if (watchPrev[k] !== cur[k] && !NOISE.test(k) && watchLog.length < 400) watchLog.push(((Date.now() - t0) / 1000).toFixed(1) + 's ' + k + ': ' + watchPrev[k] + ' → ' + cur[k]); });
      watchPrev = cur; }, 150);
    return 'podgląd włączony – wykonaj ruch w walce, potem SpellTrigger.battleWatch(false)';
  }
  const battleWatchLog = () => watchLog.join('\n');
  function warriorDump() {                                                                // wartości kluczowych pól każdego walczącego + metody pomocnicze walki
    const e = E(), b = e && e.battle; if (!b) return 'brak Engine.battle'; const sh = v => { try { const s = JSON.stringify(v); return s && s.length > 300 ? s.slice(0, 300) + '…' : s; } catch (err) { return '[cykl]'; } };
    const out = { battle: { myteam: b.myteam, isAuto: b.isAuto, selectedWarriorID: b.selectedWarriorID, heroMana: b.heroMana, heroEnergy: b.heroEnergy, w_amount: b.w_amount, takenQueue: sh(b.takenQueue), show: b.show, endBattle: b.endBattle }, warriors: [] };
    ['getTeamIDs', 'getAlive', 'getAllBattleSkill', 'getFlist1', 'getFlist2', 'isAutoFightActive', 'getComboPoints', 'canAutoFight'].forEach(f => { try { out.battle[f + '()'] = typeof b[f] === 'function' ? sh(b[f]()) : 'brak'; } catch (err) { out.battle[f + '()'] = 'błąd ' + err.message; } });
    Object.keys(b.warriorsList || {}).forEach(k => { const w = b.warriorsList[k], r = { key: k }; ['id', 'originalId', 'name', 'lvl', 'prof', 'npc', 'team', 'hp', 'mana', 'mana0', 'energy', 'energy0', 'act', 'focus', 'poolTime', 'fast', 'ac', 'sideLeft', 'tmpHpp', 'xPos', 'y'].forEach(f => { r[f] = sh(w[f]); });
      ['getHp', 'getHpMax', 'getHpp', 'isHero', 'hasZeroHpp'].forEach(f => { try { r[f] = sh(w[f]()); } catch (err) { r[f] = 'błąd'; } }); r.buffs = sh(w.buffs); out.warriors.push(r); });
    const s = JSON.stringify(out, null, 1); console.log('[ST warriorDump]', out); return s;
  }
  function buffNames() {                                                                  // nazwy 9 ikon efektów z gry (tip) w kolejności bitów – do weryfikacji mapowania BUFF_BITS
    const e = E(), b = e && e.battle, J = window.jQuery || window.$; if (!b || !J || !J.fn || typeof J.fn.tip !== 'function') return 'brak jQuery/tip'; const n = [], old = J.fn.tip;
    J.fn.tip = function (t) { n.push(String(t)); return this; };
    try { b.updateWarriorBuffs(J('<div>'), 1, 511); } catch (err) { return 'błąd: ' + err.message; } finally { J.fn.tip = old; }
    return n.map((t, i) => i + ' (' + BUFF_BITS[i] + '): ' + t.replace(/<[^>]+>/g, ' ').slice(0, 80));
  }
  // ---- podsłuch danych walki z serwera: ST.dataTap() → rzuć umiejętność / poczekaj kilka tur → ST.dataTap(false) → copy(ST.dataTapLog()) ----
  let tapOn = null, tapLog = [];
  function dataTap(on) {
    const b = get(E(), 'battle'); if (!b) return 'brak Engine.battle';
    if (on === false) { if (tapOn) { Object.keys(tapOn).forEach(k => { b[k] = tapOn[k]; }); tapOn = null; } return 'zatrzymano, wpisów: ' + tapLog.length; }
    if (tapOn) return 'już działa'; tapLog = []; tapOn = {}; const t0 = Date.now();
    const seen = new WeakSet(), rep = (k, v) => { if (typeof v === 'function' || v === window) return undefined; if (v && typeof v === 'object') { if (v.nodeType || v.jquery) return '[dom]'; if (seen.has(v)) return '[cykl]'; seen.add(v); } return v; };
    ['update', 'updateData', 'infoUpdate', 'updateWarriors', 'newTurn', 'manageCooldowns'].forEach(fn => { const o = b[fn]; if (typeof o !== 'function') return; tapOn[fn] = o;
      b[fn] = function () { try { if (tapLog.length < 120) { let j; try { j = JSON.stringify(Array.from(arguments), rep); } catch (err) { j = '[błąd]'; } tapLog.push(((Date.now() - t0) / 1000).toFixed(1) + 's ' + fn + ': ' + (j || '').slice(0, 1800)); } } catch (err) {} return o.apply(this, arguments); }; });
    return 'podsłuch włączony (update, updateData, infoUpdate, updateWarriors, newTurn, manageCooldowns)';
  }
  const dataTapLog = () => tapLog.join('\n');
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

  // ---- UI (wygląd jak w oryginalnym dodatku: okno w walce, ustawienia, edytor ruchu) ----
  const el = (t, text, onClick, css) => { const n = document.createElement(t); if (text != null) n.textContent = text; if (onClick) n.addEventListener('click', onClick); if (css) n.style.cssText = css; return n; };
  const uid = () => Math.random().toString(36).slice(2, 9);
  const GROUPS_COND = [['self', 'gracz'], ['ally', 'sojusznicy'], ['enemy', 'wrogowie'], ['all', 'wszyscy']];
  const GROUPS_TARGET = [['self', 'gracz'], ['ally', 'sojusznik'], ['enemy', 'wróg']];
  const lab = (list, v) => (list.find(x => x[0] === v) || [v, v])[1];
  const PARAM_LABEL = { pct: 'Procent', min: 'Min. celów', effect: 'Efekt', armor: 'Pancerz zniszczony', value: 'Wartość', attack: 'Nazwa ataku', profs: 'Profesja / Priorytet', count: 'Liczba celów', turns: 'Czas trwania (tury celu, opcjonalnie)', id: 'ID', name: 'Nazwa' };
  const CSS = `.st-win{position:fixed;z-index:100002;background:rgba(var(--st-bg,8,8,12),var(--st-a,.94));color:#e8e8ee;font:12px sans-serif;border:1px solid #3a3a46;border-radius:8px;box-shadow:0 4px 16px #000a;min-width:230px}
:is(.st-win,.st-in) *{box-sizing:border-box}.st-h{display:flex;align-items:center;gap:6px;padding:7px 9px;cursor:move;user-select:none}.st-h b{flex:1;text-align:center;font-size:13px}
.st-ic{background:none;border:0;color:#cfcfd8;cursor:pointer;font:14px sans-serif;padding:0 3px}.st-ic:hover{color:#fff}
.st-b{padding:4px 10px 10px;display:flex;flex-direction:column;gap:7px}.st-l{color:#cfcfd8;font-weight:bold;font-size:11px;margin-bottom:2px}
:is(.st-win,.st-in) select,:is(.st-win,.st-in) input[type=text],:is(.st-win,.st-in) input:not([type]){width:100%;background:#15151c;color:#e8e8ee;border:1px solid #3a3a46;border-radius:14px;padding:5px 10px;font:12px sans-serif;outline:0}
:is(.st-win,.st-in) select:focus,:is(.st-win,.st-in) input:focus{border-color:#5a8}.st-row{display:flex;gap:8px;align-items:center}.st-row>*{flex:1}.st-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.st-tg{position:relative;display:inline-block;width:40px;height:20px;flex:none!important}.st-tg input{display:none}.st-tg span{position:absolute;inset:0;background:#2a2a34;border-radius:12px;border:1px solid #444;transition:.15s}
.st-tg span:before{content:'';position:absolute;left:2px;top:2px;width:14px;height:14px;border-radius:50%;background:#bbb;transition:.15s}.st-tg input:checked+span{background:#1c7a45;border-color:#3c9}.st-tg input:checked+span:before{transform:translateX(20px);background:#fff}
.st-btn{background:#16161d;color:#e8e8ee;border:1px solid #3a3a46;border-radius:14px;padding:6px 12px;cursor:pointer;font:12px sans-serif}.st-btn:hover{border-color:#5a8}.st-red{background:#8c1d2a;border-color:#c33;font-weight:bold}
.st-card{display:flex;gap:8px;align-items:center;background:#15151c;border:1px solid #3a3a46;border-radius:8px;padding:5px}.st-card .t{flex:1;min-width:0;line-height:1.35}.st-card .t div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.st-icon{width:30px;height:30px;border-radius:5px;background:#2a2a34;border:1px solid #444;display:flex;align-items:center;justify-content:center;font-weight:bold;flex:none}.st-dot{width:14px;height:14px;min-width:14px;padding:0;border-radius:50%;background:#555;border:2px solid #333;cursor:pointer;flex:none}.st-dot.on{background:#2c5;box-shadow:0 0 6px #2c5}
.st-cols{display:flex;flex-direction:column;gap:2px;flex:none}.st-opt{opacity:.55;font-size:10px;margin-top:2px}`;
  let styled = false, widget = null, wRefs = null, editor = null, settingsRender = null, settingsRoot = null, dragFn = null;
  const dragOf = (node, handle, end) => (dragFn || (() => {}))(node, handle, end);
  const setAlpha = () => { document.documentElement.style.setProperty('--st-a', String(Math.max(.15, store.opacity / 100))); };
  function field(label, node) { const d = el('div'); d.append(el('div', label, null, 'color:#cfcfd8;font-weight:bold;font-size:11px;margin-bottom:2px'), node); return d; }
  function sel(opts, val, onChange) { const s = document.createElement('select'); opts.forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; s.appendChild(o); }); s.value = val; s.addEventListener('change', () => onChange(s.value)); return s; }
  function inp(val, onChange, ph) { const i = document.createElement('input'); i.type = 'text'; i.value = val == null ? '' : val; if (ph) i.placeholder = ph; i.addEventListener('change', () => onChange(i.value)); return i; }
  function toggle(val, onChange) { const l = el('label'); l.className = 'st-tg'; const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!val; c.addEventListener('change', () => onChange(c.checked)); l.append(c, document.createElement('span')); return l; }
  function skillField(mv, onChange) {                                                    // zawsze lista rozwijana: wszystkie aktywne umiejętności profesji (bez pola tekstowego)
    const sk = adapter.skills(); readSkills(true);
    const w = el('div', null, null, 'display:flex;gap:6px;align-items:center'), ic = el('span', null, null, 'width:28px;height:28px;flex:none;background-size:cover;border-radius:4px;border:1px solid #444');
    const list = sk.slice(); if (mv.skill && !list.some(k => String(k.id) === String(mv.skill))) list.push({ id: mv.skill, name: 'Umiejętność ' + mv.skill, lvl: 0, max: 0 });
    const paint = v => { const x = list.find(k => String(k.id) === String(v)); ic.style.backgroundImage = x && x.icon ? 'url(' + x.icon + ')' : 'none'; };
    const first = sk.length ? '— wybierz —' : '— brak listy: otwórz raz okno umiejętności —';
    const sl = sel([['', first]].concat(list.map(x => [String(x.id), x.name + (x.max ? ' (' + x.lvl + '/' + x.max + ')' : '')])), mv.skill || '', v => { paint(v); onChange(v); }); paint(mv.skill); w.append(ic, sl); return w;
  }
  function win(title, css, opts) {
    const w = el('div', null, null, css || ''); w.className = 'st-win'; const h = el('div'); h.className = 'st-h';
    const t = el('b', title); h.appendChild(t); const body = el('div'); body.className = 'st-b'; w.append(h, body);
    return { w, h, body, t };
  }
  function paramBlock(obj, keys) {
    const g = el('div'); g.className = 'st-grid';
    keys.forEach(k => {
      let n;
      if (k === 'effect') { if (!obj.effect) { obj.effect = EFFECTS[0]; save(); } n = sel(EFFECTS.map(x => [x, EFFECT_LABEL[x] || (x + ' (brak odczytu)')]), obj.effect || EFFECTS[0], v => { obj.effect = v; save(); }); }
      else if (k === 'armor') n = sel([['true', 'tak'], ['false', 'nie']], String(obj.armor !== false && obj.armor !== 'false'), v => { obj.armor = v === 'true'; save(); });
      else n = inp(obj[k], v => { obj[k] = v; save(); });
      g.appendChild(field(k === 'min' && keys.indexOf('effect') >= 0 ? 'Min. efektów' : (PARAM_LABEL[k] || k), n));   // jak w oryginale: przy warunkach efektu „Min. efektów”
    });
    return g;
  }
  function openEditor(set, mv) {                                                         // „Edytor ruchu”
    if (editor) editor.w.remove();
    const e = win('Edytor ruchu', 'left:30px;top:50px;width:270px'); editor = e;
    const x = el('button', '✕', () => { e.w.remove(); editor = null; settingsRender && settingsRender(); }); x.className = 'st-ic'; e.h.appendChild(x);
    mv.cond = mv.cond || { type: 'none', group: 'self' }; mv.cond.group = mv.cond.group || 'self'; mv.method = mv.method || { type: 'priority' }; mv.group = mv.group || 'self'; save();
    function draw() {
      e.body.textContent = '';
      const top = el('div'); top.className = 'st-row'; const ic = el('div', (mv.skill || '?').toString().slice(0, 1).toUpperCase()); ic.className = 'st-icon'; ic.style.flex = 'none';
      top.append(ic, field('Umiejętność', skillField(mv, v => { mv.skill = v; save(); draw(); }))); e.body.appendChild(top);
      const g1 = el('div'); g1.className = 'st-grid'; g1.append(field('Cooldown', inp(mv.cooldown, v => { mv.cooldown = num(v, 0); save(); })), field('Limit', inp(mv.limit, v => { mv.limit = num(v, 0); save(); }))); e.body.appendChild(g1);
      const g2 = el('div'); g2.className = 'st-grid';
      g2.append(field('Warunek użycia', sel(Object.keys(COND_TYPES).map(k => [k, COND_TYPES[k][0]]), mv.cond.type, v => { mv.cond.type = v; save(); draw(); })), field('Dotyczy', sel(GROUPS_COND, mv.cond.group || 'self', v => { mv.cond.group = v; save(); }))); e.body.appendChild(g2);
      if (COND_TYPES[mv.cond.type][1].length) e.body.appendChild(paramBlock(mv.cond, COND_TYPES[mv.cond.type][1]));
      const g3 = el('div'); g3.className = 'st-grid';
      g3.append(field('Cel', sel(GROUPS_TARGET, mv.group, v => { mv.group = v; save(); })), field('Wybierz według', sel(Object.keys(TARGET_TYPES).map(k => [k, TARGET_TYPES[k][0]]), mv.method.type, v => { mv.method.type = v; save(); draw(); }))); e.body.appendChild(g3);
      if (TARGET_TYPES[mv.method.type][1].length) e.body.appendChild(paramBlock(mv.method, TARGET_TYPES[mv.method.type][1]));
    }
    draw(); document.body.appendChild(e.w); dragOf(e.w, e.h, () => {});
  }
  function moveCard(set, mv, i, render) {
    const c = el('div'); c.className = 'st-card'; const ic = el('div', (mv.skill || '?').toString().slice(0, 1).toUpperCase()); ic.className = 'st-icon';
    const t = el('div'); t.className = 't'; const cd = mv.cond || { type: 'none' }, mt = mv.method || { type: 'priority' };
    t.append(el('div', (mv.cooldown || 0) + ' | ' + (mv.limit || 0) + ', ' + COND_TYPES[cd.type || 'none'][0] + (cd.type && cd.type !== 'none' ? ' (' + lab(GROUPS_COND, cd.group || 'self') + ')' : '')), el('div', lab(GROUPS_TARGET, mv.group || 'self') + ', ' + TARGET_TYPES[mt.type || 'priority'][0], null, 'opacity:.7'));
    t.title = String(mv.skill || '');
    const col = el('div'); col.className = 'st-cols';
    const b = (txt, f) => { const x = el('button', txt, f); x.className = 'st-ic'; return x; };
    const r1 = el('div', null, null, 'display:flex'), r2 = el('div', null, null, 'display:flex');
    r1.append(b('↑', () => { if (i > 0) { set.moves.splice(i - 1, 0, set.moves.splice(i, 1)[0]); save(); render(); } }), b('↓', () => { if (i < set.moves.length - 1) { set.moves.splice(i + 1, 0, set.moves.splice(i, 1)[0]); save(); render(); } }));
    r2.append(b('✎', () => openEditor(set, mv)), b('✕', () => { set.moves.splice(i, 1); save(); render(); }));
    col.append(r1, r2); c.append(ic, t, col); return c;
  }
  function renderSettings() {                                                            // zawartość zakładki panelu = „ustawienia dodatku”
    const root = settingsRoot; if (!root) return; root.textContent = '';
    const b = el('div'); b.className = 'st-b'; root.appendChild(b);
    const op = document.createElement('input'); op.type = 'range'; op.min = 15; op.max = 100; op.value = store.opacity; op.style.cssText = 'width:100%;accent-color:#2c5';
    const opl = el('div', 'Widoczność tła okna (' + store.opacity + '%)', null, 'color:#cfcfd8;font-weight:bold;font-size:11px;margin-bottom:2px');
    op.addEventListener('input', () => { store.opacity = +op.value; opl.textContent = 'Widoczność tła okna (' + store.opacity + '%)'; setAlpha(); save(); });
    const d = el('div'); d.append(opl, op); b.appendChild(d);
    const r1 = el('div'); r1.className = 'st-row'; r1.append(el('span', 'Pokaż w walce', null, 'flex:1'), toggle(store.showInBattle, v => { store.showInBattle = v; save(); })); b.appendChild(r1);
    const r2 = el('div'); r2.className = 'st-row'; r2.append(el('span', 'Okno dodatku', null, 'flex:1'), toggle(store.widgetOpen, v => { store.widgetOpen = v; store.hideNow = false; save(); updateWidget(); })); b.appendChild(r2);
    const md = [['keep', 'bez zmian'], ['on', 'Włącz'], ['off', 'Wyłącz']], pr = el('div'); pr.className = 'st-grid';
    pr.append(field('Przed walką PvP', sel(md, store.pvp, v => { store.pvp = v; save(); })), field('Przed walką PvE', sel(md, store.pve, v => { store.pve = v; save(); }))); b.appendChild(pr);
    b.appendChild(el('div', 'Zestawy ruchów', null, 'text-align:center;font-weight:bold;margin-top:4px'));
    const sr = el('div'); sr.className = 'st-row'; sr.style.gap = '4px';
    const ss = sel(store.sets.map(s => [s.id, s.name]), store.editing || (store.sets[0] && store.sets[0].id) || '', v => { store.editing = v; renderSettings(); });
    const del = el('button', '✕', () => { const s = store.sets.find(x => x.id === ss.value); if (!s) return; store.sets = store.sets.filter(x => x !== s); if (store.selected === s.id) store.selected = null; store.editing = null; save(); renderSettings(); updateWidget(); }); del.className = 'st-ic'; del.style.flex = 'none';
    const add = el('button', '+', () => { const s = { id: uid(), name: 'Nowy zestaw ' + (store.sets.length + 1), moves: [] }; store.sets.push(s); store.editing = s.id; if (!store.selected) store.selected = s.id; save(); renderSettings(); updateWidget(); }); add.className = 'st-ic'; add.style.cssText = 'flex:none;font-size:18px';
    sr.append(ss, del, add); b.appendChild(sr);
    const set = store.sets.find(s => s.id === ss.value);
    if (set) {
      b.appendChild(field('Nazwa zestawu', inp(set.name, v => { set.name = v || set.name; save(); renderSettings(); updateWidget(); })));
      b.appendChild(el('div', 'Lista ruchów', null, 'text-align:center;font-weight:bold'));
      set.moves.forEach((mv, i) => b.appendChild(moveCard(set, mv, i, renderSettings)));
      const ad = el('button', 'Dodaj ruch', () => { const mv = { skill: '', cooldown: 0, limit: 0, cond: { type: 'none', group: 'self' }, group: 'self', method: { type: 'priority' } }; set.moves.push(mv); save(); renderSettings(); openEditor(set, mv); }); ad.className = 'st-btn'; b.appendChild(ad);
    } else b.appendChild(el('div', 'Brak zestawów – kliknij „+”.', null, 'opacity:.6;text-align:center'));
    const cal = el('details', null, null, 'border-top:1px solid #fff2;padding-top:4px'); cal.appendChild(el('summary', 'Kalibracja (diagnostyka walki)', null, 'cursor:pointer;opacity:.7'));
    const cb = el('div', null, null, 'display:flex;flex-direction:column;gap:5px;margin-top:5px');
    cb.append(el('div', 'W trakcie walki: „Zrzut walki” (wynik w schowku i konsoli F12) – wklej autorowi. „Podsłuch” zapisuje komendy wysyłane przy ręcznym ruchu.', null, 'opacity:.6;font-size:11px'));
    [['Zrzut umiejętności', () => { const r = skillsProbe(); try { navigator.clipboard.writeText(r); } catch (err) {} log('zrzut umiejętności w konsoli i schowku'); }], ['Zrzut walczących', () => { const r = warriorDump(); try { navigator.clipboard.writeText(r); } catch (err) {} log('zrzut walczących w schowku'); }], ['Zrzut walki', () => { const r = probe(); try { navigator.clipboard.writeText(r); } catch (err) {} log('zrzut w konsoli i schowku'); }], ['Podsłuch ON/OFF', () => log(learning ? learn(false) : learn(true))], ['Pokaż komendy', () => log(JSON.stringify(learned()))]].forEach(([t, f]) => { const x = el('button', t, f); x.className = 'st-btn'; cb.appendChild(x); });
    logEl = el('pre', '', null, 'margin:0;white-space:pre-wrap;opacity:.7;font:10px monospace'); cb.appendChild(logEl); cal.appendChild(cb); b.appendChild(cal);
  }
  function buildWidget() {                                                               // małe okno „Spell Trigger” widoczne w walce
    const w = win('Spell Trigger', 'right:14px;top:70px;width:230px'); widget = w; wRefs = {};
    const dot = el('button', null, () => { store.active = !store.active; save(); updateWidget(); }); dot.type = 'button'; dot.className = 'st-dot'; dot.title = 'Aktywny / nieaktywny'; w.h.insertBefore(dot, w.t);
    const mn = el('button', '⤡', () => { store.minimized = !store.minimized; save(); updateWidget(); }); mn.className = 'st-ic'; const cl = el('button', '✕', () => { store.widgetOpen = false; store.hideNow = true; save(); updateWidget(); settingsRender && settingsRender(); }); cl.className = 'st-ic';
    w.h.append(mn, cl);
    wRefs.dot = dot; wRefs.sel = el('div'); wRefs.rep = el('div'); wRefs.q = el('div', '', null, 'text-align:center;font-weight:bold;font-size:11px');
    w.body.append(wRefs.sel, wRefs.rep, wRefs.q);
    document.body.appendChild(w.w); dragOf(w.w, w.h, (x, y, moved) => { if (moved) { store.pos = [x, y]; save(); } });
    if (store.pos) { w.w.style.left = store.pos[0] + 'px'; w.w.style.top = store.pos[1] + 'px'; w.w.style.right = 'auto'; }
  }
  function updateWidget() {
    if (!widget) return;
    const vis = !store.hideNow && (store.widgetOpen || (store.showInBattle && adapter.inBattle()));
    widget.w.style.display = vis ? 'block' : 'none'; widget.body.style.display = store.minimized ? 'none' : 'flex';
    wRefs.dot.className = 'st-dot' + (store.active ? ' on' : '');
    if (store.minimized || !vis) return;
    const key = JSON.stringify([store.sets.map(s => [s.id, s.name]), store.selected, store.repeat]);
    if (wRefs.key !== key) {
      wRefs.key = key; wRefs.sel.textContent = ''; wRefs.rep.textContent = '';
      wRefs.sel.appendChild(field('Wybrany zestaw', sel([['', '— brak —']].concat(store.sets.map(s => [s.id, s.name])), store.selected || '', v => { store.selected = v || null; save(); })));
      const rep = el('div'); rep.className = 'st-row'; const rb = el('button', 'Wyczyść', () => { store.queue.length = 0; updateWidget(); }); rb.className = 'st-btn st-red';
      rep.append(el('span', 'Powtarzaj', null, 'flex:none'), toggle(store.repeat, v => { store.repeat = v; save(); }), rb); wRefs.rep.appendChild(rep);
    }
    wRefs.q.textContent = 'Planowane ruchy: ' + (store.queue.length ? store.queue.map(q => q.skill).join(', ') : 'brak');
  }

  const ST = window.SpellTrigger = { logic: Logic, adapter, store, probe, skillsProbe, readSkills, battleSnap, battleDiff, battleWatch, battleWatchLog, warriorDump, learn, learned, step, why, history: () => hist.join('\n'), skillDur, buffDump, buffNames, decodeBuffs, dataTap, dataTapLog, render: () => settingsRender && settingsRender(), mem: () => mem };
  const start = (a) => {
    api = a; dragFn = a.drag;
    const saved = api.storage.get('state', null);
    if (saved) { Object.assign(store, saved); if (saved.castCmd) adapter.cfg.castCmd = saved.castCmd; }
    if (!styled) { styled = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
    setAlpha(); settingsRoot = api.container; settingsRoot.classList.add('st-in'); settingsRoot.style.font = '12px sans-serif'; settingsRoot.style.color = '#e8e8ee'; settingsRender = renderSettings; renderSettings();
    buildWidget(); updateWidget();
    let wasIn = false;
    setInterval(() => { if (Date.now() - (skillCache.tried || 0) > (skillCache.list.length ? 15000 : 3000)) { skillCache.tried = Date.now(); try { readSkills(true); } catch (err) {} }
      try {
        const inb = adapter.inBattle();
        if (inb && !wasIn) { store.hideNow = false; adapter.turnOf = {}; adapter.src = {}; adapter.pend = {}; adapter.slowBase = {}; adapter.slowOwn = {}; adapter.seq = ''; adapter.curId = null; const m = adapter.battleType ? adapter.battleType() : 'pve'; const v = m === 'pvp' ? store.pvp : store.pve; if (v === 'on') store.active = true; if (v === 'off') store.active = false; mem = newMem(); lastTurn = null; save(); }
        wasIn = inb; updateWidget(); step();
      } catch (err) { console.warn('[ST]', err); }
    }, 300);
  };
  if (window.MargoPanel) window.MargoPanel.register({ id: 'spelltrigger', name: 'Spell Trigger', version: '0.2', description: 'Warunkowanie ruchów w walce: zestawy, kolejka, warunki i cele.', init: start });
  else if (typeof module !== 'undefined') module.exports = Logic;
})();
