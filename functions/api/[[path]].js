// Intentional ME API (Cloudflare Pages Function).
// Needs: a D1 database bound as DB, plus GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.
// Until all three are set, /api/me answers { ready: false } and the app works on-device only.
// Daily reminder notifications need the DB plus VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY (see README), and work without signing in.
// Access codes and sales need the DB; code emails need RESEND_API_KEY (or GMAIL_USER and GMAIL_APP_PASSWORD), Nestuge sales NESTUGE_WEBHOOK_SECRET
// (and NESTUGE_PRODUCT), and the seller's page (admin.html) ADMIN_KEY.

import { sendPush, validZone, message } from '../../lib/webpush.js';
import { sendMail, mailReady, goodAddress } from '../../lib/mail.js';
import { codeMail } from '../../lib/codemail.js';

const DAY = 864e5, SESSION_DAYS = 180, KEEP_COPIES = 30;
const MAX_PLANNER = 1_500_000, MAX_IMAGE = 1_500_000, MAX_IMAGES = 300;
const SESSION = '__Host-im_session', HANDSHAKE = '__Host-im_signin';

const TABLES = [
  'CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, google_sub TEXT NOT NULL UNIQUE, email TEXT NOT NULL, name TEXT NOT NULL, created_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id)',
  'CREATE TABLE IF NOT EXISTS planners (user_id TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL, updated_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS copies (user_id TEXT NOT NULL, day TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (user_id, day))',
  'CREATE TABLE IF NOT EXISTS images (user_id TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, id))',
];
let tablesReady;
const prepareTables = db => tablesReady ||= db.batch(TABLES.map(t => db.prepare(t))).catch(e => { tablesReady = null; throw e; });

const json = (data, status = 200, cookie) => {
  const headers = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  if (cookie) headers.append('set-cookie', cookie);
  return new Response(JSON.stringify(data), { status, headers });
};
const go = (to, cookies = []) => {
  const headers = new Headers({ location: to, 'cache-control': 'no-store' });
  cookies.forEach(c => headers.append('set-cookie', c));
  return new Response(null, { status: 302, headers });
};
const cookie = (name, value, seconds) => `${name}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;
const readCookie = (request, name) => (request.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(name + '='))?.slice(name.length + 1) || '';
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const random = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
const sha = text => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');

/* ---------- signing in with Google (authorisation code + PKCE) ---------- */
async function startSignIn(url, env) {
  const state = random(), nonce = random(), verifier = random();
  const q = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID, redirect_uri: url.origin + '/api/auth/callback', response_type: 'code',
    scope: 'openid email profile', state, nonce, code_challenge: b64url(await sha(verifier)), code_challenge_method: 'S256', prompt: 'select_account',
  });
  return go('https://accounts.google.com/o/oauth2/v2/auth?' + q, [cookie(HANDSHAKE, [state, nonce, verifier].join('.'), 600)]);
}
async function finishSignIn(request, url, env) {
  const clear = cookie(HANDSHAKE, '', 0), fail = () => go('/?signin=failed', [clear]);
  const [state, nonce, verifier] = readCookie(request, HANDSHAKE).split('.');
  const code = url.searchParams.get('code');
  if (!code || !state || !verifier || url.searchParams.get('state') !== state) return fail();
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: url.origin + '/api/auth/callback', grant_type: 'authorization_code', code_verifier: verifier }),
  });
  if (!r.ok) { console.error('google token exchange failed', r.status); return fail(); }
  // The token comes straight from Google over TLS, so its claims are checked but not its signature.
  let who;
  try {
    const part = (await r.json()).id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    who = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(part), c => c.charCodeAt(0))));
  } catch { return fail(); }
  const good = who.aud === env.GOOGLE_CLIENT_ID && ['https://accounts.google.com', 'accounts.google.com'].includes(who.iss) && who.exp * 1000 > Date.now() && who.nonce === nonce && who.sub;
  if (!good) return fail();

  const user = await env.DB.prepare('INSERT INTO users (id, google_sub, email, name, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (google_sub) DO UPDATE SET email = excluded.email, name = excluded.name RETURNING id')
    .bind(crypto.randomUUID(), String(who.sub), String(who.email || ''), String(who.given_name || who.name || ''), Date.now()).first();
  const token = random();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()),
    env.DB.prepare('INSERT INTO sessions (hash, user_id, expires_at) VALUES (?, ?, ?)').bind(hex(await sha(token)), user.id, Date.now() + SESSION_DAYS * DAY),
  ]);
  return go('/?signin=ok', [clear, cookie(SESSION, token, SESSION_DAYS * 86400)]);
}

/* ---------- planner storage ---------- */
const refs = p => [p.photo, ...(Array.isArray(p.board) ? p.board.map(b => b?.img) : [])].filter(x => typeof x === 'string' && x.startsWith('img:')).map(x => x.slice(4));

async function savePlanner(request, db, uid) {
  const text = await request.text();
  if (text.length > MAX_PLANNER) return json({ error: 'too-big' }, 413);
  let body;
  try { body = JSON.parse(text); } catch { return json({ error: 'bad-json' }, 400); }
  const { rev, data } = body || {};
  if (!Number.isInteger(rev) || rev < 0 || !data || typeof data !== 'object' || data.v !== 1) return json({ error: 'bad-planner' }, 400);

  const need = new Set(refs(data));
  if (need.size) {
    const { results } = await db.prepare('SELECT id FROM images WHERE user_id = ?').bind(uid).all();
    results.forEach(r => need.delete(r.id));
    if (need.size) return json({ missing: [...need] }, 422);
  }
  const now = Date.now(), day = new Date(now).toISOString().slice(0, 10), str = JSON.stringify(data);
  let saved;
  if (rev === 0) {
    saved = await db.prepare('INSERT INTO planners (user_id, rev, data, updated_at) VALUES (?, 1, ?, ?) ON CONFLICT (user_id) DO NOTHING').bind(uid, str, now).run();
  } else {
    // The first save of each day keeps a copy of the planner as it was before.
    const [copied, updated] = await db.batch([
      db.prepare('INSERT INTO copies (user_id, day, data) SELECT user_id, ?, data FROM planners WHERE user_id = ? AND rev = ? ON CONFLICT (user_id, day) DO NOTHING').bind(day, uid, rev),
      db.prepare('UPDATE planners SET data = ?, rev = rev + 1, updated_at = ? WHERE user_id = ? AND rev = ?').bind(str, now, uid, rev),
    ]);
    saved = updated;
    if (copied.meta.changes) {
      await db.batch([
        db.prepare('DELETE FROM copies WHERE user_id = ?1 AND day NOT IN (SELECT day FROM copies WHERE user_id = ?1 ORDER BY day DESC LIMIT ?2)').bind(uid, KEEP_COPIES),
        // Pictures no planner or copy mentions any more.
        db.prepare('DELETE FROM images WHERE user_id = ?1 AND created_at < ?2 AND NOT EXISTS (SELECT 1 FROM planners p WHERE p.user_id = ?1 AND instr(p.data, images.id)) AND NOT EXISTS (SELECT 1 FROM copies c WHERE c.user_id = ?1 AND instr(c.data, images.id))').bind(uid, now - 2 * DAY),
      ]);
    }
  }
  if (saved.meta.changes) return json({ rev: rev + 1 });
  const cur = await db.prepare('SELECT rev, data FROM planners WHERE user_id = ?').bind(uid).first();
  return json(cur ? { rev: cur.rev, data: JSON.parse(cur.data) } : { rev: 0, data: null }, 409);
}
async function saveImage(request, db, uid, id) {
  const text = await request.text();
  if (text.length > MAX_IMAGE) return json({ error: 'too-big' }, 413);
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(text) || hex(await sha(text)) !== id) return json({ error: 'bad-image' }, 400);
  const { n } = await db.prepare('SELECT COUNT(*) AS n FROM images WHERE user_id = ?').bind(uid).first();
  if (n >= MAX_IMAGES) return json({ error: 'too-many' }, 413);
  await db.prepare('INSERT INTO images (user_id, id, data, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (user_id, id) DO UPDATE SET created_at = excluded.created_at').bind(uid, id, text, Date.now()).run();
  return json({ ok: true });
}

/* ---------- daily reminder notifications ---------- */
const PUSH_TABLE = 'CREATE TABLE IF NOT EXISTS push_subs (endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL, tz TEXT NOT NULL, times TEXT NOT NULL, sent TEXT NOT NULL, created_at INTEGER NOT NULL)';
let pushReady;
// Only the browsers' own push services, so the server never posts anywhere else.
const PUSH_HOSTS = /(^|\.)(googleapis\.com|mozilla\.com|mozaws\.net|notify\.windows\.com|push\.apple\.com)$/;
const goodEndpoint = e => { try { const u = new URL(e); return e.length < 1024 && u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname); } catch { return false; } };
const goodKey = (k, n) => typeof k === 'string' && k.length <= n && /^[A-Za-z0-9_-]+=*$/.test(k);
const goodTimes = t => Array.isArray(t) && t.length === 2 && t.every(x => x === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(x));

async function push(request, env, url, b) {
  const keys = { publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY };
  if (request.method === 'GET') return json(env.DB && keys.publicKey && keys.privateKey ? { ready: true, key: keys.publicKey } : { ready: false });
  if (!env.DB || !keys.publicKey || !keys.privateKey) return json({ error: 'not-set-up' }, 503);
  if (request.headers.get('origin') !== url.origin) return json({ error: 'bad-origin' }, 403);
  if (request.method === 'POST' && b === 'log') {
    // Where turning on reminders stopped on someone's device. No endpoint or anything personal is sent.
    let r = {};
    try { r = JSON.parse((await request.text()).slice(0, 1000)); } catch { /* ignore */ }
    const pick = (v, n) => String(v ?? '').replace(/[^\w .:/()'-]/g, '').slice(0, n);
    const row = { stage: pick(r.stage, 20), text: pick(r.text, 200), status: pick(r.status, 10), perm: pick(r.perm, 12), standalone: r.standalone ? 1 : 0, android: pick(r.android, 8), chrome: pick(r.chrome, 4), ios: pick(r.ios, 4) };
    console.log('push-problem', JSON.stringify(row));
    // Kept too, so a problem can be looked at later: only the latest 200.
    if (env.DB) {
      try {
        await env.DB.prepare('CREATE TABLE IF NOT EXISTS push_problems (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, stage TEXT, text TEXT, status TEXT, perm TEXT, standalone INTEGER, android TEXT, chrome TEXT, ios TEXT)').run();
        await env.DB.batch([
          env.DB.prepare('INSERT INTO push_problems (at, stage, text, status, perm, standalone, android, chrome, ios) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(Date.now(), row.stage, row.text, row.status, row.perm, row.standalone, row.android, row.chrome, row.ios),
          env.DB.prepare('DELETE FROM push_problems WHERE id <= (SELECT MAX(id) - 200 FROM push_problems)'),
        ]);
      } catch (e) { console.log('push-problem-save', e.message); }
    }
    return json({ ok: true });
  }
  const db = env.DB;
  await (pushReady ||= db.prepare(PUSH_TABLE).run().catch(e => { pushReady = null; throw e; }));
  let body;
  try { body = JSON.parse((await request.text()).slice(0, 4000)); } catch { return json({ error: 'bad-json' }, 400); }
  if (!body || !goodEndpoint(body.endpoint)) return json({ error: 'bad-subscription' }, 400);

  if (request.method === 'DELETE') {
    await db.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(body.endpoint).run();
    return json({ ok: true });
  }
  if (request.method === 'POST' && b === 'test') {
    const sub = await db.prepare('SELECT endpoint, p256dh, auth FROM push_subs WHERE endpoint = ?').bind(body.endpoint).first();
    if (!sub) return json({ error: 'not-found' }, 404);
    const status = await sendPush(sub, { ...message(0, 0), title: 'Reminders are on', body: 'This is how your daily reminders will look. Make today count!' }, keys, env.VAPID_SUBJECT || url.origin, 600);
    if (status >= 300) console.log('push-test-failed', status, new URL(sub.endpoint).hostname);
    if (status === 404 || status === 410) await db.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(sub.endpoint).run();
    return status < 300 ? json({ ok: true }) : json({ error: 'push-failed', status }, 502);
  }
  if (request.method !== 'PUT') return json({ error: 'not-found' }, 404);
  const { p256dh, auth } = body.keys || {};
  if (!goodKey(p256dh, 100) || !goodKey(auth, 40)) return json({ error: 'bad-subscription' }, 400);
  if (b === 'renew') {
    // The browser swapped the subscription: keep the person's times and zone.
    if (!goodEndpoint(body.old)) return json({ error: 'bad-subscription' }, 400);
    await db.prepare('UPDATE push_subs SET endpoint = ?, p256dh = ?, auth = ? WHERE endpoint = ?').bind(body.endpoint, p256dh, auth, body.old).run();
    return json({ ok: true });
  }
  if (!validZone(body.tz) || !goodTimes(body.times)) return json({ error: 'bad-times' }, 400);
  await db.prepare(`INSERT INTO push_subs (endpoint, p256dh, auth, tz, times, sent, created_at) VALUES (?, ?, ?, ?, ?, '{}', ?)
    ON CONFLICT (endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, tz = excluded.tz, times = excluded.times`)
    .bind(body.endpoint, p256dh, auth, body.tz, JSON.stringify(body.times), Date.now()).run();
  return json({ ok: true });
}

/* ---------- access codes, sales and code emails ---------- */
// Each code unlocks one year. Only a hash is kept in access_codes; codes sold through the app are also kept in
// orders (with the buyer's email) so they can be emailed again.
// A code belongs to the first account (or, signed out, the first device) that uses it. Signing in with a code
// makes an account for it, which then works on up to MAX_DEVICES devices.
const ACCESS_TABLE = 'CREATE TABLE IF NOT EXISTS access_codes (hash TEXT PRIMARY KEY, year INTEGER NOT NULL, batch TEXT, created_at INTEGER NOT NULL, used_by TEXT, used_at INTEGER)';
const ORDER_TABLES = [
  ACCESS_TABLE,
  'CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, source TEXT NOT NULL, ref TEXT, email TEXT NOT NULL, name TEXT NOT NULL, amount INTEGER, code TEXT NOT NULL, hash TEXT NOT NULL, year INTEGER NOT NULL, created_at INTEGER NOT NULL, emailed_at INTEGER, mail_error TEXT)',
  'CREATE INDEX IF NOT EXISTS orders_email ON orders (email)',
];
let ordersReady;
const prepareOrders = db => ordersReady ||= db.batch(ORDER_TABLES.map(t => db.prepare(t))).catch(e => { ordersReady = null; throw e; });
const CODE = /^IM(\d\d)-([0-9A-HJKMNP-TV-Z]{5})-([0-9A-HJKMNP-TV-Z]{5})$/; // Crockford letters: no I, L, O or U
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const MAX_DEVICES = 5, HELP = 'hello.intentionalme@gmail.com', CLAIMS_PER_DAY = 30, HOUR = 36e5;
// Emails the seller (ALERT_TO, or the help address), at most once per key per period. Resend can always email its own account.
async function alertOnce(env, db, key, period, subject, text) {
  try {
    await db.prepare('CREATE TABLE IF NOT EXISTS alerts (key TEXT PRIMARY KEY, at INTEGER NOT NULL)').run();
    const r = await db.prepare('INSERT INTO alerts (key, at) VALUES (?1, ?2) ON CONFLICT (key) DO UPDATE SET at = ?2 WHERE alerts.at < ?3').bind(key, Date.now(), Date.now() - period).run();
    if (!r.meta?.changes) return;
    await sendMail(env, { to: env.ALERT_TO || HELP, subject, text, html: `<pre style="font:14px/1.5 Arial,sans-serif;white-space:pre-wrap">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>` });
  } catch (e) { console.error('alert failed', e?.message || e); }
}
// Lets people type a code loosely: any case, spaces or dashes, and O for 0, I or L for 1.
const tidyCode = raw => {
  const s = String(raw || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (s.length !== 14 || !s.startsWith('IM')) return '';
  const r = s.slice(2).replace(/O/g, '0').replace(/[IL]/g, '1');
  return `IM${r.slice(0, 2)}-${r.slice(2, 7)}-${r.slice(7)}`;
};
const codeHash = async code => hex(await sha('im-access:' + code));
const newCode = year => { const p = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b & 31]).join(''); return `IM${String(year).slice(2)}-${p()}-${p()}`; };
// Bought before December: this edition's year (2027 at the earliest). Bought in December: next year's renewal.
const saleYear = (now = new Date()) => Math.max(2027, now.getUTCFullYear() + (now.getUTCMonth() === 11 ? 1 : 0));
const cleanEmail = e => String(e || '').trim().toLowerCase().slice(0, 200);
const same = async (a, b) => { const [x, y] = await Promise.all([sha(String(a)), sha(String(b))]); return crypto.subtle.timingSafeEqual ? crypto.subtle.timingSafeEqual(x, y) : hex(x) === hex(y); };

async function mailCodes(env, db, url, rows) {
  if (!rows.length || !rows[0].email) return { emailed: false, error: 'no-email' };
  const { subject, text, html } = codeMail({ site: url.origin, help: HELP, codes: rows.map(r => ({ code: r.code, year: r.year })), name: rows[0].name });
  try {
    await sendMail(env, { to: rows[0].email, subject, text, html });
    await db.batch(rows.map(r => db.prepare('UPDATE orders SET emailed_at = ?, mail_error = NULL WHERE id = ?').bind(Date.now(), r.id)));
    return { emailed: true };
  } catch (e) {
    const error = String(e?.message || e).slice(0, 200);
    console.error('code email failed', error);
    await db.batch(rows.map(r => db.prepare('UPDATE orders SET mail_error = ? WHERE id = ?').bind(error, r.id)));
    return { emailed: false, error };
  }
}
// Makes a code for a sale and emails it. Safe to repeat: the same sale (source + ref) always gets the same code.
async function issue(env, url, { source, ref, email, name, amount, year, send = true }) {
  const db = env.DB;
  await prepareOrders(db);
  email = cleanEmail(email);
  if (!goodAddress(email) && !(source === 'link' && !email)) return { error: 'bad-email' }; // the payment link may not know the email
  const id = ref ? `${source}:${String(ref).slice(0, 120)}` : `${source}:${crypto.randomUUID()}`;
  let row = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
  if (!row) {
    const y = Number.isInteger(year) && year >= 2027 && year < 2100 ? year : saleYear(), code = newCode(y), hash = await codeHash(code), now = Date.now();
    await db.batch([
      db.prepare('INSERT INTO access_codes (hash, year, batch, created_at) VALUES (?, ?, ?, ?)').bind(hash, y, source, now),
      db.prepare('INSERT INTO orders (id, source, ref, email, name, amount, code, hash, year, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING')
        .bind(id, source, ref ? String(ref).slice(0, 120) : null, email, String(name || '').trim().slice(0, 120), Number.isFinite(+amount) ? Math.round(+amount) : null, code, hash, y, now),
    ]);
    row = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first(); // another delivery may have won
  }
  const mail = send && !row.emailed_at ? await mailCodes(env, db, url, [row]) : { emailed: !!row.emailed_at };
  return { order: { ...row, ...(mail.emailed ? { emailed_at: row.emailed_at || Date.now(), mail_error: null } : { mail_error: mail.error || row.mail_error }) }, emailed: mail.emailed, mailError: mail.error || null };
}

const sessionUser = async (request, db) => {
  const token = readCookie(request, SESSION);
  if (!token) return null;
  return db.prepare('SELECT user_id FROM sessions WHERE hash = ? AND expires_at > ?').bind(hex(await sha(token)), Date.now()).first().catch(() => null);
};
async function newSession(db, userId) {
  const token = random();
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()),
    db.prepare('INSERT INTO sessions (hash, user_id, expires_at) VALUES (?, ?, ?)').bind(hex(await sha(token)), userId, Date.now() + SESSION_DAYS * DAY),
  ]);
  return cookie(SESSION, token, SESSION_DAYS * 86400);
}

async function access(request, env, url, b, ctx) {
  if (!env.DB) return json({ error: 'not-set-up' }, 503);
  if (request.method !== 'POST') return json({ error: 'not-found' }, 404);
  if (request.headers.get('origin') !== url.origin) return json({ error: 'bad-origin' }, 403);
  let body;
  try { body = JSON.parse((await request.text()).slice(0, 1000)); } catch { return json({ error: 'bad-json' }, 400); }
  const db = env.DB;
  await prepareOrders(db);

  // Lost code: email every code bought with this address again. The answer is the same either way.
  if (b === 'resend') {
    const email = cleanEmail(body?.email);
    if (!goodAddress(email)) return json({ error: 'bad-email' }, 400);
    const { results } = await db.prepare('SELECT * FROM orders WHERE email = ? ORDER BY created_at DESC LIMIT 5').bind(email).all();
    if (results.length && !results.some(r => r.emailed_at > Date.now() - 10 * 60e3)) await mailCodes(env, db, url, results);
    return json({ ok: true });
  }
  // The private payment link (Selar's "redirect after payment" and the PDF it emails): only buyers see it.
  // Opening it makes this device's own code. The same device always gets the same code; each internet
  // connection can make CLAIMS_PER_DAY a day (mobile networks share addresses, so this is generous), so a shared
  // link can't hand out codes in bulk. The seller is emailed when someone is blocked and at every 50 codes in a day.
  if (b === 'claim') {
    if (!env.CLAIM_TOKEN || !await same(String(body?.token || ''), env.CLAIM_TOKEN)) return json({ error: 'bad-link' }, 403);
    const device = String(body?.device || '');
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(device)) return json({ error: 'bad-device' }, 400);
    let row = await db.prepare('SELECT code, year FROM orders WHERE id = ?').bind('link:' + device).first();
    if (!row) {
      const ip = hex(await sha('im-ip:' + (request.headers.get('cf-connecting-ip') || ''))).slice(0, 32);
      await db.prepare('CREATE TABLE IF NOT EXISTS claims (ip TEXT NOT NULL, at INTEGER NOT NULL)').run();
      const { n } = await db.prepare('SELECT COUNT(*) AS n FROM claims WHERE ip = ? AND at > ?').bind(ip, Date.now() - DAY).first();
      if (n >= CLAIMS_PER_DAY) {
        ctx.waitUntil(alertOnce(env, db, 'blocked:' + ip, HOUR, 'Intentional ME: a buyer couldn’t get their code',
          `Someone opened the payment link but their internet connection had already made ${CLAIMS_PER_DAY} codes today, so no code was made.\n\nIf a buyer emails you with their Selar receipt, make their code on the seller page: ${url.origin}/admin\n\nIf this keeps happening with no matching Selar sales, the payment link may have been shared. Ask for a new one.`));
        return json({ error: 'too-many' }, 429);
      }
      await db.prepare('INSERT INTO claims (ip, at) VALUES (?, ?)').bind(ip, Date.now()).run();
      const r = await issue(env, url, { source: 'link', ref: device, email: '', send: false });
      if (r.error) return json({ error: r.error }, 400);
      row = r.order;
      const today = await db.prepare("SELECT COUNT(*) AS n FROM orders WHERE source = 'link' AND created_at > ?").bind(Date.now() - DAY).first();
      if (today.n > 0 && today.n % 50 === 0) ctx.waitUntil(alertOnce(env, db, 'busy:' + today.n + ':' + new Date().toISOString().slice(0, 10), DAY, `Intentional ME: ${today.n} codes from the payment link today`,
        `${today.n} codes have been made from the payment link in the last 24 hours.\n\nCompare this with your Selar sales. If there are many more codes than sales, the link has been shared: ask for a new one and update it on Selar.\n\nSeller page: ${url.origin}/admin`));
    }
    return json({ ok: true, code: row.code, year: row.year });
  }
  if (b !== 'redeem' && b !== 'signin') return json({ error: 'not-found' }, 404);
  const code = tidyCode(body?.code), device = String(body?.device || '');
  if (!CODE.test(code)) return json({ error: 'bad-code' }, 400);
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(device)) return json({ error: 'bad-device' }, 400);
  const hash = await codeHash(code);
  const row = await db.prepare('SELECT year, used_by FROM access_codes WHERE hash = ?').bind(hash).first();
  if (!row) return json({ error: 'unknown' }, 404);
  const signedIn = await sessionUser(request, db);

  // Already signed in (Google or a code account): the code joins that account and works on all its devices.
  if (b === 'redeem' || signedIn) {
    const who = signedIn ? 'u:' + signedIn.user_id : 'd:' + device;
    if (row.used_by && row.used_by !== who) return json({ error: 'used' }, 409);
    if (!row.used_by) {
      const r = await db.prepare('UPDATE access_codes SET used_by = ?, used_at = ? WHERE hash = ? AND used_by IS NULL').bind(who, Date.now(), hash).run();
      if (!r.meta?.changes) return json({ error: 'used' }, 409); // someone else got there first
    }
    return json({ ok: true, year: row.year });
  }

  // Signing in with the code: it has its own account, made the first time.
  await prepareTables(db);
  const sub = 'code:' + hash;
  let user = row.used_by?.startsWith('u:') && await db.prepare('SELECT id, google_sub FROM users WHERE id = ?').bind(row.used_by.slice(2)).first();
  if (user && user.google_sub !== sub) return json({ error: user.google_sub.startsWith('code:') ? 'linked' : 'google' }, 409); // joined another account
  if (!user && row.used_by && row.used_by !== 'd:' + device && !row.used_by.startsWith('u:')) return json({ error: 'used' }, 409);
  if (!user) {
    const order = await db.prepare('SELECT email, name FROM orders WHERE hash = ?').bind(hash).first();
    user = await db.prepare('INSERT INTO users (id, google_sub, email, name, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (google_sub) DO UPDATE SET google_sub = excluded.google_sub RETURNING id')
      .bind(crypto.randomUUID(), sub, order?.email || `access code ${code.slice(0, 4)}-…-${code.slice(-5)}`, order?.name || '', Date.now()).first();
    const r = await db.prepare('UPDATE access_codes SET used_by = ?, used_at = COALESCE(used_at, ?) WHERE hash = ? AND (used_by IS NULL OR used_by = ? OR used_by = ?)').bind('u:' + user.id, Date.now(), hash, 'd:' + device, row.used_by || '').run();
    if (!r.meta?.changes) return json({ error: 'used' }, 409);
  } else {
    const { n } = await db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id = ? AND expires_at > ?').bind(user.id, Date.now()).first();
    if (n >= MAX_DEVICES) return json({ error: 'devices' }, 429);
  }
  return json({ ok: true, year: row.year, signedIn: true }, 200, await newSession(db, user.id));
}

/* ---------- payments ---------- */
// Nestuge calls this after each successful payment (Settings → Developer → Webhooks, event transaction.succeeded).
// Needs NESTUGE_WEBHOOK_SECRET; NESTUGE_PRODUCT (the product's resource ID) limits it to this product.
async function nestuge(request, env, url) {
  if (request.method !== 'POST') return json({ error: 'not-found' }, 404);
  if (!env.DB || !env.NESTUGE_WEBHOOK_SECRET) return json({ error: 'not-set-up' }, 503);
  const raw = await request.text();
  if (raw.length > 100_000) return json({ error: 'too-big' }, 413);
  const given = (request.headers.get('x-nestuge-signature') || '').trim().replace(/^sha256=/i, '').toLowerCase();
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.NESTUGE_WEBHOOK_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const want = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(raw)));
  if (!given || !await same(given, want)) return json({ error: 'bad-signature' }, 401);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: 'bad-json' }, 400); }
  const event = body.event || body.type || '', d = body.data || {};
  const skip = why => { console.log('nestuge: skipped', why, d.txref || ''); return json({ ok: true, skipped: why }); };
  if (event && event !== 'transaction.succeeded') return skip('event ' + event);
  if (d.status && !/^(successful|success|succeeded|paid|completed)$/i.test(d.status)) return skip('status ' + d.status);
  const product = String(d.resourceID ?? d.resourceId ?? d.product_id ?? d.product?.id ?? '');
  if (env.NESTUGE_PRODUCT ? product !== String(env.NESTUGE_PRODUCT) : (String(d.currency || 'NGN').toUpperCase() === 'NGN' && Number(d.amount) < 5000)) return skip('another product ' + product);
  const ref = d.txref || d.tx_ref || d.reference || d.id;
  if (!ref) return skip('no reference');
  const r = await issue(env, url, { source: 'nestuge', ref, email: d.customer?.email || d.email, name: d.customer?.name || d.name, amount: d.amount });
  if (r.error) return skip(r.error);
  return json({ ok: true, emailed: r.emailed });
}

/* ---------- the seller's page (admin.html) ---------- */
// Needs ADMIN_KEY. Used to send codes for Selar sales (Selar's Starter plan has no webhooks) and to check sales.
async function admin(request, env, url, b) {
  if (!env.DB || !env.ADMIN_KEY) return json({ error: 'not-set-up' }, 503);
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!given || !await same(given, env.ADMIN_KEY)) return json({ error: 'wrong-key' }, 401);
  if (request.method !== 'GET' && request.headers.get('origin') !== url.origin) return json({ error: 'bad-origin' }, 403);
  const db = env.DB;
  await prepareOrders(db);
  const body = request.method === 'POST' ? await request.json().catch(() => ({})) : {};
  const view = r => ({ id: r.id, source: r.source, ref: r.ref, email: r.email, name: r.name, amount: r.amount, code: r.code, year: r.year, created_at: r.created_at, emailed_at: r.emailed_at, mail_error: r.mail_error, used: !!r.used_by });
  if (request.method === 'GET' && b === 'orders') {
    const q = '%' + String(url.searchParams.get('q') || '').trim().toLowerCase() + '%';
    const { results } = await db.prepare('SELECT o.*, a.used_by FROM orders o LEFT JOIN access_codes a ON a.hash = o.hash WHERE o.email LIKE ?1 OR lower(o.code) LIKE ?1 OR lower(o.ref) LIKE ?1 ORDER BY o.created_at DESC LIMIT 200').bind(q).all();
    const counts = await db.prepare('SELECT source, COUNT(*) AS n FROM orders GROUP BY source').all();
    return json({ orders: results.map(view), counts: counts.results, mail: mailReady(env), nestuge: !!env.NESTUGE_WEBHOOK_SECRET });
  }
  if (request.method === 'POST' && b === 'issue') {
    const source = ['selar', 'nestuge', 'gift', 'manual'].includes(body.source) ? body.source : 'selar';
    const r = await issue(env, url, { source, ref: String(body.ref || '').trim() || null, email: body.email, name: body.name, amount: body.amount, year: Number(body.year) || undefined, send: body.send !== false });
    if (r.error) return json({ error: r.error }, 400);
    return json({ order: view(r.order), emailed: r.emailed, mail_error: r.mailError || r.order.mail_error || null });
  }
  if (request.method === 'POST' && b === 'resend') {
    const row = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(String(body.id || '')).first();
    if (!row) return json({ error: 'not-found' }, 404);
    if (body.email) { const e = cleanEmail(body.email); if (!goodAddress(e)) return json({ error: 'bad-email' }, 400); await db.prepare('UPDATE orders SET email = ? WHERE id = ?').bind(e, row.id).run(); row.email = e; }
    const m = await mailCodes(env, db, url, [row]);
    return json(m, m.emailed ? 200 : 502);
  }
  if (request.method === 'POST' && b === 'test-mail') {
    const to = cleanEmail(body.to || env.GMAIL_USER || HELP);
    try { await sendMail(env, { to, subject: 'Intentional ME: test email', text: 'Code emails from Intentional ME are working.', html: '<p>Code emails from <b>Intentional ME</b> are working.</p>' }); return json({ ok: true, to }); }
    catch (e) { return json({ error: String(e?.message || e).slice(0, 200) }, 502); }
  }
  return json({ error: 'not-found' }, 404);
}

/* ---------- routes ---------- */
async function route(ctx) {
  const { request, env, params } = ctx;
  const url = new URL(request.url), [a, b] = [].concat(params.path || []), is = (m, x) => request.method === m && a === x;
  if (a === 'push') return push(request, env, url, b);
  if (a === 'access') return access(request, env, url, b, ctx);
  if (a === 'pay' && b === 'nestuge') return nestuge(request, env, url);
  if (a === 'admin') return admin(request, env, url, b);
  const ready = !!(env.DB && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  if (!ready) return is('GET', 'me') ? json({ ready: false, user: null }) : json({ error: 'not-set-up' }, 503);
  if (request.method !== 'GET' && request.headers.get('origin') !== url.origin) return json({ error: 'bad-origin' }, 403);
  const db = env.DB;
  await prepareTables(db);

  if (is('GET', 'auth')) return b === 'google' ? startSignIn(url, env) : b === 'callback' ? finishSignIn(request, url, env) : json({ error: 'not-found' }, 404);

  const token = readCookie(request, SESSION), hash = token && hex(await sha(token));
  const user = token && await db.prepare('SELECT u.id, u.email, u.name, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = ? AND s.expires_at > ?').bind(hash, Date.now()).first();
  if (is('GET', 'me')) {
    if (!user) return json({ ready, user: null });
    let again; // keep people who use the app signed in
    if (user.expires_at < Date.now() + (SESSION_DAYS - 7) * DAY) {
      await db.prepare('UPDATE sessions SET expires_at = ? WHERE hash = ?').bind(Date.now() + SESSION_DAYS * DAY, hash).run();
      again = cookie(SESSION, token, SESSION_DAYS * 86400);
    }
    const paid = (await db.prepare('SELECT DISTINCT year FROM access_codes WHERE used_by = ?').bind('u:' + user.id).all().catch(() => ({ results: [] }))).results.map(r => r.year);
    return json({ ready, user: { id: user.id, email: user.email, name: user.name, paid } }, 200, again);
  }
  if (!user) return json({ error: 'signed-out' }, 401);
  const uid = user.id;

  if (is('GET', 'planner')) {
    const p = await db.prepare('SELECT rev, data FROM planners WHERE user_id = ?').bind(uid).first();
    if (!p) return json({ rev: 0, data: null });
    return String(p.rev) === url.searchParams.get('rev') ? json({ rev: p.rev, same: true }) : json({ rev: p.rev, data: JSON.parse(p.data) });
  }
  if (is('PUT', 'planner')) return savePlanner(request, db, uid);
  if (a === 'images' && /^[0-9a-f]{64}$/.test(b || '')) {
    if (request.method === 'PUT') return saveImage(request, db, uid, b);
    const i = request.method === 'GET' && await db.prepare('SELECT data FROM images WHERE user_id = ? AND id = ?').bind(uid, b).first();
    return i ? json({ data: i.data }) : json({ error: 'not-found' }, 404);
  }
  if (is('GET', 'copies')) {
    if (!b) return json({ days: (await db.prepare('SELECT day FROM copies WHERE user_id = ? ORDER BY day DESC').bind(uid).all()).results.map(r => r.day) });
    const c = await db.prepare('SELECT data FROM copies WHERE user_id = ? AND day = ?').bind(uid, b).first();
    return c ? json({ data: JSON.parse(c.data) }) : json({ error: 'not-found' }, 404);
  }
  if (is('POST', 'signout')) {
    await db.prepare('DELETE FROM sessions WHERE hash = ?').bind(hash).run();
    return json({ ok: true }, 200, cookie(SESSION, '', 0));
  }
  if (is('DELETE', 'account')) {
    await db.batch([...['sessions', 'planners', 'copies', 'images'].map(t => db.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(uid)), db.prepare('DELETE FROM users WHERE id = ?').bind(uid)]);
    return json({ ok: true }, 200, cookie(SESSION, '', 0));
  }
  return json({ error: 'not-found' }, 404);
}
export async function onRequest(ctx) {
  try { return await route(ctx); }
  catch (e) { console.error(e?.stack || e); return json({ error: 'server' }, 500); }
}
