// Data layer. Two interchangeable backends with the same methods:
//   firebaseBackend — real-time, shared between phones (Firestore + anonymous auth)
//   localBackend    — DEMO ONLY: shares between tabs of one browser via localStorage
// The UI talks only to the object returned by createBackend().
import { FIREBASE_CONFIG, USE_EMULATOR, EMULATOR_PROJECT, ROOM_TTL_DAYS } from './config.js';

const DAY = 86400000;
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

export async function createBackend() {
  if (USE_EMULATOR || FIREBASE_CONFIG.apiKey) return firebaseBackend();
  return localBackend();
}

/* ------------------------------------------------------------------ */
async function firebaseBackend() {
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]);
  const app = initializeApp(USE_EMULATOR ? { apiKey: 'demo', projectId: EMULATOR_PROJECT, appId: 'demo' } : FIREBASE_CONFIG);
  const a = auth.getAuth(app);
  // Offline-capable cache: picks made offline are queued and sync when back online.
  const db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
  if (USE_EMULATOR) {
    auth.connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true });
    fs.connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  const cred = await auth.signInAnonymously(a);
  const uid = cred.user.uid;

  const R = (code, ...p) => fs.doc(db, 'rooms', code, ...p);
  const C = (code, name) => fs.collection(db, 'rooms', code, name);
  const exp = () => fs.Timestamp.fromMillis(Date.now() + ROOM_TTL_DAYS * DAY);
  const ts = (ms) => ms; // times are stored as plain ms numbers (simple, rules-friendly)

  return {
    mode: 'firebase',
    uid,
    // Plain sequential writes (not one batch): each rule then only looks at already-saved docs.
    async createRoom(code, key, { hostName, name }) {
      await fs.setDoc(R(code, 'private', 'host'), { key, expiresAt: exp() });
      await fs.setDoc(R(code), { createdAt: Date.now(), expiresAt: exp(), locked: false, pickupAt: null, deadlineAt: null, payApp: 'Venmo', payHandle: '', hostName });
      await fs.setDoc(R(code, 'hosts', uid), { key, expiresAt: exp() });
      await fs.setDoc(R(code, 'members', uid), { name, status: 'picking', joinedAt: Date.now(), expiresAt: exp() });
    },
    async claimHost(code, key) { await fs.setDoc(R(code, 'hosts', uid), { key, expiresAt: exp() }); },
    subscribe(code, onChange) {
      const unsubs = [];
      const col = (name, key, map, q) =>
        unsubs.push(fs.onSnapshot(q || C(code, name), (snap) => {
          onChange({ [key]: map(snap) });
        }, (e) => onChange({ error: e.code || String(e) })));
      unsubs.push(fs.onSnapshot(R(code), { includeMetadataChanges: true }, (snap) => {
        onChange({ room: snap.exists() ? snap.data() : null, fromCache: snap.metadata.fromCache, pendingWrites: snap.metadata.hasPendingWrites });
      }, (e) => onChange({ error: e.code || String(e) })));
      unsubs.push(fs.onSnapshot(R(code, 'hosts', uid), (snap) => onChange({ isHost: snap.exists() }), () => onChange({ isHost: false })));
      col('members', 'members', (s) => Object.fromEntries(s.docs.map((d) => [d.id, d.data()])));
      col('presence', 'presence', (s) => Object.fromEntries(s.docs.map((d) => [d.id, d.data().at])));
      col('picks', 'picks', (s) => s.docs.map((d) => ({ id: d.id, ...d.data() })));
      col('reactions', 'reactions', (s) => s.docs.map((d) => ({ id: d.id, ...d.data() })));
      col('notes', 'notes', (s) => Object.fromEntries(s.docs.map((d) => [d.id, d.data().text])));
      col('events', 'events', (s) => s.docs.map((d) => ({ id: d.id, ...d.data() })), fs.query(C(code, 'events'), fs.orderBy('at', 'desc'), fs.limit(60)));
      return () => unsubs.forEach((u) => u());
    },
    setRoom: (code, patch) => fs.updateDoc(R(code), patch),
    setMember: (code, m) => fs.setDoc(R(code, 'members', uid), { ...m, expiresAt: exp() }, { merge: true }),
    heartbeat: (code) => fs.setDoc(R(code, 'presence', uid), { at: Date.now(), expiresAt: exp() }),
    putPick: (code, p) => fs.setDoc(R(code, 'picks', p.id), { uid, dishId: p.dishId, protein: p.protein || '', spice: p.spice ?? 0, notes: p.notes || '', qty: p.qty, at: p.at ?? Date.now(), expiresAt: exp() }),
    deletePick: (code, id) => fs.deleteDoc(R(code, 'picks', id)),
    addEvent: (code, text) => fs.addDoc(C(code, 'events'), { uid, text, at: Date.now(), expiresAt: exp() }),
    setReaction: (code, target, emoji, on) => {
      const ref = R(code, 'reactions', `${uid}__${target}__${emoji}`.replace(/[/]/g, '_'));
      return on ? fs.setDoc(ref, { uid, target, emoji, expiresAt: exp() }) : fs.deleteDoc(ref);
    },
    setNote: (code, text) => fs.setDoc(R(code, 'notes', uid), { text, expiresAt: exp() }),
    async clearRoom(code) {
      for (const name of ['picks', 'events', 'reactions', 'notes']) {
        const snap = await fs.getDocs(C(code, name));
        for (let i = 0; i < snap.docs.length; i += 400) {
          const b = fs.writeBatch(db);
          snap.docs.slice(i, i + 400).forEach((d) => b.delete(d.ref));
          await b.commit();
        }
      }
    },
    // Host removes one participant: their picks, reactions, note, presence and the member entry.
    // One batch = all or nothing; the rules only let the host (or the person themself) delete these.
    async removePerson(code, targetUid, { pickIds = [], reactionIds = [] } = {}) {
      const refs = [...pickIds.map((id) => R(code, 'picks', id)), ...reactionIds.map((id) => R(code, 'reactions', id)), R(code, 'notes', targetUid), R(code, 'presence', targetUid), R(code, 'members', targetUid)];
      for (let i = 0; i < refs.length; i += 400) {
        const b = fs.writeBatch(db);
        refs.slice(i, i + 400).forEach((r) => b.delete(r));
        await b.commit();
      }
    },
    async deleteRoom(code) {
      await this.clearRoom(code);
      // order matters: host doc must outlive these deletes; delete the room doc BEFORE the members so that
      // browsers still open can't re-create their member entry in a room that is going away
      await fs.deleteDoc(R(code, 'private', 'host'));
      await fs.deleteDoc(R(code));
      for (const name of ['members', 'presence']) {
        const snap = await fs.getDocs(C(code, name));
        for (const d of snap.docs) await fs.deleteDoc(d.ref);
      }
      await fs.deleteDoc(R(code, 'hosts', uid));
    },
  };
}

/* ------------------------------------------------------------------ */
/* DEMO backend: one browser only. NOT live sharing between phones.   */
function localBackend() {
  // each tab is its own "person" (uid kept in sessionStorage) so you can try it with 2 tabs
  let uid = sessionStorage.getItem('spices:demo-uid');
  if (!uid) { uid = 'demo-' + Math.random().toString(36).slice(2, 9); sessionStorage.setItem('spices:demo-uid', uid); }
  const chan = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('spices-demo') : null;
  const KEY = (c) => 'spices:demo:' + c;
  const load = (c) => lsGet(KEY(c), null);
  const fires = new Set();
  const save = (c, s) => { localStorage.setItem(KEY(c), JSON.stringify(s)); chan?.postMessage(c); fires.forEach((f) => f(c)); };
  const mutate = (c, fn) => { const s = load(c); if (!s) throw new Error('room-missing'); fn(s); save(c, s); };
  const open = (s) => !s.room.locked && (s.room.deadlineAt == null || Date.now() < s.room.deadlineAt);
  const subs = new Map();

  const emit = (c, s, cb) => cb({
    room: s ? s.room : null, isHost: !!s?.hosts.includes(uid), members: s?.members ?? {}, presence: s?.presence ?? {},
    picks: s?.picks ?? [], reactions: s?.reactions ?? [], notes: s?.notes ?? {},
    events: [...(s?.events ?? [])].sort((x, y) => y.at - x.at).slice(0, 60), fromCache: false,
  });

  return {
    mode: 'local',
    uid,
    async createRoom(code, key, { hostName, name }) {
      save(code, {
        room: { createdAt: Date.now(), locked: false, pickupAt: null, deadlineAt: null, payApp: 'Venmo', payHandle: '', hostName },
        hostKey: key, hosts: [uid], members: { [uid]: { name, status: 'picking', joinedAt: Date.now() } },
        presence: {}, picks: [], reactions: [], notes: {}, events: [],
      });
    },
    async claimHost(code, key) { mutate(code, (s) => { if (s.hostKey === key && !s.hosts.includes(uid)) s.hosts.push(uid); }); },
    subscribe(code, onChange) {
      const fire = (c) => { if (!c || c === code) emit(code, load(code), onChange); };
      fires.add(fire);
      const h = (e) => { if (e.data === code) fire(code); };
      const st = (e) => { if (e.key === KEY(code)) fire(); };
      chan?.addEventListener('message', h);
      window.addEventListener('storage', st);
      setTimeout(fire, 0);
      return () => { fires.delete(fire); chan?.removeEventListener('message', h); window.removeEventListener('storage', st); };
    },
    async setRoom(code, patch) { mutate(code, (s) => { if (!s.hosts.includes(uid)) throw new Error('permission-denied'); Object.assign(s.room, patch); }); },
    async setMember(code, m) { mutate(code, (s) => { const prev = s.members[uid]; if (prev && m.status && m.status !== prev.status && !open(s)) throw new Error('permission-denied'); s.members[uid] = { ...prev, ...m, joinedAt: prev?.joinedAt ?? Date.now() }; }); },
    async heartbeat(code) { try { mutate(code, (s) => { s.presence[uid] = Date.now(); }); } catch { /* room gone */ } },
    async putPick(code, p) { mutate(code, (s) => { if (!open(s)) throw new Error('permission-denied'); const i = s.picks.findIndex((x) => x.id === p.id); if (i >= 0 && s.picks[i].uid !== uid) throw new Error('permission-denied'); const row = { ...p, uid, at: p.at ?? Date.now() }; if (i >= 0) s.picks[i] = row; else s.picks.push(row); }); },
    async deletePick(code, id) { mutate(code, (s) => { const p = s.picks.find((x) => x.id === id); if (!p) return; const host = s.hosts.includes(uid); if (!host && (p.uid !== uid || !open(s))) throw new Error('permission-denied'); s.picks = s.picks.filter((x) => x.id !== id); }); },
    async addEvent(code, text) { mutate(code, (s) => { s.events.push({ id: Math.random().toString(36).slice(2), uid, text, at: Date.now() }); s.events = s.events.slice(-200); }); },
    async setReaction(code, target, emoji, on) { mutate(code, (s) => { s.reactions = s.reactions.filter((r) => !(r.uid === uid && r.target === target && r.emoji === emoji)); if (on) s.reactions.push({ id: Math.random().toString(36).slice(2), uid, target, emoji }); }); },
    async setNote(code, text) { mutate(code, (s) => { s.notes[uid] = text; }); },
    async removePerson(code, targetUid, { pickIds = [], reactionIds = [] } = {}) {
      mutate(code, (s) => {
        if (!s.hosts.includes(uid)) throw new Error('permission-denied');
        s.picks = s.picks.filter((p) => !pickIds.includes(p.id) && p.uid !== targetUid);
        s.reactions = s.reactions.filter((r) => !reactionIds.includes(r.id) && r.uid !== targetUid);
        delete s.notes[targetUid]; delete s.presence[targetUid]; delete s.members[targetUid];
      });
    },
    async clearRoom(code) { mutate(code, (s) => { if (!s.hosts.includes(uid)) throw new Error('permission-denied'); s.picks = []; s.events = []; s.reactions = []; s.notes = {}; }); },
    async deleteRoom(code) { localStorage.removeItem(KEY(code)); chan?.postMessage(code); fires.forEach((f) => f(code)); },
  };
}
