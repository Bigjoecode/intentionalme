// Intentional ME daily reminders: a Cloudflare Worker that runs every five minutes,
// finds reminders whose time has come in each person's own time zone, and sends them.
// Needs the same D1 database as the site (bound as DB), plus the VAPID keys as secrets.
import { sendPush, message, due } from '../../lib/webpush.js';

const BATCH = 40;

async function run(env) {
  const keys = { publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY }, subject = env.VAPID_SUBJECT || env.SITE_URL;
  if (!env.DB || !keys.publicKey || !keys.privateKey || !subject) { console.error('reminders: DB, VAPID keys or SITE_URL missing'); return; }
  let rows;
  try { rows = (await env.DB.prepare('SELECT endpoint, p256dh, auth, tz, times, sent FROM push_subs').all()).results; }
  catch (e) { if (/no such table/.test(e.message)) return; throw e; } // nobody has turned reminders on yet
  const now = new Date(), jobs = [];
  for (const row of rows) {
    let list;
    try { list = due(row, now); } catch { continue; } // a time zone this runtime doesn't know
    for (const d of list) jobs.push({ row, ...d });
  }
  let sent = 0, gone = 0;
  for (let i = 0; i < jobs.length; i += BATCH) {
    const part = jobs.slice(i, i + BATCH);
    const res = await Promise.allSettled(part.map(j => sendPush(j.row, message(j.kind, Math.floor(Date.parse(j.date) / 864e5)), keys, subject)));
    const writes = [];
    res.forEach((r, n) => {
      const j = part[n], status = r.status === 'fulfilled' ? r.value : 0;
      if (status === 404 || status === 410) { gone++; writes.push(env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(j.row.endpoint)); return; }
      if (status >= 200 && status < 300) sent++;
      else console.error('reminders: push failed', status || r.reason?.message);
      // Mark it done for today either way, so a failing push service isn't hammered every five minutes.
      const s = JSON.parse(j.row.sent || '{}');
      s[j.kind] = j.date;
      j.row.sent = JSON.stringify(s);
      writes.push(env.DB.prepare('UPDATE push_subs SET sent = ? WHERE endpoint = ?').bind(j.row.sent, j.row.endpoint));
    });
    if (writes.length) await env.DB.batch(writes);
  }
  if (jobs.length) console.log(`reminders: ${sent} sent, ${gone} removed, ${jobs.length - sent - gone} failed`);
}

export default {
  scheduled(event, env, ctx) { ctx.waitUntil(run(env)); },
  // Visiting the worker's address just says it is alive.
  fetch() { return new Response('Intentional ME reminders are running.', { headers: { 'content-type': 'text/plain' } }); },
};
