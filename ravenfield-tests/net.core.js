import { doc, collection, getDoc, getDocs, setDoc, updateDoc, onSnapshot, runTransaction, arrayUnion, arrayRemove, deleteDoc, query, where } from 'firebase/firestore';
export function makeNet(db, signIn) {
  const M = c => doc(db, 'matches', c), P = (c, u) => doc(db, 'matches', c, 'players', u), Ps = c => collection(db, 'matches', c, 'players');
  const O = (c, t, u) => doc(db, 'matches', c, 'turns', String(t), 'orders', u), Os = (c, t) => collection(db, 'matches', c, 'turns', String(t), 'orders');
  const list = s => s.docs.map(d => Object.assign({ id: d.id }, d.data()));
  return {
    signIn,
    async profile(uid) { const s = await getDoc(doc(db, 'profiles', uid)); return s.exists() ? s.data() : null; },
    // names are unique: names/{lowercase name} says who holds it. false if someone else does
    claimName: (uid, name, key, oldKey) => runTransaction(db, async tx => {
      const n = doc(db, 'names', key), o = oldKey && oldKey !== key ? doc(db, 'names', oldKey) : null;
      const s = await tx.get(n), os = o ? await tx.get(o) : null;
      if (s.exists() && s.data().uid !== uid) return false;
      tx.set(n, { uid, name }); if (os && os.exists() && os.data().uid === uid) tx.delete(o);
      tx.set(doc(db, 'profiles', uid), { name }, { merge: true }); return true;
    }),
    async findName(key) { const s = await getDoc(doc(db, 'names', key)); return s.exists() ? s.data() : null; },
    // one doc per pair, asked or agreed
    watchFriends: (uid, cb, err) => onSnapshot(query(collection(db, 'friends'), where('users', 'array-contains', uid)), s => cb(list(s)), err),
    askFriend: (me, myName, you, yourName) => { const users = [me, you].sort(); return setDoc(doc(db, 'friends', users.join('_')), { users, names: { [me]: myName, [you]: yourName }, from: me, ok: false, at: Date.now() }); },
    okFriend: id => updateDoc(doc(db, 'friends', id), { ok: true }),
    renameFriend: (id, me, name) => updateDoc(doc(db, 'friends', id), { ['names.' + me]: name }),
    dropFriend: id => deleteDoc(doc(db, 'friends', id)),
    // games I'm invited to or playing: open = everyone asked, in = everyone who said yes
    watchGames: (uid, cb, err) => onSnapshot(query(collection(db, 'matches'), where('open', 'array-contains', uid)), { includeMetadataChanges: true }, s => { if (!s.metadata.hasPendingWrites) cb(list(s), s.metadata.fromCache); }, err),
    accept: (c, uid, name) => runTransaction(db, async tx => {
      const s = await tx.get(M(c)); if (!s.exists()) return 'gone';
      const m = s.data(), open = m.open || [], has = (m.in || []).includes(uid);
      if (m.started) return (m.seats || []).some(x => x.uid === uid) ? 'ok' : 'started';
      if (has) return 'ok';
      if (!open.includes(uid) && open.length + (m.bots | 0) >= 6) return 'full';
      tx.update(M(c), { open: arrayUnion(uid), in: arrayUnion(uid), ['names.' + uid]: name });
      tx.set(P(c, uid), { name, joined: Date.now(), sent: 0 }); return 'ok';
    }),
    leave: (c, uid, started) => updateDoc(M(c), started ? { open: arrayRemove(uid) } : { open: arrayRemove(uid), in: arrayRemove(uid) }),
    cancel: c => deleteDoc(M(c)),
    invite: (c, names) => { const u = { open: arrayUnion(...Object.keys(names)), auto: true, wake: Date.now() }; for (const k in names) u['names.' + k] = names[k]; return updateDoc(M(c), u); },
    // the host may start whenever; anyone who is in may once every invite is answered
    start: (c, force, seat, older, uid) => runTransaction(db, async tx => {
      const s = await tx.get(M(c)); if (!s.exists()) return 'gone';
      const m = s.data(), yes = m.in || older || []; if (m.started) return 'ok';
      if (!force && !(m.open || []).every(u => yes.includes(u))) return 'waiting';
      const seats = seat(m, yes); if (seats.length < 2) return 'few';
      const u = { started: true, seats, cur: { t: 1, alive: yes.slice(0, 6), over: false, by: uid }, wake: Date.now() }; if (force && m.in) u.open = m.in; tx.update(M(c), u); return 'ok';
    }),
    async match(c) { const s = await getDoc(M(c)); return s.exists() ? s.data() : null; },
    create: (c, data) => setDoc(M(c), data),
    update: (c, data) => updateDoc(M(c), data),
    async players(c) { return list(await getDocs(Ps(c))); },
    join: (c, uid, name) => setDoc(P(c, uid), { name, joined: Date.now(), sent: 0 }),
    // only settled news: our own writes are reported once the server has them
    watchMatch: (c, cb, err) => onSnapshot(M(c), { includeMetadataChanges: true }, s => { if (!s.metadata.hasPendingWrites) cb(s.exists() ? s.data() : null, s.metadata.fromCache); }, err),
    watchPlayers: (c, cb, err) => onSnapshot(Ps(c), { includeMetadataChanges: true }, s => { if (!s.metadata.hasPendingWrites) cb(list(s)); }, err),
    // first orders for a turn (list of [turn, raw] so a fallen player can catch up in one write). false if a bot already gave them
    send: (c, uid, items) => runTransaction(db, async tx => {
      const p = await tx.get(P(c, uid)), top = Math.max(...items.map(x => x[0]));
      if ((p.data().sent | 0) >= top) return false;
      for (const [t, raw] of items) tx.set(O(c, t, uid), { raw, at: Date.now() });
      tx.update(P(c, uid), { sent: top, missed: 0 }); return true;
    }),
    // what the server needs to know: which turn it is and who is still in. The first app to work it out says so
    setCur: (c, uid, t, alive, over) => runTransaction(db, async tx => {
      const s = await tx.get(M(c)); if (!s.exists()) return false; const k = s.data().cur;
      if (k && (k.over || k.t > t || (k.t === t && !over))) return false;
      tx.update(M(c), { cur: { t, alive, over, by: uid }, wake: Date.now() }); return true;
    }),
    saveDevice: (tok, uid) => setDoc(doc(db, 'devices', tok), { uid, at: Date.now() }),
    // rewriting is refused once everyone still in the fight has sent: the turn is settled
    rewrite: (c, uid, t, raw, alive) => runTransaction(db, async tx => {
      const ps = await Promise.all(alive.map(u => tx.get(P(c, u))));
      if (ps.every(p => p.exists() && (p.data().sent | 0) >= t)) return false;
      tx.set(O(c, t, uid), { raw, at: Date.now() }); tx.update(P(c, uid), { missed: 0 }); return true;
    }),
    async orders(c, t) { const r = {}; (await getDocs(Os(c, t))).forEach(d => { r[d.id] = d.data().raw; }); return r; }
  };
}
