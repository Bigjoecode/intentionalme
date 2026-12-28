// Daily reminder notifications. Subscribes this device with the browser's own push service and tells
// the server (api/push) when to remind, in the person's time zone. Works without signing in.
// State: checking, on, off, ask (the browser gave no answer), blocked, install (iPhone/iPad: add to Home Screen first), unsupported, unavailable, offline.
const Push = (() => {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const android = /Android/i.test(navigator.userAgent);
  const me = { state: 'checking', ios, android, installed, problem: null, changed() {}, permission: () => ('Notification' in window ? Notification.permission : 'unsupported') };
  let key = '', sub = null, wait;

  const set = s => { if (me.state !== s) { me.state = s; me.changed(); } };
  const api = async (method, path, body) => {
    const r = await fetch('api/push' + (path ? '/' + path : ''), { method, cache: 'no-store', headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15000) });
    if (!r.ok) { const e = new Error('push-' + r.status); e.status = r.status; try { e.detail = (await r.json()).status; } catch { /* no body */ } throw e; }
    return r.json();
  };
  const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
  const plain = () => { const j = sub.toJSON(); return { endpoint: j.endpoint, keys: j.keys }; };
  const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } };
  // The service worker can take a moment on first visit; don't wait for ever.
  const worker = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('no-worker')), 20000))]);

  // Remembers where turning on (or testing) stopped, shows it under Daily reminders and tells the server,
  // without anything personal: just the step, the error and the browser version.
  const send = (stage, text, status) => {
    const ua = navigator.userAgent, v = (re) => (ua.match(re) || [])[1] || '';
    fetch('api/push/log', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ stage, text, status, perm: me.permission(), standalone: installed(), android: v(/Android ([\d.]+)/), chrome: v(/Chrome\/(\d+)/), ios: ios ? v(/OS (\d+)/) || '?' : '' }) }).catch(() => {});
  };
  const report = (stage, e, status) => {
    const text = e ? `${e.name || 'Error'}: ${e.message || e}`.slice(0, 200) : '';
    me.problem = { stage, text, status };
    send(stage, text, status);
    me.changed();
  };
  // Runs one step of turning on; a failure is reported with the step's name and then passed on.
  const step = async (stage, run) => { try { return await run(); } catch (e) { report(stage, e, e.status); e.reported = true; throw e; } };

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
    me.problem = null; me.times = times;
    const p = await step('permission', () => Notification.requestPermission());
    // "default" means no answer: Chrome often skips or quietly hides the prompt for sites you rarely visit.
    if (p !== 'granted') { report('permission', null); set(p === 'denied' ? 'blocked' : 'ask'); return false; }
    if (!key) {
      const j = await step('server', () => api('GET'));
      if (!j.ready) { set('unavailable'); return false; }
      key = j.key;
    }
    const reg = await step('worker', worker), options = { userVisibleOnly: true, applicationServerKey: bytes(key) };
    sub = await step('subscribe', async () => {
      try { return await reg.pushManager.subscribe(options); }
      catch (e) {
        // An old subscription made with different keys: replace it.
        const old = await reg.pushManager.getSubscription();
        if (!old) throw e;
        await old.unsubscribe();
        return reg.pushManager.subscribe(options);
      }
    });
    await step('save', () => api('PUT', '', { ...plain(), tz: zone(), times }));
    send('on-ok', new URL(sub.endpoint).hostname);
    me.problem = null;
    set('on');
    return true;
  };

  // Shows a notification straight from this phone, without the push service: tells apart
  // "the phone hides notifications" from "the push message never arrived".
  me.local = async () => {
    const reg = await worker();
    await reg.showNotification('Intentional ME', { body: 'This phone can show your reminders.', icon: 'icons/icon-192.png', tag: 'intentional-me-local', data: { url: './#settings' } });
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
    clearTimeout(wait); me.times = times;
    if (!sub) return ok(false);
    wait = setTimeout(() => api('PUT', '', { ...plain(), tz: zone(), times }).then(() => ok(true), () => ok(false)), 600);
  });

  me.test = async () => {
    if (!sub) throw new Error('off');
    me.problem = null;
    // A 404 means the server lost this subscription: save it again, then retry once.
    const sendTest = () => api('POST', 'test', { endpoint: plain().endpoint });
    try { const r = await sendTest(); send('test-ok', ''); return r; }
    catch (e) {
      if (e.status === 404) { try { await api('PUT', '', { ...plain(), tz: zone(), times: me.times || ['07:00', '21:00'] }); return await sendTest(); } catch (again) { report('test', again, again.detail || again.status); throw again; } }
      report('test', e, e.detail || e.status);
      throw e;
    }
  };

  return me;
})();
