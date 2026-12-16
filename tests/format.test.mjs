import test from 'node:test';
import assert from 'node:assert/strict';
import { MENU } from '../src/menu.js';
import { totals, splitTotals, groupByDish, phoneOrderText, perPersonText, splitBillText, unitPrice, protoParts, optionText, money, countdown } from '../src/format.js';

const id = (n) => MENU.find((d) => d.name === n).id;
const pick = (uid, name, o = {}) => ({ id: Math.random().toString(36), uid, dishId: id(name), protein: '', spice: 0, notes: '', qty: 1, ...o });
const members = { a: { name: 'Alex' }, s: { name: 'Sam' }, j: { name: 'Jordan' } };

test('menu sanity', () => {
  assert.equal(MENU.length, 87);
  assert.equal(new Set(MENU.map((d) => d.id)).size, MENU.length, 'unique ids');
  assert.ok(MENU.every((d) => d.price > 0 && d.desc !== undefined));
  assert.equal(MENU.find((d) => d.name === 'Pad Thai').price, 13.95);
});

test('protein upcharge parsing', () => {
  assert.deepEqual(protoParts('Beef +3'), { label: 'Beef', extra: 3 });
  assert.deepEqual(protoParts('Chicken'), { label: 'Chicken', extra: 0 });
  const pt = MENU.find((d) => d.name === 'Pad Thai');
  assert.equal(unitPrice(pt, 'Shrimp +2'), 15.95);
});

test('totals and tax', () => {
  const picks = [pick('a', 'Pad Thai', { qty: 2 }), pick('s', 'Thai Iced Tea', { qty: 3 })];
  const t = totals(picks, 0.1025);
  assert.equal(t.sub, 36.15); // 27.90 + 8.25
  assert.equal(t.tax, 3.71);
  assert.equal(t.total, 39.86);
});

test('split shares add up exactly to the group total', () => {
  const picks = [pick('a', 'Pad Thai'), pick('s', 'Green Curry'), pick('j', 'Thai Iced Tea'), pick('j', 'Pad See Ew')];
  const split = splitTotals(picks, 0.1025);
  const sum = Object.values(split).reduce((s, x) => s + Math.round(x.total * 100), 0);
  assert.equal(sum, Math.round(totals(picks, 0.1025).total * 100));
  assert.equal(split.a.total, 15.38); // 13.95 * 1.1025
});

test('same dish+options merge, different options stay separate', () => {
  const picks = [
    pick('a', 'Pad Thai', { protein: 'Chicken', spice: 2, qty: 1 }),
    pick('s', 'Pad Thai', { protein: 'Chicken', spice: 2, qty: 1 }),
    pick('s', 'Pad Thai', { protein: 'Chicken', spice: 4, notes: 'no peanuts' }),
  ];
  const g = groupByDish(picks);
  assert.equal(g.length, 2);
  assert.equal(g.find((x) => !x.notes).qty, 2);
});

test('phone order format', () => {
  const picks = [
    pick('a', 'Pad Thai', { protein: 'Chicken', spice: 2, qty: 2 }),
    pick('s', 'Pad Thai', { protein: 'Chicken', spice: 4, notes: 'no peanuts' }),
    pick('j', 'Thai Iced Tea', { qty: 3 }),
  ];
  const txt = phoneOrderText({ picks, pickupAt: new Date(2026, 11, 17, 18, 50).getTime(), hostName: 'Alvin', taxRate: 0.1025 });
  assert.match(txt, /^🌶️ Spices Thai Kitchen — pickup order\nPickup: Thu Dec 17, 6:50 PM · Name: Alvin\n/);
  assert.match(txt, /• 2x Pad Thai — Chicken, Medium\n/);
  assert.match(txt, /• 1x Pad Thai — Chicken, Thai hot, no peanuts\n/);
  assert.match(txt, /• 3x Thai Iced Tea\n/);
  assert.match(txt, /Est\. subtotal \$.*before tax$/);
});

test('per-person and split-bill formats', () => {
  const picks = [pick('a', 'Pad Thai', { protein: 'Chicken', spice: 2 }), pick('a', 'Thai Iced Tea'), pick('s', 'Green Curry', { protein: 'Shrimp +2', spice: 3 })];
  const pp = perPersonText({ picks, members, taxRate: 0.1025 });
  assert.match(pp, /^Alex: 1x Pad Thai \(Chicken, Medium\), 1x Thai Iced Tea — est\. \$18\.\d\d w\/ tax\n/);
  assert.match(pp, /Group est\. total: \$/);
  const sb = splitBillText({ picks, members, taxRate: 0.1025, payApp: 'Venmo', payHandle: 'alvin' });
  assert.match(sb, /Alex — \$18\.\d\d 🌶️/);
  assert.match(sb, /Venmo: @alvin$/);
});

test('countdown + money', () => {
  assert.equal(countdown(42 * 60 * 1000 + 10 * 1000, 0), '42:10');
  assert.equal(countdown(0, 5000), '00:00');
  assert.equal(money(3), '$3.00');
  assert.equal(optionText(pick('a', 'Thai Iced Tea')), '');
});

test('dish names match the restaurant website (Jan 2026 menu PDF) and stay unique', () => {
  const byId = Object.fromEntries(MENU.map((d) => [d.id, d.name]));
  assert.equal(new Set(MENU.map((d) => d.name)).size, MENU.length, 'names unique');
  const expected = {
    206415: 'B.B.Q Pork', 206416: 'Spicy Cashew with Choice of Meat', 206419: 'Prik Khing Curry with Choice of Meat',
    206420: 'Sweet Sour Chicken', 206425: 'Spicy Basil over Rice with Choice of Meat', 206468: 'Prikking Curry Fried Rice',
    206427: 'Spicy Mint Leaf with Ground Chicken Over Rice', 206979: 'Mixed Vegetables W/ Chicken, Pork, Tofu',
    206980: 'Spicy Garlic Shrimps', 206988: 'Soda', 206471: 'Pad Thai', 206432: 'Fried / Steamed Dumplings (10)',
  };
  for (const [id, name] of Object.entries(expected)) assert.equal(byId[id], name, `id ${id}`);
});
