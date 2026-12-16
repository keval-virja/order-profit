'use strict';

const get = id => document.getElementById(id);
const text = (id, value) => { get(id).textContent = value; };
const number = value => value.toLocaleString('en-IN');
const money = paise => paise == null ? '—' : (paise / 100).toLocaleString('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: paise % 100 ? 2 : 0,
  maximumFractionDigits: 2
});
const fields = [
  ['volume','orders','Total orders',1000,''],
  ['volume','cancelled','Cancelled orders',100,''],
  ['volume','rto','RTO orders',90,''],
  ['volume','returned','Customer returns',162,''],
  ['prices','settlement','Bank settlement',500,'₹','Per retained sale'],
  ['prices','product','Product cost',200,'₹'],
  ['prices','returnFee','Return charge',100,'₹','Per customer return'],
  ['prices','packaging','Packaging',15,'₹','Per shipped order'],
  ['prices','ads','Advertising',25,'₹','Per shipped order'],
  ['rates','cancelRate','Cancellation',10,'%','Of total orders'],
  ['rates','rtoRate','RTO',10,'%','Of shipped orders'],
  ['rates','returnRate','Customer returns',20,'%','Of delivered orders'],
  ['rates','lossRate','Product loss',50,'%','Of customer returns']
];
const form = get('inputs');
const key = 'orderprofit.v1';
let saved;
try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
for (const [section,id,label,value,unit,hint] of fields) {
  const limit = unit === '%' ? 100 : unit ? 1000000 : 10000000;
  const icon = '<span>'+unit+'</span>';
  get(section).insertAdjacentHTML('beforeend', `<label for="${id}">${label}
    <span class="field">${unit==='₹'?icon:''}<input type="number" id="${id}" required
    inputmode="${unit?'decimal':'numeric'}" min="0" max="${limit}" step="${unit?0.01:1}" value="${value}">${unit==='%'?icon:''}</span>
    <small>${hint || ''}</small></label>`);
  if (Number.isFinite(saved?.[id])) get(id).value = saved[id];
}

const countIds = ['cancelled','rto','returned'];
const rateIds = ['cancelRate','rtoRate','returnRate'];
let report, latest;
let byCount = saved?.mode !== 'rates';
function setMode(counts, transfer = true) {
  if (transfer && counts && !byCount && latest) {
    for (const id of countIds) get(id).value = latest[id];
  }
  byCount = counts;
  get('countsMode').setAttribute('aria-pressed', String(counts));
  get('ratesMode').setAttribute('aria-pressed', String(!counts));
  for (const id of countIds) {
    get(id).disabled = !counts;
    get(id).closest('label').hidden = !counts;
  }
  for (const id of rateIds) {
    get(id).readOnly = counts;
    get(id).placeholder = counts ? '—' : '';
    if (!counts && !get(id).value) get(id).value = 0;
  }
  text('guide', counts ? 'Use completed orders. All orders except cancellations and RTO count as delivered.' : 'Enter your expected rates to forecast order counts.');
  text('rateTitle', counts ? 'Calculated rates and product loss' : 'Order rates');
  update();
}
get('countsMode').onclick = () => setMode(true);
get('ratesMode').onclick = () => setMode(false);

function update() {
  const input = {mode: byCount ? 'counts' : 'rates'};
  for (const [,id] of fields) {
    const field = get(id);
    field.removeAttribute('aria-invalid');
    if (!field.disabled && !field.readOnly) input[id] = field.valueAsNumber;
  }
  let invalid = form.querySelector('input:invalid');
  let message = invalid ? invalid.labels[0].firstChild.textContent.trim() + ' — ' + invalid.validationMessage : '';
  if (byCount) {
    const shipped = input.orders - input.cancelled;
    const checks = [
      ['cancelled',input.orders,'total orders'],
      ['rto',shipped,'shipped orders'],
      ['returned',shipped - input.rto,'delivered orders']
    ];
    let validCounts = ['orders', ...countIds].every(id => get(id).validity.valid);
    if (validCounts) {
      for (const [id,max,base] of checks) {
        if (input[id] <= max) continue;
        invalid = get(id);
        message = invalid.labels[0].firstChild.textContent.trim() + ' cannot exceed ' + number(max) + ' ' + base + '.';
        validCounts = false;
        break;
      }
    }
    if (validCounts) Object.assign(input, ratesFromCounts(input));
    for (const id of rateIds) get(id).value = input[id] ?? '';
  }
  get('export').disabled = !!invalid;
  get('results').hidden = !!invalid;
  text('error', message);
  if (invalid) {
    invalid.setAttribute('aria-invalid','true');
    text('state','Check inputs');
    return;
  }
  try { localStorage.setItem(key,JSON.stringify(input)); text('state','Saved locally'); }
  catch { text('state','Live estimate'); }
  const r = calculateProfit(input);
  latest = r;
  text('profitLabel', r.profit < 0 ? 'Estimated net loss' : 'Estimated net profit');
  text('profit',money(r.profit));
  text('margin',r.margin == null ? 'Margin unavailable' : r.margin.toFixed(2)+'% margin');
  get('margin').classList.toggle('negative',r.profit<0);
  for (const id of ['revenue','expenses','perSale','perOrder']) text(id,money(r[id]));
  text('total',number(input.orders)+' orders');
  const groups = [['Kept sales',r.kept],['Returns',r.returned],['RTO',r.rto],['Cancelled',r.cancelled]];
  get('stack').innerHTML = groups.map(([,qty])=>`<div style="width:${100*qty/(input.orders||1)}%"></div>`).join('');
  get('legend').innerHTML = groups.map(([name,qty])=>`<div><i></i>${name}<b>${number(qty)}</b></div>`).join('');
  text('flow',number(r.shipped)+' shipped, '+number(r.delivered)+' delivered, including '+number(r.returned)+' customer returns.');
  text('loss',number(r.lost)+' units lost');
  get('items').innerHTML = r.costs.map(c=>`<tr><td>${c.name}</td><td>${number(c.units)} × ${money(Math.round(c.price*100))}</td><td>${money(c.amount)}</td></tr>`).join('');
  text('sum',money(r.expenses));
  text('rtoNote','Packaging and advertising include '+money(r.rtoCost)+' for RTO orders.');
  report = [['Metric','Value','Unit'],...fields.filter(([,id])=>!countIds.includes(id)).map(([,id,label,,unit])=>[label,input[id],unit==='₹'?'INR':unit||'orders']),
    ...groups.map(([label,n])=>[label,n,'orders']),['Shipped',r.shipped,'orders'],['Delivered',r.delivered,'orders'],['Lost units',r.lost,'units'],
    ...r.costs.map(c=>['Total '+c.name.toLowerCase(),c.amount/100,'INR']),
    ['RTO cost already included',r.rtoCost/100,'INR'],['Revenue',r.revenue/100,'INR'],['Expenses',r.expenses/100,'INR'],
    ['Profit',r.profit/100,'INR'],['Margin',r.margin?.toFixed(2)??'','%'],['Profit per order',r.perOrder==null?'':(r.perOrder/100).toFixed(2),'INR'],
    ['Profit per sale',r.perSale==null?'':(r.perSale/100).toFixed(2),'INR']];
}
form.addEventListener('input',update);
form.addEventListener('submit',e=>e.preventDefault());
get('reset').onclick = () => {
  if (confirm('Restore the original example values? This replaces your saved inputs.')) {form.reset();setMode(true,false);}
};
get('export').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([report.map(row=>row.join(',')).join('\r\n')],{type:'text/csv'}));
  link.download = 'order-profit.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
// Migrate previously saved percentage inputs without changing the order totals.
if (saved && !saved.mode) latest = calculateProfit(saved);
if (latest) byCount = false;
setMode(latest ? true : byCount);
