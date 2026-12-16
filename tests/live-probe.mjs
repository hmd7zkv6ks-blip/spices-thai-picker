// Smoke-tests the LIVE Firebase project's published rules end to end (creates a throw-away
// room, exercises every kind of write, then deletes the room). No browser needed.
//   FIREBASE_API_KEY=... FIREBASE_PROJECT_ID=... FIREBASE_APP_ID=... node tests/live-probe.mjs
// (Add EMULATOR=1 to run the same probe against the local emulator.)
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, connectAuthEmulator } from 'firebase/auth';
import { initializeFirestore, connectFirestoreEmulator, doc, setDoc, updateDoc, deleteDoc, getDoc, addDoc, collection, Timestamp } from 'firebase/firestore';

const { FIREBASE_API_KEY: apiKey, FIREBASE_PROJECT_ID: projectId, FIREBASE_APP_ID: appId } = process.env;
if (!apiKey || !projectId || !appId) { console.error('Set FIREBASE_API_KEY, FIREBASE_PROJECT_ID, FIREBASE_APP_ID'); process.exit(2); }
const mk = async (name) => {
  const app = initializeApp({ apiKey, projectId, appId, authDomain: `${projectId}.firebaseapp.com` }, name);
  const auth = getAuth(app);
  const db = initializeFirestore(app, { experimentalForceLongPolling: true });
  if (process.env.EMULATOR) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080); }
  const uid = (await signInAnonymously(auth)).user.uid;
  return { db, uid };
};
const host = await mk('host'), friend = await mk('friend');
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = 'THAI-' + Array.from({ length: 8 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
const R = (u, ...p) => doc(u.db, 'rooms', code, ...p);
const exp = () => Timestamp.fromMillis(Date.now() + 86400000);
const key = Array.from({ length: 24 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
let bad = 0;
const ok = async (n, fn) => { try { await fn(); console.log('  PASS ', n); } catch (e) { bad++; console.log('  FAIL ', n, '→', e.code || e.message); } };
const denied = async (n, fn) => { try { await fn(); bad++; console.log('  FAIL ', n, '→ was ALLOWED but must be denied'); } catch (e) { if (e.code === 'permission-denied') console.log('  PASS ', n, '(denied as intended)'); else { bad++; console.log('  FAIL ', n, '→', e.code); } } };
const pick = (u, o = {}) => ({ uid: u.uid, dishId: '206471', protein: 'Chicken', spice: 2, notes: '', qty: 1, at: Date.now(), expiresAt: exp(), ...o });

console.log(`Live rules probe — room ${code}`);
await ok('host creates room (4 sequential writes)', async () => {
  await setDoc(R(host, 'private', 'host'), { key, expiresAt: exp() });
  await setDoc(R(host), { createdAt: Date.now(), expiresAt: exp(), locked: false, pickupAt: null, deadlineAt: null, payApp: 'Venmo', payHandle: '', hostName: 'Probe' });
  await setDoc(R(host, 'hosts', host.uid), { key, expiresAt: exp() });
  await setDoc(R(host, 'members', host.uid), { name: 'Probe', status: 'picking', joinedAt: Date.now(), expiresAt: exp() });
});
await ok('friend can read the room (has the code)', async () => { if (!(await getDoc(R(friend))).exists()) throw new Error('missing'); });
await ok('friend joins as member', () => setDoc(R(friend, 'members', friend.uid), { name: 'Pal', status: 'picking', joinedAt: Date.now(), expiresAt: exp() }));
await ok('friend adds a pick', () => setDoc(R(friend, 'picks', 'p1'), pick(friend)));
await ok('friend edits own pick', () => setDoc(R(friend, 'picks', 'p1'), pick(friend, { qty: 2 })));
await ok('friend note, reaction, presence, activity event', async () => {
  await setDoc(R(friend, 'notes', friend.uid), { text: 'extra napkins', expiresAt: exp() });
  await setDoc(R(friend, 'reactions', `${friend.uid}__p1__🔥`), { uid: friend.uid, target: 'p1', emoji: '🔥', expiresAt: exp() });
  await setDoc(R(friend, 'presence', friend.uid), { at: Date.now(), expiresAt: exp() });
  await addDoc(collection(friend.db, 'rooms', code, 'events'), { uid: friend.uid, text: 'Pal added Pad Thai', at: Date.now(), expiresAt: exp() });
});
await denied('friend cannot lock the room', () => updateDoc(R(friend), { locked: true }));
await denied('friend cannot claim host with a wrong key', () => setDoc(R(friend, 'hosts', friend.uid), { key: 'wrong-wrong-wrong-wrong!', expiresAt: exp() }));
await denied('friend cannot write a pick as someone else', () => setDoc(R(friend, 'picks', 'p2'), pick(friend, { uid: host.uid })));
await denied('friend cannot list all rooms', async () => { const { getDocs } = await import('firebase/firestore'); await getDocs(collection(friend.db, 'rooms')); });
await ok('host locks the order', () => updateDoc(R(host), { locked: true }));
await denied('friend cannot add a pick while locked', () => setDoc(R(friend, 'picks', 'p3'), pick(friend)));
await ok('host removes a friend\'s pick (even locked)', () => deleteDoc(R(host, 'picks', 'p1')));
await ok('host deletes the room and its data', async () => {
  for (const [c, id] of [['reactions', `${friend.uid}__p1__🔥`], ['notes', friend.uid], ['presence', friend.uid], ['members', friend.uid], ['members', host.uid]]) await deleteDoc(R(host, c, id));
  await deleteDoc(R(host, 'private', 'host')); await deleteDoc(R(host)); await deleteDoc(R(host, 'hosts', host.uid));
});
console.log(bad ? `\n${bad} check(s) FAILED` : '\nAll live checks passed');
process.exit(bad ? 1 : 0);
