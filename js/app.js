'use strict';
/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date());
const monday = s => plus(s, -((day(s).getDay() + 6) % 7));
const fdate = (s, o) => day(s).toLocaleDateString('en-GB', o || { day: 'numeric', month: 'short' });
const LONG = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
const pct = (a, b) => b > 0 ? Math.max(0, Math.min(100, Math.round(a / b * 100))) : 0;
const num = n => Number(n).toLocaleString('en', { maximumFractionDigits: 2 });
const sum = a => a.reduce((t, x) => t + x.amount, 0);
const symbol = c => {
  try { return new Intl.NumberFormat('en', { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find(p => p.type === 'currency').value; }
  catch { return c; }
};
const cash = n => { const s = symbol(S.currency); return (n < 0 ? '−' : '') + s + (s.length > 2 ? ' ' : '') + num(Math.abs(n)); };
const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`; };

const ICON = {
  home: 'M3 11 12 3l9 8M5 9.5V21h5v-6h4v6h5V9.5',
  today: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  tasks: 'M20 12v8H4V4h12M8 11l4 4 9-10',
  week: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  goals: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 11.5v1',
  habits: 'M12 20S4 15 4 9a4 4 0 0 1 8-1.5A4 4 0 0 1 20 9c0 6-8 11-8 11z',
  money: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M15 9c-1-2-6-2-6 .5s6 1.5 6 4.500-5 2.500-6 .5M12 6v12',
  vision: 'M4 4h16v16H4zM4 17l5-5 4 4 3-3 4 4M15 8.5v.1',
  roadmap: 'M5 21V4h14l-3 4.500 3 4.500H5',
  reviews: 'M4 20l1-5L16 4l4 4L9 19z',
  ideas: 'M9 18h6M10 21h4M8.500 15a6.500 6.500 0 1 1 7 0v3h-7z',
  book: 'M4 5h16v11H11l-4 4v-4H4zM8 9h8M8 12h5',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  more: 'M4 7h16M4 12h16M4 17h16',
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
const PAGES = { home: 'Home', today: 'Today', tasks: 'To-do list', week: 'This week', goals: 'Goals', habits: 'Habits', money: 'Money', vision: 'Vision board', roadmap: 'Year roadmap', reviews: 'Reviews', ideas: 'Idea parking lot', book: 'Book a session', settings: 'My settings' };

/* ---------- state ---------- */
// Sample data has its own key, so exploring can never overwrite a real planner.
const KEY = { own: 'intentionalme.planner', sample: 'intentionalme.sample', mode: 'intentionalme.mode', damaged: 'intentionalme.planner.damaged', link: 'intentionalme.link', draft: 'intentionalme.setup' };

function guessCurrency() {
  const z = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const known = { 'Africa/Lagos': 'NGN', 'Europe/London': 'GBP', 'Africa/Accra': 'GHS', 'Africa/Nairobi': 'KES', 'Africa/Johannesburg': 'ZAR' };
  return known[z] || (z.startsWith('Europe/') ? 'EUR' : 'USD');
}
function blank() {
  const d = new Date();
  return {
    v: 1, name: '', photo: '', word: '', vision: '', year: d.getFullYear() + (d.getMonth() >= 9 ? 1 : 0),
    currency: guessCurrency(), theme: 'brand', verse: true, areas: [], habits: [], habitLog: {},
    rhythm: RHYTHM.map(([time, text]) => ({ id: uid(), time, text })),
    tasks: [], top3: {}, days: {}, focus: {}, goals: [], money: [], moneyGoal: null, board: [], roadmap: {}, reviews: [], ideas: [],
    lastBackup: '', remind: ['06:30', '21:00'],
  };
}
function sample() {
  const t = today(), s = blank();
  const task = (title, area, off, priority, x) => ({ id: uid(), title, area, due: plus(t, off), priority, status: 'todo', repeat: 'none', notes: '', doneAt: '', ...x });
  const goal = (title, area, why, x) => ({ id: uid(), title, area, why, by: `${s.year}-12-31`, target: 0, unit: '', now: 0, steps: [], ...x });
  Object.assign(s, {
    name: 'Ada', word: 'Intentional', vision: 'A calm, focused year: healthy, present at home and proud of my work.', currency: 'NGN',
    areas: ['Faith', 'Family', 'Health', 'Business', 'Money', 'Learning'],
    habits: ['Prayer and Bible time', 'Exercise', 'Read for 20 minutes', 'Phone-free first hour', 'Plan tomorrow'].map(name => ({ id: uid(), name })),
    tasks: [
      task('Finish the design course lesson', 'Learning', -1, 'medium'),
      task('Send quote to the bakery client', 'Business', 0, 'high'),
      task('Book an eye test', 'Health', 0, 'low'),
      task('Evening walk', 'Health', 0, 'low', { repeat: 'daily' }),
      task('Call Dad', 'Family', 0, 'medium', { status: 'done', doneAt: t }),
      task('Prepare small group notes', 'Faith', 1, 'medium'),
      task('Renew the car papers', 'Money', 2, 'high'),
      task('Plan next month’s content', 'Business', 3, 'medium'),
      task('Budget chat at home', 'Money', 4, 'medium'),
    ],
    goals: [
      goal('Build a ₦1,500,000 safety net', 'Money', 'So a surprise never becomes a crisis.', { target: 1500000, now: 525000, unit: 'naira' }),
      goal('Read 20 books', 'Learning', 'To keep my mind growing.', { target: 20, now: 6, unit: 'books' }),
      goal('Serve 40 happy clients', 'Business', 'To do work I love full time.', { target: 40, now: 15, unit: 'clients' }),
      goal('Finish a half marathon', 'Health', 'To prove to myself that I can.', { steps: [['Run 5 km', true], ['Run 10 km', true], ['Run 15 km', false], ['Race day', false]].map(([text, done]) => ({ text, done })) }),
    ],
    moneyGoal: { target: 1500000, from: plus(t, -90) },
    board: [['Work I am proud of', 'bold', ''], ['A home full of laughter', 'soft', ''], ['Two weeks in Zanzibar', 'accent', 'September'], ['Strong, rested and at peace', 'accent', '']].map(([text, bg, caption]) => ({ id: uid(), text, bg, caption, img: '' })),
    ideas: [{ id: uid(), title: 'Start a podcast', what: '', away: 'Serving 40 clients', status: 'parked', date: plus(t, -5) }],
    reviews: [{ id: uid(), kind: 'week', period: plus(monday(t), -7), score: 8, a: ['Won a new client and moved four times.', '', '', ''] }],
  });
  s.top3[t] = [{ text: 'Send the quote before noon', done: true }, { text: 'Draft chapter two of my guide', done: false }, { text: 'Gym at 6 pm', done: false }];
  s.focus[monday(t)] = ['Win two new clients', 'Move three times', 'One screen-free evening'];
  s.roadmap[s.year] = [['Safety net at ₦600,000', 'Launch the new offer', 'Read 5 books'], ['Reach 25 clients', 'Run 10 km'], ['Family holiday'], [`Plan ${s.year + 1}`]]
    .map((q, i) => ({ name: SEASONS[i], items: q.map((text, j) => ({ id: uid(), text, done: !i && !j })) }));
  for (let i = 0; i < 24; i++) s.habitLog[plus(t, -i)] = s.habits.filter((h, j) => i === 0 ? j === 0 || j === 3 : (i * 7 + j * 3) % 5 < 3).map(h => h.id);
  const add = (type, amount, cat, note, date) => s.money.push({ id: uid(), type, amount, cat, note, date });
  const on = n => t.slice(0, 8) + pad(Math.min(n, +t.slice(8)));
  add('in', 420000, 'Business income', 'Client projects', on(2));
  add('in', 330000, 'Salary', 'Monthly salary', on(3));
  add('out', 75000, GIVING, 'Tithe and offering', on(4));
  add('out', 88000, 'Food', 'Groceries', on(5));
  add('out', 120000, 'Children and school', 'Term fees', on(6));
  add('out', 35000, 'Transport', 'Fuel', on(7));
  add('out', 140000, SAVING, 'Safety net', on(8));
  add('out', 52000, 'Business costs', 'Software', on(9));
  for (let i = 1; i < 3; i++) {
    const d = iso(new Date(+t.slice(0, 4), +t.slice(5, 7) - 1 - i, 5));
    add('in', 730000 - i * 60000, 'Business income', 'Client projects', d);
    add('out', 410000 - i * 110000, 'Housing', 'Household', d);
  }
  return s;
}

// Accepts stored data or a backup file and forces it into the shape the app expects.
function clean(raw) {
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  if (!obj(raw) || raw.v !== 1) throw new Error('not a planner');
  const s = blank();
  const isDate = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x);
  const isTime = x => typeof x === 'string' && /^\d\d:\d\d$/.test(x);
  const n = x => Number.isFinite(+x) ? +x : 0;
  const pic = x => typeof x === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x) ? x : '';
  const one = (x, list, other) => list.includes(x) ? x : other;
  for (const k in s) if (k !== 'moneyGoal' && typeof raw[k] === typeof s[k] && raw[k] !== null && Array.isArray(raw[k]) === Array.isArray(s[k])) s[k] = raw[k];
  const rows = (k, f) => { s[k] = s[k].filter(obj).map(x => ({ ...x, id: String(x.id || uid()), ...f(x) })); };
  const dict = (k, ok) => { s[k] = Object.fromEntries(Object.entries(s[k]).filter(([, v]) => ok(v))); };
  s.photo = pic(s.photo);
  s.theme = Object.hasOwn(THEMES, s.theme) ? s.theme : 'brand';
  s.year = Math.round(n(s.year)) || blank().year;
  if (!/^[A-Z]{3}$/.test(s.currency)) s.currency = 'USD';
  s.areas = s.areas.map(String);
  s.remind = ['06:30', '21:00'].map((d, i) => isTime(s.remind[i]) ? s.remind[i] : d);
  if (!isDate(s.lastBackup)) s.lastBackup = '';
  rows('habits', () => ({}));
  rows('rhythm', x => ({ time: isTime(x.time) ? x.time : '09:00' }));
  rows('tasks', x => ({ due: isDate(x.due) ? x.due : '', doneAt: isDate(x.doneAt) ? x.doneAt : '', priority: one(x.priority, ['high', 'medium', 'low'], 'medium'), status: one(x.status, ['todo', 'doing', 'waiting', 'done', 'dropped'], 'todo'), repeat: one(x.repeat, ['none', 'daily', 'weekdays', 'weekly', 'monthly'], 'none') }));
  rows('goals', x => ({ target: n(x.target), now: n(x.now), by: isDate(x.by) ? x.by : '', steps: (Array.isArray(x.steps) ? x.steps : []).filter(obj) }));
  rows('money', x => ({ type: one(x.type, ['in', 'out'], 'out'), amount: n(x.amount), cat: String(x.cat || 'Other'), date: isDate(x.date) ? x.date : today() }));
  rows('board', x => ({ img: pic(x.img) }));
  rows('reviews', x => ({ kind: one(x.kind, ['week', 'month'], 'week'), score: n(x.score), period: isDate(x.period) ? x.period : today(), a: Array.isArray(x.a) ? x.a : [] }));
  rows('ideas', x => ({ date: isDate(x.date) ? x.date : today() }));
  dict('habitLog', Array.isArray);
  dict('days', obj);
  dict('focus', Array.isArray);
  dict('top3', v => Array.isArray(v) && v.length === 3 && v.every(obj));
  dict('roadmap', v => Array.isArray(v) && v.length === 4 && v.every(q => obj(q) && Array.isArray(q.items) && q.items.every(obj)));
  if (obj(raw.moneyGoal) && n(raw.moneyGoal.target) > 0 && isDate(raw.moneyGoal.from)) s.moneyGoal = { target: n(raw.moneyGoal.target), from: raw.moneyGoal.from };
  return s;
}
function read(k) { try { const r = localStorage.getItem(k); return r ? clean(JSON.parse(r)) : null; } catch { return null; } }

let mode = 'own', S;
let stale = false; // another tab saved while a form was open here
function store() {
  try { localStorage.setItem(KEY[mode], JSON.stringify(S)); return true; }
  catch { toast('This device is out of space, so that was not saved. Try removing a picture.'); return false; }
}
function save() {
  if (!store()) return false;
  if (mode === 'own') Sync.changed();
  return true;
}
// Change the state, store it and redraw. If storing fails, the change is rolled back.
function commit(fn, undoText) {
  if (stale) { S = read(KEY[mode]) || S; stale = false; }
  const before = JSON.stringify(S);
  hideToast();
  fn();
  if (!save()) { S = JSON.parse(before); render(); return false; }
  render();
  if (undoText) toast(undoText, () => { S = JSON.parse(before); save(); render(); });
  return true;
}
let toastTimer;
function toast(msg, undo, label = 'Undo') {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button type="button">${label}</button>` : ''}`;
  t.classList.add('on');
  if (undo) t.lastChild.onclick = () => { hideToast(); undo(); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 6000);
}
function hideToast() { $('#toast').classList.remove('on'); }

/* ---------- queries ---------- */
const byId = (k, id) => S[k].find(x => x.id === id);
const isOpen = t => t.status !== 'done' && t.status !== 'dropped';
const RANK = { high: 0, medium: 1, low: 2 };
const order = (a, b) => !isOpen(a) - !isOpen(b) || (a.due || '9').localeCompare(b.due || '9') || RANK[a.priority] - RANK[b.priority];
const todays = () => S.tasks.filter(t => isOpen(t) ? t.due && t.due <= today() : t.status === 'done' && t.doneAt === today()).sort(order);
const top3 = d => S.top3[d] || [0, 1, 2].map(() => ({ text: '', done: false }));
const kept = d => (S.habitLog[d] || []).filter(id => S.habits.some(h => h.id === id)).length;
const goalPct = g => g.target ? pct(g.now, g.target) : pct(g.steps.filter(s => s.done).length, g.steps.length);
const inMonth = m => S.money.filter(x => x.date.startsWith(m));
const total = (l, type) => sum(l.filter(x => x.type === type));
const road = () => S.roadmap[S.year] || SEASONS.map(name => ({ name, items: [] }));
function streak(id) {
  const has = x => (S.habitLog[x] || []).includes(id);
  let d = today(), n = 0;
  if (!has(d)) d = plus(d, -1);
  while (has(d)) { n++; d = plus(d, -1); }
  return n;
}
function nextDue(t) {
  const start = t.due || today();
  const step = d => {
    if (t.repeat === 'weekly') return plus(d, 7);
    if (t.repeat === 'monthly') {
      const x = day(d), last = new Date(x.getFullYear(), x.getMonth() + 2, 0).getDate();
      return iso(new Date(x.getFullYear(), x.getMonth() + 1, Math.min(day(start).getDate(), last)));
    }
    do d = plus(d, 1); while (t.repeat === 'weekdays' && [0, 6].includes(day(d).getDay()));
    return d;
  };
  let d = start;
  do d = step(d); while (d <= today());
  return d;
}
// Finishing a repeating task creates its next occurrence; un-finishing removes it again.
function setDone(t, done) {
  t.status = done ? 'done' : 'todo';
  t.doneAt = done ? today() : '';
  if (done && t.repeat !== 'none') {
    const n = { ...t, id: uid(), status: 'todo', doneAt: '', due: nextDue(t), nextId: '' };
    S.tasks.push(n);
    t.nextId = n.id;
  }
  if (!done && t.nextId) { S.tasks = S.tasks.filter(x => x.id !== t.nextId || !isOpen(x)); t.nextId = ''; }
}

/* ---------- components ---------- */
const btn = (act, label, icon, cls = '', data = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${data}>${icon ? ic(icon) : ''}${label}</button>`;
const link = (act, label, data = '') => `<button type="button" class="link" data-act="${act}" ${data}>${label}</button>`;
const check = (act, on, label, data, cls = '') => `<button type="button" class="check ${cls}" data-act="${act}" ${data} aria-pressed="${!!on}" aria-label="${esc(label)}">${ic('check')}</button>`;
const bar = p => `<div class="bar" aria-hidden="true"><i style="width:${p}%"></i></div>`;
const ring = p => `<div class="ring"><svg viewBox="0 0 80 80" aria-hidden="true"><circle class="a" cx="40" cy="40" r="35"/>${p ? `<circle class="z" cx="40" cy="40" r="35" pathLength="100" stroke-dasharray="${p} 100"/>` : ''}</svg><span>${p}%</span></div>`;
const head = (t, lead, extra = '') => `<h1>${t}</h1><p class="lead">${lead}</p>${extra ? `<div class="row" style="margin-top:16px">${extra}</div>` : ''}`;
const stat = (l, v, s, cls = '') => `<div class="stat ${cls}"><p>${l}</p><div class="num">${v}</div><p>${s || ''}</p></div>`;
const face = big => `<button type="button" class="face ${big ? 'big' : ''}" data-act="photo" aria-label="${S.photo ? 'Change' : 'Add'} my photo" ${S.photo ? `style="background-image:url(${S.photo})"` : ''}>${S.photo ? '' : esc((S.name || 'Me')[0].toUpperCase())}${big ? '' : `<span>${ic('camera')}</span>`}</button>`;
const opts = (l, v) => l.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a)}" ${a === v ? 'selected' : ''}>${esc(b)}</option>`; }).join('');
function currencyOpts(v) {
  const names = new Intl.DisplayNames(['en'], { type: 'currency' });
  const all = Intl.supportedValuesOf ? Intl.supportedValuesOf('currency') : [];
  return opts([...new Set([...TOP_CURRENCIES, v, ...all])].map(c => [c, `${symbol(c)} · ${names.of(c)} (${c})`]), v);
}
const themes = cur => `<div class="themes">${Object.entries(THEMES).map(([k, [n, a, s, b, d]]) => `<button type="button" class="theme" data-act="theme" data-k="${k}" aria-pressed="${k === cur}"><div>${(d ? [a, d, b] : [a, s, b]).map(x => `<i style="background:${x}"></i>`).join('')}</div>${n}</button>`).join('')}</div>`;

function taskRow(t) {
  const late = isOpen(t) && t.due && t.due < today(), id = `data-id="${esc(t.id)}"`;
  return `<div class="item ${isOpen(t) ? '' : 'done'}">${check('task-done', t.status === 'done', 'Done: ' + t.title, id)}
    <button type="button" class="grow" data-act="task" ${id}><span class="t b">${esc(t.title)}</span><span class="meta">
      ${t.area ? `<span class="pill">${esc(t.area)}</span>` : ''}
      ${t.due && t.due !== today() ? `<span class="${late ? 'red b' : ''}">${late ? 'Overdue · ' : ''}${fdate(t.due)}</span>` : ''}
      ${{ doing: '<span>In progress</span>', waiting: '<span>Waiting</span>', dropped: '<span>Not doing</span>' }[t.status] || ''}
      ${t.repeat !== 'none' ? '<span>Repeats</span>' : ''}</span></button>
    <span class="prio ${t.priority}">${{ high: 'High', medium: 'Medium', low: 'Low' }[t.priority]}</span></div>`;
}
function topCard() {
  const t = top3(today()), ph = ['What matters most today?', 'Then this', 'And this'];
  return `<article class="card"><div><h2>Today’s top three</h2><p class="sm mute">${t.filter(x => x.done && x.text).length} of 3 done</p></div>
    ${t.map((x, i) => `<div class="top ${x.done ? 'done' : ''}"><span class="num">${i + 1}</span><textarea class="t" rows="1" maxlength="160" data-top="${today()}" data-i="${i}" aria-label="Priority ${i + 1}" placeholder="${ph[i]}">${esc(x.text)}</textarea>${check('top-done', x.done, `Priority ${i + 1} done`, `data-i="${i}"`)}</div>`).join('')}</article>`;
}
function todoCard() {
  const l = todays();
  return `<article class="card"><div><h2>Today’s to-do list</h2><p class="sm mute">${l.filter(t => !isOpen(t)).length} of ${l.length} done</p></div>
    <div class="list">${l.map(taskRow).join('') || '<p class="empty">Nothing due today. Add one small thing below.</p>'}</div>
    <form class="quick" data-form="quick"><input name="v" maxlength="200" required placeholder="Add a to-do for today" aria-label="Add a to-do for today"><button class="btn main" aria-label="Add">${ic('plus')}</button></form></article>`;
}
function habitCard(title) {
  const log = S.habitLog[today()] || [];
  return `<article class="card"><div class="between"><h2>${title}</h2><span class="sm mute">${kept(today())} of ${S.habits.length}</span></div><div class="list">
    ${S.habits.map(h => { const on = log.includes(h.id), n = streak(h.id); return `<div class="item ${on ? 'on' : ''}">${check('habit', on, h.name, `data-id="${esc(h.id)}"`)}<span class="grow">${esc(h.name)}${n ? `<span class="meta">${n} day streak</span>` : ''}</span></div>`; }).join('') || '<p class="empty">No habits yet. Add a few in My settings.</p>'}</div></article>`;
}
function rhythmCard() {
  const d = new Date(), now = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const r = [...S.rhythm].sort((a, b) => a.time.localeCompare(b.time)), cur = r.filter(x => x.time <= now).pop();
  return `<article class="card soft"><div class="between"><h2>Today’s rhythm</h2><a class="link" href="#settings">Edit</a></div><div>
    ${r.map(x => `<div class="rhythm ${x === cur ? 'now' : ''}"><span>${clock(x.time)}</span><span>${esc(x.text)}${x === cur ? ' <span class="pill on">Now</span>' : ''}</span></div>`).join('') || '<p class="empty">No blocks yet.</p>'}</div></article>`;
}
function goalCard(g) {
  const p = goalPct(g), id = `data-id="${esc(g.id)}"`, strong = n => `<b style="color:var(--ink)">${n}</b>`;
  const measure = g.target ? `${strong(num(g.now))} of ${num(g.target)} ${esc(g.unit)}` : g.steps.length ? `${strong(g.steps.filter(s => s.done).length)} of ${g.steps.length} steps` : 'Add a number or steps to track this';
  return `<article class="card goal"><div class="between"><span class="${g.area ? 'pill' : ''}">${esc(g.area)}</span>${link('goal', 'Edit', id)}</div>
    <h3>${esc(g.title)}</h3>${bar(p)}<div class="between sm"><span class="mute">${measure}</span><b>${p}%</b></div>
    ${g.why ? `<p class="sm mute">Why: ${esc(g.why)}</p>` : ''}
    ${g.steps.length ? `<div>${g.steps.map((s, i) => `<div class="step sm ${s.done ? 'done' : ''}">${check('step', s.done, s.text, `${id} data-i="${i}"`, 's')}<span class="t grow">${esc(s.text)}</span></div>`).join('')}</div>` : ''}
    <div class="between foot"><span class="sm mute">${g.by ? 'By ' + fdate(g.by, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}</span>${g.target ? link('progress', 'Update progress', id) : ''}</div></article>`;
}
function tile(b, edit) {
  return `<div class="tile ${b.img ? 'pic' : esc(b.bg)}">${b.img ? `<img src="${b.img}" alt="${esc(b.caption || 'Vision board picture')}">` : `<q>${esc(b.text)}</q>`}
    ${b.caption ? `<span class="cap sm b ${b.img ? '' : 'mute'}">${esc(b.caption)}</span>` : ''}
    ${edit ? `<button type="button" class="pen" data-act="tile" data-id="${esc(b.id)}" aria-label="Edit ${esc(b.caption || b.text || 'picture')}">${ic('reviews')}</button>` : ''}</div>`;
}
function dots(n) {
  return `<div class="dots">${Array.from({ length: n }, (_, i) => {
    const d = plus(today(), i - n + 1), p = pct(kept(d), S.habits.length);
    return `<span title="${fdate(d)}: ${p}%"><i style="background:color-mix(in srgb,var(--deep) ${p}%,#fff)"></i>${fdate(d, { weekday: 'short' }).slice(0, 2)}</span>`;
  }).join('')}</div>`;
}

/* ---------- pages ---------- */
let filter = { tab: 'open', q: '', area: '', prio: '' }, weekOf = null, monthOf = null;
const VIEW = {
  home() {
    const h = new Date().getHours(), t = today(), m = inMonth(t.slice(0, 7));
    const late = S.tasks.filter(x => isOpen(x) && x.due && x.due < t).length;
    const until = Math.round((new Date(S.year, 0, 1) - day(t)) / 864e5), left = Math.round((new Date(S.year, 11, 31) - day(t)) / 864e5);
    const count = until > 0 ? [until, `day${until > 1 ? 's' : ''} until ${S.year}`] : left >= 0 ? [left, `day${left === 1 ? '' : 's'} left in ${S.year}`] : null;
    const v = VERSES[Math.round(day(t) / 864e5) % VERSES.length];
    return `<section class="hero ${S.verse ? '' : 'solo'}"><div class="stack">
      <div class="hello">${face()}<h1>Good ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}, ${esc(S.name || 'friend')}.</h1></div>
      <p>${fdate(t, LONG)}</p>
      ${count ? `<p class="count"><span class="num">${count[0]}</span> ${count[1]}</p>` : ''}
      ${S.word ? `<div><p class="sm mute b">My word for ${S.year}</p><p class="num" style="font-style:italic;font-size:1.2rem">${esc(S.word)}</p></div>` : ''}
      <div class="row">${btn('task', 'Add a to-do', 'plus', 'main')}<a class="btn" href="#today">${ic('today')}Plan my day</a>${btn('money', 'Log money', 'money')}${btn('idea', 'Park an idea', 'ideas')}</div></div>
      ${S.verse ? `<div class="verse"><span class="pill">Today’s verse</span><blockquote>${esc(v[0])}</blockquote><p class="sm"><b>${esc(v[1])}</b> <span class="mute">· King James Version</span></p></div>` : ''}</section>
    <div class="grid">${topCard()}${todoCard()}</div>
    <div class="stats">
      ${stat('Done this week', S.tasks.filter(x => x.status === 'done' && x.doneAt >= monday(t)).length, 'Tasks completed')}
      ${stat('Overdue', late ? `<span class="red">${late}</span>` : 0, late ? 'Start with these' : 'All clear')}
      ${stat('Habits today', pct(kept(t), S.habits.length) + '%', 'of your daily habits')}
      ${stat('This month', cash(total(m, 'in') - total(m, 'out')), 'Money in minus money out', 'blush')}</div>
    <div class="grid">${habitCard('Daily habits')}${rhythmCard()}</div>
    <section class="card" style="margin-top:20px"><div class="between"><h2>My goals for ${S.year}</h2><a class="link" href="#goals">All goals</a></div>
      ${S.goals.length ? `<div class="grid fill">${S.goals.slice(0, 4).map(goalCard).join('')}</div>` : `<p class="empty">No goals yet.</p>${btn('goal', 'Add a goal', 'plus', 'main')}`}</section>
    <section class="card" style="margin-top:20px"><div class="between"><h2>My vision board</h2><a class="link" href="#vision">Open</a></div>
      ${S.board.length ? `<div class="board">${S.board.slice(0, 4).map(b => tile(b)).join('')}</div>` : '<p class="empty">Add pictures and words for the life you are building.</p>'}</section>`;
  },
  today() {
    const t = today(), n = plus(t, 1), d = S.days[t] || {};
    return `${head('Today', fdate(t, LONG))}<div class="grid">${topCard()}${todoCard()}</div><div class="grid">${habitCard('Daily habits')}${rhythmCard()}</div>
    <div class="grid"><form class="card blush" data-form="close"><div><h2>Close the day</h2><p class="sm mute">Five quiet minutes before bed</p></div>
      ${[['well', 'What went well today'], ['learnt', 'What I learnt']].map(([k, l]) => `<label class="field"><span>${l}</span><textarea data-day="${k}">${esc(d[k])}</textarea></label>`).join('')}
      ${top3(n).map((x, i) => `<label class="field"><span>Tomorrow’s top ${i + 1}</span><input maxlength="160" data-top="${n}" data-i="${i}" value="${esc(x.text)}"></label>`).join('')}
      <button class="btn main">Finish my day</button></form>
    <article class="card"><h2>Last 14 days</h2>${dots(14)}<p class="sm mute">The deeper the colour, the more habits you kept.</p></article></div>`;
  },
  tasks() {
    return `${head('To-do list', 'Every commitment in one place. Tap a task to change it.', btn('task', 'Add a task', 'plus', 'main'))}
    <div class="filters" id="filters"></div>
    <div class="find"><input type="search" data-filter="q" value="${esc(filter.q)}" placeholder="Search" aria-label="Search tasks">
      <select data-filter="area" aria-label="Life area">${opts([['', 'All areas'], ...S.areas], filter.area)}</select>
      <select data-filter="prio" aria-label="Priority">${opts([['', 'Any priority'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], filter.prio)}</select></div>
    <div class="list" id="tasks"></div>`;
  },
  week() {
    const t = today(), w = weekOf || monday(t), f = S.focus[w] || [];
    return `${head('This week', 'Spread the load. A few clear tasks a day beats one endless list.')}
    <div class="nav2">${btn('week-go', ic('left'), '', '', 'data-n="-7" aria-label="Previous week"')}<span class="num">${fdate(w)} to ${fdate(plus(w, 6))}</span>${btn('week-go', ic('right'), '', '', 'data-n="7" aria-label="Next week"')}${w !== monday(t) ? link('week-go', 'This week', 'data-n="0"') : ''}</div>
    <article class="card soft" style="margin-top:16px"><div class="between"><h2>This week’s focus</h2>${link('focus', 'Edit')}</div>
      ${[0, 1, 2].map(i => `<div class="row"><span class="num mute">${i + 1}</span><span class="grow ${f[i] ? '' : 'mute'}">${esc(f[i] || 'Not set yet')}</span></div>`).join('')}</article>
    <div class="days">${[0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = plus(w, i);
      return `<section class="day ${d === t ? 'now' : ''}"><div><span class="sm b">${fdate(d, { weekday: 'short' })}</span><div class="num">${day(d).getDate()}</div></div>
        ${S.tasks.filter(x => x.due === d && x.status !== 'dropped').sort(order).map(x => `<div class="mini ${isOpen(x) ? '' : 'done'}">${check('task-done', x.status === 'done', 'Done: ' + x.title, `data-id="${esc(x.id)}"`)}<button type="button" class="t grow" data-act="task" data-id="${esc(x.id)}">${esc(x.title)}</button></div>`).join('')}
        <button type="button" class="add" data-act="task" data-due="${d}" aria-label="Add a task on ${fdate(d)}">+ Add</button></section>`;
    }).join('')}</div>`;
  },
  goals() {
    const n = S.goals.length, avg = n ? Math.round(S.goals.reduce((a, g) => a + goalPct(g), 0) / n) : 0;
    return `${head(`Goals for ${S.year}`, 'Choose a few that matter. Give each one a measure, a reason and small steps.', btn('goal', 'Add a goal', 'plus', 'main'))}
    ${n ? `<article class="card soft row" style="margin-top:18px;gap:20px">${ring(avg)}<div style="margin:0"><h2>Overall progress</h2><p class="sm mute">${n} goal${n > 1 ? 's' : ''} · the average of them all</p></div></article><div class="grid fill">${S.goals.map(goalCard).join('')}</div>` : '<p class="empty">No goals yet. Start with the one you would be proudest of.</p>'}`;
  },
  habits() {
    return `<div class="between" style="flex-wrap:wrap"><div>${head('Habits', 'Small things, done daily, quietly change a year.')}</div><a class="btn" href="#settings">Edit my habits</a></div>
    <div class="grid">${habitCard('Today')}<article class="card"><h2>Last 30 days</h2>${dots(30)}</article></div>
    <article class="card" style="margin-top:20px"><h2>Streaks and consistency</h2>${S.habits.map(h => {
      let n = 0;
      for (let i = 0; i < 30; i++) if ((S.habitLog[plus(today(), -i)] || []).includes(h.id)) n++;
      return `<div><div class="between sm" style="margin-bottom:6px"><span>${esc(h.name)}</span><b>${n} of 30 days · ${streak(h.id)} day streak</b></div>${bar(pct(n, 30))}</div>`;
    }).join('') || '<p class="empty">Your streaks will show here.</p>'}</article>`;
  },
  money() {
    const m = monthOf || today().slice(0, 7), l = inMonth(m), y = m.slice(0, 4), g = S.moneyGoal;
    const i = total(l, 'in'), o = total(l, 'out'), give = sum(l.filter(x => x.type === 'out' && x.cat === GIVING));
    const saved = g ? sum(S.money.filter(x => x.type === 'out' && x.cat === SAVING && x.date >= g.from)) : 0;
    const by = new Map();
    for (const x of l) if (x.type === 'out') by.set(x.cat, (by.get(x.cat) || 0) + x.amount);
    const cats = [...by].sort((a, b) => b[1] - a[1]);
    const yr = Array.from({ length: 12 }, (_, k) => { const a = inMonth(`${y}-${pad(k + 1)}`); return [total(a, 'in'), total(a, 'out')]; }), max = Math.max(1, ...yr.flat());
    const told = yr.map((a, k) => a[0] || a[1] ? `${fdate(`${y}-${pad(k + 1)}-01`, { month: 'long' })}: in ${cash(a[0])}, out ${cash(a[1])}` : '').filter(Boolean).join('; ') || 'No entries';
    return `${head('Money', 'See what comes in, what goes out and what you keep.', btn('money', 'Log money', 'plus', 'main'))}
    <div class="nav2">${btn('month-go', ic('left'), '', '', 'data-n="-1" aria-label="Previous month"')}<span class="num">${fdate(m + '-01', { month: 'long', year: 'numeric' })}</span>${btn('month-go', ic('right'), '', '', 'data-n="1" aria-label="Next month"')}</div>
    <div class="stats">${stat('Money in', cash(i))}${stat('Money out', cash(o))}${stat('Left over', cash(i - o), i ? `${Math.round((i - o) / i * 100)}% of income` : '', 'blush')}${stat('Giving', cash(give), i ? `${Math.round(give / i * 100)}% of income` : '')}</div>
    <article class="card blush" style="margin-top:20px"><div class="between"><h2>My money goal</h2>${link('money-goal', g ? 'Edit' : 'Set a goal')}</div>
      ${g ? `<div class="row" style="gap:20px">${ring(pct(saved, g.target))}<div class="grow"><span class="num" style="font-size:1.6rem">${cash(saved)}</span> <span class="sm mute">of ${cash(g.target)}</span><p class="sm mute">${saved >= g.target ? 'You did it!' : cash(g.target - saved) + ' to go'} · counting since ${fdate(g.from)}</p></div></div>` : ''}
      <p class="sm mute">This fills up on its own whenever you log money out to “${SAVING}”.</p></article>
    <div class="grid"><article class="card"><h2>Where it went</h2>${cats.map(([c, a]) => `<div><div class="between sm" style="margin-bottom:6px"><span>${esc(c)}</span><b>${cash(a)}</b></div>${bar(pct(a, cats[0][1]))}</div>`).join('') || '<p class="empty">Nothing spent this month.</p>'}</article>
    <article class="card"><h2>${y} month by month</h2><div class="chart" role="img" aria-label="${esc(told)}">${yr.map((a, k) => `<div title="In ${esc(cash(a[0]))} · Out ${esc(cash(a[1]))}"><div class="cols"><i style="height:${a[0] / max * 100}%"></i><i style="height:${a[1] / max * 100}%"></i></div>${'JFMAMJJASOND'[k]}</div>`).join('')}</div>
      <div class="row sm mute"><span class="key">Money in</span><span class="key out">Money out</span></div></article></div>
    <article class="card" style="margin-top:20px"><h2>Entries</h2><div class="list">${[...l].sort((a, b) => b.date.localeCompare(a.date)).map(x => `<button type="button" class="item" data-act="money" data-id="${esc(x.id)}"><span class="grow"><span class="b">${esc(x.note || x.cat)}</span><span class="meta"><span>${fdate(x.date)}</span><span class="pill">${esc(x.cat)}</span></span></span><span class="b ${x.type === 'in' ? '' : 'mute'}">${x.type === 'in' ? '+' : '−'}${cash(x.amount)}</span></button>`).join('') || '<p class="empty">No entries this month.</p>'}</div></article>`;
  },
  vision() {
    return `${head('Vision board', 'Keep the life you are building in sight. Pictures stay on this device.', btn('pictures', 'Add pictures', 'vision', 'main') + btn('tile', 'Add words', 'reviews'))}
    ${S.board.length ? `<div class="board">${S.board.map(b => tile(b, true)).join('')}</div>` : '<p class="empty">Your board is empty. What does a good year look like?</p>'}
    <p class="sm mute" style="margin-top:24px">${S.board.filter(b => b.img).length} of 24 pictures used. Tap the pencil to add a caption or remove a tile.</p>`;
  },
  roadmap() {
    const span = ['January to March', 'April to June', 'July to September', 'October to December'];
    return `${head(`${S.year} roadmap`, 'Four seasons of about 90 days. What needs to be true when each one ends?')}<div class="grid">${road().map((q, i) => {
      const n = q.items.filter(x => x.done).length, s = `data-q="${i}"`;
      return `<article class="card"><div><h2>Q${i + 1} · ${esc(q.name)}</h2><p class="sm mute">${span[i]} · ${n} of ${q.items.length}</p></div>${bar(pct(n, q.items.length))}
        <div>${q.items.map(x => `<div class="line ${x.done ? 'done' : ''}">${check('mile', x.done, x.text, `${s} data-id="${esc(x.id)}"`)}<span class="t grow">${esc(x.text)}</span><button type="button" class="x" data-act="mile-x" ${s} data-id="${esc(x.id)}" aria-label="Remove ${esc(x.text)}">×</button></div>`).join('')}</div>
        <form class="quick" data-form="mile" ${s}><input name="v" maxlength="200" required placeholder="Add a milestone" aria-label="Add a milestone for Q${i + 1}"><button class="btn" aria-label="Add">${ic('plus')}</button></form>${link('season', 'Name this season', s)}</article>`;
    }).join('')}</div>`;
  },
  reviews() {
    const t = today(), has = (k, p) => S.reviews.some(r => r.kind === k && r.period === p) ? 'Open' : 'Start';
    return `${head('Reviews', 'Pause, look back and choose what comes next. A short one weekly, a longer one monthly.')}
    <div class="grid"><article class="card soft"><h2>Weekly review</h2><p>Notice what worked this week and set up the next one.</p>${btn('review', `${has('week', monday(t))} this week’s review`, 'reviews', 'main', 'data-kind="week"')}</article>
      <article class="card blush"><h2>Monthly review</h2><p>Step back and look at your goals, habits, money and lessons.</p>${btn('review', `${has('month', t.slice(0, 8) + '01')} this month’s review`, 'reviews', 'main', 'data-kind="month"')}</article></div>
    <article class="card" style="margin-top:20px"><h2>Past reviews</h2><div class="list">${[...S.reviews].sort((a, b) => b.period.localeCompare(a.period)).map(r => `<button type="button" class="item" data-act="review" data-id="${esc(r.id)}"><span class="grow"><span class="b">${r.kind === 'week' ? 'Week of ' + fdate(r.period) : fdate(r.period, { month: 'long', year: 'numeric' })}</span><span class="meta">${r.score ? `<span class="pill on">${r.score} / 10</span>` : ''}<span class="grow">${esc(r.a.find(Boolean) || '')}</span></span></span></button>`).join('') || '<p class="empty">Your finished reviews will collect here.</p>'}</div></article>`;
  },
  ideas() {
    return `${head('Idea parking lot', 'A good idea will still be good later. Park it here and stay with what you chose.', btn('idea', 'Park an idea', 'ideas', 'main'))}
    <div class="grid"><div class="list" style="align-content:start">${S.ideas.map(x => `<button type="button" class="item" data-act="idea" data-id="${esc(x.id)}"><span class="grow"><span class="b">${esc(x.title)}</span><span class="meta"><span class="pill">${{ doing: 'Doing it', no: 'Not doing it' }[x.status] || 'Parked'}</span><span>${fdate(x.date)}</span></span>${x.away ? `<span class="meta">Would pull me from: ${esc(x.away)}</span>` : ''}</span></button>`).join('') || '<p class="empty">Nothing parked yet.</p>'}</div>
    <article class="card blush"><h2>Before you say yes</h2><ol><li>Does this serve a goal I set for ${S.year}?</li><li>What would I stop doing to make room?</li><li>What proof do I have that it could work?</li><li>What happens if I wait three months?</li></ol></article></div>`;
  },
  book() {
    const c = esc(BOOKING.coach);
    return `${head('Book a session', `Some things move faster with someone beside you. Choose a time to talk with ${c}.`)}
    <div class="grid"><article class="card blush"><h2>Time with ${c}</h2><p>Pick a day and time that suit you. Booking opens in a new tab.</p>
      <a class="btn main" href="${esc(BOOKING.url)}" target="_blank" rel="noopener noreferrer">${ic('week')}See available times</a>
      <p class="sm mute">Your planner stays private. Nothing in it is sent with your booking.</p></article>
    <article class="card"><h2>Before you talk</h2><ol><li>What do I most want to be different?</li><li>Which of my ${S.year} goals feels stuck, and why?</li><li>What have I already tried?</li><li>What would make this session worth it?</li></ol><a class="link" href="#goals">Look over my goals</a></article></div>`;
  },
  settings() {
    const list = (k, title, ph) => `<article class="card"><h2>${title}</h2><div>${S[k].map((x, i) => `<div class="edit"><span class="grow">${esc(x.name ?? x)}</span><button type="button" class="x" data-act="list-x" data-k="${k}" data-i="${i}" aria-label="Remove ${esc(x.name ?? x)}">×</button></div>`).join('')}</div>
      <form class="quick" data-form="list" data-k="${k}"><input name="v" maxlength="60" required placeholder="${ph}" aria-label="${ph}"><button class="btn" aria-label="Add">${ic('plus')}</button></form></article>`;
    const field = (l, el) => `<label class="field"><span>${l}</span>${el}</label>`, y = new Date().getFullYear();
    return `${head('My settings', 'Shape it around your life. You can change anything, any time.')}<div class="grid">${accountCard()}
    <article class="card"><h2>About me</h2>
      ${field('My first name', `<input data-set="name" maxlength="40" value="${esc(S.name)}">`)}
      ${field('My word for the year', `<input data-set="word" maxlength="40" value="${esc(S.word)}">`)}
      ${field('My vision for the year', `<textarea data-set="vision">${esc(S.vision)}</textarea>`)}
      ${field('Year I’m planning', `<select data-set="year">${opts([...new Set([y, y + 1, y + 2, S.year])].sort().map(String), String(S.year))}</select>`)}
      ${field('My currency', `<select data-set="currency">${currencyOpts(S.currency)}</select>`)}
      ${field('Daily Bible verse', `<select data-set="verse">${opts([['1', 'Show it on my home page'], ['', 'No, thank you']], S.verse ? '1' : '')}</select>`)}</article>
    <article class="card"><h2>My photo</h2>${face(true)}<div class="row">${btn('photo', S.photo ? 'Change my photo' : 'Add my photo', 'camera', 'main')}${S.photo ? btn('photo-x', 'Remove') : ''}</div>
      <p class="sm mute">Your photo is made smaller and never leaves this device.</p><h2 style="margin-top:28px">My colours</h2>${themes(S.theme)}</article>
    ${list('areas', 'Life areas', 'Add a life area')}${list('habits', 'Daily habits', 'Add a habit')}
    <article class="card"><h2>Daily rhythm</h2><div class="list">${S.rhythm.map((x, i) => `<div class="edit"><input type="time" data-rhythm="time" data-i="${i}" value="${esc(x.time)}" aria-label="Time"><input data-rhythm="text" data-i="${i}" maxlength="80" value="${esc(x.text)}" aria-label="What happens at ${esc(x.time)}"><button type="button" class="x" data-act="list-x" data-k="rhythm" data-i="${i}" aria-label="Remove ${esc(x.text)}">×</button></div>`).join('')}</div>${btn('rhythm-add', 'Add a block', 'plus')}</article>
    <article class="card blush"><h2>Back up and restore</h2><p class="sm">${linked() ? 'Your planner is saved to your account automatically. You can also download your own copy whenever you like.' : 'Your planner is stored only in this browser, on this device. Clearing your browser or losing your phone would erase it. Save a backup each week and keep it somewhere safe, like your email or cloud drive.'}</p>
      <p class="sm b">Last backup: ${S.lastBackup ? fdate(S.lastBackup, LONG) : 'never'}</p><div class="row">${btn('backup', 'Download my backup', '', 'main')}${btn('restore', 'Restore from a backup')}</div></article>
    <article class="card"><h2>Daily reminders</h2><p class="sm">Put two daily alerts in your phone’s own calendar. They work without internet.</p>
      <div class="row">${['Plan my day', 'Close my day'].map((l, i) => field(l, `<input type="time" data-remind="${i}" value="${esc(S.remind[i])}">`)).join('')}</div>${btn('calendar', 'Add to my calendar', '', 'main')}
      <p class="sm mute">Open the downloaded file with your calendar app. If it won’t open, two daily alarms do the same job.</p></article>
    <article class="card"><h2>Install on your phone</h2><p class="sm"><b>iPhone:</b> open this page in Safari, tap Share, then “Add to Home Screen”.</p><p class="sm"><b>Android:</b> open it in Chrome, tap the three dots, then “Install app” or “Add to Home screen”.</p><p class="sm mute">After that it opens like any app, even offline.</p></article>
    <article class="card"><h2>Start again</h2><p class="sm">Looking at the sample never touches your own planner. ${linked() && Sync.me.user ? 'Deleting your account removes your planner, pictures and every saved copy for good.' : 'Erasing removes your planner from this device for good.'}</p><div class="row">${mode === 'own' ? btn('sample', 'Show sample data') : ''}${linked() && Sync.me.user ? (mode === 'own' ? btn('delete-account', 'Delete my account', '', 'danger') : '') : btn('erase', 'Erase everything', '', 'danger')}</div></article></div>`;
  },
};

/* ---------- account ---------- */
const linked = () => !!Sync.link();
function accountCard() {
  const u = Sync.me.user, l = Sync.link();
  if (!Sync.me.ready || mode !== 'own') return '';
  if (u) return `<article class="card blush"><h2>My account</h2><p>Signed in as <b>${esc(u.email)}</b></p><p class="sm mute" data-saved></p><div class="row">${Sync.me.state === 'choose' ? btn('choose', 'Finish connecting', '', 'main') : btn('copies', 'See earlier copies')}${btn('signout', 'Sign out')}</div><p class="sm"><a class="link" href="privacy.html">Privacy</a></p></article>`;
  return `<article class="card blush"><h2>${l ? 'Sign in again' : 'Keep my planner safe'}</h2><p class="sm">${l ? `You were signed out of ${esc(l.user.email)}. Your planner is still here, but new changes are only on this device until you sign in.` : 'Sign in and your planner saves to your account by itself. If you lose your phone or clear your browser, it will still be there.'}</p>${btn('signin', 'Sign in with Google', '', 'main')}<p class="sm"><a class="link" href="privacy.html">How your information is used</a></p></article>`;
}
function savedText() {
  if (mode === 'sample') return 'Sample data on this device';
  if (!Sync.me.user) return linked() ? (Sync.me.state === 'offline' ? 'Offline. Saved on this device' : 'Signed out. Saved on this device') : 'Saved on this device only';
  return { idle: 'Saved to your account', saving: 'Saving…', offline: 'Offline. Will save when you reconnect', choose: 'Finish connecting in Settings', full: 'Too large for your account. Remove a picture', error: 'Saved here. Retrying your account' }[Sync.me.state];
}
function showSaved() { $('#where').textContent = savedText(); document.querySelectorAll('[data-saved]').forEach(e => { e.textContent = savedText(); }); }

/* ---------- drawing ---------- */
const showing = k => k !== 'book' || /^https:\/\//.test(BOOKING.url);
const page = () => { const h = location.hash.slice(1); return Object.hasOwn(VIEW, h) && showing(h) ? h : 'home'; };
let drawnDay;
function paint(theme) {
  const [, accent, soft, blush, deep = accent, second = '#77736b'] = THEMES[theme], r = document.documentElement.style;
  r.setProperty('--accent', accent);
  r.setProperty('--soft', soft);
  r.setProperty('--blush', blush);
  r.setProperty('--deep', deep);
  r.setProperty('--second', second);
}
function fit(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
function drawTasks() {
  const t = today(), w = monday(t), end = plus(w, 6), q = filter.q.trim().toLowerCase();
  const tabs = {
    open: ['All open', isOpen],
    today: ['Today', x => isOpen(x) && x.due === t],
    week: ['This week', x => isOpen(x) && x.due >= w && x.due <= end],
    late: ['Overdue', x => isOpen(x) && x.due && x.due < t],
    done: ['Done', x => !isOpen(x)],
  };
  $('#filters').innerHTML = Object.entries(tabs).map(([k, [l, f]]) => `<button type="button" class="chip" data-act="tab" data-k="${k}" aria-pressed="${filter.tab === k}">${l} <small>${S.tasks.filter(f).length}</small></button>`).join('');
  $('#tasks').innerHTML = S.tasks.filter(x => tabs[filter.tab][1](x)
    && (!q || `${x.title} ${x.notes || ''}`.toLowerCase().includes(q))
    && (!filter.area || x.area === filter.area)
    && (!filter.prio || x.priority === filter.prio)).sort(order).map(taskRow).join('') || '<p class="empty">Nothing here.</p>';
}
function render() {
  const p = page(), main = $('#main'), a = document.activeElement;
  // Remember which control had keyboard focus, so a redraw doesn't lose it.
  const spot = a && main.contains(a) && a.dataset.act ? `[data-act="${a.dataset.act}"]` + ['id', 'i', 'q', 'k', 'n'].filter(k => a.dataset[k] !== undefined).map(k => `[data-${k}="${CSS.escape(a.dataset[k])}"]`).join('') : '';
  drawnDay = today();
  paint(S.theme);
  document.title = (p === 'home' ? '' : PAGES[p] + ' · ') + 'Intentional ME';
  const notice = mode === 'sample' ? `<div class="notice"><span><b>This is sample data.</b> Explore freely, none of it is real.</span>${btn('own', localStorage.getItem(KEY.own) ? 'Back to my planner' : 'Start my own planner', '', 'main')}</div>` : '';
  const safe = mode === 'own' && p === 'home' && Sync.me.ready && !Sync.me.user && Sync.me.state !== 'offline' ? `<div class="notice"><span><b>${linked() ? 'You’ve been signed out.' : 'Your planner is only on this device.'}</b> Sign in so you never lose it.</span>${btn('signin', 'Sign in with Google', '', 'main')}</div>` : '';
  main.innerHTML = notice + safe + VIEW[p]();
  if (p === 'tasks') drawTasks();
  main.querySelectorAll('.top textarea').forEach(fit);
  $('#nav').innerHTML = Object.entries(PAGES).filter(([k]) => showing(k)).map(([k, l]) => `${k === 'settings' ? '<hr>' : ''}<a href="#${k}" ${k === p ? 'aria-current="page"' : ''}>${ic(k)}${l}</a>`).join('');
  const menu = $('#app').classList.contains('menu');
  $('#tabs').innerHTML = ['home', 'today', 'tasks', 'goals'].map(k => `<a href="#${k}" ${k === p && !menu ? 'aria-current="page"' : ''}>${ic(k)}${k === 'tasks' ? 'To-do' : PAGES[k]}</a>`).join('') + `<button type="button" data-act="menu" aria-expanded="${menu}">${ic('more')}More</button>`;
  showSaved();
  if (spot) main.querySelector(spot)?.focus({ preventScroll: true });
}

/* ---------- forms ---------- */
const dlg = $('#dlg');
function control(f) {
  const v = f.value ?? '', at = `name="${f.k}" ${f.ph ? `placeholder="${esc(f.ph)}"` : ''}`;
  if (f.type === 'seg') {
    return `<fieldset class="seg"><legend>${esc(f.label)}</legend>${f.options.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<label><input type="radio" name="${f.k}" value="${esc(a)}" ${String(a) === String(v) ? 'checked' : ''}><span>${esc(b)}</span></label>`; }).join('')}</fieldset>`;
  }
  const el = f.type === 'area' ? `<textarea ${at}>${esc(v)}</textarea>`
    : f.type === 'select' ? `<select ${at}>${opts(f.options, v)}</select>`
    : f.type === 'num' ? `<input ${at} inputmode="decimal" value="${esc(v)}">`
    : `<input ${at} type="${f.type || 'text'}" maxlength="200" value="${esc(v)}">`;
  return `<label class="field ${f.half ? 'half' : ''}"><span>${esc(f.label)}</span>${el}</label>`;
}
function openForm({ title, sub, fields, saveLabel = 'Save', onSave, onDelete, onChange }) {
  dlg.innerHTML = `<form novalidate><h2 id="dlg-title">${esc(title)}</h2>${sub ? `<p class="sm mute" style="margin-top:6px">${esc(sub)}</p>` : ''}
    <div class="form">${fields.map(control).join('')}<p class="err" role="alert" hidden></p></div>
    <div class="between" style="margin-top:22px"><span>${onDelete ? '<button type="button" class="btn danger" data-x="del">Delete</button>' : ''}</span><span class="row"><button type="button" class="btn" data-x="no">Cancel</button><button class="btn main">${esc(saveLabel)}</button></span></div></form>`;
  const form = dlg.firstChild, err = form.querySelector('.err');
  form.querySelector('[data-x=no]').onclick = () => dlg.close();
  if (onDelete) form.querySelector('[data-x=del]').onclick = () => { dlg.close(); onDelete(); };
  if (onChange) form.onchange = e => onChange(form, e);
  form.onsubmit = e => {
    e.preventDefault();
    const data = new FormData(form), out = {};
    for (const f of fields) {
      let v = String(data.get(f.k) ?? '').trim(), bad = f.req && !v ? `Please fill in “${f.label}”.` : '';
      if (f.type === 'num' && !bad) {
        const n = v === '' ? 0 : Number(v.replace(/[,\s]/g, ''));
        if (!Number.isFinite(n) || n < 0 || (f.req && !n)) bad = `“${f.label}” needs to be a number${f.req ? ' above zero' : ''}.`;
        v = n;
      }
      if (bad) { err.textContent = bad; err.hidden = false; form.querySelector(`[name="${f.k}"]`).focus(); return; }
      out[f.k] = v;
    }
    dlg.close();
    onSave(out);
  };
  dlg.showModal();
  if (fields[0] && fields[0].type !== 'seg') form.querySelector('input,textarea,select').focus();
}
const ask = (title, sub, saveLabel, onSave) => openForm({ title, sub, fields: [], saveLabel, onSave });
// Save a form into a list: update the existing row, or add a new one.
const put = (k, old, v) => commit(() => { const x = old && byId(k, old.id); x ? Object.assign(x, v) : S[k].unshift({ id: uid(), ...old, ...v }); });
const drop = (k, old, what) => old && (() => commit(() => { S[k] = S[k].filter(x => x.id !== old.id); }, `${what} deleted.`));
const areaOpts = cur => [['', 'No area'], ...new Set([...S.areas, ...(cur ? [cur] : [])])];
const editRoad = () => S.roadmap[S.year] = road();

const ACT = {
  menu() { $('#app').classList.toggle('menu'); render(); },
  task(d) {
    const t = byId('tasks', d.id), v = t || { due: d.due || today(), priority: 'medium', status: 'todo', repeat: 'none' };
    openForm({
      title: t ? 'Edit task' : 'New task', onDelete: drop('tasks', t, 'Task'),
      fields: [
        { k: 'title', label: 'Task', value: v.title, req: 1 },
        { k: 'area', label: 'Life area', type: 'select', options: areaOpts(v.area), value: v.area || '', half: 1 },
        { k: 'due', label: 'Due date', type: 'date', value: v.due, half: 1 },
        { k: 'priority', label: 'Priority', type: 'select', options: [['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], value: v.priority, half: 1 },
        { k: 'status', label: 'Status', type: 'select', options: [['todo', 'To do'], ['doing', 'In progress'], ['waiting', 'Waiting'], ['done', 'Done'], ['dropped', 'Not doing']], value: v.status, half: 1 },
        { k: 'repeat', label: 'Repeats', type: 'select', options: [['none', 'Does not repeat'], ['daily', 'Every day'], ['weekdays', 'Every weekday'], ['weekly', 'Every week'], ['monthly', 'Every month']], value: v.repeat, half: 1 },
        { k: 'notes', label: 'Notes', type: 'area', value: v.notes },
      ],
      onSave: o => commit(() => {
        let x = t && byId('tasks', t.id);
        if (!x) { x = { id: uid(), status: 'todo', doneAt: '' }; S.tasks.push(x); }
        const was = x.status === 'done', { status, ...rest } = o;
        Object.assign(x, rest);
        if ((status === 'done') !== was) setDone(x, status === 'done');
        x.status = status;
      }),
    });
  },
  'task-done'(d) { commit(() => { const t = byId('tasks', d.id); setDone(t, t.status !== 'done'); }); },
  'top-done'(d) { commit(() => { const t = S.top3[today()] = top3(today()); t[d.i].done = !t[d.i].done; }); },
  habit(d) { commit(() => { const l = S.habitLog[today()] || []; S.habitLog[today()] = l.includes(d.id) ? l.filter(x => x !== d.id) : [...l, d.id]; }); },
  tab(d) { filter.tab = d.k; drawTasks(); $(`[data-act=tab][data-k=${d.k}]`).focus(); },
  'week-go'(d) { weekOf = +d.n ? plus(weekOf || monday(today()), +d.n) : null; render(); },
  'month-go'(d) { const x = day((monthOf || today().slice(0, 7)) + '-01'); x.setMonth(x.getMonth() + +d.n); monthOf = iso(x).slice(0, 7); render(); },
  focus() {
    const w = weekOf || monday(today()), f = S.focus[w] || [];
    openForm({ title: 'This week’s focus', sub: 'If only three things happened, which would make it a good week?', fields: [0, 1, 2].map(i => ({ k: 'f' + i, label: `Focus ${i + 1}`, value: f[i] })), onSave: o => commit(() => { S.focus[w] = [o.f0, o.f1, o.f2]; }) });
  },
  goal(d) {
    const g = byId('goals', d.id), v = g || { by: `${S.year}-12-31`, steps: [] };
    openForm({
      title: g ? 'Edit goal' : 'New goal', sub: 'Track it with a number, a list of steps, or both.', saveLabel: 'Save goal', onDelete: drop('goals', g, 'Goal'),
      fields: [
        { k: 'title', label: 'Goal', value: v.title, ph: 'e.g. Save for a family trip', req: 1 },
        { k: 'area', label: 'Life area', type: 'select', options: areaOpts(v.area), value: v.area || '', half: 1 },
        { k: 'by', label: 'Finish by', type: 'date', value: v.by, half: 1 },
        { k: 'target', label: 'Target number (optional)', type: 'num', value: v.target || '', half: 1 },
        { k: 'unit', label: 'Measured in', value: v.unit, ph: 'e.g. books, km, clients', half: 1 },
        { k: 'now', label: 'Where I am now', type: 'num', value: v.now || '', half: 1 },
        { k: 'why', label: 'Why this matters to me', type: 'area', value: v.why },
        { k: 'steps', label: 'Steps to get there (one per line)', type: 'area', value: v.steps.map(s => s.text).join('\n') },
      ],
      onSave: o => {
        const pool = [...v.steps]; // keep ticks on steps whose wording didn't change
        o.steps = o.steps.split('\n').map(s => s.trim()).filter(Boolean).map(text => { const i = pool.findIndex(s => s.text === text); return { text, done: i > -1 ? !!pool.splice(i, 1)[0].done : false }; });
        put('goals', g, o);
      },
    });
  },
  progress(d) { const g = byId('goals', d.id); openForm({ title: 'Update progress', sub: g.title, fields: [{ k: 'now', label: `Where I am now (of ${num(g.target)} ${g.unit || ''})`, type: 'num', value: g.now }], onSave: o => put('goals', g, o) }); },
  step(d) { commit(() => { const s = byId('goals', d.id).steps[d.i]; s.done = !s.done; }); },
  money(d) {
    const m = byId('money', d.id), v = m || { type: 'out', date: today() };
    const cats = (t, cur) => { const l = t === 'in' ? CAT_IN : CAT_OUT; return cur && !l.includes(cur) ? [...l, cur] : l; };
    openForm({
      title: m ? 'Edit entry' : 'Log money', onDelete: drop('money', m, 'Entry'),
      onChange: (f, e) => { if (e.target.name === 'type') f.elements.cat.innerHTML = opts(cats(e.target.value)); },
      fields: [
        { k: 'type', label: 'Money in or out', type: 'seg', options: [['in', 'Money in'], ['out', 'Money out']], value: v.type },
        { k: 'amount', label: `Amount (${symbol(S.currency)})`, type: 'num', value: v.amount, req: 1, half: 1 },
        { k: 'cat', label: 'Category', type: 'select', options: cats(v.type, v.cat), value: v.cat, half: 1 },
        { k: 'date', label: 'Date', type: 'date', value: v.date, req: 1, half: 1 },
        { k: 'note', label: 'Note', value: v.note, half: 1 },
      ],
      onSave: o => put('money', m, o),
    });
  },
  'money-goal'() {
    const g = S.moneyGoal || { from: today() };
    openForm({
      title: 'My money goal', sub: `Everything logged to “${SAVING}” from the start date counts.`,
      fields: [{ k: 'target', label: `Target (${symbol(S.currency)})`, type: 'num', value: g.target, req: 1, half: 1 }, { k: 'from', label: 'Count from', type: 'date', value: g.from, req: 1, half: 1 }],
      onSave: o => commit(() => { S.moneyGoal = o; }),
      onDelete: S.moneyGoal && (() => commit(() => { S.moneyGoal = null; }, 'Money goal removed.')),
    });
  },
  tile(d) {
    const b = byId('board', d.id), cap = { k: 'caption', label: 'Caption (optional)', value: b?.caption };
    openForm({
      title: b ? 'Edit tile' : 'Add words', onDelete: drop('board', b, 'Tile'),
      fields: b?.img ? [cap] : [{ k: 'text', label: 'A goal, a phrase or a promise to yourself', type: 'area', value: b?.text, req: 1 }, { k: 'bg', label: 'Background', type: 'seg', options: [['soft', 'Soft'], ['accent', 'Accent'], ['bold', 'Bold']], value: b?.bg || 'soft' }, cap],
      onSave: o => put('board', b, b ? o : { img: '', ...o }),
    });
  },
  mile(d) { commit(() => { const x = editRoad()[d.q].items.find(i => i.id === d.id); x.done = !x.done; }); },
  'mile-x'(d) { commit(() => { const q = editRoad()[d.q]; q.items = q.items.filter(i => i.id !== d.id); }, 'Milestone removed.'); },
  season(d) { openForm({ title: 'Name this season', fields: [{ k: 'name', label: `Q${+d.q + 1} is my season of…`, value: road()[d.q].name, req: 1 }], onSave: o => commit(() => { editRoad()[d.q].name = o.name; }) }); },
  review(d) {
    const t = today(), old = d.id && byId('reviews', d.id), kind = old ? old.kind : d.kind, wk = kind === 'week';
    const p = old ? old.period : wk ? monday(t) : t.slice(0, 8) + '01';
    const r = old || S.reviews.find(x => x.kind === kind && x.period === p);
    const within = x => wk ? x >= p && x <= plus(p, 6) : x.startsWith(p.slice(0, 7));
    const done = S.tasks.filter(x => x.status === 'done' && x.doneAt && within(x.doneAt)).length, m = inMonth(p.slice(0, 7));
    let days = 0, ticks = 0;
    for (let i = 0; i < 7 && plus(p, i) <= t; i++) { days++; ticks += kept(plus(p, i)); }
    const qs = wk ? ['What went well this week?', 'What was harder than it should have been?', 'What did I learn?', 'What are my three priorities for next week?']
      : ['What am I proudest of this month?', 'What will I stop doing?', 'What will I start doing?', 'What will I keep doing?', 'Which three results matter most next month?'];
    openForm({
      title: wk ? 'Weekly review' : 'Monthly review',
      sub: wk ? `Week of ${fdate(p)} · tasks done: ${done} · ${pct(ticks, days * S.habits.length)}% of habits kept` : `${fdate(p, { month: 'long', year: 'numeric' })} · in ${cash(total(m, 'in'))}, out ${cash(total(m, 'out'))} · tasks done: ${done}`,
      saveLabel: 'Save review', onDelete: drop('reviews', r, 'Review'),
      fields: [...qs.map((label, i) => ({ k: 'q' + i, label, type: 'area', value: r?.a[i] })), { k: 'score', label: `My score for this ${kind}, out of 10`, type: 'seg', options: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], value: r?.score }],
      onSave: o => {
        const ok = put('reviews', r, { kind, period: p, score: +o.score || 0, a: qs.map((_, i) => o['q' + i]) });
        if (ok && !wk && showing('book')) toast(`Review saved. Talk it through with ${BOOKING.coach}?`, () => { location.hash = 'book'; }, 'Book a session');
      },
    });
  },
  idea(d) {
    const x = byId('ideas', d.id);
    openForm({
      title: x ? 'Edit idea' : 'Park an idea', sub: 'Get it out of your head and back to your day.', onDelete: drop('ideas', x, 'Idea'),
      fields: [{ k: 'title', label: 'Idea', value: x?.title, req: 1 }, { k: 'what', label: 'What is it?', type: 'area', value: x?.what }, { k: 'away', label: 'What would it pull me away from?', value: x?.away }, { k: 'status', label: 'Decision', type: 'seg', options: [['parked', 'Parked'], ['doing', 'Doing it'], ['no', 'Not doing it']], value: x?.status || 'parked' }],
      onSave: o => { if (put('ideas', x, x ? o : { date: today(), ...o }) && !x) toast('Parked. Back to what matters.'); },
    });
  },
  theme(d) { if (draft) { grab(); draft.theme = d.k; drawSetup(); } else commit(() => { S.theme = d.k; }); },
  'list-x'(d) { commit(() => { S[d.k].splice(d.i, 1); }, 'Removed.'); },
  'rhythm-add'() { commit(() => { S.rhythm.push({ id: uid(), time: '12:00', text: 'New block' }); }); },
  photo() { pick('image/*', false, async ([f]) => { const p = await shrink(f, 320); commit(() => { S.photo = p; }); }); },
  'photo-x'() { commit(() => { S.photo = ''; }, 'Photo removed.'); },
  pictures() {
    const room = 24 - S.board.filter(b => b.img).length;
    if (room < 1) return toast('Your board has 24 pictures already. Remove one to add another.');
    pick('image/*', true, async files => {
      for (const f of files.slice(0, room)) {
        const img = await shrink(f, 900);
        if (!commit(() => { S.board.push({ id: uid(), text: '', bg: 'soft', caption: '', img }); })) return;
      }
      if (files.length > room) toast(`Added ${room}. The board holds 24 pictures.`);
    });
  },
  backup() {
    if (mode === 'sample') return toast('This is sample data, so there is nothing to back up yet.');
    commit(() => { S.lastBackup = today(); });
    download(`intentional-me-${today()}.json`, 'application/json', JSON.stringify(S));
    toast('Backup downloaded. Keep it somewhere safe.');
  },
  restore() {
    pick('.json,application/json', false, async ([f]) => {
      let s;
      try { s = clean(JSON.parse(await f.text())); } catch { return toast('That file is not an Intentional ME backup.'); }
      const go = () => {
        const old = [mode, S];
        mode = 'own'; S = s;
        if (!save()) { [mode, S] = old; return; }
        localStorage.setItem(KEY.mode, 'own');
        render();
        toast('Your planner is back.');
      };
      localStorage.getItem(KEY.own) ? ask('Replace your planner?', 'Everything in your current planner will be replaced by this backup. This can’t be undone.', 'Replace it', go) : go();
    });
  },
  calendar() {
    const d = today().replace(/-/g, ''), st = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const ev = (t, s, i) => ['BEGIN:VEVENT', `UID:intentional-me-${i}-${d}`, `DTSTAMP:${st}`, `DTSTART:${d}T${t.replace(':', '')}00`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', `SUMMARY:${s}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${s}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
    download('intentional-me-reminders.ics', 'text/calendar', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Intentional ME//Planner//EN', ...ev(S.remind[0], 'Plan my day', 1), ...ev(S.remind[1], 'Close my day', 2), 'END:VCALENDAR', ''].join('\r\n'));
  },
  sample() {
    endSetup();
    mode = 'sample';
    S = read(KEY.sample) || sample();
    localStorage.setItem(KEY.mode, 'sample');
    hideToast();
    save();
    location.hash = 'home';
    render();
  },
  own() {
    const o = read(KEY.own);
    if (!o) return startSetup();
    mode = 'own'; S = o;
    localStorage.setItem(KEY.mode, 'own');
    hideToast();
    render();
  },
  erase() {
    ask('Erase everything?', 'This permanently removes your planner, pictures and sample data from this device. Only a backup file can bring it back.', 'Erase it all', () => {
      Object.values(KEY).forEach(k => localStorage.removeItem(k));
      mode = 'sample'; S = sample();
      location.hash = 'home';
      render();
      startSetup();
    });
  },
  signin() { Sync.signIn(); },
  async signout() { try { await Sync.signOut(); } catch { toast('You’re still signed in. Check your internet and try again.'); } },
  choose() { Sync.choose(); },
  'delete-account'() {
    ask('Delete your account?', 'This permanently removes your account, planner, pictures and every saved copy, on all devices. It can’t be undone. Download a backup first if you might want it.', 'Delete my account', async () => {
      try { await Sync.deleteAccount(); } catch { toast('Your account was not deleted. Check your internet and try again.'); }
    });
  },
  async copies() {
    let days;
    try { days = await Sync.copies(); } catch { return toast('Your copies could not be loaded. Check your internet and try again.'); }
    if (!days.length) return toast('No earlier copies yet. One is kept for each day you make changes.');
    openForm({
      title: 'Earlier copies', sub: 'Each copy is your planner as it was before that day’s changes. Going back replaces what you see now.', saveLabel: 'Go back to this copy',
      fields: [{ k: 'd', label: 'Before the changes on', type: 'select', options: days.map(d => [d, fdate(d, LONG)]), value: days[0] }],
      onSave: async o => {
        let s;
        try { s = await Sync.copy(o.d); } catch { return toast('That copy could not be loaded. Nothing was changed.'); }
        commit(() => { S = s; }, 'Earlier copy restored.');
      },
    });
  },
  'set-next'() {
    grab();
    if (step < 5) { step++; return drawSetup(true); }
    const signIn = Sync.me.ready && !Sync.me.user;
    if (!finishSetup() || !signIn) return; // the planner is stored here before leaving for Google
    if (navigator.onLine) Sync.signIn(); else toast('You’re offline. Your planner is saved on this device, and you can sign in later.');
  },
  'set-skip'() { grab(); finishSetup(); },
  'set-back'() { grab(); step--; drawSetup(true); },
  'set-chip'(d) { const l = draft[d.k]; draft[d.k] = l.includes(d.v) ? l.filter(x => x !== d.v) : [...l, d.v]; drawSetup(); document.querySelector(`#setup [data-v="${CSS.escape(d.v)}"]`)?.focus(); },
  'set-own'(d) { const v = $('#own').value.trim(); if (v && !draft[d.k].includes(v)) draft[d.k].push(v); drawSetup(); $('#own').focus(); },
};

/* ---------- files ---------- */
function pick(accept, multiple, done) {
  const i = $('#file');
  i.accept = accept; i.multiple = multiple; i.value = '';
  i.onchange = async () => { if (i.files.length) try { await done([...i.files]); } catch { toast('That file could not be opened. Try a JPG or PNG.'); } };
  i.click();
}
function shrink(file, max) {
  return new Promise((ok, no) => {
    const u = URL.createObjectURL(file), img = new Image();
    img.onerror = () => { URL.revokeObjectURL(u); no(new Error('image')); };
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = Math.max(1, Math.round(img.width * r)); c.height = Math.max(1, Math.round(img.height * r));
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      ok(c.toDataURL('image/jpeg', .78));
    };
    img.src = u;
  });
}
function download(name, type, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- setup wizard ---------- */
let draft = null, step = 0;
// Answers are kept on the device as they are given, so leaving halfway loses nothing.
function keepDraft() {
  const { name, word, vision, areas, habits, goalText, theme, currency, verse } = draft;
  try { localStorage.setItem(KEY.draft, JSON.stringify({ step, name, word, vision, areas, habits, goalText, theme, currency, verse })); } catch { /* no room: setup still works */ }
}
function resumeDraft() {
  let r;
  try { r = JSON.parse(localStorage.getItem(KEY.draft)); } catch { return; }
  if (!r || typeof r !== 'object') return;
  const texts = x => Array.isArray(x) && x.every(v => typeof v === 'string');
  for (const k of ['name', 'word', 'vision']) if (typeof r[k] === 'string') draft[k] = r[k];
  for (const k of ['areas', 'habits']) if (texts(r[k])) draft[k] = r[k];
  if (texts(r.goalText) && r.goalText.length === 3) draft.goalText = r.goalText;
  if (Object.hasOwn(THEMES, r.theme)) draft.theme = r.theme;
  if (/^[A-Z]{3}$/.test(r.currency)) draft.currency = r.currency;
  if (typeof r.verse === 'boolean') draft.verse = r.verse;
  if (Number.isInteger(r.step) && r.step > 0 && r.step < 6) step = r.step;
}
function startSetup() {
  draft = { ...blank(), areas: ['Faith', 'Family', 'Health', 'Money'], habits: ['Prayer and Bible time', 'Exercise', 'Plan tomorrow'], goalText: ['', '', ''] };
  step = 0;
  resumeDraft();
  hideToast();
  $('#app').inert = true;
  $('#setup').hidden = false;
  drawSetup(true);
  if (step) toast('Welcome back. Your answers are still here.');
}
function endSetup() { draft = null; $('#setup').hidden = true; $('#app').inert = false; }
function grab() {
  document.querySelectorAll('#setup [data-d]').forEach(e => { const k = e.dataset.d; draft[k] = k === 'verse' ? !!e.value : e.value.trim(); });
  document.querySelectorAll('#setup [data-g]').forEach(e => { draft.goalText[e.dataset.g] = e.value.trim(); });
}
function drawSetup(move) {
  const y = draft.year;
  const input = (at, l, ph, v) => `<label class="field"><span>${l}</span><input ${at} maxlength="120" placeholder="${ph}" value="${esc(v)}"></label>`;
  const chips = (k, all) => `<div class="filters">${[...new Set([...all, ...draft[k]])].map(v => `<button type="button" class="chip" data-act="set-chip" data-k="${k}" data-v="${esc(v)}" aria-pressed="${draft[k].includes(v)}">${esc(v)}</button>`).join('')}</div>
    <div class="quick"><input id="own" maxlength="60" placeholder="Add your own" aria-label="Add your own"><button type="button" class="btn" data-act="set-own" data-k="${k}" aria-label="Add">${ic('plus')}</button></div>`;
  const [t, s, body] = [
    () => ['Welcome to<br>Intentional ME.', `Two minutes now, and you’ll have a planner for ${y} built around your own goals, habits and colours.`, input('data-d="name"', 'What should we call you?', 'Your first name', draft.name)],
    () => ['One word for your year.', 'A word to return to when things get loud, and a sentence about where you are heading.', input('data-d="word"', `My word for ${y}`, 'e.g. Courage, Rest, Focus', draft.word) + `<label class="field"><span>My vision</span><textarea data-d="vision" placeholder="By the end of ${y}, I want to…">${esc(draft.vision)}</textarea></label>`],
    () => ['The parts of your life.', 'Choose the areas you want to be intentional about. You can change them later.', chips('areas', AREAS)],
    () => ['Three goals that matter.', `What would make you proud of ${y}? Numbers and steps can come later.`, ['e.g. Build a safety net', 'e.g. Read 20 books', 'e.g. Run a half marathon'].map((p, i) => input(`data-g="${i}"`, `Goal ${i + 1}`, p, draft.goalText[i])).join('')],
    () => ['Small daily habits.', 'Three to five is plenty. You’ll tick them off each day.', chips('habits', HABITS)],
    () => ['Make it feel like you.', 'Pick your colours and a couple of last details.', `${themes(draft.theme)}<label class="field"><span>Daily Bible verse on my home page</span><select data-d="verse">${opts([['1', 'Yes, please'], ['', 'No, thank you']], draft.verse ? '1' : '')}</select></label><label class="field"><span>My currency</span><select data-d="currency">${currencyOpts(draft.currency)}</select></label>`],
  ][step]();
  paint(draft.theme);
  keepDraft();
  const offer = Sync.me.ready && !Sync.me.user, last = offer && step === 5;
  $('#setup').innerHTML = `<form class="setup" data-form="setup"><div class="steps" role="img" aria-label="Step ${step + 1} of 6">${[0, 1, 2, 3, 4, 5].map(i => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>
    ${step ? '' : '<img class="emblem" src="icons/emblem.webp" alt="" width="190" height="190">'}<h1>${t}</h1><p class="lead">${s}</p>${body}
    <div class="between">${step ? btn('set-back', 'Back') : btn('sample', 'Just look around first')}<button class="btn main">${['Let’s begin', 'Next', 'Next', 'Next', 'Next', last ? 'Save my planner with Google' : 'Open my planner'][step]}</button></div>${last ? `<p class="sm" style="margin-top:26px">Signing in keeps your planner safe if you lose this device or clear your browser. ${link('set-skip', 'Not now')}</p>` : ''}${!step && offer ? `<p class="sm" style="margin-top:26px">Already have a planner? ${link('signin', 'Sign in with Google')}</p>` : ''}</form>`;
  if (move) { hideToast(); $('#setup').scrollTop = 0; $('#setup').querySelector('input,textarea')?.focus(); }
}
function finishSetup() {
  const { goalText, ...s } = draft, old = [mode, S];
  s.habits = s.habits.map(name => ({ id: uid(), name }));
  s.goals = goalText.filter(Boolean).map(title => ({ id: uid(), title, area: '', by: `${s.year}-12-31`, target: 0, unit: '', now: 0, why: '', steps: [] }));
  mode = 'own'; S = s;
  if (!save()) { [mode, S] = old; return false; }
  localStorage.setItem(KEY.mode, 'own');
  localStorage.removeItem(KEY.sample);
  localStorage.removeItem(KEY.draft);
  endSetup();
  location.hash = 'home';
  render();
  window.scrollTo(0, 0);
  return true;
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b) return ACT[b.dataset.act](b.dataset);
  if (e.target.closest('#nav a,#tabs a,.brand') && $('#app').classList.contains('menu')) { $('#app').classList.remove('menu'); render(); }
});
document.addEventListener('submit', e => {
  const f = e.target, { form: k, q, k: list } = f.dataset;
  if (!k) return;
  e.preventDefault();
  if (k === 'setup') return $('#own')?.value.trim() ? ACT['set-own']({ k: step === 2 ? 'areas' : 'habits' }) : ACT['set-next']();
  if (k === 'close') return toast('Day closed. Rest well.');
  const v = f.elements.v.value.trim();
  if (!v) return;
  commit(() => {
    if (k === 'quick') S.tasks.push({ id: uid(), title: v, area: '', due: today(), priority: 'medium', status: 'todo', repeat: 'none', notes: '', doneAt: '' });
    else if (k === 'mile') editRoad()[q].items.push({ id: uid(), text: v, done: false });
    else if (list === 'habits') S.habits.push({ id: uid(), name: v });
    else if (!S.areas.includes(v)) S.areas.push(v);
  });
  $(`[data-form=${k}]${q ? `[data-q="${q}"]` : ''}${list ? `[data-k="${list}"]` : ''} [name=v]`)?.focus();
});
// Text fields store as you type and don't redraw, so the cursor and the next click are never lost.
document.addEventListener('input', e => {
  const el = e.target, d = el.dataset;
  if (draft && el.closest('#setup')) { grab(); return keepDraft(); }
  if (d.filter) { filter[d.filter] = el.value; return drawTasks(); }
  if (d.top) { const t = S.top3[d.top] = top3(d.top); t[d.i].text = el.value.replace(/\n/g, ' '); if (el.tagName === 'TEXTAREA') fit(el); return save(); }
  if (d.day) { (S.days[today()] ||= {})[d.day] = el.value; return save(); }
  if (d.rhythm) { if (d.rhythm === 'text' || el.value) { S.rhythm[d.i][d.rhythm] = el.value; save(); } return; }
  if (d.remind) { if (el.value) { S.remind[d.remind] = el.value; save(); } return; }
  if (d.set) { S[d.set] = d.set === 'year' ? +el.value : d.set === 'verse' ? !!el.value : el.value; save(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.top textarea')) { e.preventDefault(); e.target.blur(); } });
window.addEventListener('hashchange', () => {
  $('#app').classList.remove('menu');
  weekOf = monthOf = null;
  render();
  window.scrollTo(0, 0);
  if (!draft) $('#main').focus({ preventScroll: true });
});
// Keep a second open tab in step, and roll over to the new day when the app is reopened.
window.addEventListener('storage', e => { if (e.key === KEY[mode] && e.newValue && !draft) { if (dlg.open) { stale = true; return; } const s = read(KEY[mode]); if (s) { S = s; render(); } } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && drawnDay !== today() && !draft && !dlg.open) render(); });

/* ---------- start ---------- */
(() => {
  const own = read(KEY.own), stored = localStorage.getItem(KEY.own);
  if (!own && stored) try { localStorage.setItem(KEY.damaged, stored); } catch { /* no room for a copy */ }
  if (own) localStorage.removeItem(KEY.draft);
  const back = new URLSearchParams(location.search).get('signin');
  if (back) history.replaceState(null, '', location.pathname + location.hash);
  const greet = () => {
    if (back === 'failed') toast('Sign-in didn’t finish. Please try again.');
    else if (back === 'ok' && Sync.me.user && Sync.me.state === 'idle') toast('You’re signed in. Your planner now saves to your account.');
  };
  if (localStorage.getItem(KEY.mode) === 'sample') { mode = 'sample'; S = read(KEY.sample) || sample(); render(); Sync.start().then(() => { if (!dlg.open) render(); }); }
  else if (own) { S = own; render(); Sync.start().then(() => { if (!dlg.open && !document.activeElement?.matches('main input, main textarea, main select')) render(); greet(); }); }
  else {
    // Nothing on this device: look for a planner in the account before offering setup.
    mode = 'sample'; S = sample(); render();
    $('#setup').hidden = false; $('#app').inert = true;
    Sync.start().then(() => {
      const saved = read(KEY.own);
      if (saved) { localStorage.removeItem(KEY.draft); endSetup(); mode = 'own'; S = saved; localStorage.setItem(KEY.mode, 'own'); render(); } else startSetup();
      greet();
    });
  }
  navigator.storage?.persist?.().catch(() => {}); // ask the browser not to clear this app's data
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
