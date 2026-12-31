'use strict';
// The seller's page: send codes for Selar sales and see every sale. The key stays in this tab only.
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = t => t ? new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
const SOURCES = { link: 'Payment link', selar: 'Selar', nestuge: 'Nestuge', gift: 'Gift', manual: 'Other' };
const ERRORS = {
  'wrong-key': 'That key isn’t right.', 'not-set-up': 'The seller page isn’t set up on the server yet (ADMIN_KEY is missing).',
  'bad-email': 'That email address doesn’t look right.', 'mail-not-set-up': 'Code emails aren’t set up yet, so nothing was sent. Copy the code and send it yourself.',
};
let key = sessionStorage.getItem('im-admin') || '';

async function api(method, path, body) {
  const r = await fetch('api/admin/' + path, { method, cache: 'no-store', headers: { authorization: 'Bearer ' + key, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) { signOut(); throw new Error('wrong-key'); }
  return { ok: r.ok, ...j };
}
const say = (el, text, ok) => { el.textContent = text; el.className = 'msg ' + (ok ? 'ok' : 'bad'); };
const mailText = e => ERRORS[e] || (/^smtp-535/.test(e || '') ? 'Gmail didn’t accept the app password, so nothing was sent. Make a new app password and set it again.' : '')
  || (/^resend-403/.test(e || '') ? 'Resend won’t email buyers until your sending domain is verified (resend.com/domains). Copy the code and email it yourself for now.' : '') || (e ? `The email didn’t send (${e}). Copy the code and send it yourself, or try Resend.` : '');

function signOut() { key = ''; sessionStorage.removeItem('im-admin'); $('#app').hidden = true; $('#login').hidden = false; }

async function load() {
  const r = await api('GET', 'orders?q=' + encodeURIComponent($('#q').value));
  if (!r.ok) throw new Error(r.error || 'server');
  $('#status').innerHTML = [
    r.mail ? '<span class="pill ok">Code emails: on</span>' : '<span class="pill bad">Code emails: not set up</span>',
    r.nestuge ? '<span class="pill ok">Nestuge sales: automatic</span>' : '',
    '<span class="pill">Selar sales: send codes here</span>',
  ].join('');
  $('#counts').textContent = r.counts.map(c => `${SOURCES[c.source] || c.source}: ${c.n}`).join(' · ');
  $('#rows').innerHTML = r.orders.map(o => `<tr>
    <td><b>${esc(o.name || o.email || 'Paid through the link')}</b><br><span class="sm">${esc(o.name ? o.email : '')}</span></td>
    <td><span class="code">${esc(o.code)}</span><br><span class="sm">${o.year} · ${o.used ? 'in use' : 'not used yet'}</span></td>
    <td>${esc(SOURCES[o.source] || o.source)}<br><span class="sm">${esc(o.ref || '')} ${when(o.created_at)}</span></td>
    <td>${o.source === 'link' ? '<span class="pill">Shown on screen</span>' : o.emailed_at ? `<span class="pill ok">Sent ${when(o.emailed_at)}</span>` : `<span class="pill bad" title="${esc(o.mail_error || '')}">Not sent</span>`}</td>
    <td>${o.email ? `<button type="button" data-resend="${esc(o.id)}">Resend</button> ` : ''}<button type="button" data-copy="${esc(o.code)}">Copy</button></td></tr>`).join('') || '<tr><td colspan="5" class="sm">No sales yet.</td></tr>';
}

$('#loginf').addEventListener('submit', async e => {
  e.preventDefault();
  key = e.target.key.value.trim();
  try { await load(); sessionStorage.setItem('im-admin', key); $('#login').hidden = true; $('#app').hidden = false; }
  catch (err) { say($('#loginmsg'), ERRORS[err.message] || 'Couldn’t reach the server. Try again.'); }
});
$('#issuef').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, b = f.querySelector('button'), m = $('#issuemsg');
  b.disabled = true; m.textContent = 'Working…'; m.className = 'msg';
  try {
    const r = await api('POST', 'issue', { email: f.email.value, name: f.name.value, ref: f.ref.value, source: f.source.value, year: f.year.value ? +f.year.value : undefined });
    if (!r.ok) return say(m, ERRORS[r.error] || 'That didn’t work: ' + (r.error || 'server error'));
    m.innerHTML = `<span class="code">${esc(r.order.code)}</span> ${r.emailed ? `sent to ${esc(r.order.email)}.` : esc(mailText(r.mail_error))}`;
    m.className = 'msg ' + (r.emailed ? 'ok' : 'bad');
    if (r.emailed) f.reset();
    load();
  } catch (err) { say(m, ERRORS[err.message] || 'Couldn’t reach the server. Try again.'); }
  finally { b.disabled = false; }
});
$('#rows').addEventListener('click', async e => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.copy) { await navigator.clipboard?.writeText(t.dataset.copy).catch(() => {}); t.textContent = 'Copied'; return; }
  if (t.dataset.resend) {
    t.disabled = true; t.textContent = 'Sending…';
    const r = await api('POST', 'resend', { id: t.dataset.resend }).catch(() => ({}));
    t.textContent = r.emailed ? 'Sent' : 'Failed';
    if (!r.emailed) alert(mailText(r.error) || 'The email didn’t send.');
    load();
  }
});
$('#testf').addEventListener('submit', async e => {
  e.preventDefault();
  const m = $('#testmsg');
  m.textContent = 'Sending…'; m.className = 'msg';
  const r = await api('POST', 'test-mail', { to: e.target.to.value }).catch(() => ({}));
  say(m, r.ok ? `Sent to ${r.to}. Check that inbox (and Spam).` : mailText(r.error) || 'Couldn’t reach the server.', r.ok);
});
let searchTimer;
$('#q').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => load().catch(() => {}), 300); });
$('#refresh').addEventListener('click', () => load().catch(() => {}));
$('#logout').addEventListener('click', signOut);
if (key) load().then(() => { $('#login').hidden = true; $('#app').hidden = false; }).catch(() => {});
