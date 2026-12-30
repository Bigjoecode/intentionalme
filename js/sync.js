'use strict';
/* Accounts and cloud saving.
   The planner always saves on the device first, then syncs. Each device remembers the last
   version it shared with the server (the "base"), so changes made on two devices are merged
   item by item instead of one overwriting the other. Pictures are stored separately. */

const same = (a, b) => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const k = Object.keys(a).filter(x => a[x] !== undefined), n = Object.keys(b).filter(x => b[x] !== undefined);
  return k.length === n.length && k.every(x => same(a[x], b[x]));
};

// base: last shared version, mine: this device, theirs: the server.
function merge(base, mine, theirs, key = '') {
  if (same(mine, theirs) || same(base, theirs)) return mine;
  if (same(base, mine)) return theirs;
  if (mine === undefined) return theirs; // deleted here but edited there: keep the edit
  if (theirs === undefined) return mine;
  const isObj = x => !!x && typeof x === 'object';
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    const old = Array.isArray(base) ? base : [];
    if (['areas', 'habitLog', 'careLog', 'said', 'readLog', 'paid'].includes(key)) return [...mine.filter(x => theirs.includes(x) || !old.includes(x)), ...theirs.filter(x => !mine.includes(x) && !old.includes(x))];
    const rows = [...mine, ...theirs];
    if (rows.every(x => isObj(x) && x.id)) {
      const find = (l, id) => l.find(x => x?.id === id);
      return [...new Set(rows.map(x => x.id))].map(id => merge(find(old, id), find(mine, id), find(theirs, id), key)).filter(x => x !== undefined);
    }
    return mine.length === theirs.length ? mine.map((x, i) => merge(old[i], x, theirs[i], key)) : mine;
  }
  if (isObj(mine) && isObj(theirs) && !Array.isArray(mine) && !Array.isArray(theirs)) {
    const b = isObj(base) ? base : {}, out = {};
    for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
      const v = merge(b[k], mine[k], theirs[k], key || k);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  return mine === '' || mine === null ? theirs : mine;
}

// Joining a planner made on this device to one already in the account.
function combine(account, device) {
  const d = structuredClone(device), ids = new Map();
  for (const h of d.habits) { const twin = account.habits.find(x => x.name === h.name); if (twin) ids.set(h.id, twin.id); }
  d.habits = d.habits.filter(h => !ids.has(h.id));
  for (const k in d.habitLog) d.habitLog[k] = [...new Set(d.habitLog[k].map(id => ids.get(id) || id))];
  d.rhythm = [];
  return merge({}, account, d);
}

const Sync = (() => {
  const LINK = 'intentionalme.link'; // also listed in KEY
  const me = { ready: false, user: null, state: 'idle' }; // state: idle, saving, offline, choose, full, error
  let timer, hashes = new Map();

  const link = () => { try { return JSON.parse(localStorage.getItem(LINK)); } catch { return null; } };
  const setLink = (rev, base) => localStorage.setItem(LINK, JSON.stringify({ user: me.user, rev, base }));
  const own = () => mode === 'own' ? S : read(KEY.own);
  const busy = () => dlg.open || !!document.activeElement?.matches('main input, main textarea, main select');
  const set = state => { if (me.state !== state) { me.state = state; showSaved(); } };

  async function api(method, path, body) {
    const r = await fetch('api/' + path, { method, cache: 'no-store', credentials: 'same-origin', headers: body === undefined ? {} : { 'content-type': typeof body === 'string' ? 'text/plain' : 'application/json' }, body: body === undefined || typeof body === 'string' ? body : JSON.stringify(body), signal: AbortSignal.timeout(30000) });
    const data = await r.json().catch(() => null);
    if (r.status === 401) { me.user = null; throw new Error('signed-out'); }
    if (!data || (!r.ok && ![409, 422].includes(r.status))) throw new Error(data?.error || 'http-' + r.status);
    return { status: r.status, ...data };
  }

  /* pictures travel separately, as "img:<hash>" */
  async function idOf(url) {
    if (!hashes.has(url)) hashes.set(url, [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(url)))].map(b => b.toString(16).padStart(2, '0')).join(''));
    return hashes.get(url);
  }
  async function pack(s) {
    const pics = new Map(), swap = async u => { if (!u || !u.startsWith('data:')) return u || ''; const id = await idOf(u); pics.set(id, u); return 'img:' + id; };
    s = JSON.parse(JSON.stringify(s));
    s.photo = await swap(s.photo);
    for (const b of s.board) b.img = await swap(b.img);
    return { data: s, pics };
  }
  async function unpack(data, pics = new Map()) {
    data = structuredClone(data);
    const swap = async u => { if (!u?.startsWith('img:')) return u || ''; const id = u.slice(4); if (!pics.has(id)) pics.set(id, (await api('GET', 'images/' + id)).data); return pics.get(id); };
    data.photo = await swap(data.photo);
    for (const b of data.board || []) b.img = await swap(b.img);
    return clean(data);
  }

  // Put a newer version on this device, without disturbing someone who is typing.
  async function adopt(before, after, pics) {
    const s = await unpack(after, pics);
    const now = own() && await pack(own());
    if (now && before && !same(now.data, before)) return false; // edited meanwhile: go round again
    if (busy()) return false;
    if (mode === 'own') { const old = S; S = s; if (!store()) { S = old; throw new Error('device-full'); } hideToast(); render(); }
    else localStorage.setItem(KEY.own, JSON.stringify(s));
    return true;
  }
  async function push(rev, packed) {
    for (let i = 0; i < 2; i++) {
      const r = await api('PUT', 'planner', { rev, data: packed.data });
      if (r.status !== 422) return r;
      for (const id of r.missing) {
        if (!packed.pics.has(id)) packed.pics.set(id, (await api('GET', 'images/' + id)).data);
        await api('PUT', 'images/' + id, packed.pics.get(id));
      }
    }
    throw new Error('images');
  }

  // One full round. Returns true when the device and the server agree.
  async function round() {
    const local = own();
    let l = link();
    if (l && l.user.id !== me.user.id) {
      if (l.user.email !== me.user.email) throw new Error('other-user');
      localStorage.removeItem(LINK); // same person, account deleted and made again
      l = null;
    }
    const remote = await api('GET', 'planner' + (l && local ? '?rev=' + l.rev : ''));
    if (!local) {
      if (!remote.data) return true;
      const s = await unpack(remote.data);
      localStorage.setItem(KEY.own, JSON.stringify(s));
      setLink(remote.rev, remote.data);
      return true;
    }
    if (!l && remote.data) { set('choose'); return false; }
    const mine = await pack(local);
    const theirs = remote.same ? l.base : remote.data;
    const merged = theirs ? merge(l?.base, mine.data, theirs) : mine.data;
    let rev = remote.rev;
    if (!same(merged, theirs)) {
      const r = await push(rev, { data: merged, pics: mine.pics });
      if (r.status === 409) return false;
      rev = r.rev;
    }
    if (!same(merged, mine.data) && !await adopt(mine.data, merged, mine.pics)) return false;
    setLink(rev, merged);
    const after = await pack(own());
    return same(after.data, merged);
  }
  const locked = fn => navigator.locks ? navigator.locks.request('intentionalme-sync', fn) : fn();
  function run() {
    clearTimeout(timer);
    if (!me.user) return Promise.resolve(false);
    return locked(async () => {
      try {
        set('saving');
        for (let i = 0; i < 4; i++) {
          if (await round()) { set('idle'); return true; }
          if (me.state === 'choose') { choose(); return false; }
          if (busy()) break;
        }
        later(5000);
      } catch (e) {
        if (e.message === 'other-user') { me.user = null; await fetch('api/signout', { method: 'POST' }).catch(() => {}); set('idle'); render(); toast(`This device holds ${link().user.email}’s planner. Sign in with that account first, then sign out to switch.`); return false; }
        if (e.message === 'signed-out') { set('idle'); render(); return false; }
        set(['too-big', 'too-many', 'device-full'].includes(e.message) ? 'full' : navigator.onLine && !/fetch|timed|abort/i.test(e.message + e.name) ? 'error' : 'offline');
        later(60000);
      }
      return false;
    });
  }
  const later = ms => { clearTimeout(timer); timer = setTimeout(run, ms); };

  function choose() {
    if (dlg.open) return;
    openForm({
      title: 'You already have a planner', sub: 'Your account has a saved planner, and there is another one on this device. What would you like to do?', saveLabel: 'Continue',
      fields: [{ k: 'how', label: 'Choose one', type: 'seg', value: 'both', options: [['both', 'Combine them'], ['account', 'Keep only my account’s planner']] }],
      onSave: o => locked(async () => {
        try {
          const remote = await api('GET', 'planner'), mine = await pack(own());
          const acc = await unpack(remote.data, mine.pics), s = o.how === 'both' ? clean(combine(acc, own())) : acc;
          localStorage.setItem(KEY.own, JSON.stringify(s));
          localStorage.setItem(KEY.mode, 'own');
          setLink(remote.rev, remote.data);
          mode = 'own'; S = s; me.state = 'idle';
          render();
          later(0);
        } catch { toast('That didn’t work, and nothing was changed. Check your internet and try again.'); }
      }),
    });
  }

  return {
    me, link, run, choose, unpack,
    changed() { if (me.user) { set('saving'); later(2500); } },
    async start() {
      try {
        const r = await fetch('api/me', { cache: 'no-store', signal: AbortSignal.timeout(6000) });
        const d = r.ok && (r.headers.get('content-type') || '').includes('json') ? await r.json() : null;
        me.ready = !!d?.ready; me.user = d?.user || null;
      } catch { me.ready = !!link(); if (link()) me.state = 'offline'; }
      return me.user ? run() : false;
    },
    signIn() { localStorage.setItem(KEY.mode, 'own'); location.assign('api/auth/google'); },
    async signOut() {
      if (!await run()) return toast('Your latest changes haven’t reached your account yet. Check your internet, then try again.');
      await api('POST', 'signout', {});
      Sync.forget();
    },
    async deleteAccount() { await api('DELETE', 'account'); Sync.forget(); },
    forget() { me.user = null; clearTimeout(timer); Object.values(KEY).forEach(k => localStorage.removeItem(k)); location.replace(location.pathname); },
    copies: async () => (await api('GET', 'copies')).days,
    copy: async d => unpack((await api('GET', 'copies/' + d)).data),
  };
})();
window.addEventListener('online', () => Sync.run());
document.addEventListener('visibilitychange', () => Sync.run()); // save on the way out, refresh on the way in
setInterval(() => { if (!document.hidden) Sync.run(); }, 120000);
