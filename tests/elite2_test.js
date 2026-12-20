const L = require('../mods/elite2/elite2.js'); const assert = require('assert');
assert.strictEqual(L.MON.length, 195); assert.strictEqual(new Set(L.MON.map(m => m[0])).size, 195); assert(L.LOCS && Object.keys(L.LOCS).length >= 50);
assert(Math.abs(L.respawnSec(100, 3) - 284.3) < 0.1);
assert(Math.abs(L.respawnSec(300, 1) - L.respawnSec(200, 1)) < 1e-9);              // lvl > 200 liczone jak 200
const m = L.mon(63628), cs = [{ id: 1, nick: 'a', lvl: 250 }, { id: 2, nick: 'b', lvl: 300 }, { id: 3, nick: 'c', lvl: 402 }];
assert.deepStrictEqual(L.eligible(cs, m, 36).map(c => c.id), [2, 3]);                    // 250 < 300 odpada; 402 liczy się jak 300
assert.strictEqual(L.pick(cs, m, 36).id, 2); assert.strictEqual(L.pick(cs, m, 36, 3).id, 3); assert.strictEqual(L.pick(cs, m, 36, 1), null);   // wskazana, ale niepasująca/niedostępna → nikt inny
const ch = [{ id: 7, lvl: 167 }, { id: 8, lvl: 190 }], e = L.mon(278190);                  // Leśne Widmo lvl 92 – brak (167−92 = 75 > 36)
assert.strictEqual(L.pick(ch, e, 36), null); const e2 = L.mon(15835);                      // Centaur Zyfryd 99 – też poza zakresem
assert.strictEqual(L.pick(ch, L.mon(342484), 36).id, 8);                                    // Ogr Stalowy Pazur 183: tylko 190 (167 < 183)
const ov = L.MON.find(x => x[2] === 160);                                                   // elita 160: pasuje i 167, i 190 → wybór ręczny
assert.deepStrictEqual(L.eligible(ch, ov, 36).map(c => c.id), [7, 8]); assert.strictEqual(L.pick(ch, ov, 36, 8).id, 8);
const t = 1e12; assert.strictEqual(L.status(null, 100, 3, t).s, 'unknown'); assert.strictEqual(L.status(t - 100e3, 100, 3, t).s, 'down');
assert.strictEqual(L.status(t - 270e3, 100, 3, t).s, 'soon'); assert.strictEqual(L.status(t - 400e3, 100, 3, t).s, 'up');
const lg = L.parseLoot([{ mob: 'Zorin', nick: 'x', time: t / 1000 }, { mob: 'Inny', time: 1 }], m); assert.strictEqual(lg.length, 1);
const tm = L.parseTimers([{npc:{name:'Zorin'},minSpawnTime:'2026-12-13T10:00:00Z',maxSpawnTime:'2026-12-13T10:10:00Z'}], m); assert.strictEqual(tm.max-tm.min, 600000);
const tt = L.parseTimerTiles([{ key: 'nyras-timer_63628:zorin', text: '[E2] Zorin 7 00:00:41', players: 0, cls: 'll:text-foreground' }, { key: 'nyras-timer_54526:tepeyollotl', text: '[H] Tepeyollotl -00:09:55', cls: 'll:text-red-400/70' }, { key: 'nyras-timer_278129:morthen', text: '[E2] Morthen 1 · 00:00:05', cls: 'll:text-orange-300 x', players: 1 }, { key: 'nyras-manual_X_nyras_999', text: 'x 00:11:09' }]);
assert.deepStrictEqual(tt['63628'], { sec: 41, state: 'before', players: 0 }); assert.strictEqual(tt['54526'].state, 'over'); assert.strictEqual(tt['278129'].state, 'window'); assert.strictEqual(Object.keys(tt).length, 3);
console.log('Elita II: wszystko OK');

const mon272=[0,'x',272];
assert.deepStrictEqual(L.eligible([{id:1,lvl:271},{id:2,lvl:290}],mon272).map(c=>c.id),[2,1]);   // wyższa postać pierwsza, niższa (+10) też pasuje
assert.strictEqual(L.eligible([{id:3,lvl:262}],mon272).length,1); assert.strictEqual(L.eligible([{id:3,lvl:261}],mon272).length,0); assert.strictEqual(L.eligible([{id:3,lvl:309}],mon272).length,1); assert.strictEqual(L.eligible([{id:3,lvl:308}],mon272).length,1);
console.log('Elita II: zakres +10 OK');

assert.ok(L.tileMatches({key:'nyras-timer_63628:zorin',text:'[E2] Zorin 7 00:00:41'},L.mon(63628))); assert.ok(!L.tileMatches({key:'nyras-timer_63628:inny',text:'[E2] Inny 00:00:41'},L.mon(63628))); assert.ok(!L.tileMatches({key:'nyras-timer_1:zorin',text:'Zorin'},L.mon(63628)));
const w=L.mon(333058); assert.ok(L.tileMatches({key:'nyras-timer_333058:mistrz-worundriel',text:'[E2] Mistrz Worundriel 00:01:00'},w));
console.log('Elita II: dopasowanie kafelków OK');

const pt=L.parseTimerTiles([{key:'nyras-timer_227417:lusgrathera',text:'[E2] Lusgrathera Królowa Pramatka 100:01:47',cls:'ll:text-foreground'},{key:'nyras-timer_342484:ogr',text:'[E2] Ogr Stalowy Pazur 1·00:03:48',cls:''},{key:'nyras-timer_1:x',text:'[H] X -00:09:55',cls:''},{key:'nyras-timer_2:y',text:'[T] Y 07:52:13',cls:''}]);
assert.strictEqual(pt['227417'].sec,107); assert.strictEqual(pt['342484'].sec,228); assert.strictEqual(pt['1'].sec,-595); assert.strictEqual(pt['2'].sec,28333);
console.log('Elita II: parsowanie czasu z licznikiem graczy OK');
