// Web Push for Cloudflare (no dependencies): VAPID (RFC 8292) and aes128gcm payload encryption (RFC 8291).
// Shared by the API (functions/api) and the reminder worker (workers/reminders).
// Keys: VAPID_PUBLIC_KEY is the raw P-256 public key and VAPID_PRIVATE_KEY the private scalar, both base64url.

const enc = new TextEncoder();
export const b64u = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const join = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};
const hkdf = async (salt, ikm, info, bytes) => new Uint8Array(await crypto.subtle.deriveBits(
  { name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), bytes * 8));

// A signed VAPID token for one push service (the origin of the endpoint).
async function vapid(endpoint, keys, subject) {
  const pub = unb64u(keys.publicKey);
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: keys.privateKey, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true },
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const part = o => b64u(enc.encode(JSON.stringify(o)));
  const body = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })}`;
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(body));
  return `vapid t=${body}.${b64u(sig)}, k=${keys.publicKey}`;
}

// Encrypts a payload for one subscription (a single aes128gcm record).
export async function encrypt(payload, p256dh, auth) {
  const ua = unb64u(p256dh), secret = unb64u(auth), salt = crypto.getRandomValues(new Uint8Array(16));
  const mine = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const myPub = new Uint8Array(await crypto.subtle.exportKey('raw', mine.publicKey));
  const theirs = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirs }, mine.privateKey, 256));
  const ikm = await hkdf(secret, shared, join(enc.encode('WebPush: info\0'), ua, myPub), 32);
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, join(enc.encode(payload), new Uint8Array([2]))));
  const head = new Uint8Array(21);
  head.set(salt);
  new DataView(head.buffer).setUint32(16, 4096);
  head[20] = 65;
  return join(head, myPub, sealed);
}

// Sends one notification. Returns the push service status: 201 means sent, 404 or 410 means the subscription is gone.
export async function sendPush(sub, data, keys, subject, ttl = 4 * 3600) {
  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      authorization: await vapid(sub.endpoint, keys, subject), ttl: String(ttl), urgency: 'normal',
      'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream',
    },
    body: await encrypt(JSON.stringify(data), sub.p256dh, sub.auth),
  });
  return res.status;
}

/* ---------- the daily reminders ---------- */
export const KINDS = [
  { title: 'Plan my day', url: './#today', lines: [
    'Good morning. What will you do intentionally today?',
    'Choose your top three before the day chooses for you.',
    'A new day, a renewed commitment. Set your intention.',
    'Don’t confuse being busy with being productive. Make your actions count.',
    'Give today a purpose. Two minutes is all it takes.',
    'Speak life over your day, then pick your three priorities.',
    'Small steps, taken daily, change a year. What’s today’s step?',
  ] },
  { title: 'Close my day', url: './#journal', lines: [
    'How did today go? Tick your habits and write one line in your journal.',
    'Before you rest: what are you grateful for today?',
    'Close the day well. Review, reflect and plan tomorrow.',
    'What went well today, and what will you do differently tomorrow?',
    'Two minutes of reflection turns a busy day into progress.',
    'Celebrate one small win from today before you sleep.',
    'Set tomorrow’s top three tonight, and wake up with a plan.',
  ] },
];
export const message = (kind, dayNumber) => {
  const k = KINDS[kind] || KINDS[0];
  return { title: k.title, body: k.lines[dayNumber % k.lines.length], url: k.url, tag: `intentional-me-${kind}` };
};

// The time and date where the person lives.
export function localNow(tz, at = new Date()) {
  const f = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(at).map(p => [p.type, p.value]));
  return { date: `${f.year}-${f.month}-${f.day}`, minutes: +f.hour * 60 + +f.minute };
}
export const validZone = tz => { try { return typeof tz === 'string' && tz.length < 64 && !!new Intl.DateTimeFormat('en', { timeZone: tz }); } catch { return false; } };

// Which reminders are due now: their time has passed today (within the hour) and they haven't gone out yet.
export function due(row, at = new Date()) {
  const { date, minutes } = localNow(row.tz, at), times = JSON.parse(row.times || '[]'), sent = JSON.parse(row.sent || '{}');
  return times.map((t, kind) => ({ t, kind })).filter(({ t, kind }) => {
    if (!/^\d\d:\d\d$/.test(t || '')) return false;
    const m = +t.slice(0, 2) * 60 + +t.slice(3), late = minutes - m;
    return late >= 0 && late < 60 && sent[kind] !== date;
  }).map(r => ({ ...r, date }));
}
