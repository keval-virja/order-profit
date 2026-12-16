'use strict';

function ratesFromCounts({orders, cancelled, rto, returned}) {
  const shipped = orders - cancelled;
  const delivered = shipped - rto;
  const rate = (count, base) => base ? Number((100 * count / base).toFixed(2)) : null;
  return {
    cancelRate: rate(cancelled, orders),
    rtoRate: rate(rto, shipped),
    returnRate: rate(returned, delivered)
  };
}

// Use exact counts when available. Displayed rates are rounded.
function calculateProfit(input) {
  const count = (base, percent) => Math.round(base * percent / 100);
  const cancelled = input.cancelled ?? count(input.orders, input.cancelRate);
  const shipped = input.orders - cancelled;
  const rto = input.rto ?? count(shipped, input.rtoRate);
  const delivered = shipped - rto;
  const returned = input.returned ?? count(delivered, input.returnRate);
  const kept = delivered - returned;
  const lost = count(returned, input.lossRate);

  // Use paise for all monetary arithmetic.
  const cost = (units, price) => units * Math.round(price * 100);
  const revenue = cost(kept, input.settlement);
  const costs = [
    ['Product cost', kept, input.product],
    ['Packaging', shipped, input.packaging],
    ['Advertising', shipped, input.ads],
    ['Return charges', returned, input.returnFee],
    ['Lost products', lost, input.product]
  ].map(([name, units, price]) => ({name, units, price, amount: cost(units, price)}));
  const expenses = costs.reduce((sum, item) => sum + item.amount, 0);
  const profit = revenue - expenses;
  return {cancelled, shipped, rto, delivered, returned, kept, lost, costs,
    revenue, expenses, profit, margin: revenue ? profit * 100 / revenue : null,
    perOrder: input.orders ? profit / input.orders : null,
    perSale: kept ? profit / kept : null,
    rtoCost: cost(rto, input.packaging) + cost(rto, input.ads)};
}

if (typeof module !== 'undefined') {
  module.exports = calculateProfit;
  module.exports.ratesFromCounts = ratesFromCounts;
}
