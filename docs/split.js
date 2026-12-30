// The money maths. No page code in here, so it can be tested on its own (tests/split.test.mjs).
// All balances are in Sri Lankan rupees (LKR); rates say how many rupees one unit of a currency buys.

export const CUR = {
  LKR: { sign: 'Rs ', dec: 0, name: 'Sri Lankan rupee' },
  USD: { sign: 'US$', dec: 2, name: 'US dollar' },
  CAD: { sign: 'CA$', dec: 2, name: 'Canadian dollar' },
  GBP: { sign: '£', dec: 2, name: 'British pound' },
  KWD: { sign: 'KD ', dec: 3, name: 'Kuwaiti dinar' },
};

// Starting rates, about right for late December 2026. The group can change them in the app.
export const RATES = { LKR: 1, USD: 334, CAD: 232, GBP: 425, KWD: 1066 };

export const rateOf = (rates, cur) => cur === 'LKR' ? 1 : (rates?.[cur] > 0 ? rates[cur] : RATES[cur] || 1);

export function money(amount, cur) {
  const c = CUR[cur] || CUR.LKR;
  // Show cents only when a rupee amount has them.
  const min = c.dec, max = cur === 'LKR' && Math.abs(amount % 1) > 0.004 && Math.abs(amount) < 100 ? 2 : c.dec;
  return (amount < 0 ? '−' : '') + c.sign + Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: min, maximumFractionDigits: max });
}

// Reads "1,250.50", "1250,50" and "1 250". Returns NaN for anything that isn't an amount.
export function parseAmount(text) {
  let s = String(text ?? '').trim().replace(/[\s'’]/g, '');
  if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.');
  else if (/^\d{1,3}(,\d{2,3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}

// Who owes how much of one expense, in the expense's own currency.
export function shares(e) {
  if (e.split) return { ...e.split };
  const ids = e.among || [];
  return Object.fromEntries(ids.map(id => [id, e.amount / ids.length]));
}

// Positive: the group owes this person. Negative: this person owes the group.
export function balances(items, rates) {
  const b = {};
  for (const e of items) {
    const sh = Object.entries(shares(e));
    if (!(e.amount > 0) || !sh.length) continue;
    const r = rateOf(rates, e.cur);
    b[e.payer] = (b[e.payer] || 0) + e.amount * r;
    for (const [id, v] of sh) b[id] = (b[id] || 0) - v * r;
  }
  return b;
}

const DUST = 1; // under one rupee counts as settled

function greedy(list) {
  const out = [], owe = [], due = [];
  for (const [id, v] of list) (v < 0 ? owe : due).push({ id, v: Math.abs(v) });
  const big = (a, b) => b.v - a.v;
  while (owe.length && due.length) {
    owe.sort(big); due.sort(big);
    const v = Math.min(owe[0].v, due[0].v);
    if (v >= DUST) out.push({ from: owe[0].id, to: due[0].id, lkr: v });
    owe[0].v -= v; due[0].v -= v;
    if (owe[0].v < DUST / 100) owe.shift();
    if (due[0].v < DUST / 100) due.shift();
  }
  return out;
}

// The fewest payments that clear every balance. People whose balances cancel out among
// themselves form a group, and a group of n needs n - 1 payments, so find the most groups.
export function settle(b) {
  const list = Object.entries(b).filter(([, v]) => Math.abs(v) >= DUST);
  const n = list.length;
  if (n > 14) return greedy(list);
  const full = (1 << n) - 1, sum = new Float64Array(full + 1), best = new Int8Array(full + 1), via = new Int8Array(full + 1);
  for (let m = 1; m <= full; m++) {
    const low = 31 - Math.clz32(m & -m);
    sum[m] = sum[m & (m - 1)] + list[low][1];
    best[m] = -1;
    for (let i = 0; i < n; i++) if (m >> i & 1 && best[m ^ 1 << i] > best[m]) { best[m] = best[m ^ 1 << i]; via[m] = i; }
    if (Math.abs(sum[m]) < 0.01) best[m]++;
  }
  const out = [];
  let group = [];
  for (let m = full; m; m ^= 1 << via[m]) {
    if (Math.abs(sum[m]) < 0.01 && group.length) { out.push(...greedy(group)); group = []; }
    group.push(list[via[m]]);
  }
  return [...out, ...greedy(group)].sort((x, y) => y.lkr - x.lkr);
}
