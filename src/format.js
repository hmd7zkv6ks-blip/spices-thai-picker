// Pure helpers: prices, grouping, totals and the copy-to-clipboard formats.
// No DOM, no network — so they can be unit-tested with plain Node.
import { dishById, CATEGORIES, SPICE_LEVELS, RESTAURANT } from './menu.js';

export const money = (n) => '$' + (Math.round(n * 100) / 100).toFixed(2);

/** "Beef +3" -> { label: "Beef", extra: 3 } */
export function protoParts(p) {
  const m = /^(.*?)\s*\+\$?(\d+(?:\.\d+)?)$/.exec(p || '');
  return m ? { label: m[1], extra: Number(m[2]) } : { label: p || '', extra: 0 };
}

export const unitPrice = (dish, protein) => dish.price + protoParts(protein).extra;
export const lineTotal = (pick) => {
  const d = dishById(pick.dishId);
  return d ? unitPrice(d, pick.protein) * pick.qty : 0;
};

/** "Chicken, Medium, no peanuts" — the options part of a line. */
export function optionText(p) {
  const dish = dishById(p.dishId);
  const parts = [];
  const pl = protoParts(p.protein).label;
  if (pl && pl !== 'As listed') parts.push(pl);
  if (dish && dish.spice !== false) parts.push(SPICE_LEVELS[p.spice ?? 0] ?? SPICE_LEVELS[0]);
  if (p.notes && p.notes.trim()) parts.push(p.notes.trim());
  return parts.join(', ');
}

/** Same dish + same options = same kitchen line. */
export const lineKey = (p) =>
  [p.dishId, p.protein || '', p.spice ?? 0, (p.notes || '').trim().toLowerCase()].join('|');

const catIndex = (dishId) => {
  const d = dishById(dishId);
  return d ? CATEGORIES.findIndex((c) => c.id === d.category) : 99;
};

/** Total quantity per dish+protein+spice+notes, for reading the order aloud. */
export function groupByDish(picks) {
  const map = new Map();
  for (const p of picks) {
    const k = lineKey(p);
    const g = map.get(k) || { key: k, dishId: p.dishId, protein: p.protein, spice: p.spice, notes: (p.notes || '').trim(), qty: 0, uids: [] };
    g.qty += p.qty;
    if (!g.uids.includes(p.uid)) g.uids.push(p.uid);
    map.set(k, g);
  }
  return [...map.values()].sort(
    (a, b) => catIndex(a.dishId) - catIndex(b.dishId) || (dishById(a.dishId)?.name ?? '').localeCompare(dishById(b.dishId)?.name ?? '') || a.key.localeCompare(b.key),
  );
}

export const subtotal = (picks) => picks.reduce((s, p) => s + lineTotal(p), 0);

export function totals(picks, taxRate = RESTAURANT.taxRate) {
  const sub = Math.round(subtotal(picks) * 100) / 100;
  const tax = Math.round(sub * taxRate * 100) / 100;
  return { sub, tax, total: Math.round((sub + tax) * 100) / 100 };
}

/**
 * Per-person subtotal + tax share. Cents are allocated with the
 * largest-remainder method so the shares add up exactly to the group total.
 */
export function splitTotals(picks, taxRate = RESTAURANT.taxRate) {
  const byUid = new Map();
  for (const p of picks) byUid.set(p.uid, (byUid.get(p.uid) || 0) + Math.round(lineTotal(p) * 100));
  const subCents = [...byUid.values()].reduce((a, b) => a + b, 0);
  const groupCents = Math.round(subCents * (1 + taxRate));
  const exact = [...byUid.entries()].map(([uid, c]) => ({ uid, sub: c / 100, exact: (c * groupCents) / (subCents || 1) }));
  const out = exact.map((e) => ({ ...e, cents: Math.floor(e.exact + 1e-9) }));
  let left = groupCents - out.reduce((s, e) => s + e.cents, 0);
  [...out].sort((a, b) => (b.exact - Math.floor(b.exact)) - (a.exact - Math.floor(a.exact))).forEach((e) => {
    if (left > 0) { e.cents += 1; left -= 1; }
  });
  return Object.fromEntries(out.map((e) => [e.uid, { sub: e.sub, total: e.cents / 100 }]));
}

export function formatWhen(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  const date = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).replace(',', '');
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${date}, ${time}`;
}

export function countdown(ms, now = Date.now()) {
  const s = Math.max(0, Math.floor((ms - now) / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const mm = String(m).padStart(2, '0'), ss = String(sec).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

const lineText = (g) => {
  const d = dishById(g.dishId);
  const o = optionText(g);
  return `${g.qty}x ${d?.name ?? g.dishId}${o ? ' — ' + o : ''}`;
};

/** The block to read aloud on the phone. */
export function phoneOrderText({ picks, pickupAt, hostName, taxRate }) {
  const groups = groupByDish(picks);
  const t = totals(picks, taxRate);
  return [
    `🌶️ ${RESTAURANT.name} — pickup order`,
    `Pickup: ${pickupAt ? formatWhen(pickupAt) : 'time TBD'} · Name: ${hostName || 'TBD'}`,
    ...groups.map((g) => '• ' + lineText(g)),
    `Est. subtotal ${money(t.sub)} before tax`,
  ].join('\n');
}

const personLine = (picks) =>
  groupByDish(picks)
    .map((g) => {
      const o = optionText(g);
      return `${g.qty}x ${dishById(g.dishId)?.name ?? g.dishId}${o ? ` (${o})` : ''}`;
    })
    .join(', ');

/** members: { uid: {name} } */
export function perPersonText({ picks, members, taxRate }) {
  const split = splitTotals(picks, taxRate);
  const lines = Object.keys(split).map((uid) => {
    const mine = picks.filter((p) => p.uid === uid);
    return `${members[uid]?.name ?? 'Someone'}: ${personLine(mine)} — est. ${money(split[uid].total)} w/ tax`;
  });
  return [...lines, `Group est. total: ${money(totals(picks, taxRate).total)}`].join('\n');
}

const isSpicy = (picks) => picks.some((p) => (p.spice ?? 0) >= 2 || (dishById(p.dishId)?.spicy ?? 0) > 0 && (p.spice ?? 0) >= 1);

/** "Alex — $20.89 🌶️" lines plus the pay handle. */
export function splitBillText({ picks, members, taxRate, payApp, payHandle }) {
  const split = splitTotals(picks, taxRate);
  const lines = Object.keys(split).map((uid) => {
    const mine = picks.filter((p) => p.uid === uid);
    return `${members[uid]?.name ?? 'Someone'} — ${money(split[uid].total)}${isSpicy(mine) ? ' 🌶️' : ''}`;
  });
  const handle = (payHandle || '').trim();
  const pay = handle ? [`${payApp || 'Venmo'}: ${handle.startsWith('@') || payApp === 'Zelle' ? handle : '@' + handle}`] : [];
  return [`${RESTAURANT.name} — split (incl. est. tax)`, ...lines, `Group est. total: ${money(totals(picks, taxRate).total)}`, ...pay].join('\n');
}
