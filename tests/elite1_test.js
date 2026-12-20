const L = require('../mods/elite1/elite1.js'); const assert = require('assert');
assert.strictEqual(L.MON.length, 87);
assert.strictEqual(new Set(L.MON.map(m => m[0])).size, 87);                                   // unikalne ID potworów
assert(L.MON.every(m => m[2] >= 15 && m[2] <= 300 && m[3] > 0 && m[4] > 0 && m[5] > 0 && m[1] && m[6]));
const cerb = L.mon(222523); assert.strictEqual(cerb[1], 'Cerber'); assert.strictEqual(cerb[2], 30); assert.strictEqual(cerb[3], 5735);
assert(Math.abs(L.respawnSec(100, 3) - 284.3) < 0.1);
const cs = [{ id: 1, lvl: 66 }, { id: 2, lvl: 40 }];
assert.deepStrictEqual(L.eligible(cs, L.mon(36976), 36).map(c => c.id), [1]);                 // Tarrol Agze 65: 66 pasuje, 40 (40+10 < 65) nie
assert(L.LOCS && Object.keys(L.LOCS).length >= 50);
Object.keys(L.LOCS).forEach(id => assert(L.mon(id), 'LOCS: nieznany potwór ' + id));
console.log('Elita: wszystko OK');
