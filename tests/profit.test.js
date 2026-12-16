const assert = require('node:assert/strict');
const calculateProfit = require('../js/profit.js');
const example = {
  orders: 1000, settlement: 500, product: 200, returnFee: 100,
  packaging: 15, ads: 25, cancelRate: 10, rtoRate: 10,
  returnRate: 20, lossRate: 50
};
const run = changes => calculateProfit({...example, ...changes});
const result = run();
assert.deepEqual([result.kept, result.returned, result.rto, result.cancelled, result.lost],
  [648, 162, 90, 100, 81]);
assert.equal(result.profit, 12600000);
assert.equal(result.perOrder, 12600000 / 1000);
assert.equal(run({orders: 0}).perOrder, null);
assert.equal(run({cancelRate: 100}).perOrder, 0);
assert.equal(result.rtoCost, 360000);
assert.equal(run({lossRate: 0}).profit, 14220000);
assert.equal(run({cancelRate: 100}).expenses, 0);
assert.equal(run({rtoRate: 100}).profit, -900 * 4000);
assert.equal(run({orders: 0}).margin, null);
assert.equal(run({returnRate: 100}).perSale, null);
const {ratesFromCounts} = calculateProfit;
const counts = {orders: 100, cancelled: 10, rto: 9, returned: 27};
assert.deepEqual(ratesFromCounts(counts), {cancelRate: 10, rtoRate: 10, returnRate: 33.33});
assert.equal(run(counts).kept, 54);
assert.equal(run(counts).lost, 14);
assert.equal(run({orders: 100000, cancelled: 1, rto: 1, returned: 1}).kept, 99997);
assert.equal(ratesFromCounts({...counts, cancelled:100, rto:0, returned:0}).returnRate, null);
console.log('Profit tests passed');
