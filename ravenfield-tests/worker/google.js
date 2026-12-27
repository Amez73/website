// Firestore and push messages over plain HTTP, signed with the service account
const enc = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: fields(v) } };
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const dec = v => 'nullValue' in v ? null : 'integerValue' in v ? Number(v.integerValue) : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : 'mapValue' in v ? obj(v.mapValue.fields) : Object.values(v)[0];
const obj = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, dec(v)]));
const doc = d => Object.assign(obj(d.fields), { id: d.name.split('/').pop(), _upd: d.updateTime });
const b64 = b => btoa(typeof b === 'string' ? b : String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
let tok = null;
export async function token(sa) {
  const now = Math.floor(Date.now() / 1000); if (tok && tok.exp > now + 60) return tok.v;
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const body = b64('{"alg":"RS256","typ":"JWT"}') + '.' + b64(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const jwt = body + '.' + b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(body)));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  if (!r.ok) throw new Error('sign-in ' + r.status); const j = await r.json(); tok = { v: j.access_token, exp: now + j.expires_in }; return tok.v;
}
export function google({ project, base = 'https://firestore.googleapis.com', fcm = 'https://fcm.googleapis.com', auth }) {
  const root = `projects/${project}/databases/(default)/documents`, url = `${base}/v1/${root}`;
  const go = async (u, body, method) => fetch(u, { method: method || (body ? 'POST' : 'GET'), headers: { authorization: 'Bearer ' + await auth(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const must = async r => { if (!r.ok) throw new Error('firestore ' + r.status + ' ' + (await r.text()).slice(0, 200)); return r.json(); };
  const get = async p => { const r = await go(`${url}/${p}`); if (r.status === 404) return null; return doc(await must(r)); };
  const query = async q => (await must(await go(url + ':runQuery', { structuredQuery: q }))).filter(x => x.document).map(x => doc(x.document));
  // false when a precondition failed: somebody got there first
  const commit = async writes => { const r = await go(url + ':commit', { writes }); if (r.ok) return true; const x = await r.text(); if (r.status === 409 || r.status === 404 || /FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED/.test(x)) return false; throw new Error('commit ' + r.status + ' ' + x.slice(0, 200)); };
  const up = (p, f, pre) => ({ update: { name: `${root}/${p}`, fields: fields(f) }, updateMask: { fieldPaths: Object.keys(f) }, currentDocument: pre || { exists: true } });
  const db = {
    match: c => get('matches/' + c), friend: id => get('friends/' + id),
    players: async c => ((await must(await go(`${url}/matches/${c}/players?pageSize=20`))).documents || []).map(doc),
    patch: (c, f, upd) => commit([up('matches/' + c, f, upd ? { updateTime: upd } : null)]),
    patchFriend: (id, f) => commit([up('friends/' + id, f)]),
    fill: (c, t, ps) => commit(ps.flatMap(p => [{ update: { name: `${root}/matches/${c}/turns/${t}/orders/${p.id}`, fields: fields({ raw: 'BOT', at: Date.now() }) }, currentDocument: { exists: false } }, up(`matches/${c}/players/${p.id}`, { sent: t, missed: p.missed | 0 }, { updateTime: p._upd })])),
    due: (now, n) => query({ from: [{ collectionId: 'matches' }], where: { fieldFilter: { field: { fieldPath: 'wake' }, op: 'LESS_THAN_OR_EQUAL', value: { integerValue: String(now) } } }, orderBy: [{ field: { fieldPath: 'wake' } }], limit: n })
  };
  async function push(uids, note) {
    const ds = await query({ from: [{ collectionId: 'devices' }], where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'IN', value: enc(uids.slice(0, 10)) } }, limit: 12 });
    await Promise.all(ds.map(async d => {
      const r = await go(`${fcm}/v1/projects/${project}/messages:send`, { message: { token: d.id, data: note, webpush: { headers: { Urgency: 'high', TTL: '86400' } } } });
      if (r.status === 404) await commit([{ delete: `${root}/devices/${d.id}` }]); else if (!r.ok) console.log('push', r.status, (await r.text()).slice(0, 200));
    }));
  }
  return { db, push };
}
