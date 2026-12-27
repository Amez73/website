// What the server does for a match. No game rules here: a player's app says which turn it is and who is still in (match.cur).
// db: match(c), players(c), patch(c, fields, upd) -> false if someone else changed it first, fill(c, t, players) -> same,
//     friend(id), patchFriend(id, fields). push(uids, note)
export const DAY = 864e5, WARN = 72e5, GRACE = 5000;
const wakeFor = (m, due, warned) => !due ? null : !warned && m.turnMs >= 3 * WARN ? due - WARN : due + GRACE;
export async function tick(db, push, code, now, by) {
  const m = await db.match(code); if (!m) return 'gone';
  const title = m.name || 'Ravenfield', say = (uids, body) => uids.length ? push(uids, { title, body, tag: code, url: '?m=' + code }) : null;
  if (!m.started) {
    const told = m.told || [], ask = (m.open || []).filter(u => !(m.in || []).includes(u) && !told.includes(u));
    if (m.wake == null && !ask.length) return 'idle';
    if (!(await db.patch(code, { told: told.concat(ask), wake: null }, m._upd))) return 'busy';
    await say(ask, `${(m.names && m.names[m.host]) || 'A friend'} invites you to battle`); return 'invited ' + ask.length;
  }
  const c = m.cur; if (!c) { if (m.wake != null) await db.patch(code, { wake: null }, m._upd); return 'no turn'; }
  if (c.over) {
    if (m.srvT === -1) return 'over';
    if (!(await db.patch(code, { srvT: -1, due: null, wake: null }, m._upd))) return 'busy';
    await say((m.in || []).filter(u => u !== c.by && (m.open || []).includes(u)), 'The battle is over'); return 'ended';
  }
  const t = c.t, alive = c.alive || [], ps = (await db.players(code)).filter(p => alive.includes(p.id));
  const away = p => (p.missed | 0) >= 2, late = ps.filter(p => (p.sent | 0) < t);
  let due = m.due || null, warned = !!m.warned, out = '';
  if (m.srvT !== t) {
    due = m.turnMs ? now + m.turnMs : null; warned = false;
    if (!(await db.patch(code, { srvT: t, due, warned, wake: wakeFor(m, due, warned) }, m._upd))) return 'busy';
    await say(late.filter(p => p.id !== c.by && !away(p)).map(p => p.id), `Turn ${t}: your orders`); out = 'turn ' + t;
  } else if (due && now >= due + GRACE) {
    if (late.length) {
      if (!(await db.fill(code, t, late.map(p => Object.assign({}, p, { missed: (p.missed | 0) + 1 }))))) return 'busy';
      await say(alive, `Time's up. Turn ${t} is in`);
    }
    await db.patch(code, { wake: null }); return 'filled ' + late.length;
  } else if (due && !warned && m.turnMs >= 3 * WARN && now >= due - WARN) {
    if (!(await db.patch(code, { warned: true, wake: wakeFor(m, due, true) }, m._upd))) return 'busy';
    await say(late.filter(p => !away(p)).map(p => p.id), `2 hours left for turn ${t}`); return 'warned';
  } else if (m.wake != null && (!due || m.wake < now)) await db.patch(code, { wake: wakeFor(m, due, warned) }, m._upd);
  // a bot plays for whoever missed two in a row, as long as someone else is still at it
  const gone = late.filter(away); if (gone.length && ps.some(p => !away(p))) { await db.fill(code, t, gone); out += ' away ' + gone.length; }
  return out || 'waiting';
}
export async function friendTick(db, push, id) {
  const f = await db.friend(id); if (!f) return 'gone';
  const to = f.users.find(u => u !== f.from), want = f.ok ? 'ok' : 'ask'; if (f.told === want || (f.ok && !f.told)) return 'told';
  await db.patchFriend(id, { told: want });
  await push([f.ok ? f.from : to], { title: 'Ravenfield', body: f.ok ? `${f.names[to]} is now your friend` : `${f.names[f.from]} wants to be friends`, tag: id, url: './' }); return want;
}
