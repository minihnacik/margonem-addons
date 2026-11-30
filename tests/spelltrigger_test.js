// Testy logiki Spell Trigger (node): node tests/spelltrigger_test.js
global.window = {};
const L = require('../mods/spelltrigger/spelltrigger.js');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('✗', m); } else console.log('✓', m); };
const W = (o) => Object.assign({ id: Math.random(), name: 'x', ally: false, prof: 'w', lvl: 10, hp: 100, mana: 100, energy: 100, effects: {}, armorBroken: false, combo: 0, disabled: false, preparing: null, alive: true }, o);
const me = W({ id: 1, name: 'Ja', ally: true, prof: 'm' }), ally = W({ id: 2, name: 'Healer', ally: true, prof: 'p', hp: 30 });
const e1 = W({ id: 10, name: 'Orc', prof: 'w', hp: 80, lvl: 20 }), e2 = W({ id: 11, name: 'Mag', prof: 'm', hp: 20, lvl: 15, effects: { stun: 1 }, disabled: true }), e3 = W({ id: 12, name: 'Łuk', prof: 'h', hp: 55, lvl: 30, armorBroken: true });
const st = { me, allies: [me, ally], enemies: [e1, e2, e3] };
// warunki
ok(L.condMet({ type: 'none' }, st), 'brak = zawsze');
ok(L.condMet({ type: 'hp_below', group: 'enemy', pct: 30 }, st), 'zdrowie poniżej 30% u wroga (Mag 20%)');
ok(!L.condMet({ type: 'hp_below', group: 'enemy', pct: 30, min: 2 }, st), 'min. 2 celów poniżej 30% – nie');
ok(L.condMet({ type: 'hp_below', group: 'ally', pct: 50 }, st), 'sojusznik poniżej 50%');
ok(L.condMet({ type: 'hp_above', group: 'enemy', pct: 50, min: 2 }, st), '2 wrogów powyżej 50%');
ok(L.condMet({ type: 'effect', group: 'enemy', effect: 'stun' }, st), 'aktywny efekt stun');
ok(L.condMet({ type: 'no_effect', group: 'enemy', effect: 'stun', min: 2 }, st), 'brak efektu stun u 2 wrogów');
ok(L.condMet({ type: 'armor', group: 'enemy', armor: true }, st), 'pancerz zniszczony');
ok(!L.condMet({ type: 'armor', group: 'enemy', armor: true, min: 2 }, st), 'pancerz zniszczony min 2 – nie');
ok(L.condMet({ type: 'disabled', group: 'enemy' }, st), 'unieszkodliwiony');
ok(L.condMet({ type: 'has_prof', group: 'enemy', profs: 'mh' }, st), 'istnieje profesja m/h');
ok(L.condMet({ type: 'has_prof', group: 'enemy', profs: 'w', count: 1 }, st) && !L.condMet({ type: 'has_prof', group: 'enemy', profs: 'w', count: 2 }, st), 'liczba profesji');
ok(L.condMet({ type: 'no_prof', group: 'enemy', profs: 'b' }, st), 'brak profesji b');
ok(!L.condMet({ type: 'preparing', group: 'enemy' }, st), 'nikt nie przygotowuje ataku');
const e4 = W({ id: 13, preparing: { name: 'Cios', phase: 50 } });
ok(L.condMet({ type: 'preparing', group: 'enemy' }, { allies: [me], enemies: [e4] }), 'przygotowuje (dowolna faza ≠100)');
ok(!L.condMet({ type: 'preparing', group: 'enemy' }, { allies: [me], enemies: [W({ preparing: { name: 'Cios', phase: 100 } })] }), 'faza 100% pominięta');
ok(L.condMet({ type: 'preparing', group: 'enemy', attack: 'Cios' }, { allies: [me], enemies: [e4] }) && !L.condMet({ type: 'preparing', group: 'enemy', attack: 'Inny' }, { allies: [me], enemies: [e4] }), 'przygotowuje – po nazwie');
ok(L.condMet({ type: 'random', pct: 50 }, st, () => 0.2) && !L.condMet({ type: 'random', pct: 50 }, st, () => 0.7), 'losowo');
ok(L.condMet({ type: 'combo', group: 'enemy', value: 3 }, { allies: [], enemies: [W({ combo: 4 })] }), 'punkty kombinacji');
// cele
ok(L.pickTarget({ type: 'priority', profs: 'hm' }, 'enemy', st) === e3, 'priorytet: łowca przed magiem');
ok(L.pickTarget({ type: 'hp_below', pct: 90 }, 'enemy', st) === e2, 'najmniej zdrowia poniżej 90%');
ok(L.pickTarget({ type: 'hp_above', pct: 10 }, 'enemy', st) === e1, 'najwięcej zdrowia powyżej 10%');
ok(L.pickTarget({ type: 'lvl_min' }, 'enemy', st) === e2 && L.pickTarget({ type: 'lvl_max' }, 'enemy', st) === e3, 'najniższy/najwyższy poziom');
ok(L.pickTarget({ type: 'armor', armor: true }, 'enemy', st) === e3, 'cel z pancerzem zniszczonym');
ok(L.pickTarget({ type: 'id', id: 11 }, 'enemy', st) === e2 && L.pickTarget({ type: 'name', name: 'orc' }, 'enemy', st) === e1, 'cel po id / nazwie');
ok(L.pickTarget({ type: 'hp_below', pct: 50 }, 'ally', st) === ally, 'sojusznik z najmniejszym zdrowiem');
ok(L.pickTarget({ type: 'priority', profs: 'm' }, 'ally', st) === me, 'sojusznikiem jest też postać gracza');
// zestaw: kolejność, limit, odnowienie
const set = { moves: [
  { skill: 'heal', limit: 0, cooldown: 0, cond: { type: 'hp_below', group: 'ally', pct: 40 }, group: 'ally', method: { type: 'hp_below', pct: 40 } },
  { skill: 'curse', limit: 1, cooldown: 0, cond: { type: 'none' }, group: 'enemy', method: { type: 'lvl_max' } },
  { skill: 'bolt', limit: 0, cooldown: 2, cond: { type: 'none' }, group: 'enemy', method: { type: 'hp_below', pct: 90 } } ] };
const mem = L.newMem(); mem.turn = 1;
let r = L.chooseFromSet(set, st, mem); ok(r.skill === 'heal' && r.target === ally, 'zestaw: pierwszy ruch spełniony (leczenie)');
const st2 = { allies: [me, W({ id: 2, ally: true, hp: 90 })], enemies: st.enemies };
r = L.chooseFromSet(set, st2, mem); ok(r.skill === 'curse' && r.target === e3, 'zestaw: dalej klątwa na najwyższym poziomie'); L.recordUse(mem, r.idx);
mem.turn = 2; r = L.chooseFromSet(set, st2, mem); ok(r.skill === 'bolt', 'limit 1 wyczerpany → następny ruch'); L.recordUse(mem, r.idx);
mem.turn = 3; r = L.chooseFromSet(set, st2, mem); ok(r === null, 'odnowienie 2: 1. kolejny ruch zablokowany');
mem.turn = 4; r = L.chooseFromSet(set, st2, mem); ok(r === null, 'odnowienie 2: 2. kolejny ruch zablokowany');
mem.turn = 5; r = L.chooseFromSet(set, st2, mem); ok(r && r.skill === 'bolt', 'po odnowieniu ruch wraca (3. ruch po użyciu)');
// scenariusz użytkownika: T(cd3) Z(cd1) N(cd0) → T Z N Z T Z N Z T
{ const m = (s, cd) => ({ skill: s, cooldown: cd, limit: 0, cond: { type: 'none' }, group: 'enemy', method: { type: 'lvl_max' } }); const S = { moves: [m('T', 3), m('Z', 1), m('N', 0)] }, mm = L.newMem(), o = [];
  for (let t = 1; t <= 9; t++) { mm.turn = t; const x = L.chooseFromSet(S, { allies: [me], enemies: [e1] }, mm); L.recordUse(mm, x.idx); o.push(x.skill); }
  ok(o.join(' ') === 'T Z N Z T Z N Z T', 'cooldowny jak w opisie użytkownika: ' + o.join(' ')); }
r = L.chooseFromSet(set, st2, L.newMem(), (s) => s !== 'curse'); ok(r.skill === 'bolt', 'can() (np. mana) pomija niemożliwy ruch');
r = L.chooseFromSet({ moves: [{ skill: 'x', cond: { type: 'preparing', group: 'enemy' }, group: 'enemy', method: { type: 'interrupt' } }] }, { allies: [me], enemies: [e4] }, L.newMem());
ok(r && r.yield, 'przerwij atak → ruch oddany graczowi');
// kolejka
const q = [{ skill: 'a' }, { skill: 'b' }];
let m1 = L.nextFromQueue(q, st, null, false); ok(m1.skill === 'a' && q.length === 1, 'kolejka: pierwszy ruch i usunięcie');
const q2 = [{ skill: 'a' }]; m1 = L.nextFromQueue(q2, st, () => false, true); ok(m1 === null && q2.length === 1, 'kolejka: porażka → gracz; „powtarzaj” zostawia ruch');
const lowMe = W({ id: 1, ally: true, hp: 25 }); const stS = { me: lowMe, allies: [lowMe, ally], enemies: [e1] };
ok(L.condMet({ type: 'hp_below', group: 'self', pct: 30 }, stS) && !L.condMet({ type: 'hp_below', group: 'self', pct: 30 }, { me, allies: [me], enemies: [] }), 'warunek „dotyczy: gracz”');
ok(L.pickTarget({ type: 'priority' }, 'self', stS) === lowMe, 'cel: gracz');
// „brak efektu” + czas trwania: slow z innego źródła (krytyk) nie blokuje odnowienia Szadzi po N turach
{ const slowed = W({ id: 30, effects: { slow: 1 } }), clean = W({ id: 31 }); const S = { moves: [{ skill: 'S', cooldown: 0, limit: 0, cond: { type: 'no_effect', group: 'enemy', effect: 'slow', turns: 8 }, group: 'enemy', method: { type: 'priority' } }] };
  const mm = L.newMem(), cast = (t, en) => { mm.turn = t; const r = L.chooseFromSet(S, { allies: [me], enemies: [en] }, mm); if (r) L.recordUse(mm, r.idx); return !!r; };
  ok(cast(1, slowed), 'czas trwania: pierwszy rzut (nie użyto jeszcze)');
  ok(!cast(2, slowed) && !cast(5, slowed) && !cast(9, slowed), 'czas trwania: slow na wrogu i < 8 tur od rzutu – nie rzuca');
  ok(cast(3, clean), 'czas trwania: slow zszedł wcześniej – rzuca od razu');
  ok(!cast(11, slowed) && cast(12, slowed), 'czas trwania: slow z krytyka nadal jest, ale minęło >8 tur od rzutu – rzuca (tury 4–11 blokada)'); }

console.log(fail ? fail + ' BŁĘDÓW' : 'wszystko OK'); process.exit(fail ? 1 : 0);
