// Daily reminder notifications. Subscribes this device with the browser's own push service and tells
// the server (api/push) when to remind, in the person's time zone. Works without signing in.
// State: checking, on, off, ask (the browser gave no answer), blocked, install (iPhone/iPad: add to Home Screen first), unsupported, unavailable, offline.
const Push = (() => {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const android = /Android/i.test(navigator.userAgent);
  const me = { state: 'checking', ios, android, installed, changed() {}, permission: () => ('Notification' in window ? Notification.permission : 'unsupported') };
  let key = '', sub = null, wait;

  const set = s => { if (me.state !== s) { me.state = s; me.changed(); } };
  const api = async (method, path, body) => {
    const r = await fetch('api/push' + (path ? '/' + path : ''), { method, cache: 'no-store', headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error('push-' + r.status);
    return r.json();
  };
  const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
  const plain = () => { const j = sub.toJSON(); return { endpoint: j.endpoint, keys: j.keys }; };
  const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } };
  // The service worker can take a moment on first visit; don't wait for ever.
  const worker = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('no-worker')), 8000))]);

  me.check = async () => {
    if (!can) return set(ios && !installed() ? 'install' : 'unsupported');
    try { sub = await (await worker()).pushManager.getSubscription(); } catch { sub = null; }
    if (Notification.permission === 'denied') return set('blocked');
    if (sub) return set('on');
    try { const j = await api('GET'); if (!j.ready) return set('unavailable'); key = j.key; }
    catch { return set(navigator.onLine ? 'unavailable' : 'offline'); }
    set('off');
  };

  // Must be called straight from a tap: Safari only shows the permission prompt then.
  me.on = async times => {
    const p = await Notification.requestPermission();
    // "default" means no answer: Chrome often skips or quietly hides the prompt for sites you rarely visit.
    if (p !== 'granted') { set(p === 'denied' ? 'blocked' : 'ask'); return false; }
    if (!key) { const j = await api('GET'); if (!j.ready) { set('unavailable'); return false; } key = j.key; }
    const reg = await worker(), options = { userVisibleOnly: true, applicationServerKey: bytes(key) };
    try { sub = await reg.pushManager.subscribe(options); }
    catch (e) {
      // An old subscription made with different keys: replace it.
      const old = await reg.pushManager.getSubscription();
      if (!old) throw e;
      await old.unsubscribe();
      sub = await reg.pushManager.subscribe(options);
    }
    await api('PUT', '', { ...plain(), tz: zone(), times });
    set('on');
    return true;
  };

  me.off = async () => {
    if (sub) {
      const { endpoint } = plain();
      await sub.unsubscribe().catch(() => {});
      sub = null;
      await api('DELETE', '', { endpoint }).catch(() => {});
    }
    set('off');
  };

  // Tells the server about new times (or a new time zone). Quick changes are sent once.
  me.sync = times => new Promise(ok => {
    clearTimeout(wait);
    if (!sub) return ok(false);
    wait = setTimeout(() => api('PUT', '', { ...plain(), tz: zone(), times }).then(() => ok(true), () => ok(false)), 600);
  });

  me.test = () => sub ? api('POST', 'test', { endpoint: plain().endpoint }) : Promise.reject(new Error('off'));

  return me;
})();
