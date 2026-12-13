const L = require('../mods/elite2/elite2.js'); const assert = require('assert');
assert.strictEqual(L.MON.length, 108);
assert(Math.abs(L.respawnSec(100, 3) - 284.3) < 0.1);
assert(Math.abs(L.respawnSec(300, 1) - L.respawnSec(200, 1)) < 1e-9);              // lvl > 200 liczone jak 200
const m = L.mon(63628), cs = [{ id: 1, nick: 'a', lvl: 250 }, { id: 2, nick: 'b', lvl: 300 }, { id: 3, nick: 'c', lvl: 402 }];
assert.deepStrictEqual(L.eligible(cs, m, 36).map(c => c.id), [2, 3]);                    // 250 < 300 odpada; 402 liczy się jak 300
assert.strictEqual(L.pick(cs, m, 36).id, 2); assert.strictEqual(L.pick(cs, m, 36, 3).id, 3); assert.strictEqual(L.pick(cs, m, 36, 1).id, 2);   // wskazana, ale niepasująca → auto
const ch = [{ id: 7, lvl: 167 }, { id: 8, lvl: 190 }], e = L.mon(278190);                  // Leśne Widmo lvl 92 – brak (167−92 = 75 > 36)
assert.strictEqual(L.pick(ch, e, 36), null); const e2 = L.mon(15835);                      // Centaur Zyfryd 99 – też poza zakresem
assert.strictEqual(L.pick(ch, L.mon(342484), 36).id, 8);                                    // Ogr Stalowy Pazur 183: tylko 190 (167 < 183)
const ov = L.MON.find(x => x[2] === 160);                                                   // elita 160: pasuje i 167, i 190 → wybór ręczny
assert.deepStrictEqual(L.eligible(ch, ov, 36).map(c => c.id), [7, 8]); assert.strictEqual(L.pick(ch, ov, 36, 8).id, 8);
const t = 1e12; assert.strictEqual(L.status(null, 100, 3, t).s, 'unknown'); assert.strictEqual(L.status(t - 100e3, 100, 3, t).s, 'down');
assert.strictEqual(L.status(t - 270e3, 100, 3, t).s, 'soon'); assert.strictEqual(L.status(t - 400e3, 100, 3, t).s, 'up');
const lg = L.parseLoot([{ mob: 'Zorin', nick: 'x', time: t / 1000 }, { mob: 'Inny', time: 1 }], m); assert.strictEqual(lg.length, 1);
const tm = L.parseTimers([{npc:{name:'Zorin'},minSpawnTime:'2026-12-13T10:00:00Z',maxSpawnTime:'2026-12-13T10:10:00Z'}], m); assert.strictEqual(tm.max-tm.min, 600000);
const tt = L.parseTimerTiles([{ key: 'nyras-timer_63628:zorin', text: '[E2] Zorin 7 00:00:41', players: 0 }, { key: 'nyras-timer_54526:tepeyollotl', text: '[H] Tepeyollotl -00:09:55' }, { key: 'nyras-manual_X_nyras_999', text: 'x 00:11:09' }]);
assert.deepStrictEqual(tt['63628'], { sec: 41, players: 0 }); assert.strictEqual(tt['54526'].sec, -595); assert.strictEqual(Object.keys(tt).length, 2);
assert.deepStrictEqual(L.range(402, 36), [250, 300]); assert.deepStrictEqual(L.range(167, 36), [131, 167]); assert.deepStrictEqual(L.range(299, 36), [263, 299]);
const big = [{ id: 9, lvl: 402 }]; assert.strictEqual(L.pick(big, L.MON.find(x => x[2] === 250), 36).id, 9); assert.strictEqual(L.pick(big, L.MON.find(x => x[2] === 226), 36), null); assert.strictEqual(L.pick(big, L.mon(63628), 36).id, 9);
console.log('Elita II: wszystko OK');
