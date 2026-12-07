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
// „brak efektu” + czas trwania liczony w turach CELU: gracz robi wiele ruchów na turę wroga, slow może pochodzić z innego źródła (krytyk)
{ const E = (t, fx) => W({ id: 30, effects: fx || {}, turns: t }); const S = { moves: [{ skill: 'S', cooldown: 0, limit: 0, cond: { type: 'no_effect', group: 'enemy', effect: 'slow', turns: 8 }, group: 'enemy', method: { type: 'priority' } }] };
  const mm = L.newMem(), cast = en => { mm.turn++; const st = { allies: [me], enemies: [en] }, r = L.chooseFromSet(S, st, mm); if (r) { L.recordUse(mm, r.idx); L.markCast(mm, r.idx, S.moves[r.idx], st); } return !!r; };
  ok(cast(E(0, { slow: 1 })), 'czas trwania: pierwszy rzut (jeszcze nie rzucano, slow z krytyka)');
  ok(!cast(E(0, { slow: 1 })) && !cast(E(0, { slow: 1 })) && !cast(E(1, { slow: 1 })) && !cast(E(1, { slow: 1 })) && !cast(E(1, { slow: 1 })), 'czas trwania: gracz robi wiele ruchów na 1 turę wroga – nie rzuca ponownie');
  ok(!cast(E(7, { slow: 1 })), 'czas trwania: po 7 turach wroga efekt jeszcze trwa');
  ok(cast(E(8, { slow: 1 })), 'czas trwania: po 8 turach wroga rzuca ponownie mimo slow z krytyka');
  ok(!cast(E(9, { slow: 1 })) && cast(E(10, {})), 'czas trwania: slow zszedł (np. rozproszony) – rzuca od razu'); }
// tury wroga z logu walki (nagranie z gry): odpowiedź wroga w pakiecie ruchu gracza, tspell+obrażenia = 1 akcja, DOT i leczenie bez akcji, utrata tury
{ const en = id => id === '-270804', name = n => n === 'Test - elita III M' ? '-270804' : null, c = ls => L.enemyActions(ls, en, name)['-270804'] || 0;
  ok(c(['151759=100.00;-270804=99.80;tspell=Szadź;skillId=123;allslow_per=14', '-270804=99.80;151759=99.54;+dmgc=5388;+acdmg=42', '151759=100.00;0;heal=208']) === 1, 'log: Szadź gracza + odpowiedź wroga = 1 tura wroga');
  ok(c(['151759=100.00;-270804=99.80;tspell=Porażenie;skillId=70', '151759=100.00;-270804=99.49;+crit;+critslow_per=10;+dmgl=15105']) === 0, 'log: ruch gracza (tspell + obrażenia) nie liczy się jako tura wroga');
  ok(c(['151759=100.00;-270804=96.66;+dmgl=6650', '-270804=94.36;0;light=9825', '0;0;txt=Test - elita III M - utrata tury']) === 1, 'log: DOT bez akcji; „utrata tury” = 1 tura');
  ok(c(['-270804=90.00;151759=99.00;tspell=Cios;skillId=9', '-270804=90.00;151759=98.00;+dmgl=100', '-270804=90.00;151759=97.00;+dmgl=100']) === 2, 'log: dwie akcje wroga w jednym pakiecie (czar + zwykły atak)'); }
// Szadź stackuje się do 2 źródeł (2 magów): „Min. efektów” = ile efektów ma być na wrogu, rozróżniamy które jest MOJE
{ const mk = min => ({ moves: [{ skill: '123', cooldown: 0, limit: 0, cond: { type: 'no_effect', group: 'enemy', effect: 'slow', min, turns: 8 }, group: 'enemy', method: { type: 'priority' } }] });
  const go = (S, en) => !!L.chooseFromSet(S, { me, allies: [me], enemies: [en] }, L.newMem());
  const mine = { skill: '123', caster: String(me.id), at: 0 }, other = { skill: '123', caster: '77', at: 0 };
  const E = (turns, src) => W({ id: 50, turns, effects: { slow: 1 }, src });
  ok(!go(mk(1), E(3, [mine])), 'min 1: moja Szadź trwa – nie rzuca');
  ok(!go(mk(2), E(3, [mine])), 'min 2: moja Szadź trwa, drugiego maga brak – nie rzuca drugi raz (nie da się dołożyć własnej)');
  ok(go(mk(2), E(3, [other])), 'min 2: jest tylko cudza Szadź – rzuca (moja jej nie ma)');
  ok(!go(mk(1), E(3, [other])), 'min 1: cudza Szadź wystarcza');
  ok(!go(mk(2), E(3, [mine, other])), 'min 2: dwie Szadzie (moja + cudza) – nie rzuca');
  ok(go(mk(2), E(9, [mine, other])), 'min 2: obie wygasły po 8 turach wroga – rzuca');
  ok(go(mk(2), E(9, [mine, { skill: '123', caster: '77', at: 4 }])), 'min 2: moja wygasła, cudza jeszcze trwa – rzuca moją');
  ok(go(mk(1), W({ id: 50, turns: 3, effects: {}, src: [mine] })), 'oczyszczone ze spowolnień (brak statusu) – rzuca mimo znacznika'); }
// log: kto rzucił Szadź (źródła efektu)
{ const casts = []; L.parseLog(['151759=100.00;-270804=99.80;tspell=Szadź;skillId=123;allslow_per=14', '77=100.00;-270804=99.80;tspell=Szadź;skillId=123;allslow_per=14', '-270804=99.80;151759=99.54;+dmgc=5388'], { isEnemy: id => id === '-270804', onCast: c => casts.push(c) });
  ok(casts.length === 2 && casts[0].caster === '151759' && casts[1].caster === '77' && casts[0].all && casts[0].skill === '123', 'log: źródła Szadzi – mój rzut i rzut drugiego maga rozróżnione'); }
// przygotowywany atak wroga (pole super_cast z gry: {name, turn, total_turns})
{ const p = L.prepOf({ super_cast: { name: 'Kamienne zdeptanie', turn: 2, total_turns: 3 } });
  ok(p && p.name === 'Kamienne zdeptanie' && p.phase === 67, 'super_cast 2/3 → przygotowuje, faza 67%');
  ok(L.prepOf({ super_cast: null }) === null && L.prepOf({}) === null, 'brak super_cast → nie przygotowuje');
  const full = W({ id: 71, name: 'Pelny', prof: 'w', preparing: L.prepOf({ super_cast: { name: 'Kamienne zdeptanie', turn: 3, total_turns: 3 } }) });
  ok(!L.condMet({ type: 'preparing', group: 'enemy' }, { me, allies: [me], enemies: [full] }) && !L.condMet({ type: 'preparing', group: 'enemy', attack: 'Kamienne zdeptanie' }, { me, allies: [me], enemies: [full] }), 'atak załadowany na 100% – nie da się przerwać, warunek nie');
  ok((L.pickTarget({ type: 'interrupt' }, 'enemy', { me, allies: [me], enemies: [full, W({ id: 72, name: 'Przerywalny', prof: 'w', preparing: L.prepOf({ super_cast: { name: 'X', turn: 1, total_turns: 3 } }) })] }) || {}).id === 72, 'cel „przerwij atak” pomija atak załadowany na 100%');
  const boss = W({ id: 70, name: 'Barbatos', prof: 'w', preparing: p }), st2 = { me, allies: [me], enemies: [boss, e1] };
  ok(L.condMet({ type: 'preparing', group: 'enemy' }, st2), 'warunek „przygotowuje atak” spełniony');
  ok(L.condMet({ type: 'preparing', group: 'enemy', attack: 'Kamienne zdeptanie' }, st2) && !L.condMet({ type: 'preparing', group: 'enemy', attack: 'Inny' }, st2), 'warunek z nazwą ataku');
  ok(!L.condMet({ type: 'preparing', group: 'enemy' }, { me, allies: [me], enemies: [e1] }), 'brak przygotowania → warunek nie');
  ok((L.pickTarget({ type: 'interrupt' }, 'enemy', st2) || {}).id === 70, 'cel „przerwij atak” wybiera przygotowującego'); }
console.log(fail ? fail + ' BŁĘDÓW' : 'wszystko OK'); process.exit(fail ? 1 : 0);
