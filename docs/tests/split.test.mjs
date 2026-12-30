// Run with: node --test docs/tests/split.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { balances, settle, parseAmount, money } from '../split.js';

const rates = { USD: 300, GBP: 400, CAD: 200, KWD: 1000 };
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} is not ${b}`);
const after = (b, pays) => { const r = { ...b }; for (const p of pays) { r[p.from] += p.lkr; r[p.to] -= p.lkr; } return r; };

test('equal split across currencies', () => {
  const b = balances([{ amount: 40, cur: 'USD', payer: 'a', among: ['a', 'b', 'c', 'd'] }, { amount: 8000, cur: 'LKR', payer: 'b', among: ['a', 'b'] }], rates);
  near(b.a, 5000); near(b.b, 1000); near(b.c, -3000); near(b.d, -3000);
});
test('payer who is not sharing gets it all back', () => {
  const b = balances([{ amount: 3, cur: 'KWD', payer: 'a', among: ['b'] }], rates);
  near(b.a, 3000); near(b.b, -3000);
});
test('exact amounts', () => {
  const b = balances([{ amount: 30, cur: 'GBP', payer: 'a', split: { a: 10, b: 20 } }], rates);
  near(b.a, 8000); near(b.b, -8000);
});
test('recording a payment clears the debt', () => {
  const it = [{ amount: 100, cur: 'USD', payer: 'a', among: ['a', 'b', 'c'] }];
  for (const p of settle(balances(it, rates))) it.push({ kind: 'pay', amount: p.lkr, cur: 'LKR', payer: p.from, among: [p.to] });
  assert.deepEqual(settle(balances(it, rates)), []);
});
test('fewest payments where largest-first would need more', () => {
  // {a,b,c} and {d,e} cancel separately: 3 payments, not 4.
  const b = { a: 600, b: -400, c: -200, d: 500, e: -500 };
  assert.equal(settle(b).length, 3);
});
test('random trips always clear, in at most n - 1 payments', () => {
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let t = 0; t < 200; t++) {
    const ids = [...'abcdefghijklmnop'].slice(0, 2 + Math.floor(rnd() * 14)), items = [];
    for (let i = 0; i < 20; i++) { const among = ids.filter(() => rnd() > .4); items.push({ amount: Math.round(rnd() * 1e4) / 100 + 1, cur: ['LKR', 'USD', 'GBP', 'KWD', 'CAD'][i % 5], payer: ids[Math.floor(rnd() * ids.length)], among: among.length ? among : ids }); }
    const b = balances(items, rates), p = settle(b);
    assert.ok(p.length <= ids.length - 1);
    for (const v of Object.values(after(b, p))) assert.ok(Math.abs(v) < 5, 'left over ' + v);
  }
});
test('amounts people type', () => {
  assert.equal(parseAmount('1,250.50'), 1250.5); assert.equal(parseAmount('12,50'), 12.5);
  assert.equal(parseAmount('1,250'), 1250); assert.equal(parseAmount('1,25,000'), 125000);
  assert.ok(Number.isNaN(parseAmount('abc'))); assert.ok(Number.isNaN(parseAmount('')));
});
test('money', () => {
  assert.equal(money(12.5, 'KWD'), 'KD 12.500'); assert.equal(money(-3, 'USD'), '−US$3.00'); assert.equal(money(12900.4, 'LKR'), 'Rs 12,900');
});
