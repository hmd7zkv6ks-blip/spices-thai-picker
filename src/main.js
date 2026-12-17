import './style.css';
import { MENU, CATEGORIES, SPICE_LEVELS, RESTAURANT, photoThumb, photoLarge, dishById, catEmoji } from './menu.js';
import { createBackend } from './data.js';
import { USE_EMULATOR } from './config.js';
import {
  money, protoParts, unitPrice, lineTotal, optionText, lineKey, groupByDish, subtotal, totals, splitTotals,
  formatWhen, countdown, phoneOrderText, perPersonText, splitBillText,
} from './format.js';

/* ---------------- tiny helpers ---------------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
const rand = (n, alpha) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => alpha[x % alpha.length]).join('');
const ROOM_ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS = ['#c8321f', '#1f5d3a', '#b7791f', '#2f6f8f', '#8a4b2a', '#5a7d2a', '#a23b72'];
const colorFor = (s) => COLORS[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const initial = (n) => esc((n || '?').trim().charAt(0).toUpperCase());
const avatar = (uid, name, cls = '') => `<span class="av ${cls}" style="background:${colorFor(uid)}" title="${esc(name)}" aria-hidden="true">${initial(name)}</span>`;
const STATUS = { picking: 'Picking…', done: 'Done ✅', tea: 'Just here for Thai tea 🧋' };
const REACTIONS = ['❤️', '🔥', '🤤'];

/* ---------------- state ---------------- */
let backend, code = null, hostKey = null, unsub = null, hbTimer = null;
const S = {
  me: '', name: ls.get('spices:name') || '', room: undefined, isHost: false, members: {}, presence: {}, picks: [], events: [], reactions: [], notes: {},
  fromCache: false, pending: false, offline: !navigator.onLine, error: null, got: new Set(), joined: false, now: Date.now(),
};
const F = { cat: 'all', q: '', spicy: false, veg: false, peanuts: false, popular: false, sort: 'popular' };
let prevAllDone = false;

const isOpen = () => S.room && !S.room.locked && !(S.room.deadlineAt && S.now >= S.room.deadlineAt);
const myPicks = () => S.picks.filter((p) => p.uid === S.me);
const taxRate = RESTAURANT.taxRate;
const link = (hostToo = false) => `${location.origin}${location.pathname}?room=${code}${hostToo && hostKey ? '&host=' + hostKey : ''}`;

function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  try { if (!t.matches(':popover-open')) t.showPopover(); } catch { /* older browsers: still visible */ }
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.classList.remove('show'); try { t.hidePopover(); } catch { /* ignore */ } }, ms);
}
async function copy(text, okMsg = 'Copied ✅') {
  try { await navigator.clipboard.writeText(text); } catch {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch { /* ignore */ } ta.remove();
  }
  toast(okMsg);
}
function confirmDlg(message, yes = 'Yes, do it') {
  return new Promise((res) => {
    const d = $('#confirm'); $('#confirm-msg').textContent = message; $('#confirm-yes').textContent = yes;
    const done = (v) => { d.close(); res(v); };
    $('#confirm-yes').onclick = () => done(true); $('#confirm-no').onclick = () => done(false);
    d.oncancel = () => res(false); d.showModal();
  });
}
const fail = (e) => {
  console.error('[spices] write failed:', e?.code, e?.message || e);
  const msg = String(e?.code || e?.message || e);
  if (msg.includes('permission')) toast(S.room?.locked ? 'Order locked 🔒' : `Not allowed (${e?.code || 'permission-denied'}) — if this keeps happening, tell the host`, 5000);
  else toast(`Could not save (${msg.slice(0, 60)}) — will retry if offline`, 4000);
};

/* ---------------- boot ---------------- */
async function boot() {
  backend = await createBackend();
  S.me = backend.uid;
  const p = new URLSearchParams(location.search);
  const raw = (p.get('room') || '').toUpperCase().replace(/\s/g, '');
  code = raw ? (raw.startsWith('THAI-') ? raw : 'THAI-' + raw) : null;
  hostKey = p.get('host') || (code ? ls.get('spices:host:' + code) : null);
  if (backend.mode === 'local') $('#demo-banner').hidden = false;
  addEventListener('online', () => { S.offline = false; schedule(); });
  addEventListener('offline', () => { S.offline = true; schedule(); });
  if (USE_EMULATOR) window.__spices = { backend, S };
  if (!code) return landing();
  await askName();
  enterRoom();
}

/* ---------------- landing ---------------- */
function landing() {
  $('#app').innerHTML = `
  <main class="landing">
    <div class="hero">
      <div class="hero-emoji" aria-hidden="true">🍜🌶️🧋</div>
      <h1>${RESTAURANT.name}</h1>
      <p class="sub">Group order, zero chaos. Start a room, send friends one link, watch everyone's picks show up live — then call in one pickup order.</p>
      <form id="start" class="stack">
        <label for="hn">Your name (you'll be the host)</label>
        <input id="hn" maxlength="30" autocomplete="given-name" required value="${esc(S.name)}" placeholder="e.g. Alvin">
        <button class="btn primary big" type="submit">Start a group order 🌶️</button>
      </form>
      <ol class="how"><li>Start a room &amp; copy the link</li><li>Friends open it, add their name, pick food</li><li>You lock it, copy the order, call ${RESTAURANT.phone}</li></ol>
      <p class="fine">No accounts · no payment in the app · rooms are private to people with the link and auto-delete.</p>
    </div>
  </main>`;
  $('#start').onsubmit = async (e) => {
    e.preventDefault();
    const name = $('#hn').value.trim(); if (!name) return;
    S.name = name; ls.set('spices:name', name);
    code = 'THAI-' + rand(8, ROOM_ALPHA); hostKey = rand(24, ROOM_ALPHA + 'abcdefghjkmnpqrstuvwxyz');
    try { await backend.createRoom(code, hostKey, { hostName: name, name }); } catch (err) { return fail(err); }
    ls.set('spices:host:' + code, hostKey);
    history.replaceState(null, '', `?room=${code}&host=${hostKey}`);
    enterRoom(true);
  };
}

function askName() {
  if (S.name) return Promise.resolve();
  return new Promise((res) => {
    const d = $('#namebox');
    $('#namebox-form').onsubmit = (e) => {
      e.preventDefault();
      const n = $('#namebox-input').value.trim(); if (!n) return;
      S.name = n; ls.set('spices:name', n); d.close(); res();
    };
    d.addEventListener('cancel', (e) => e.preventDefault());
    d.showModal(); setTimeout(() => $('#namebox-input').focus(), 50);
  });
}

/* ---------------- room ---------------- */
function enterRoom(justCreated = false) {
  $('#app').innerHTML = shell();
  bindStatic();
  buildChips(); renderList();
  const cached = (() => { try { return JSON.parse(ls.get('spices:cache:' + code)); } catch { return null; } })();
  if (cached && cached.me === S.me) Object.assign(S, { picks: cached.picks || [], members: cached.members || {}, room: undefined });
  unsub = backend.subscribe(code, (m) => {
    for (const k of Object.keys(m)) {
      if (k === 'fromCache') S.fromCache = m[k]; else if (k === 'pendingWrites') S.pending = m[k]; else if (k === 'error') S.error = m[k];
      else S[k] = m[k];
      S.got.add(k);
    }
    if (m.room !== undefined || m.members !== undefined) afterSnapshot(justCreated);
    schedule();
  });
  setInterval(() => { S.now = Date.now(); renderHeader(); renderBanner(); }, 1000);
  hbTimer = setInterval(() => backend.heartbeat(code).catch(() => {}), 15000);
  backend.heartbeat(code).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) backend.heartbeat(code).catch(() => {}); });
}

function afterSnapshot() {
  if (S.room === null && S.got.has('room')) return; // "room not found" handled in render
  if (!S.joined && S.room && S.got.has('members') && S.got.has('isHost')) {
    S.joined = true;
    if (hostKey && !S.isHost) backend.claimHost(code, hostKey).catch(() => {});
    const mine = S.members[S.me];
    if (!mine) backend.setMember(code, { name: S.name, status: 'picking', joinedAt: Date.now() }).then(() => backend.addEvent(code, `${S.name} joined 👋`)).catch(fail);
    else if (mine.name !== S.name) backend.setMember(code, { name: S.name, status: mine.status }).catch(() => {});
  } else if (S.joined && S.got.has('members') && !S.members[S.me] && !S.rejoining) {
    // the host removed this participant while this browser is still open: come back as a fresh,
    // empty entry instead of leaving invisible picks behind
    S.rejoining = true;
    backend.setMember(code, { name: S.name, status: 'picking', joinedAt: Date.now() }).catch(() => {}).finally(() => { S.rejoining = false; });
  }
  // confetti when everyone present is done
  const mem = Object.entries(S.members);
  const allDone = mem.length >= 2 && S.picks.length > 0 && mem.every(([, m]) => m.status !== 'picking');
  if (allDone && !prevAllDone) confetti();
  prevAllDone = allDone;
  ls.set('spices:cache:' + code, JSON.stringify({ me: S.me, picks: myPicks(), members: S.members }));
}

let raf = 0;
function schedule() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); }

function shell() {
  return `
  <header class="hdr" id="hdr"></header>
  <div id="banner" role="status" aria-live="polite"></div>
  <div class="ctrl" id="ctrl">
    <div class="search"><input id="q" type="search" placeholder="Search dishes…" aria-label="Search dishes" autocomplete="off"></div>
    <div class="chips" id="cats" role="tablist" aria-label="Categories"></div>
    <div class="chips filters" id="filters" aria-label="Filters">
      <button class="chip" data-f="spicy" aria-pressed="false">🌶️ Spicy</button>
      <button class="chip" data-f="veg" aria-pressed="false">🥦 Vegetarian-friendly</button>
      <button class="chip" data-f="peanuts" aria-pressed="false">🥜 Contains peanuts</button>
      <button class="chip" data-f="popular" aria-pressed="false">⭐ Most liked</button>
      <select id="sort" aria-label="Sort"><option value="popular">Sort: Popular</option><option value="price">Sort: Price low–high</option></select>
      <button class="chip surprise" id="surprise">🎲 Surprise me</button>
    </div>
  </div>
  <main id="list" class="list"></main>
  <footer class="foot">
    <p>Prices may differ in store — final total confirmed when ordering. Tax shown is an estimate (~10.25%).</p>
    <p>Food photos via the restaurant's website, Yelp customer photos and DoorDash menu photos — <a href="${RESTAURANT.yelp}" target="_blank" rel="noopener">Yelp — Spices Thai Kitchen, Arcadia</a>. Dishes without a photo show an emoji card.</p>
    <p class="fine">Picks are shared only with people who have this room's link and auto-delete. Only your display name and food picks are stored.</p>
  </footer>
  <nav class="bar" id="bar" aria-label="My order"></nav>`;
}

function bindStatic() {
  $('#q').addEventListener('input', (e) => { F.q = e.target.value.trim().toLowerCase(); renderList(); });
  $('#sort').addEventListener('change', (e) => { F.sort = e.target.value; renderList(); });
  $('#filters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    F[b.dataset.f] = !F[b.dataset.f]; b.setAttribute('aria-pressed', F[b.dataset.f]); renderList();
  });
  $('#surprise').onclick = surprise;
  $('#cats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    F.cat = b.dataset.cat; $$('#cats .chip').forEach((c) => c.setAttribute('aria-selected', c === b)); renderList();
    window.scrollTo({ top: $('#list').offsetTop - $('#ctrl').offsetHeight - 6, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  $('#list').addEventListener('click', onListClick);
  $('#bar').addEventListener('click', onBarClick);
}

function buildChips() {
  $('#cats').innerHTML = [{ id: 'all', name: 'All', emoji: '🍽️' }, ...CATEGORIES]
    .map((c) => `<button class="chip" role="tab" data-cat="${c.id}" aria-selected="${c.id === F.cat}">${c.emoji} ${c.name}</button>`).join('');
}

/* ---------------- render ---------------- */
function render() {
  if (S.room === null && S.got.has('room')) { $('#app').innerHTML = `<main class="landing"><div class="hero"><div class="hero-emoji">🫠</div><h1>Room not found</h1><p class="sub">This link may have expired or been cleared. Ask the host for a fresh one — or start your own.</p><a class="btn primary" href="${location.pathname}">Start a new room</a></div></main>`; return; }
  if (!$('#hdr')) return;
  renderHeader(); renderBanner(); patchCards(); renderBar();
  if ($('#panel')?.open) renderPanel();
  if ($('#sheet')?.open) refreshSheetMeta();
}

function renderHeader() {
  const h = $('#hdr'); if (!h) return;
  const r = S.room || {};
  let timing = '';
  if (r.deadlineAt) {
    timing = S.now < r.deadlineAt ? `Order closes in <b>${countdown(r.deadlineAt, S.now)}</b>` : 'Order closed';
    if (r.pickupAt) timing += ` — pickup ${esc(formatWhen(r.pickupAt))}`;
  } else if (r.pickupAt) timing = `Pickup ${esc(formatWhen(r.pickupAt))}`;
  const html = `
    <div class="hdr-top">
      <div><h1>🌶️ ${RESTAURANT.name}</h1>
      <p class="addr">${RESTAURANT.address} · <a href="tel:${RESTAURANT.tel}" class="tel">📞 ${RESTAURANT.phone}</a></p></div>
    </div>
    <div class="hdr-row">
      ${timing ? `<span class="pill time">⏰ ${timing}</span>` : ''}
      <span class="pill room" title="Room code">🔑 ${esc(code)}</span>
      <button class="btn small" id="share">Share link</button>
      ${S.isHost ? '<span class="pill host">👑 Host</span>' : ''}
    </div>`;
  if (h.dataset.sig !== html) { h.innerHTML = html; h.dataset.sig = html; $('#share').onclick = share; }
}

function renderBanner() {
  const b = $('#banner'); if (!b) return;
  const out = [];
  const offline = S.offline || (S.fromCache && backend.mode === 'firebase' && S.got.has('room') && S.now - (renderBanner.since ||= S.now) > 3000);
  if (!S.fromCache) renderBanner.since = 0;
  if (offline) out.push('<div class="ban warn">📡 Reconnecting… your picks are saved and will sync when you\'re back online.</div>');
  else if (S.pending && backend.mode === 'firebase') out.push('<div class="ban">Syncing…</div>');
  if (S.error) out.push(`<div class="ban warn">Connection problem (${esc(S.error)}). Check your Firebase setup.</div>`);
  if (S.room?.locked) out.push(`<div class="ban lock">🔒 Order locked — ${esc(S.room.hostName)} is calling it in 📞</div>`);
  else if (S.room?.deadlineAt && S.now >= S.room.deadlineAt) out.push('<div class="ban lock">⏰ Deadline passed — picks are closed.</div>');
  const sig = out.join(''); if (b.dataset.sig !== sig) { b.innerHTML = sig; b.dataset.sig = sig; }
}

/* ---- menu list ---- */
function visibleDishes() {
  let d = MENU.filter((x) => (F.cat === 'all' || x.category === F.cat)
    && (!F.q || (x.name + ' ' + x.desc).toLowerCase().includes(F.q))
    && (!F.spicy || x.spicy > 0) && (!F.veg || x.tags.includes('vegetarian'))
    && (!F.peanuts || x.tags.includes('peanuts')) && (!F.popular || x.tags.includes('popular')));
  if (F.sort === 'price') d = [...d].sort((a, b) => a.price - b.price);
  else d = [...d].sort((a, b) => (b.tags.includes('popular') - a.tags.includes('popular')));
  return d;
}

function cardHtml(d) {
  const t = photoThumb(d);
  const img = t ? `<img src="${t}" alt="${esc(d.name)}" loading="lazy" decoding="async" width="240" height="180">`
    : `<div class="ph" role="img" aria-label="${esc(d.name)} (photo coming soon)"><span>${catEmoji(d)}</span></div>`;
  const chili = d.spicy ? `<span class="chili" title="Spicy">${'🌶️'.repeat(Math.min(3, d.spicy))}</span>` : '';
  return `<article class="card" data-id="${d.id}">
    <button class="card-main" data-open="${d.id}" aria-label="${esc(d.name)}, ${money(d.price)}. Open details">
      <span class="pic">${img}${d.tags.includes('popular') ? '<span class="badge star">⭐ Most liked</span>' : ''}</span>
      <span class="body"><span class="title">${esc(d.name)}</span>
      <span class="desc">${esc(d.desc)}</span>
      <span class="meta"><b>${money(d.price)}</b>${chili}${d.tags.includes('vegetarian') ? '<span title="Vegetarian-friendly">🥦</span>' : ''}${d.tags.includes('peanuts') ? '<span class="warnb" title="Contains peanuts">🥜 peanuts</span>' : ''}</span></span>
    </button>
    <div class="card-foot"><span class="who" data-who></span>
      <span class="step" role="group" aria-label="Quantity of ${esc(d.name)}">
        <button class="sbtn" data-dec="${d.id}" aria-label="Remove one ${esc(d.name)}">−</button>
        <output data-qty aria-live="polite">0</output>
        <button class="sbtn plus" data-inc="${d.id}" aria-label="Add one ${esc(d.name)}">+</button></span></div>
  </article>`;
}

function renderList() {
  const list = $('#list'); if (!list) return;
  const d = visibleDishes();
  list.innerHTML = d.length ? d.map(cardHtml).join('') : '<div class="empty"><div>🔎</div><p>No dishes match that. Try fewer filters?</p></div>';
  patchCards();
}

function patchCards() {
  const byDish = new Map();
  for (const p of S.picks) { const a = byDish.get(p.dishId) || []; a.push(p); byDish.set(p.dishId, a); }
  const open = isOpen();
  $$('#list .card').forEach((c) => {
    const id = c.dataset.id, ps = byDish.get(id) || [];
    const mine = ps.filter((p) => p.uid === S.me).reduce((s, p) => s + p.qty, 0);
    $('[data-qty]', c).textContent = mine;
    c.classList.toggle('picked', mine > 0);
    $('[data-dec]', c).disabled = !mine || !open; $('[data-inc]', c).disabled = !open;
    const uids = [...new Set(ps.map((p) => p.uid))].filter((u) => u !== S.me);
    const names = uids.map((u) => S.members[u]?.name).filter(Boolean);
    const who = $('[data-who]', c);
    const html = names.length ? `${uids.slice(0, 4).map((u) => avatar(u, S.members[u]?.name)).join('')}<span class="whotxt">${esc(names.slice(0, 2).join(' + '))}${names.length > 2 ? ` +${names.length - 2}` : ''} got this</span>` : '';
    if (who.dataset.sig !== html) { who.innerHTML = html; who.dataset.sig = html; }
    const rc = S.reactions.filter((r) => r.target === id).length;
    c.dataset.rc = rc;
  });
}

function onListClick(e) {
  const o = e.target.closest('[data-open]'); if (o) return openSheet(o.dataset.open);
  const inc = e.target.closest('[data-inc]'), dec = e.target.closest('[data-dec]');
  if (inc) { const d = dishById(inc.dataset.inc); if (d.proteins || d.spice !== false) return openSheet(d.id); addPick(d, {}, inc); }
  if (dec) { const mine = myPicks().filter((p) => p.dishId === dec.dataset.dec).sort((a, b) => (b.at || 0) - (a.at || 0))[0]; if (mine) changeQty(mine, -1); }
}

/* ---- picks ---- */
let lastEv = { text: '', at: 0 };
function logEvent(text) {
  if (lastEv.text === text && Date.now() - lastEv.at < 8000) return;
  lastEv = { text, at: Date.now() };
  backend.addEvent(code, text).catch(() => {});
}
const spicyMark = (p) => ((p.spice ?? 0) >= 2 ? ' 🌶️' : '');

function addPick(dish, o, fromEl) {
  if (!isOpen()) return toast('Order is closed 🔒');
  const np = { dishId: dish.id, protein: o.protein || '', spice: o.spice ?? 0, notes: (o.notes || '').trim(), qty: o.qty || 1 };
  const same = myPicks().find((p) => lineKey(p) === lineKey(np));
  const row = same ? { ...same, qty: Math.min(20, same.qty + np.qty) } : { id: uuid(), ...np, at: Date.now() };
  S.picks = same ? S.picks.map((p) => (p.id === same.id ? { ...p, ...row } : p)) : [...S.picks, { ...row, uid: S.me }];
  backend.putPick(code, row).catch(fail);
  logEvent(`${S.name} added ${dish.name}${spicyMark(np)}`);
  chiliPop(fromEl); schedule();
}

// remove my own line(s) outright (used by the dish sheet, "Clear my items")
function removeMyPicks(ids, label) {
  if (!isOpen()) return toast('Order is closed 🔒');
  if (!ids.length) return;
  S.picks = S.picks.filter((p) => !ids.includes(p.id));
  ids.forEach((id) => backend.deletePick(code, id).catch(fail));
  logEvent(`${S.name} removed ${label}`);
  schedule();
}

function changeQty(p, delta) {
  if (!isOpen()) return toast('Order is closed 🔒');
  const q = p.qty + delta, dish = dishById(p.dishId);
  if (q < 1) { S.picks = S.picks.filter((x) => x.id !== p.id); backend.deletePick(code, p.id).catch(fail); logEvent(`${S.name} removed ${dish.name}`); }
  else { S.picks = S.picks.map((x) => (x.id === p.id ? { ...x, qty: Math.min(20, q) } : x)); backend.putPick(code, { ...p, qty: Math.min(20, q) }).catch(fail); }
  schedule();
}

function chiliPop(el) {
  if (reduceMotion || !el) return;
  const r = el.getBoundingClientRect(), s = document.createElement('span');
  s.className = 'pop'; s.textContent = '🌶️'; s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + 'px';
  document.body.appendChild(s); setTimeout(() => s.remove(), 800);
}

/* ---- bottom bar ---- */
function renderBar() {
  const mine = myPicks(), n = mine.reduce((s, p) => s + p.qty, 0), sub = subtotal(mine);
  const everyone = S.picks.reduce((s, p) => s + p.qty, 0);
  const done = S.members[S.me]?.status === 'done';
  const html = `
    <div class="mine"><b>${n}</b> item${n === 1 ? '' : 's'}<span>${money(sub)} est.</span></div>
    <button class="btn live" id="open-panel">👀 Want to order (live)<span class="count">${everyone}</span></button>
    <button class="btn ${done ? 'doneon' : 'primary'}" id="done" aria-pressed="${done}">${done ? 'Done ✅ (undo)' : "I'm done ✅"}</button>`;
  const b = $('#bar'); if (b.dataset.sig !== html) { b.innerHTML = html; b.dataset.sig = html; }
}
function onBarClick(e) {
  if (e.target.closest('#open-panel')) return openPanel();
  if (e.target.closest('#done')) {
    const cur = S.members[S.me]?.status, next = cur === 'done' ? 'picking' : 'done';
    if (!isOpen()) return toast('Order is closed 🔒');
    setStatus(next);
  }
}
function setStatus(next) {
  S.members = { ...S.members, [S.me]: { ...S.members[S.me], status: next } }; schedule();
  backend.setMember(code, { name: S.name, status: next }).catch(fail);
  logEvent(next === 'done' ? `${S.name} is done ✅` : next === 'tea' ? `${S.name} is just here for Thai tea 🧋` : `${S.name} is picking again…`);
}

/* ---- dish sheet ---- */
let sheet = null; // {dish, editId, protein, spice, notes, qty}
const ALLERGY = [['no peanuts', '🥜 No peanuts'], ['no shellfish', '🦐 No shellfish'], ['no egg', '🥚 No egg'], ['gluten-free please', '🌾 Gluten-free request']];

function openSheet(id, editPick) {
  const dish = dishById(id); if (!dish) return;
  const proteinDefault = dish.proteins ? dish.proteins[0] : '';
  sheet = editPick
    ? { dish, editId: editPick.id, protein: editPick.protein, spice: editPick.spice, notes: editPick.notes || '', qty: editPick.qty }
    : { dish, editId: null, protein: proteinDefault, spice: dish.spicy ? 2 : 0, notes: '', qty: 1 };
  const d = $('#sheet'), big = photoLarge(dish);
  d.innerHTML = `
    <div class="sheet-body">
      <button class="x" data-close aria-label="Close">✕</button>
      <div class="big">${big ? `<img src="${big}" alt="${esc(dish.name)}" decoding="async">` : `<div class="ph big-ph" role="img" aria-label="${esc(dish.name)}"><span>${catEmoji(dish)}</span><small>No photo of this dish yet</small></div>`}</div>
      <h2>${esc(dish.name)} <span class="price" id="s-price"></span></h2>
      <div id="s-have" class="have" hidden></div>
      <p class="desc">${esc(dish.desc)}</p>
      <p class="tags">${dish.spicy ? '<span>🌶️ Spicy</span>' : ''}${dish.tags.includes('vegetarian') ? '<span>🥦 Vegetarian-friendly</span>' : ''}${dish.tags.includes('popular') ? '<span>⭐ Most liked</span>' : ''}${dish.tags.includes('peanuts') ? '<span class="warnb">🥜 Contains peanuts — tap “No peanuts” below if needed</span>' : ''}</p>
      <div id="s-who" class="whorow"></div>
      <div class="react" id="s-react" aria-label="Reactions"></div>
      ${dish.proteins ? `<fieldset class="opt"><legend>${dish.proteins[0] === 'As listed' ? 'Protein if applicable' : 'Protein'}</legend><div class="opts" id="s-prot">${dish.proteins.map((p) => { const pp = protoParts(p); return `<button type="button" class="chip" data-prot="${esc(p)}" aria-pressed="false">${esc(pp.label)}${pp.extra ? ` <i>+${money(pp.extra)}</i>` : ''}</button>`; }).join('')}</div></fieldset>` : ''}
      ${dish.spice !== false ? `<fieldset class="opt"><legend>Spice level</legend><div class="meter" id="s-spice">${SPICE_LEVELS.map((l, i) => `<button type="button" data-spice="${i}" aria-pressed="false"><span class="m">${i === 0 ? '○' : '🌶️'.repeat(Math.min(i, 3)) + (i === 4 ? '🔥' : '')}</span><small>${l}</small></button>`).join('')}</div></fieldset>` : ''}
      <fieldset class="opt"><legend>Allergies &amp; requests</legend>
        <div class="opts" id="s-allergy">${ALLERGY.map(([k, l]) => `<button type="button" class="chip" data-al="${k}" aria-pressed="false">${l}</button>`).join('')}</div>
        <label class="lbl" for="s-notes">Notes</label>
        <textarea id="s-notes" rows="2" maxlength="140" placeholder="extra sauce, less oil…"></textarea></fieldset>
      <div class="sheet-foot">
        <span class="step big" role="group" aria-label="Quantity"><button class="sbtn" id="s-minus" aria-label="Less">−</button><output id="s-qty">1</output><button class="sbtn plus" id="s-plus" aria-label="More">+</button></span>
        <button class="btn primary grow" id="s-add"></button>
      </div>
    </div>`;
  d.showModal(); syncSheet(); refreshSheetMeta();
  $('#s-notes').value = sheet.notes;
  d.onclick = (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); };
  $('#s-prot')?.addEventListener('click', (e) => { const b = e.target.closest('[data-prot]'); if (b) { sheet.protein = b.dataset.prot; syncSheet(); } });
  $('#s-spice')?.addEventListener('click', (e) => { const b = e.target.closest('[data-spice]'); if (b) { sheet.spice = Number(b.dataset.spice); syncSheet(); } });
  $('#s-allergy').addEventListener('click', (e) => {
    const b = e.target.closest('[data-al]'); if (!b) return;
    const k = b.dataset.al, parts = parseNotes(sheet.notes), i = parts.indexOf(k);
    if (i >= 0) parts.splice(i, 1); else parts.push(k);
    sheet.notes = parts.join(', '); $('#s-notes').value = sheet.notes; syncSheet();
  });
  $('#s-notes').addEventListener('input', (e) => { sheet.notes = e.target.value; syncSheet(true); });
  $('#s-minus').onclick = () => { sheet.qty = Math.max(sheet.editId ? 0 : 1, sheet.qty - 1); syncSheet(); }; // editing: 0 = remove
  $('#s-plus').onclick = () => { sheet.qty = Math.min(20, sheet.qty + 1); syncSheet(); };
  $('#s-add').onclick = submitSheet;
}
const parseNotes = (n) => n.split(',').map((x) => x.trim()).filter(Boolean);

function syncSheet(skipNotes) {
  if (!sheet) return;
  $$('#s-prot [data-prot]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.prot === sheet.protein));
  $$('#s-spice [data-spice]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.spice) === sheet.spice));
  const parts = parseNotes(sheet.notes.toLowerCase());
  $$('#s-allergy [data-al]').forEach((b) => b.setAttribute('aria-pressed', parts.includes(b.dataset.al)));
  $('#s-qty').textContent = sheet.qty;
  const unit = unitPrice(sheet.dish, sheet.protein);
  $('#s-price').textContent = money(unit);
  const zero = !!sheet.editId && sheet.qty === 0; // editing a line and stepped down to 0
  $('#s-add').textContent = zero ? 'Remove from my order' : `${sheet.editId ? 'Update my order' : 'Add to my order'} · ${money(unit * sheet.qty)}`;
  $('#s-add').classList.toggle('primary', !zero); $('#s-add').classList.toggle('danger', zero);
  $('#s-add').disabled = !isOpen();
}

function refreshSheetMeta() {
  if (!sheet) return;
  const id = sheet.dish.id;
  // "You already have N× this" + one obvious Remove button
  const have = $('#s-have'), mineLines = myPicks().filter((p) => p.dishId === id);
  const lines = sheet.editId ? mineLines.filter((p) => p.id === sheet.editId) : mineLines;
  if (lines.length) {
    const n = lines.reduce((t, p) => t + p.qty, 0);
    const detail = !sheet.editId && lines.length > 1 ? `<small>${lines.map((p) => `${p.qty}× ${esc(optionText(p) || 'plain')}`).join(' · ')}</small>` : '';
    have.innerHTML = `<span>✅ ${sheet.editId ? 'This line is in your order' : 'You already have'} <b>${n}×</b>${sheet.editId ? '' : ' of this'}</span>${detail}<button type="button" class="btn danger small" id="s-remove" ${isOpen() ? '' : 'disabled'}>${lines.length > 1 ? `Remove all ${n}× from my order` : 'Remove from my order'}</button>`;
    have.hidden = false;
    $('#s-remove').onclick = () => { const name = sheet.dish.name; removeMyPicks(lines.map((p) => p.id), name); sheet = null; $('#sheet').close(); toast(`Removed ${name}`); };
  } else { have.hidden = true; have.innerHTML = ''; }
  const who = [...new Set(S.picks.filter((p) => p.dishId === id && p.uid !== S.me).map((p) => p.uid))];
  $('#s-who').innerHTML = who.length ? `${who.map((u) => avatar(u, S.members[u]?.name)).join('')}<span>${esc(who.map((u) => S.members[u]?.name).filter(Boolean).join(' + '))} got this</span>` : '';
  const rb = $('#s-react');
  rb.innerHTML = REACTIONS.map((r) => { const c = S.reactions.filter((x) => x.target === id && x.emoji === r); const on = c.some((x) => x.uid === S.me); return `<button class="rx" data-rx="${r}" aria-pressed="${on}" aria-label="${r} ${c.length}">${r}<b>${c.length || ''}</b></button>`; }).join('');
  $$('[data-rx]', rb).forEach((b) => (b.onclick = () => react(id, b.dataset.rx)));
}

function react(target, emoji) {
  const on = !S.reactions.some((r) => r.target === target && r.emoji === emoji && r.uid === S.me);
  S.reactions = on ? [...S.reactions, { id: uuid(), uid: S.me, target, emoji }] : S.reactions.filter((r) => !(r.target === target && r.emoji === emoji && r.uid === S.me));
  backend.setReaction(code, target, emoji, on).catch(fail); schedule();
}

function submitSheet() {
  if (!isOpen()) return toast('Order is closed 🔒');
  const { dish, editId } = sheet;
  if (editId && sheet.qty === 0) { removeMyPicks([editId], dish.name); sheet = null; $('#sheet').close(); toast(`Removed ${dish.name}`); return; }
  const np = { dishId: dish.id, protein: sheet.protein, spice: dish.spice === false ? 0 : sheet.spice, notes: sheet.notes.trim(), qty: sheet.qty };
  if (editId) {
    const old = S.picks.find((p) => p.id === editId);
    const other = myPicks().find((p) => p.id !== editId && lineKey(p) === lineKey(np));
    if (other) { backend.putPick(code, { ...other, qty: Math.min(20, other.qty + np.qty) }).catch(fail); backend.deletePick(code, editId).catch(fail); }
    else backend.putPick(code, { ...old, ...np }).catch(fail);
    if (old && old.spice !== np.spice) logEvent(`${S.name} changed ${dish.name} to ${SPICE_LEVELS[np.spice]}`);
    else logEvent(`${S.name} updated ${dish.name}`);
  } else addPick(dish, np, $('#s-add'));
  sheet = null; $('#sheet').close();
}

/* ---- surprise me ---- */
const POOL = ['206471', '206472', '206425', '206966', '206967', '206968', '206419', '206456', '206459', '206959', '206440', '206436', '206432', '206476']; // dish ids: Pad Thai, Pad See Ew, Spicy Basil, curries, fried rice, Tom Kha, egg rolls, dumplings, drunken noodle
function surprise() {
  const pool = MENU.filter((d) => POOL.includes(d.id));
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const d = $('#roulette'), txt = $('#roulette-text');
  d.showModal();
  const finish = () => { d.close(); openSheet(pick.id); toast(`🎲 Surprise! ${pick.name}`); };
  if (reduceMotion) { txt.textContent = pick.name; return setTimeout(finish, 600); }
  let i = 0; const iv = setInterval(() => { txt.textContent = pool[i++ % pool.length].name; }, 90);
  setTimeout(() => { clearInterval(iv); txt.textContent = '🎉 ' + pick.name; setTimeout(finish, 650); }, 1300);
}

/* ---- share ---- */
async function share() {
  const url = link(false), text = `Pick your food for our ${RESTAURANT.name} order 🌶️`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: RESTAURANT.name, text, url }); return; } catch { /* cancelled */ } }
  copy(url, 'Friends link copied — send it around 🔗');
}

/* ---------------- live panel ---------------- */
let tab = 'people', view = 'person', dzOpen = false; // dzOpen: keep the host's Danger zone open across live re-renders
function openPanel() {
  const d = $('#panel');
  d.innerHTML = `<div class="sheet-body panel-body"><button class="x" data-close aria-label="Close">✕</button><h2>👀 Want to order</h2><div id="p-sum"></div>
    <div class="tabs" role="tablist" id="p-tabs"></div><div id="p-content" aria-live="polite"></div></div>`;
  d.onclick = (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); };
  $('#p-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; renderPanel(true); } });
  $('#p-content').addEventListener('click', onPanelClick);
  $('#p-content').addEventListener('change', onPanelChange);
  $('#p-content').addEventListener('toggle', (e) => { if (e.target.matches?.('details.danger-zone')) dzOpen = e.target.open; }, true);
  d.showModal(); renderPanel(true);
}

function renderPanel(force) {
  const content = $('#p-content'); if (!content) return;
  if (!force && content.contains(document.activeElement) && document.activeElement.matches('input,textarea,select')) return; // don't steal focus while typing
  const tabs = [['people', 'By person'], ['dish', 'By dish'], ['feed', 'Activity'], ['here', 'Who’s here']];
  if (S.isHost) tabs.push(['host', '👑 Host']);
  $('#p-tabs').innerHTML = tabs.map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${tab === k}">${l}</button>`).join('');
  const t = totals(S.picks, taxRate);
  $('#p-sum').innerHTML = `<div class="sum"><span>Group subtotal <b>${money(t.sub)}</b></span><span>Tax est. (~10.25%) <b>${money(t.tax)}</b></span><span>Total est. <b>${money(t.total)}</b></span></div>`;
  content.innerHTML = { people: panelPeople, dish: panelDish, feed: panelFeed, here: panelHere, host: panelHost }[tab]();
  const dz = $('details.danger-zone', content); if (dz && dzOpen) dz.open = true;
}

const empty = '<div class="empty"><div>🌶️</div><p>Nobody’s ordered yet — be the first!</p></div>';

function lineHtml(p, who) {
  const d = dishById(p.dishId), o = optionText(p);
  const open = isOpen(), mine = p.uid === S.me;
  const rx = REACTIONS.map((r) => { const c = S.reactions.filter((x) => x.target === 'pick:' + p.id && x.emoji === r); return `<button class="rx s" data-prx="${p.id}" data-e="${r}" aria-pressed="${c.some((x) => x.uid === S.me)}" aria-label="React ${r}">${r}<b>${c.length || ''}</b></button>`; }).join('');
  return `<li class="ln"><div class="ln-main"><b>${p.qty}×</b> ${esc(d?.name)}${o ? `<span class="o"> — ${esc(o)}</span>` : ''}<span class="amt">${money(lineTotal(p))}</span></div>
    <div class="ln-act">${rx}
      ${mine && open ? `<button class="lk" data-edit="${p.id}">Edit</button><button class="lk" data-rm="${p.id}" data-mine="1">Remove</button>` : ''}
      ${S.isHost && !mine ? `<button class="lk danger" data-hrm="${p.id}">✕ Remove</button>` : ''}</div></li>`;
}

function panelPeople() {
  const uids = Object.keys(S.members).sort((a, b) => (a === S.me ? -1 : b === S.me ? 1 : (S.members[a].joinedAt || 0) - (S.members[b].joinedAt || 0)));
  const split = splitTotals(S.picks, taxRate);
  if (!S.picks.length && uids.length <= 1) return empty + noteBox();
  const cards = uids.map((u) => {
    const m = S.members[u], ps = S.picks.filter((p) => p.uid === u);
    const sub = subtotal(ps), mine = u === S.me;
    return `<section class="person ${mine ? 'me' : ''}"><header>${avatar(u, m.name, 'lg')}<div><b>${esc(m.name)}${mine ? ' (you)' : ''}</b><small>${STATUS[m.status] || STATUS.picking}</small></div>
      <div class="sub"><b>${money(sub)}</b>${ps.length ? `<small>≈ ${money(split[u]?.total ?? 0)} w/ tax</small>` : ''}</div></header>
      ${ps.length ? `<ul>${ps.sort((a, b) => (a.at || 0) - (b.at || 0)).map((p) => lineHtml(p)).join('')}</ul>` : '<p class="muted">Nothing yet…</p>'}
      <div class="pact">${!mine && ps.length && isOpen() ? `<button class="btn small" data-copyfrom="${u}">I’ll have what ${esc(m.name)}’s having</button>` : ''}
      ${mine && ps.length && isOpen() ? `<button class="btn small danger" data-clearmine>Clear my items</button>` : ''}
      ${S.isHost && !mine && ps.length ? `<button class="btn small danger" data-clearperson="${u}">Remove all of ${esc(m.name)}’s items</button>` : ''}
      ${S.isHost && !mine ? `<button class="btn small danger" data-rmperson="${u}">Remove person</button>` : ''}</div></section>`;
  });
  return cards.join('') + noteBox();
}

function noteBox() {
  const mine = S.notes[S.me] || '';
  return `<section class="notebox"><label for="gn">Note for the group order 📝</label><input id="gn" maxlength="200" value="${esc(mine)}" placeholder="extra napkins pls" ${S.room?.locked ? 'disabled' : ''}>
  ${Object.entries(S.notes).filter(([, t]) => t).map(([u, t]) => `<p class="note"><b>${esc(S.members[u]?.name || '?')}:</b> ${esc(t)}</p>`).join('')}</section>`;
}

function panelDish() {
  const g = groupByDish(S.picks);
  if (!g.length) return empty;
  return `<ul class="bydish">${g.map((x) => { const o = optionText(x); return `<li><b>${x.qty}×</b> <span>${esc(dishById(x.dishId)?.name)}${o ? `<i> — ${esc(o)}</i>` : ''}</span><span class="who">${x.uids.slice(0, 6).map((u) => avatar(u, S.members[u]?.name)).join('')}</span></li>`; }).join('')}</ul>`;
}

function ago(ms) { const s = Math.max(0, Math.round((S.now - ms) / 1000)); return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)}m ago` : new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
function panelFeed() {
  if (!S.events.length) return '<div class="empty"><div>📜</div><p>Nothing’s happened yet.</p></div>';
  return `<ol class="feed">${[...S.events].sort((a, b) => b.at - a.at).map((e) => `<li>${esc(e.text)}<time>${ago(e.at)}</time></li>`).join('')}</ol>`;
}

function panelHere() {
  const rows = Object.entries(S.members).map(([u, m]) => {
    const here = S.now - (S.presence[u] || 0) < 45000;
    const me = u === S.me;
    return `<li>${avatar(u, m.name, 'lg')}<div><b>${esc(m.name)}${me ? ' (you)' : ''}</b><small>${here ? '<span class="dot on"></span>here now' : '<span class="dot"></span>away'} · ${STATUS[m.status] || STATUS.picking}</small></div>
    ${S.isHost && !me ? `<button class="btn small danger" data-rmperson="${u}" aria-label="Remove ${esc(m.name)} from the room">Remove person</button>` : ''}
    ${me ? `<select id="mystatus" aria-label="My status"><option value="picking" ${m.status === 'picking' ? 'selected' : ''}>Picking…</option><option value="done" ${m.status === 'done' ? 'selected' : ''}>Done ✅</option><option value="tea" ${m.status === 'tea' ? 'selected' : ''}>Just here for Thai tea 🧋</option></select>` : ''}</li>`;
  });
  return `<ul class="here">${rows.join('')}</ul><button class="btn small" id="rename">Change my name</button>`;
}

const toLocalInput = (ms) => { if (!ms) return ''; const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };
function panelHost() {
  const r = S.room, notes = Object.entries(S.notes).filter(([, t]) => t);
  return `<div class="host">
   <p class="warnb">Keep your host link private — it controls this room. Friends use the “Share link” button (no host key).</p>
   <div class="grid2"><label>Name for pickup<input id="h-name" maxlength="30" value="${esc(r.hostName)}"></label>
   <label>Pickup time<input id="h-pickup" type="datetime-local" value="${toLocalInput(r.pickupAt)}"></label>
   <label>Order closes at<input id="h-deadline" type="datetime-local" value="${toLocalInput(r.deadlineAt)}"></label>
   <label>Pay-back app<select id="h-app"><option ${r.payApp === 'Venmo' ? 'selected' : ''}>Venmo</option><option ${r.payApp === 'Zelle' ? 'selected' : ''}>Zelle</option></select></label>
   <label>Your handle<input id="h-handle" maxlength="60" value="${esc(r.payHandle)}" placeholder="@yourname"></label></div>
   <div class="row"><button class="btn small" data-plus="15">Close in 15 min</button><button class="btn small" data-plus="30">30 min</button><button class="btn small" data-plus="60">1 hr</button><button class="btn small" data-plus="0">No deadline</button></div>
   <button class="btn big ${r.locked ? 'primary' : 'lockbtn'}" id="h-lock">${r.locked ? '🔓 Unlock order' : '🔒 Lock order'}</button>
   <div class="copy"><button class="btn primary" id="c-phone">📋 Copy combined phone order</button><button class="btn primary" id="c-person">📋 Copy per-person totals</button><button class="btn primary" id="c-split">💸 Copy split-bill text</button></div>
   <p>Then call <a href="tel:${RESTAURANT.tel}">${RESTAURANT.phone}</a>.</p>
   ${notes.length ? `<section class="notebox"><b>Group notes</b>${notes.map(([u, t]) => `<p class="note"><b>${esc(S.members[u]?.name || '?')}:</b> ${esc(t)}</p>`).join('')}</section>` : ''}
   <details class="danger-zone"><summary>Danger zone</summary>
     <button class="btn danger" id="h-clear">Clear all picks in this room</button>
     <button class="btn danger" id="h-new">Start a new room</button>
     <button class="btn danger" id="h-delete">Delete this room now</button></details></div>`;
}

/* panel events */
function onPanelChange(e) {
  const t = e.target;
  if (t.id === 'mystatus') return setStatus(t.value);
  if (t.id === 'gn') { backend.setNote(code, t.value.trim()).catch(fail); return; }
  if (!S.isHost) return;
  const patch = {};
  if (t.id === 'h-name') patch.hostName = t.value.trim().slice(0, 30) || S.name;
  if (t.id === 'h-pickup') patch.pickupAt = t.value ? new Date(t.value).getTime() : null;
  if (t.id === 'h-deadline') patch.deadlineAt = t.value ? new Date(t.value).getTime() : null;
  if (t.id === 'h-app') patch.payApp = t.value;
  if (t.id === 'h-handle') patch.payHandle = t.value.trim();
  if (Object.keys(patch).length) { S.room = { ...S.room, ...patch }; backend.setRoom(code, patch).then(() => toast('Saved ✅', 1200)).catch(fail); schedule(); }
}

async function onPanelClick(e) {
  const g = (sel) => e.target.closest(sel);
  let b;
  if ((b = g('[data-edit]'))) { const p = S.picks.find((x) => x.id === b.dataset.edit); if (p) { $('#panel').close(); openSheet(p.dishId, p); } return; }
  if ((b = g('[data-rm]'))) { const p = S.picks.find((x) => x.id === b.dataset.rm); if (p) changeQty({ ...p, qty: 1 }, -1); return; }
  if ((b = g('[data-prx]'))) return react('pick:' + b.dataset.prx, b.dataset.e);
  if ((b = g('[data-copyfrom]'))) {
    const src = S.picks.filter((p) => p.uid === b.dataset.copyfrom);
    src.forEach((p) => addPick(dishById(p.dishId), { protein: p.protein, spice: p.spice, notes: p.notes, qty: p.qty }));
    return toast(`Added ${S.members[b.dataset.copyfrom]?.name}’s picks to yours 😋`);
  }
  if (g('#rename')) { const n = (prompt('Your name', S.name) || '').trim().slice(0, 30); if (n) { S.name = n; ls.set('spices:name', n); backend.setMember(code, { name: n, status: S.members[S.me]?.status || 'picking' }).catch(fail); } return; }
  if (g('[data-clearmine]')) {
    const ps = myPicks(); if (!ps.length) return;
    const items = ps.reduce((n, p) => n + p.qty, 0);
    if (await confirmDlg(`Remove all ${items} item${items === 1 ? '' : 's'} (${money(subtotal(ps))}) from your order?`, 'Clear my items')) {
      removeMyPicks(ps.map((p) => p.id), 'all their items');
      toast('Your items are cleared');
    }
    return;
  }
  if (!S.isHost) return;
  if ((b = g('[data-hrm]'))) {
    const p = S.picks.find((x) => x.id === b.dataset.hrm); if (!p) return;
    if (await confirmDlg(`Remove ${p.qty}× ${dishById(p.dishId)?.name} from ${S.members[p.uid]?.name}'s list?`, 'Remove line')) { backend.deletePick(code, p.id).catch(fail); logEvent(`${S.name} (host) removed ${dishById(p.dishId)?.name} from ${S.members[p.uid]?.name}'s list`); }
    return;
  }
  if ((b = g('[data-rmperson]'))) {
    const u = b.dataset.rmperson;
    if (u === S.me || !S.members[u]) return; // never remove your own current entry
    const name = S.members[u].name, ps = S.picks.filter((p) => p.uid === u);
    const items = ps.reduce((n, p) => n + p.qty, 0);
    const msg = items ? `Remove ${name} and their ${items} item${items === 1 ? '' : 's'} (${money(subtotal(ps))})?` : `Remove ${name}? They have no items.`;
    if (await confirmDlg(msg, 'Remove person')) {
      const pickIds = ps.map((p) => p.id);
      const reactionIds = S.reactions.filter((r) => r.uid === u || pickIds.some((id) => r.target === 'pick:' + id)).map((r) => r.id);
      backend.removePerson(code, u, { pickIds, reactionIds }).then(() => toast(`Removed ${name}`)).catch(fail);
      logEvent(`${S.name} (host) removed ${name} from the room`);
    }
    return;
  }
  if ((b = g('[data-clearperson]'))) {
    const u = b.dataset.clearperson;
    if (await confirmDlg(`Remove ALL of ${S.members[u]?.name}'s items?`, 'Remove all')) S.picks.filter((p) => p.uid === u).forEach((p) => backend.deletePick(code, p.id).catch(fail));
    return;
  }
  if ((b = g('[data-plus]'))) { const m = Number(b.dataset.plus); const patch = { deadlineAt: m ? Date.now() + m * 60000 : null }; S.room = { ...S.room, ...patch }; backend.setRoom(code, patch).catch(fail); schedule(); return; }
  if (g('#h-lock')) { const locked = !S.room.locked; S.room = { ...S.room, locked }; backend.setRoom(code, { locked }).catch(fail); logEvent(locked ? `Order locked — ${S.room.hostName} is calling it in 📞` : 'Order unlocked'); schedule(); return; }
  const ctx = { picks: S.picks, members: S.members, taxRate, pickupAt: S.room.pickupAt, hostName: S.room.hostName, payApp: S.room.payApp, payHandle: S.room.payHandle };
  if (g('#c-phone')) { const notes = Object.values(S.notes).filter(Boolean); return copy(phoneOrderText(ctx) + (notes.length ? `\nNotes: ${notes.join(' · ')}` : ''), 'Phone order copied 📋'); }
  if (g('#c-person')) return copy(perPersonText(ctx), 'Per-person totals copied 📋');
  if (g('#c-split')) return copy(splitBillText(ctx), 'Split-bill text copied 💸');
  if (g('#h-clear')) { if (await confirmDlg('Clear every pick, reaction and note in this room?', 'Clear room')) backend.clearRoom(code).then(() => toast('Room cleared')).catch(fail); return; }
  if (g('#h-new')) { if (await confirmDlg('Start a brand-new room? This one stays as it is.', 'New room')) location.href = location.pathname; return; }
  if (g('#h-delete')) { if (await confirmDlg('Delete this room and everyone’s picks for good?', 'Delete room')) { await backend.deleteRoom(code).catch(fail); location.href = location.pathname; } }
}

/* ---------------- confetti ---------------- */
function confetti() {
  if (reduceMotion) return toast('🎉 Everyone’s done!');
  const c = $('#confetti'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const ps = Array.from({ length: 120 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4, r: 4 + Math.random() * 5, col: ['#c8321f', '#1f5d3a', '#e8a33d', '#fff'][Math.floor(Math.random() * 4)] }));
  let f = 0;
  (function tick() { x.clearRect(0, 0, c.width, c.height); ps.forEach((p) => { p.x += p.vx; p.y += p.vy; x.fillStyle = p.col; x.fillRect(p.x, p.y, p.r, p.r * 0.6); }); if (++f < 150) requestAnimationFrame(tick); else x.clearRect(0, 0, c.width, c.height); })();
  toast('🎉 Everyone’s done!');
}

boot();
