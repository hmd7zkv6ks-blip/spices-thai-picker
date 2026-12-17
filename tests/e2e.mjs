// End-to-end test: Host (Alvin) + two friends (Alex, Sam), each on their own phone-sized
// browser, against the real Firestore rules running in the Firebase emulator.
// Run:  npm run test:e2e
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium, devices } = pw;

const PORT = 5174, BASE = `http://127.0.0.1:${PORT}/`;
const NEVER = ['THAI-7UR6RCC9', 'THAI-RQ6BWCGQ']; // real rooms — tests only ever use freshly generated random codes
const results = [];
const check = async (name, fn) => {
  try { const detail = await fn(); results.push([name, 'PASS', detail || '']); console.log(`  PASS  ${name}${detail ? '  — ' + detail : ''}`); }
  catch (e) { results.push([name, 'FAIL', e.message.split('\n')[0]]); console.log(`  FAIL  ${name}  — ${e.message.split('\n').slice(0, process.env.FULL ? 14 : 1).join('\n')}`); }
};
const eq = (a, b, what = '') => { if (a !== b) throw new Error(`${what} expected ${JSON.stringify(b)} got ${JSON.stringify(a)}`); };
const has = (text, re, what = '') => { if (!(re instanceof RegExp ? re.test(text) : text.includes(re))) throw new Error(`${what} missing ${re} in:\n${text}`); };

const vite = spawn('npx', ['vite', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'], { env: { ...process.env, VITE_USE_EMULATOR: '1' }, stdio: 'ignore' });
const stop = () => { try { vite.kill(); } catch { /* ignore */ } };
process.on('exit', stop);
for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 500)); }

const browser = await chromium.launch();
const mk = async (extra = {}) => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, timezoneId: 'America/Los_Angeles', locale: 'en-US', permissions: ['clipboard-read', 'clipboard-write'], ...extra });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  return { ctx, page };
};
const until = (page, fn, arg, timeout = 8000) => page.waitForFunction(fn, arg, { timeout });
const panelText = (page) => page.locator('#p-content').innerText();
// opens the host's Danger zone (stays open across live updates) and waits until it really is
const openDanger = async (pg) => { if (!(await pg.locator('details.danger-zone').evaluate((d) => d.open))) await pg.locator('details.danger-zone summary').click(); await pg.waitForFunction(() => document.querySelector('details.danger-zone')?.open); };
const D = { padThai: '206471', green: '206966', tea: '206989', eggroll: '206436', tofu: '206433' };

const host = await mk(), alex = await mk(), sam = await mk();
const H = host.page, A = alex.page, S = sam.page;
let friendUrl, code;

console.log('\nSpices Thai Picker — end-to-end test (host + 2 friends, Firestore emulator)\n');

await check('Host creates a room and gets a friends link without the host key', async () => {
  await H.goto(BASE);
  await H.fill('#hn', 'Alvin'); await H.click('#start button');
  await H.waitForSelector('.card');
  const u = new URL(H.url());
  code = u.searchParams.get('room');
  if (NEVER.includes(code)) throw new Error('refusing to run against a real room: ' + code);
  if (!/^THAI-[A-Z2-9]{8}$/.test(code)) throw new Error('bad room code ' + code);
  if (!u.searchParams.get('host')) throw new Error('host url has no host key');
  friendUrl = `${BASE}?room=${code}`;
  await until(H, () => document.querySelector('.pill.host'));
  return code;
});

await check('Friends join with just a name and see the photo menu', async () => {
  for (const [pg, name] of [[A, 'Alex'], [S, 'Sam']]) {
    await pg.goto(friendUrl);
    await pg.fill('#namebox-input', name); await pg.click('#namebox-form button');
    await pg.waitForSelector('.card');
  }
  eq(await A.locator('.pill.host').count(), 0, 'friend must not be host');
  const imgs = await A.locator('.card img[loading="lazy"]').count();
  if (imgs < 1) throw new Error('no lazy photos');
  const alt = await A.locator('.card img').first().getAttribute('alt');
  return `lazy photos with alt text ("${alt}")`;
});

await H.click('#open-panel'); // host keeps the live panel open the whole time
await check('Host sees both friends in the room (presence)', async () => {
  await H.click('[data-tab="here"]');
  await until(H, () => /Alex/.test(document.querySelector('#p-content').innerText) && /Sam/.test(document.querySelector('#p-content').innerText));
  return 'Alvin, Alex, Sam';
});

const openDish = async (pg, id) => { await pg.click(`.card[data-id="${id}"] [data-open]`); await pg.waitForSelector('#sheet[open]'); };

await check('Alex adds 2x Pad Thai (Chicken, Medium) — appears live for host in <3s', async () => {
  await H.click('[data-tab="people"]');
  await openDish(A, D.padThai);
  await A.click('[data-prot="Chicken"]'); await A.click('[data-spice="2"]'); await A.click('#s-plus');
  const t0 = Date.now();
  await A.click('#s-add');
  await until(H, () => /2×\s*Pad Thai\s*— Chicken, Medium/.test(document.querySelector('#p-content').innerText), null, 3000);
  return `${Date.now() - t0} ms`;
});

await check('Alex and Sam add the SAME dish at the same moment — nobody overwrites anybody', async () => {
  await Promise.all([A.click(`[data-inc="${D.tea}"]`), S.click(`[data-inc="${D.tea}"]`)]);
  await S.click(`[data-inc="${D.tea}"]`); await S.click(`[data-inc="${D.tea}"]`);
  await H.click('[data-tab="dish"]');
  await until(H, () => /4×\s*Thai Iced Tea/.test(document.querySelector('#p-content').innerText));
  return '1 + 3 = 4x Thai Iced Tea';
});

await check('Sam adds Pad Thai (Thai hot, no peanuts via allergy toggle) as a separate line', async () => {
  await openDish(S, D.padThai);
  await S.click('[data-prot="Chicken"]'); await S.click('[data-spice="4"]'); await S.click('[data-al="no peanuts"]');
  eq(await S.inputValue('#s-notes'), 'no peanuts');
  await S.click('#s-add');
  await H.click('[data-tab="people"]');
  await until(H, () => /Pad Thai\s*— Chicken, Thai hot, no peanuts/.test(document.querySelector('#p-content').innerText));
});

await check('Sam adds Green Curry (Shrimp, Hot) then changes it to Thai hot — feed logs the change', async () => {
  await openDish(S, D.green);
  await S.click('[data-prot="Shrimp +2"]'); await S.click('[data-spice="3"]'); await S.click('#s-add');
  await S.click('#open-panel'); await S.waitForSelector('#panel[open]');
  await until(S, () => /Green Curry\s*— Shrimp, Hot/.test(document.querySelector('#p-content').innerText));
  await S.locator('.ln', { hasText: 'Green Curry' }).locator('[data-edit]').click();
  await S.waitForSelector('#sheet[open]');
  await S.click('[data-spice="4"]'); await S.click('#s-add');
  await H.click('[data-tab="feed"]');
  await until(H, () => /Sam changed Green Curry to Thai hot/.test(document.querySelector('#p-content').innerText));
});

await check('Alex adds then removes Fried Tofu — it disappears for the host', async () => {
  await A.click(`[data-inc="${D.tofu}"]`);
  await H.click('[data-tab="people"]');
  await until(H, () => /Fried Tofu/.test(document.querySelector('#p-content').innerText));
  await A.click(`[data-dec="${D.tofu}"]`);
  await until(H, () => !/Fried Tofu/.test(document.querySelector('#p-content').innerText));
});

await check('Alex goes offline, adds Egg Rolls, sees "Reconnecting…", then it syncs on reconnect', async () => {
  await alex.ctx.setOffline(true);
  try {
    await A.click(`[data-inc="${D.eggroll}"]`);
    await until(A, () => /Reconnecting/.test(document.querySelector('#banner').innerText), null, 6000);
    await until(A, () => document.querySelector('.card[data-id="206436"] [data-qty]').textContent === '1', null, 3000); // kept locally while offline
  } finally { await alex.ctx.setOffline(false); }
  await until(H, () => /Egg Rolls \(Vegetables\)/.test(document.querySelector('#p-content').innerText), null, 15000);
  await until(A, () => !/Reconnecting/.test(document.querySelector('#banner').innerText), null, 15000);
});

await check('Both friends mark Done — host sees statuses', async () => {
  await A.click('#done'); await S.click('#done');
  await H.click('[data-tab="people"]');
  await until(H, () => (document.querySelector('#p-content').innerText.match(/Done ✅/g) || []).length >= 2);
  await H.click('[data-tab="feed"]');
  await until(H, () => /Alex is done ✅/.test(document.querySelector('#p-content').innerText) && /Sam is done ✅/.test(document.querySelector('#p-content').innerText));
});

await check('Group totals: subtotal $79.80, tax est. $8.18, total est. $87.98', async () => {
  const t = await H.locator('#p-sum').innerText();
  has(t, '$79.80'); has(t, '$8.18'); has(t, '$87.98');
});

await check('Grouped by person: Alex $39.65, Sam $40.15', async () => {
  await H.click('[data-tab="people"]');
  const alexCard = await H.locator('.person', { hasText: 'Alex' }).innerText();
  const samCard = await H.locator('.person', { hasText: 'Sam' }).innerText();
  has(alexCard, '$39.65'); has(samCard, '$40.15');
});

await check('Group note + ❤️ reaction sync live and are accepted by the rules', async () => {
  await A.click('#open-panel'); await A.waitForSelector('#panel[open]');
  await A.fill('#gn', 'extra napkins pls'); await A.locator('#gn').dispatchEvent('change');
  await A.locator('.person.me .ln', { hasText: 'Pad Thai' }).locator('[data-prx]').first().click();
  await until(H, () => /extra napkins pls/.test(document.querySelector('#p-content').innerText));
  await until(H, () => /❤️\s*1/.test(document.querySelector('.person').closest('#p-content').innerText));
  await A.click('#panel [data-close]');
});

await check('Grouped by dish shows total quantity per dish+protein+spice', async () => {
  await H.click('[data-tab="dish"]');
  const t = await panelText(H);
  has(t, /2×\s*Pad Thai\s*— Chicken, Medium/); has(t, /1×\s*Pad Thai\s*— Chicken, Thai hot, no peanuts/);
  has(t, /1×\s*Green Curry\s*— Shrimp, Thai hot/); has(t, /4×\s*Thai Iced Tea/); has(t, /1×\s*Egg Rolls \(Vegetables\)/);
});

await check('Host sets pickup time + deadline: header shows live countdown and pickup', async () => {
  await H.click('[data-tab="host"]');
  await H.fill('#h-pickup', '2026-12-17T18:50'); await H.locator('#h-pickup').dispatchEvent('change');
  await H.click('[data-plus="30"]');
  await until(H, () => /Order closes in \d\d:\d\d — pickup Thu Dec 17, 6:50 PM/.test(document.querySelector('#hdr').innerText));
  await until(A, () => /Order closes in 2\d:\d\d|Order closes in 30:00/.test(document.querySelector('#hdr').innerText) || /closes in/.test(document.querySelector('#hdr').innerText));
  return (await A.locator('#hdr .time').innerText()).replace(/\n/g, ' ');
});

await check('Host sets Venmo handle', async () => {
  await H.fill('#h-handle', '@alvin'); await H.locator('#h-handle').dispatchEvent('change');
  await H.waitForTimeout(400);
});

await check('Friend CANNOT change room settings or delete someone else\'s pick (security rules)', async () => {
  const res = await S.evaluate(async () => {
    const { backend, S: st } = window.__spices; const out = {};
    const code = new URLSearchParams(location.search).get('room');
    try { await backend.setRoom(code, { locked: true }); out.lock = 'ALLOWED'; } catch (e) { out.lock = e.code || 'denied'; }
    const alexPick = st.picks.find((p) => p.uid !== st.me);
    try { await backend.deletePick(code, alexPick.id); out.del = 'ALLOWED'; } catch (e) { out.del = e.code || 'denied'; }
    try { await backend.claimHost(code, 'wrong-key-wrong-key'); out.claim = 'ALLOWED'; } catch (e) { out.claim = e.code || 'denied'; }
    return out;
  });
  for (const k of ['lock', 'del', 'claim']) if (res[k] === 'ALLOWED') throw new Error(`friend was allowed to ${k}`);
  return JSON.stringify(res);
});
await check('…and Alex\'s pick is still there for the host after that attempt', async () => {
  await H.click('[data-tab="people"]');
  has(await panelText(H), /2×\s*Pad Thai/);
});

await check('Host locks the order → friends see "Order locked — Alvin is calling it in 📞" and cannot edit', async () => {
  await H.click('[data-tab="host"]'); await H.click('#h-lock');
  await until(A, () => /Order locked — Alvin is calling it in/.test(document.querySelector('#banner').innerText));
  await until(S, () => document.querySelector(`[data-inc="206989"]`).disabled);
  const res = await A.evaluate(async () => {
    const { backend } = window.__spices; const code = new URLSearchParams(location.search).get('room');
    try { await backend.putPick(code, { id: 'sneaky', dishId: '206471', protein: '', spice: 0, notes: '', qty: 1 }); return 'ALLOWED'; } catch (e) { return e.code || 'denied'; }
  });
  eq(res !== 'ALLOWED', true, 'write while locked');
  return `write while locked → ${res}`;
});

await check('Copy combined phone order — exact format', async () => {
  await H.click('#c-phone');
  const txt = await H.evaluate(() => navigator.clipboard.readText());
  console.log('\n' + txt.split('\n').map((l) => '        │ ' + l).join('\n') + '\n');
  has(txt, /^🌶️ Spices Thai Kitchen — pickup order\nPickup: Thu Dec 17, 6:50 PM · Name: Alvin\n/);
  has(txt, '• 2x Pad Thai — Chicken, Medium'); has(txt, '• 1x Pad Thai — Chicken, Thai hot, no peanuts');
  has(txt, '• 1x Green Curry — Shrimp, Thai hot'); has(txt, '• 4x Thai Iced Tea'); has(txt, '• 1x Egg Rolls (Vegetables)');
  has(txt, /Est\. subtotal \$79\.80 before tax\nNotes: extra napkins pls$/);
});
await check('Copy per-person totals — exact format', async () => {
  await H.click('#c-person');
  const txt = await H.evaluate(() => navigator.clipboard.readText());
  console.log('\n' + txt.split('\n').map((l) => '        │ ' + l).join('\n') + '\n');
  has(txt, /Alex: 1x Egg Rolls \(Vegetables\), 2x Pad Thai \(Chicken, Medium\), 1x Thai Iced Tea — est\. \$43\.71 w\/ tax/);
  has(txt, /Sam: .*— est\. \$44\.27 w\/ tax/); has(txt, 'Group est. total: $87.98');
});
await check('Copy split-bill text with Venmo handle', async () => {
  await H.click('#c-split');
  const txt = await H.evaluate(() => navigator.clipboard.readText());
  console.log('\n' + txt.split('\n').map((l) => '        │ ' + l).join('\n') + '\n');
  has(txt, /Alex — \$43\.71 🌶️/); has(txt, /Sam — \$44\.27 🌶️/); has(txt, /Venmo: @alvin$/);
});

await check('Host removes a single line (with confirmation) — friend sees it vanish', async () => {
  await H.click('[data-tab="people"]');
  await H.locator('.ln', { hasText: 'Egg Rolls' }).locator('[data-hrm]').click();
  await H.waitForSelector('#confirm[open]'); await H.click('#confirm-yes');
  await until(A, () => document.querySelector('.card[data-id="206436"] [data-qty]').textContent === '0');
});

await check('Host unlocks → friend can edit again; clear room empties everything', async () => {
  await H.click('[data-tab="host"]'); await H.click('#h-lock');
  await until(S, () => !document.querySelector(`[data-inc="206989"]`).disabled);
  await openDanger(H); await H.click('#h-clear'); await H.waitForSelector('#confirm[open]'); await H.click('#confirm-yes');
  await until(A, () => [...document.querySelectorAll('[data-qty]')].every((o) => o.textContent === '0'));
});

// ---- a friend can remove their OWN picks (the "I can't remove my stuff" bug) ----
const qtyOf = (pg, id) => pg.locator(`.card[data-id="${id}"] [data-qty]`).innerText();
const qtyIs = (pg, id, n) => pg.waitForFunction(([i, q]) => document.querySelector(`.card[data-id="${i}"] [data-qty]`).textContent === String(q), [id, n], { timeout: 6000 }); // card redraws on the next frame
const hostSees = async (re, want) => { await H.click('[data-tab="people"]'); await until(H, ([src, w]) => new RegExp(src).test(document.querySelector('#p-content').innerText) === w, [re.source, want], 8000); };
await check('Tap a dish you already picked → "You already have 2×" + one obvious Remove button; one tap removes it', async () => {
  await openDish(A, D.padThai); await A.click('[data-prot="Chicken"]'); await A.click('[data-spice="2"]'); await A.click('#s-plus'); await A.click('#s-add');
  await A.waitForFunction(() => document.querySelector('.card[data-id="206471"] [data-qty]').textContent === '2');
  await hostSees(/2×\s*Pad Thai/, true);
  await openDish(A, D.padThai);                                   // tap the dish again, exactly like Birry did
  await A.waitForSelector('#s-have:not([hidden])');
  const banner = await A.locator('#s-have').innerText();
  has(banner, /already have\s*2×/i, 'banner'); has(banner, 'Remove from my order');
  await A.click('#s-remove');
  await A.waitForFunction(() => !document.querySelector('#sheet').open);
  await qtyIs(A, D.padThai, 0); // card shows 0
  await hostSees(/Pad Thai/, false);
});
await check('Dish with two variants: banner lists both, "Remove all 2×" clears both lines', async () => {
  await openDish(A, D.padThai); await A.click('[data-prot="Chicken"]'); await A.click('[data-spice="2"]'); await A.click('#s-add');
  await openDish(A, D.padThai); await A.click('[data-prot="Pork"]'); await A.click('[data-spice="3"]'); await A.click('#s-add');
  await A.waitForFunction(() => document.querySelector('.card[data-id="206471"] [data-qty]').textContent === '2');
  await openDish(A, D.padThai); await A.waitForSelector('#s-have:not([hidden])');
  const banner = await A.locator('#s-have').innerText();
  has(banner, /already have\s*2×/i); has(banner, 'Chicken, Medium'); has(banner, 'Pork, Hot'); has(banner, 'Remove all 2× from my order');
  await A.click('#s-remove'); await qtyIs(A, D.padThai, 0); await hostSees(/Pad Thai/, false);
});
await check('Editing a line: stepper goes down to 0 and the main button turns into "Remove from my order"', async () => {
  await openDish(A, D.green); await A.click('#s-add');
  await A.click('#open-panel'); await A.waitForSelector('#panel[open]');
  await A.locator('.person.me .ln', { hasText: 'Green Curry' }).locator('[data-edit]').click(); await A.waitForSelector('#sheet[open]');
  has(await A.locator('#s-add').innerText(), 'Update my order');
  await A.click('#s-minus');
  eq((await A.locator('#s-qty').innerText()).trim(), '0', 'stepper reached 0');
  eq((await A.locator('#s-add').innerText()).trim(), 'Remove from my order', 'main button');
  if (!(await A.locator('#s-add').evaluate((b) => b.classList.contains('danger')))) throw new Error('remove button is not styled as the red action');
  await A.click('#s-add'); await A.waitForFunction(() => !document.querySelector('#sheet').open);
  await qtyIs(A, D.green, 0); await hostSees(/Green Curry/, false);
});
await check('"Clear my items" appears only on your own card; cancel keeps everything, confirm clears just yours', async () => {
  await S.click(`[data-inc="${D.tea}"]`);                                           // Sam keeps 1 tea
  await A.click(`[data-inc="${D.tea}"]`); await A.click(`[data-inc="${D.tea}"]`); await A.click(`[data-inc="${D.eggroll}"]`); // Alex: 2 tea + 1 egg roll = 3 items, $14.50
  await A.waitForFunction(() => document.querySelector('.card[data-id="206989"] [data-qty]').textContent === '2' && document.querySelector('.card[data-id="206436"] [data-qty]').textContent === '1');
  await until(H, () => /\$17\.25/.test(document.querySelector('#p-sum').innerText), null, 8000);            // 14.50 + 2.75
  await A.click('#open-panel'); await A.waitForSelector('#panel[open]'); await A.waitForSelector('#p-content .person');
  eq(await A.locator('.person.me [data-clearmine]').count(), 1, 'own card has the button');
  eq(await A.locator('.person:not(.me) [data-clearmine]').count(), 0, "nobody else's card has it");
  await A.click('[data-clearmine]'); await A.waitForSelector('#confirm[open]');
  eq((await A.locator('#confirm-msg').innerText()).trim(), 'Remove all 3 items ($14.50) from your order?', 'confirmation text');
  await A.click('#confirm-no'); await A.waitForTimeout(500);
  eq(await A.locator('.person.me .ln').count(), 2, 'cancel kept both lines');
  await A.click('[data-clearmine]'); await A.waitForSelector('#confirm[open]'); await A.click('#confirm-yes');
  await until(A, () => document.querySelectorAll('.person.me .ln').length === 0);
  await until(H, () => /\$2\.75/.test(document.querySelector('#p-sum').innerText) && !/\$17\.25/.test(document.querySelector('#p-sum').innerText), null, 8000); // only Sam's tea is left
  await A.click('#panel [data-close]');
  // Sam clears his own too → room is empty again for the checks below
  await S.click('#open-panel'); await S.waitForSelector('#panel[open]'); await S.waitForSelector('.person.me [data-clearmine]');
  await S.click('[data-clearmine]'); await S.waitForSelector('#confirm[open]'); await S.click('#confirm-yes');
  await until(H, () => /\$0\.00/.test(document.querySelector('#p-sum').innerText), null, 8000);
  await S.click('#panel [data-close]');
});
await check('The existing card "−" still works exactly as before', async () => {
  await A.click(`[data-inc="${D.tea}"]`); await A.click(`[data-inc="${D.tea}"]`);
  await A.waitForFunction(() => document.querySelector('.card[data-id="206989"] [data-qty]').textContent === '2');
  await A.click(`[data-dec="${D.tea}"]`);
  await A.waitForFunction(() => document.querySelector('.card[data-id="206989"] [data-qty]').textContent === '1');
  await A.click(`[data-dec="${D.tea}"]`);
  await A.waitForFunction(() => document.querySelector('.card[data-id="206989"] [data-qty]').textContent === '0');
  await until(H, () => /\$0\.00/.test(document.querySelector('#p-sum').innerText), null, 8000);
});

// ---- host-only participant removal (duplicate accounts) ----
let d1, d2, d1uid, d2uid, hostUid;
const alvinCards = (pg) => pg.evaluate(() => [...document.querySelectorAll('#p-content .person')].filter((c) => /^Alvin/.test(c.querySelector('header b').textContent)).length);
await check('Duplicate "Alvin" entries from other devices show up (host + 2 dupes, one with an item)', async () => {
  d1 = await mk(); d2 = await mk();
  for (const x of [d1, d2]) { await x.page.goto(friendUrl); await x.page.fill('#namebox-input', 'Alvin'); await x.page.click('#namebox-form button'); await x.page.waitForSelector('.card'); }
  await d1.page.click(`[data-inc="${D.tea}"]`);
  await H.click('[data-tab="people"]');
  await until(H, () => [...document.querySelectorAll('#p-content .person')].filter((c) => /^Alvin/.test(c.querySelector('header b').textContent)).length === 3 && /\$2\.75/.test(document.querySelector('#p-sum').innerText), null, 10000);
  const ids = await H.evaluate(() => { const { S } = window.__spices; return { me: S.me, dupes: Object.entries(S.members).filter(([u, m]) => m.name === 'Alvin' && u !== S.me).map(([u]) => u), pick: S.picks[0]?.uid }; });
  hostUid = ids.me; d1uid = ids.pick; d2uid = ids.dupes.find((u) => u !== d1uid);
  if (ids.dupes.length !== 2 || !d1uid || !d2uid) throw new Error('could not identify the two dupes ' + JSON.stringify(ids));
  return '3 "Alvin" cards';
});
await check('Host sees "Remove person" on the dupes but NOT on their own entry', async () => {
  eq(await H.locator('#p-content [data-rmperson]').count(), 4, 'buttons on every non-host entry (Alex, Sam, 2 dupes)');
  eq(await H.locator('.person.me [data-rmperson]').count(), 0, 'no button on own entry');
  await H.click('[data-tab="here"]');
  eq(await H.locator('#p-content [data-rmperson]').count(), 4, 'Who\'s here tab too');
  await H.click('[data-tab="people"]');
});
await check('A friend sees no "Remove person" control and cannot remove anyone via the API (rules)', async () => {
  await A.click('#open-panel'); await A.waitForSelector('#panel[open]');
  await A.waitForSelector('#p-content .person');
  eq(await A.locator('[data-rmperson]').count(), 0, 'friend UI');
  eq(await A.locator('[data-tab="host"]').count(), 0, 'friend has no host tab');
  const res = await A.evaluate(async ([target, hostU]) => {
    const { backend } = window.__spices; const code = new URLSearchParams(location.search).get('room'); const out = {};
    try { await backend.removePerson(code, target, { pickIds: [], reactionIds: [] }); out.dupe = 'ALLOWED'; } catch (e) { out.dupe = e.code || 'denied'; }
    try { await backend.removePerson(code, hostU, { pickIds: [], reactionIds: [] }); out.host = 'ALLOWED'; } catch (e) { out.host = e.code || 'denied'; }
    return out;
  }, [d1uid, hostUid]);
  if (res.dupe === 'ALLOWED' || res.host === 'ALLOWED') throw new Error('friend could remove a participant: ' + JSON.stringify(res));
  eq(await alvinCards(H), 3, 'all three entries still there');
  await A.click('#panel [data-close]');
  return JSON.stringify(res);
});
await d1.ctx.close(); await d2.ctx.close(); // those devices are gone — only the stale entries remain
await check('Host removes the EMPTY dupe: confirmation names them, cancel does nothing, confirm removes only that entry', async () => {
  await H.click(`[data-rmperson="${d2uid}"]`); await H.waitForSelector('#confirm[open]');
  eq((await H.locator('#confirm-msg').innerText()).trim(), 'Remove Alvin? They have no items.', 'confirmation text');
  await H.click('#confirm-no'); await H.waitForTimeout(600);
  eq(await alvinCards(H), 3, 'cancel removed nothing');
  await H.click(`[data-rmperson="${d2uid}"]`); await H.waitForSelector('#confirm[open]'); await H.click('#confirm-yes');
  await until(H, () => [...document.querySelectorAll('#p-content .person')].filter((c) => /^Alvin/.test(c.querySelector('header b').textContent)).length === 2);
  await until(H, () => /\$2\.75/.test(document.querySelector('#p-sum').innerText)); // the other dupe's item is untouched
});
await check('Host removes the dupe WITH an item: confirmation shows item count + total; totals, By dish, phone order update live', async () => {
  await H.click(`[data-rmperson="${d1uid}"]`); await H.waitForSelector('#confirm[open]');
  eq((await H.locator('#confirm-msg').innerText()).trim(), 'Remove Alvin and their 1 item ($2.75)?', 'confirmation text');
  await H.click('#confirm-no'); await H.waitForTimeout(600);
  has(await H.locator('#p-sum').innerText(), '$2.75', 'cancel kept the item');
  await H.click(`[data-rmperson="${d1uid}"]`); await H.waitForSelector('#confirm[open]'); await H.click('#confirm-yes');
  await until(H, () => /\$0\.00/.test(document.querySelector('#p-sum').innerText) && [...document.querySelectorAll('#p-content .person')].filter((c) => /^Alvin/.test(c.querySelector('header b').textContent)).length === 1);
  await H.click('[data-tab="dish"]');
  await until(H, () => !/Thai Iced Tea/.test(document.querySelector('#p-content').innerText));
  await H.click('[data-tab="host"]'); await H.click('#c-phone');
  const txt = await H.evaluate(() => navigator.clipboard.readText());
  if (/Thai Iced Tea/.test(txt)) throw new Error('removed person\'s item is still in the phone order:\n' + txt);
  has(txt, /Est\. subtotal \$0\.00 before tax/);
  await H.click('[data-tab="feed"]');
  await until(H, () => /Alvin \(host\) removed Alvin from the room/.test(document.querySelector('#p-content').innerText));
  await until(A, () => document.querySelector(`.card[data-id="206989"] [data-qty]`).textContent === '0');
});
await check('Only the host\'s own "Alvin" remains and the host still has full control', async () => {
  await H.click('[data-tab="people"]');
  eq(await alvinCards(H), 1, 'one Alvin left');
  eq(await H.locator('.person.me [data-rmperson]').count(), 0, 'still no self-remove');
});
await check('A removed person whose browser is still open comes back as a fresh empty entry (no invisible picks)', async () => {
  const d3 = await mk();
  await d3.page.goto(friendUrl); await d3.page.fill('#namebox-input', 'Pat'); await d3.page.click('#namebox-form button'); await d3.page.waitForSelector('.card');
  await until(H, () => /Pat/.test(document.querySelector('#p-content').innerText), null, 10000);
  const patUid = await H.evaluate(() => Object.entries(window.__spices.S.members).find(([, m]) => m.name === 'Pat')[0]);
  await H.click(`[data-rmperson="${patUid}"]`); await H.waitForSelector('#confirm[open]'); await H.click('#confirm-yes');
  await until(H, ([u, name]) => { const m = window.__spices.S.members; return m[u] && m[u].name === name; }, [patUid, 'Pat'], 10000);
  await d3.ctx.close();
});

await check('Host deletes the room completely — friends see "Room not found"', async () => {
  await H.click('[data-tab="host"]');
  await openDanger(H); await H.click('#h-delete'); await H.waitForSelector('#confirm[open]'); await H.click('#confirm-yes');
  await until(A, () => /Room not found/.test(document.body.innerText), null, 10000);
  await until(H, () => /Start a group order/.test(document.body.innerText), null, 10000);
});

await check('No page errors on any device', async () => {
  const all = [...H.errors, ...A.errors, ...S.errors];
  if (all.length) throw new Error(all[0]);
});

await browser.close(); stop();
const fails = results.filter((r) => r[1] === 'FAIL');
console.log(`\n${results.length - fails.length}/${results.length} checks passed`);
process.exit(fails.length ? 1 : 0);
