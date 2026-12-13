const L = require('../mods/elite2/elite2.js'); const assert = require('assert');
assert.strictEqual(L.MON.length, 108);
assert(Math.abs(L.respawnSec(100, 3) - 284.3) < 0.1);
assert(Math.abs(L.respawnSec(300, 1) - L.respawnSec(200, 1)) < 1e-9);              // lvl > 200 liczone jak 200
const m = L.mon(63628), cs = [{ id: 1, nick: 'a', lvl: 250 }, { id: 2, nick: 'b', lvl: 320 }, { id: 3, nick: 'c', lvl: 330 }];
assert.strictEqual(L.pick(cs, m, 13, 'lowest').id, 2); assert.strictEqual(L.pick(cs, m, 13, 'highest').id, 3); assert.strictEqual(L.pick(cs, m, 40, 'lowest'), null);
const t = 1e12; assert.strictEqual(L.status(null, 100, 3, t).s, 'unknown'); assert.strictEqual(L.status(t - 100e3, 100, 3, t).s, 'down');
assert.strictEqual(L.status(t - 270e3, 100, 3, t).s, 'soon'); assert.strictEqual(L.status(t - 400e3, 100, 3, t).s, 'up');
const lg = L.parseLoot([{ mob: 'Zorin', nick: 'x', time: t / 1000 }, { mob: 'Inny', time: 1 }], m); assert.strictEqual(lg.length, 1);
const tm = L.parseTimers([{npc:{name:'Zorin'},minSpawnTime:'2026-12-13T10:00:00Z',maxSpawnTime:'2026-12-13T10:10:00Z'}], m); assert.strictEqual(tm.max-tm.min, 600000);
console.log('Elita II: wszystko OK');
