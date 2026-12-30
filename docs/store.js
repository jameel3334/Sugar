// Where a trip is kept. With Firebase set up it is shared and works offline;
// without it, the trip stays in this browser so the app can still be tried out.
import config from './config.js';

export const shared = !!config.firebase;
export const newId = (n = 24) => [...crypto.getRandomValues(new Uint8Array(n))].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x & 31]).join('');

let fb;
async function firebase() {
  if (fb) return fb;
  const [{ initializeApp }, fs] = await Promise.all([import('./vendor/firebase-app.js'), import('./vendor/firebase-firestore.js')]);
  const app = initializeApp(config.firebase);
  let db;
  try { db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
  catch { db = fs.getFirestore(app); }
  if (config.emulator) fs.connectFirestoreEmulator(db, 'localhost', config.emulator);
  return fb = { app, db, fs };
}
export const firebaseApp = async () => (await firebase()).app;

// on.data({trip, people, items, pending, offline}) runs on every change; on.error(e) when a change is refused.
export async function openTrip(id, on) {
  return shared ? openShared(id, on) : openLocal(id, on);
}

async function openShared(id, on) {
  const { db, fs } = await firebase();
  const root = fs.doc(db, 'trips', id);
  const got = {};
  const tell = () => {
    if (!got.trip || !got.people || !got.items) return;
    const all = Object.values(got);
    on.data({
      trip: got.trip.exists() ? got.trip.data() : null,
      people: got.people.docs.map(d => ({ ...d.data(), id: d.id })),
      items: got.items.docs.map(d => ({ ...d.data(), id: d.id })),
      pending: all.some(s => s.metadata.hasPendingWrites),
      offline: all.some(s => s.metadata.fromCache),
    });
  };
  const watch = (key, ref) => fs.onSnapshot(ref, { includeMetadataChanges: true }, s => { got[key] = s; tell(); }, on.error);
  watch('trip', root);
  watch('people', fs.collection(root, 'people'));
  watch('items', fs.collection(root, 'items'));
  const at = (col, key) => col === 'trip' ? root : fs.doc(root, col, key);
  // These promises only finish once the server answers, so never wait for them: offline, that could be hours.
  return {
    put: (col, key, data) => { fs.setDoc(at(col, key), data).catch(on.error); },
    del: (col, key) => { fs.deleteDoc(at(col, key)).catch(on.error); },
  };
}

function openLocal(id, on) {
  const key = 'trip:' + id;
  const read = () => JSON.parse(localStorage.getItem(key) || '{"trip":null,"people":{},"items":{}}');
  const list = o => Object.entries(o).map(([id, v]) => ({ ...v, id }));
  const tell = () => { const d = read(); on.data({ trip: d.trip, people: list(d.people), items: list(d.items), pending: false, offline: false }); };
  const change = f => { try { const d = read(); f(d); localStorage.setItem(key, JSON.stringify(d)); tell(); } catch (e) { on.error(e); } };
  addEventListener('storage', e => e.key === key && tell());
  queueMicrotask(tell);
  return {
    put: (col, k, v) => change(d => { col === 'trip' ? d.trip = v : d[col][k] = v; }),
    del: (col, k) => change(d => { delete d[col][k]; }),
  };
}
