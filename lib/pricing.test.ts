import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeTotals } from './pricing.ts';
import { normalizePhone, addDays, formatDate, rupiah } from './format.ts';

const items = [
  { pricePerPortion: 29000, contractPricePerPortion: 27000, qty: 2 },
  { pricePerPortion: 31001, contractPricePerPortion: null, qty: 1 },
];

test('one-time DP rounds up', () => {
  const t = computeTotals(items, 'ONE_TIME', 'DP_50', 30);
  assert.equal(t.grandTotal, 89001);
  assert.equal(t.amountDue, 44501);
  assert.equal(t.remaining, 44500);
});

test('contract uses contract price, falls back to normal price', () => {
  const t = computeTotals(items, 'CONTRACT', 'FULL', 30);
  assert.equal(t.dailyTotal, 27000 * 2 + 31001);
  assert.equal(t.grandTotal, t.dailyTotal * 30);
  assert.equal(t.remaining, 0);
});

test('phone normalisation', () => {
  assert.equal(normalizePhone('0812-3456-7890'), '6281234567890');
  assert.equal(normalizePhone('+62 812 3456 7890'), '6281234567890');
  assert.equal(normalizePhone('6281234567890'), '6281234567890');
  assert.equal(normalizePhone('12345'), null);
});

test('dates and money', () => {
  assert.equal(addDays('2026-12-04', 29), '2027-01-02');
  assert.equal(formatDate('2026-12-04'), 'Jumat, 4 Desember 2026');
  assert.equal(rupiah(29000), 'Rp29.000');
});
