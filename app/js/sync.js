// Sincronización de listas entre dispositivos con Firebase (Auth + Firestore) vía REST, sin SDK.
// La apiKey de Firebase es pública por diseño: la protección está en las reglas de Firestore
// (cada usuario solo lee/escribe users/{suUid}/rosters/*).

const CFG = { apiKey: 'AIzaSyCSiNtQuIrqJpepiodD_cvd-A-cXuSeQtM', projectId: 'listas-w40k' };
const AKEY = 'cogitator.auth';
const AUTH = 'https://identitytoolkit.googleapis.com/v1/accounts:';
const DB = `https://firestore.googleapis.com/v1/projects/${CFG.projectId}/databases/(default)/documents`;

export class SyncError extends Error {
  constructor(code, msg) { super(msg || code); this.code = code; }
}

// ---------- Sesión ----------
export function account() {
  try { return JSON.parse(localStorage.getItem(AKEY) || 'null'); } catch { return null; }
}
const saveAccount = a => a ? localStorage.setItem(AKEY, JSON.stringify(a)) : localStorage.removeItem(AKEY);

async function post(url, body, form = false) {
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' },
      body: form ? new URLSearchParams(body) : JSON.stringify(body),
    });
  } catch { throw new SyncError('NETWORK'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new SyncError(String(data.error?.message || res.status).split(' ')[0]);
  return data;
}

export async function signIn(email, password, create = false) {
  const d = await post(`${AUTH}${create ? 'signUp' : 'signInWithPassword'}?key=${CFG.apiKey}`,
    { email, password, returnSecureToken: true });
  const a = { uid: d.localId, email: d.email, idToken: d.idToken, refreshToken: d.refreshToken, exp: Date.now() + (+d.expiresIn || 3600) * 1000, lastSync: 0 };
  saveAccount(a);
  return a;
}
export const resetPassword = email => post(`${AUTH}sendOobCode?key=${CFG.apiKey}`, { requestType: 'PASSWORD_RESET', email });
export function signOut() { saveAccount(null); }

async function token() {
  const a = account();
  if (!a) throw new SyncError('NO_SESSION');
  if (Date.now() < a.exp - 60000) return a;
  let d;
  try {
    d = await post(`https://securetoken.googleapis.com/v1/token?key=${CFG.apiKey}`,
      { grant_type: 'refresh_token', refresh_token: a.refreshToken }, true);
  } catch (e) {
    if (e.code !== 'NETWORK') signOut(); // sesión caducada o revocada
    throw e;
  }
  Object.assign(a, { idToken: d.id_token, refreshToken: d.refresh_token, exp: Date.now() + (+d.expires_in || 3600) * 1000 });
  saveAccount(a);
  return a;
}

async function db(method, path, body, retry = true) {
  const a = await token();
  let res;
  try {
    res = await fetch(`${DB}/users/${a.uid}/rosters${path}`, {
      method,
      headers: { Authorization: 'Bearer ' + a.idToken, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch { throw new SyncError('NETWORK'); }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && retry) { // token rechazado: se renueva una vez y se reintenta
    const cur = account(); if (cur) { cur.exp = 0; saveAccount(cur); }
    return db(method, path, body, false);
  }
  if (!res.ok) throw new SyncError(data.error?.status || String(res.status));
  return data;
}

// ---------- Compresión (las listas ocupan 200-500 KB; Firestore admite 1 MiB por documento) ----------
const canGzip = typeof CompressionStream === 'function';
function toB64(buf) {
  const u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
async function pack(text) {
  if (!canGzip) return { json: { stringValue: text } };
  const buf = await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  return { gz: { bytesValue: toB64(buf) } };
}
async function unpack(f) {
  if (f.json) return f.json.stringValue;
  const bin = atob(f.gz.bytesValue); const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}

const docId = name => decodeURIComponent(name.split('/').pop());
const enc = id => '/' + encodeURIComponent(id);

async function listRemote() {
  const out = new Map();
  let page = '';
  do {
    const d = await db('GET', `?pageSize=300&mask.fieldPaths=updated&mask.fieldPaths=deleted${page ? '&pageToken=' + encodeURIComponent(page) : ''}`);
    for (const doc of d.documents || []) {
      out.set(docId(doc.name), { updated: +(doc.fields?.updated?.integerValue || 0), deleted: !!doc.fields?.deleted?.booleanValue });
    }
    page = d.nextPageToken || '';
  } while (page);
  return out;
}
async function pull(id) {
  const d = await db('GET', enc(id));
  return unpack(d.fields);
}
async function push(id, raw, updated) {
  await db('PATCH', enc(id), { fields: { updated: { integerValue: String(updated) }, deleted: { booleanValue: false }, ...(await pack(raw)) } });
}
async function pushDelete(id, updated) {
  await db('PATCH', enc(id), { fields: { updated: { integerValue: String(updated) }, deleted: { booleanValue: true } } });
}

/*
 Sincroniza en ambos sentidos; gana la versión más reciente de cada lista.
 store: {
   list(): [{id, updated}]          listas locales
   tombs(): {id: ts}                listas borradas localmente
   raw(id): string                  JSON de una lista local
   put(id, raw, updated)            guarda/actualiza una lista bajada
   remove(id, updated)              borra una lista local (borrada en otro dispositivo)
   clearTomb(id)
 }
 Devuelve { pulled, pushed, removed }.
*/
let running = null;
export function sync(store) {
  if (!account()) return Promise.resolve(null);
  if (!running) running = doSync(store).finally(() => { running = null; });
  return running;
}
async function doSync(store) {
  const remote = await listRemote();
  const local = new Map(store.list().map(e => [e.id, e.updated]));
  const tombs = store.tombs();
  const stats = { pulled: 0, pushed: 0, removed: 0 };
  const ids = new Set([...remote.keys(), ...local.keys(), ...Object.keys(tombs)]);
  for (const id of ids) {
    const R = remote.get(id);
    if (local.has(id)) {
      const L = local.get(id);
      if (!R || R.updated < L) { await push(id, store.raw(id), L); stats.pushed++; }
      else if (R.updated > L) {
        if (R.deleted) { store.remove(id, R.updated); stats.removed++; }
        else { store.put(id, await pull(id), R.updated); stats.pulled++; }
      }
      if (tombs[id]) store.clearTomb(id);
    } else if (tombs[id]) {
      const T = tombs[id];
      if (R && !R.deleted && R.updated > T) { store.put(id, await pull(id), R.updated); stats.pulled++; }
      else if (R && !R.deleted) await pushDelete(id, T);
      store.clearTomb(id);
    } else if (R && !R.deleted) {
      store.put(id, await pull(id), R.updated); stats.pulled++;
    }
  }
  const a = account();
  if (a) { a.lastSync = Date.now(); saveAccount(a); }
  return stats;
}
