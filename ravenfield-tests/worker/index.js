import { tick, friendTick } from './logic.js'; import { google, token } from './google.js';
const kit = env => { const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT); return google({ project: sa.project_id, auth: () => token(sa) }); };
export default {
  // an app says something changed: look at that one match or friend request
  async fetch(req, env) {
    const h = { 'access-control-allow-origin': '*' }; if (req.method !== 'POST') return new Response('Ravenfield', { headers: h });
    let b; try { b = JSON.parse((await req.text()).slice(0, 500)); } catch { return new Response('bad', { status: 400, headers: h }); }
    try {
      const { db, push } = kit(env); let r = 'bad';
      if (/^[A-Z0-9]{5,12}$/.test(b.m)) r = await tick(db, push, b.m, Date.now()); else if (/^\w{10,80}$/.test(b.f)) r = await friendTick(db, push, b.f);
      return new Response(r, { headers: h });
    } catch (e) { console.log(String(e)); return new Response('error', { status: 500, headers: h }); }
  },
  // every minute: matches whose wake time has come
  async scheduled(ev, env) { const { db, push } = kit(env), now = Date.now(); for (const m of await db.due(now, 3)) { try { console.log(m.id, await tick(db, push, m.id, now)); } catch (e) { console.log(m.id, String(e)); } } }
};
