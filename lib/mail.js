// Sends email through Resend (RESEND_API_KEY, from MAIL_FROM) or, failing that, Gmail's SMTP server
// (GMAIL_USER and GMAIL_APP_PASSWORD, a Google "app password"). Replies go to REPLY_TO.
// Resend only delivers to other people once MAIL_FROM's domain is verified at resend.com/domains.
// SMTP_HOST, SMTP_PORT and SMTP_TLS=off exist only for local testing against a fake server.
import { connect } from 'cloudflare:sockets';

const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = text => { const bytes = enc.encode(text); let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
const wrap = s => s.replace(/.{1,76}/g, '$&\r\n');
const word = text => /^[\x20-\x7e]*$/.test(text) ? text : `=?UTF-8?B?${b64(text)}?=`;
const goodAddress = a => typeof a === 'string' && a.length <= 200 && /^[^\s@<>()",;:\\[\]]+@[^\s@<>()",;:\\[\]]+\.[^\s@<>()",;:\\[\]]+$/.test(a);

const gmailReady = env => !!(env.GMAIL_USER && env.GMAIL_APP_PASSWORD);
export const mailReady = env => !!env.RESEND_API_KEY || gmailReady(env);
const HELP = 'hello.intentionalme@gmail.com';

async function viaResend(env, { to, subject, text, html, fromName }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM || `${fromName} <onboarding@resend.dev>`, to: [to], reply_to: env.REPLY_TO || HELP, subject, text, html }),
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(`resend-${r.status}: ${String(j.message || '').slice(0, 180)}`); }
}
export { goodAddress };

export async function sendMail(env, { to, subject, text, html, fromName = 'Intentional ME' }) {
  if (!mailReady(env)) throw new Error('mail-not-set-up');
  if (!goodAddress(to)) throw new Error('bad-address');
  if (env.RESEND_API_KEY) {
    try { return await viaResend(env, { to, subject, text, html, fromName }); }
    catch (e) { if (!gmailReady(env)) throw e; console.error('resend failed, trying gmail', e.message); }
  }
  return viaGmail(env, { to, subject, text, html, fromName });
}

async function viaGmail(env, { to, subject, text, html, fromName }) {
  const user = env.GMAIL_USER, pass = String(env.GMAIL_APP_PASSWORD).replace(/\s+/g, '');
  const host = env.SMTP_HOST || 'smtp.gmail.com', port = Number(env.SMTP_PORT || 465), tls = env.SMTP_TLS !== 'off';
  const edge = '=_im_' + crypto.randomUUID().replace(/-/g, '');
  const message = [
    `From: ${word(fromName)} <${user}>`, `To: <${to}>`, `Reply-To: <${env.REPLY_TO || user}>`, `Subject: ${word(subject)}`,
    `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`, `Message-ID: <${crypto.randomUUID()}@intentionalme.pages.dev>`,
    'MIME-Version: 1.0', `Content-Type: multipart/alternative; boundary="${edge}"`, '',
    `--${edge}`, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', wrap(b64(text)),
    `--${edge}`, 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', wrap(b64(html)),
    `--${edge}--`, '',
  ].join('\r\n');

  const sock = connect({ hostname: host, port }, { secureTransport: tls ? 'on' : 'off' });
  const w = sock.writable.getWriter(), r = sock.readable.getReader();
  let buf = '';
  // One reply can span several lines ("250-..."); it ends at the line with a space after the number.
  const reply = async () => {
    for (;;) {
      const lines = buf.split('\r\n');
      for (let i = 0; i < lines.length - 1; i++) if (/^\d{3} /.test(lines[i])) { buf = lines.slice(i + 1).join('\r\n'); return { code: +lines[i].slice(0, 3), text: lines.slice(0, i + 1).join(' | ') }; }
      const { value, done } = await r.read();
      if (done) throw new Error('smtp-closed');
      buf += dec.decode(value, { stream: true });
    }
  };
  const say = async (line, ok) => {
    if (line !== null) await w.write(enc.encode(line + '\r\n'));
    const res = await reply();
    if (!ok.includes(res.code)) throw new Error(`smtp-${res.code}: ${res.text.slice(0, 180)}`);
    return res;
  };
  const talk = async () => {
    await say(null, [220]);
    await say('EHLO intentionalme.pages.dev', [250]);
    await say('AUTH PLAIN ' + b64(`\0${user}\0${pass}`), [235]);
    await say(`MAIL FROM:<${user}>`, [250]);
    await say(`RCPT TO:<${to}>`, [250, 251]);
    await say('DATA', [354]);
    await say(message + '\r\n.', [250]); // base64 bodies never start a line with a dot
    await say('QUIT', [221]).catch(() => {});
  };
  let timer;
  try {
    await Promise.race([talk(), new Promise((_, no) => { timer = setTimeout(() => no(new Error('smtp-timeout')), 20000); })]);
  } finally {
    clearTimeout(timer);
    try { await sock.close(); } catch { /* already closed */ }
  }
}
