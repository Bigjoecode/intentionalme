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
const MONTH = { month: 'long', year: 'numeric' };
const pct = (a, b) => b > 0 ? Math.max(0, Math.min(100, Math.round(a / b * 100))) : 0;
const num = n => Number(n).toLocaleString('en', { maximumFractionDigits: 2 });
const sum = a => a.reduce((t, x) => t + x.amount, 0);
const symbol = c => {
  try { return new Intl.NumberFormat('en', { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find(p => p.type === 'currency').value; }
  catch { return c; }
};
const cash = n => { const s = symbol(S.currency); return (n < 0 ? '−' : '') + s + (s.length > 2 ? ' ' : '') + num(Math.abs(n)); };
const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`; };
const epochDay = d => Math.round(day(d) / 864e5);
const daily = (list, salt = 0) => list.length ? list[((epochDay(today()) + salt) % list.length + list.length) % list.length] : null;
const yearDay = d => Math.round((day(d) - new Date(day(d).getFullYear(), 0, 1)) / 864e5);
const shiftMonth = (m, n) => { const x = day(m + '-01'); x.setMonth(x.getMonth() + n); return iso(x).slice(0, 7); };
const daysIn = m => new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();

const ICON = {
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0',
  install: 'M12 3v11M8 10l4 4 4-4M5 17v3h14v-3',
  home: 'M3 11 12 3l9 8M5 9.5V21h5v-6h4v6h5V9.5',
  planner: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 14h2M14 14h2M8 17h2',
  vision: 'M4 4h16v16H4zM4 17l5-5 4 4 3-3 4 4M15 8.5v.1',
  goals: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 11.5v1',
  today: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  spirit: 'M12 3v18M7 8h10',
  growth: 'M12 21v-8M12 13c0-4 3-6 7-6 0 4-3 6-7 6zM12 13c0-3-2-5-6-5 0 3 2 5 6 5z',
  wellness: 'M12 20S4 15 4 9a4 4 0 0 1 8-1.5A4 4 0 0 1 20 9c0 6-8 11-8 11zM7 11h2.5l1.5-2.5 2 5 1.5-2.5H17',
  money: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M15 9c-1-2-6-2-6 .5s6 1.5 6 4.5-5 2.5-6 .5M12 6v12',
  time: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2',
  journal: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6',
  affirm: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 3v3M17.5 4.5h3',
  progress: 'M4 20h16M7 16v-4M12 16V8M17 16V5',
  word: 'M3 18 7.5 6 12 18M4.8 14h5.4M17.5 11a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M20 11v7',
  reading: 'M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5zM12 6v14.5',
  boundaries: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  wins: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M9.5 17h5',
  reset: 'M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4',
  ideas: 'M9 18h6M10 21h4M8.5 15a6.5 6.5 0 1 1 7 0v3h-7z',
  space: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21c1-4 4.5-6 8-6s7 2 8 6',
  book: 'M4 5h16v11H11l-4 4v-4H4zM8 9h8M8 12h5',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  tasks: 'M20 12v8H4V4h12M8 11l4 4 9-10',
  pen: 'M4 20l1-5L16 4l4 4L9 19z',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  up: 'M5 15l7-7 7 7',
  down: 'M5 9l7 7 7-7',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  speak: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11',
  print: 'M7 9V4h10v5M7 17H4v-8h16v8h-3M7 14h10v6H7z',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4',
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;

// The 18 sections, grouped into the five experiences. [title, subtitle, experience]
const SECTIONS = {
  planner: ['My 2027 Planner', 'Plan my year', 'planning'],
  vision: ['My Vision Board', 'Visualise my dreams', 'vision'],
  goals: ['My Goals', 'Set and track goals', 'vision'],
  today: ['Daily Intentions', 'Plan my day', 'living'],
  spirit: ['My Spiritual Growth', 'Grow in God', 'growth'],
  growth: ['Personal Growth', 'Develop myself', 'growth'],
  wellness: ['Health & Wellness', 'Care for myself', 'living'],
  money: ['Financial Goals', 'Manage my finances', 'planning'],
  time: ['Time Management', 'Manage my priorities', 'planning'],
  journal: ['My Journal', 'Write and reflect', 'reflection'],
  affirm: ['Daily Affirmations', 'Speak life', 'living'],
  progress: ['My Progress', 'Track my growth', 'reflection'],
  word: ['Word of the Day', 'Learn and think', 'growth'],
  reading: ['My Reading Corner', 'Books for the year', 'growth'],
  boundaries: ['Boundaries & Priorities', 'Protect what matters', 'vision'],
  wins: ['My Achievements', 'Celebrate my wins', 'reflection'],
  reset: ['Monthly Reset', 'Begin each month well', 'planning'],
  ideas: ['Idea Parking Lot', 'Park it for later', 'planning'],
};
SECTIONS.planner[0] = `My ${EDITION} Planner`;
const DEFAULT_TILES = Object.keys(SECTIONS).slice(0, 12);
const EXPERIENCES = [['vision', 'Vision', 'Know what you want'], ['planning', 'Planning', 'Decide how to achieve it'], ['growth', 'Growth', 'Develop yourself'], ['living', 'Living', 'Practise intentional daily habits'], ['reflection', 'Reflection', 'Measure your progress']];
const TABS = [['home', 'Home'], ['vision', 'Vision'], ['goals', 'Goals'], ['planner', 'Planner'], ['space', 'My Space']];
const PAGES = { home: 'Home', space: 'My Space', settings: 'My settings', book: 'Book a session', ...Object.fromEntries(Object.entries(SECTIONS).map(([k, v]) => [k, v[0]])) };
// Addresses from the earlier version still work.
const ALIAS = { week: 'planner/week', roadmap: 'planner/seasons', habits: 'time/habits', tasks: 'time/priorities', reviews: 'progress/reviews' };
const GOAL_KINDS = ['Personal', 'Spiritual', 'Financial', 'Career', 'Family', 'Health'];
const WIN_KINDS = [['milestone', 'Milestone'], ['goal', 'Goal completed'], ['skill', 'New skill'], ['breakthrough', 'Breakthrough'], ['proud', 'Proud moment']];
const MOODS = [['1', '😞'], ['2', '😕'], ['3', '😐'], ['4', '🙂'], ['5', '😄']];
// Home widgets: [name, description, icon, page it opens, sizes it allows]. s = 1 column, m = 2, l = full width.
const WIDGETS = {
  today3: ['Top three', 'Today’s three priorities', 'today', 'today', ['m', 'l']],
  todo: ['To-do today', 'Tasks due today, with quick add', 'tasks', 'time/priorities', ['m', 'l']],
  habits: ['Habits', 'Tick off today’s habits', 'wellness', 'time/habits', ['m', 'l']],
  timeline: ['Day timeline', 'Your timetable, with a now marker', 'time', 'time', ['m', 'l']],
  focus: ['Focus timer', '25-minute focus sessions', 'time', 'time', ['s', 'm']],
  countdown: ['Year progress', `How far into ${EDITION} you are`, 'planner', 'planner', ['s', 'm']],
  water: ['Water', 'Glasses of water today', 'wellness', 'wellness', ['s']],
  bible: ['Bible reading', 'Today’s chapter and streak', 'spirit', 'spirit', ['s', 'm']],
  goals: ['Goals', 'Progress rings for your goals', 'goals', 'goals', ['m', 'l']],
  vision: ['Vision board', 'Your dreams in pictures', 'vision', 'vision', ['m', 'l']],
  calendar: ['Calendar', 'This month and the dates ahead', 'planner', 'planner/month', ['m', 'l']],
  word: ['Word of the day', 'A new word, every day', 'word', 'word', ['s', 'm']],
  thought: ['Thought for the day', 'A short daily push', 'affirm', 'word', ['s', 'm']],
  verse: ['Verse of the day', 'Scripture for today', 'spirit', 'spirit', ['s', 'm']],
  affirm: ['Affirmation', 'Today’s declaration', 'affirm', 'affirm', ['m', 'l']],
  mood: ['Mood', 'How your week has felt', 'journal', 'journal', ['s', 'm']],
  journal: ['Quick journal', 'A line about today', 'journal', 'journal', ['m', 'l']],
  money: ['Money this month', 'In, out and left over', 'money', 'money', ['s', 'm']],
  selfcare: ['Self-care', 'Today’s self-care list', 'wellness', 'wellness', ['s', 'm']],
  wins: ['Achievements', 'Your latest wins', 'wins', 'wins', ['s', 'm']],
  reminder: ['Daily reminder', 'Busy is not productive', 'affirm', 'affirm', ['m', 'l']],
  heatmap: ['Habit heatmap', 'A year of habits at a glance', 'progress', 'progress', ['l']],
  shortcuts: ['Sections', 'Shortcuts to your sections', 'home', 'space/dashboard', ['l']],
};
const DEFAULT_WIDGETS = [['today3', 'm'], ['habits', 'm'], ['shortcuts', 'l'], ['countdown', 's'], ['focus', 's'], ['water', 's'], ['bible', 's'], ['timeline', 'm'], ['goals', 'm'], ['vision', 'm'], ['calendar', 'm'], ['word', 'm'], ['mood', 's'], ['money', 's'], ['heatmap', 'l']];
const defaultWidgets = () => DEFAULT_WIDGETS.map(([k, size], i) => ({ id: 'w' + i, k, size }));
const FOCUS = { focus: 25 * 60, break: 5 * 60 };
const WATER = 8;

/* ---------- state ---------- */
// Sample data has its own key, so exploring can never overwrite a real planner.
const KEY = { device: 'intentionalme.device', own: 'intentionalme.planner', sample: 'intentionalme.sample', mode: 'intentionalme.mode', damaged: 'intentionalme.planner.damaged', link: 'intentionalme.link', draft: 'intentionalme.setup', nudge: 'intentionalme.nudge', pass: 'intentionalme.pass', mycode: 'intentionalme.mycode' };

function guessCurrency() {
  const z = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const known = { 'Africa/Lagos': 'NGN', 'Europe/London': 'GBP', 'Africa/Accra': 'GHS', 'Africa/Nairobi': 'KES', 'Africa/Johannesburg': 'ZAR' };
  return known[z] || (z.startsWith('Europe/') ? 'EUR' : 'USD');
}
function blank() {
  return {
    v: 1, name: '', photo: '', word: '', vision: '', year: EDITION,
    currency: guessCurrency(), theme: 'layers', look: 'dark', verse: true, areas: [], habits: [], habitLog: {},
    rhythm: RHYTHM.map(([time, text]) => ({ id: uid(), time, text })),
    tasks: [], top3: {}, days: {}, focus: {}, goals: [], money: [], moneyGoal: null, budget: {}, board: [], roadmap: {}, reviews: [], ideas: [],
    lastBackup: '', remind: ['06:30', '21:00'], remindOn: [true, true], colours: false, paid: [],
    // Added in the 2027 edition. Starter lists use fixed ids so two devices never duplicate them.
    tiles: [...DEFAULT_TILES], journal: {}, affirm: AFFIRMATIONS.map((text, i) => ({ id: 'a' + i, text })), said: {},
    prayers: [], bible: 'proverbs', readLog: [], scriptures: [], growth: [], books: [],
    selfcare: SELFCARE.map((name, i) => ({ id: 's' + i, name })), careLog: {}, appts: [],
    bounds: { attention: '', stop: '', distract: '', limits: '' }, wins: [], resets: {}, events: [],
    widgets: defaultWidgets(), water: {}, sessions: {},
  };
}
function sample() {
  const t = today(), s = blank();
  const task = (title, area, off, priority, x) => ({ id: uid(), title, area, due: plus(t, off), priority, status: 'todo', repeat: 'none', notes: '', doneAt: '', ...x });
  const goal = (title, area, why, x) => ({ id: uid(), title, area, why, by: `${s.year}-12-31`, target: 0, unit: '', now: 0, steps: [], ...x });
  Object.assign(s, {
    name: 'Ada', word: 'Intentional', vision: 'A calm, focused year: healthy, present at home and proud of my work.', currency: 'NGN',
    areas: ['Personal', 'Spiritual', 'Family', 'Health', 'Career', 'Financial'],
    habits: ['Prayer and Bible time', 'Exercise', 'Read for 20 minutes', 'Phone-free first hour', 'Plan tomorrow'].map(name => ({ id: uid(), name })),
    tasks: [
      task('Finish the design course lesson', 'Personal', -1, 'medium'),
      task('Send quote to the bakery client', 'Career', 0, 'high'),
      task('Book an eye test', 'Health', 0, 'low'),
      task('Evening walk', 'Health', 0, 'low', { repeat: 'daily' }),
      task('Call Dad', 'Family', 0, 'medium', { status: 'done', doneAt: t }),
      task('Prepare small group notes', 'Spiritual', 1, 'medium'),
      task('Renew the car papers', 'Financial', 2, 'high'),
      task('Plan next month’s content', 'Career', 3, 'medium'),
    ],
    goals: [
      goal('Build a ₦1,500,000 safety net', 'Financial', 'So a surprise never becomes a crisis.', { target: 1500000, now: 525000, unit: 'naira' }),
      goal('Read 20 books', 'Personal', 'To keep my mind growing.', { target: 20, now: 6, unit: 'books' }),
      goal('Read the New Testament', 'Spiritual', 'To know God’s word for myself.', { target: 260, now: 84, unit: 'chapters' }),
      goal('Finish a half marathon', 'Health', 'To prove to myself that I can.', { steps: [['Run 5 km', true], ['Run 10 km', true], ['Run 15 km', false], ['Race day', false]].map(([text, done]) => ({ text, done })) }),
      goal('Weekly date night', 'Family', 'Because we matter.', { target: 52, now: 19, unit: 'dates' }),
    ],
    moneyGoal: { target: 1500000, from: plus(t, -90) },
    budget: { Food: 100000, Transport: 50000, Fun: 30000 },
    board: [['Work I am proud of', 'bold', ''], ['A home full of laughter', 'soft', ''], ['Two weeks in Zanzibar', 'accent', 'September'], ['Strong, rested and at peace', 'second', '']].map(([text, bg, caption]) => ({ id: uid(), text, bg, caption, img: '' })),
    ideas: [{ id: uid(), title: 'Start a podcast', what: '', away: 'Growing my client base', status: 'parked', date: plus(t, -5) }],
    reviews: [{ id: uid(), kind: 'week', period: plus(monday(t), -7), score: 8, a: ['Won a new client and moved four times.', '', '', ''] }],
    books: [
      { id: uid(), title: 'Atomic Habits', author: 'James Clear', status: 'done', lesson: 'Make it obvious, easy and satisfying.', end: plus(t, -20) },
      { id: uid(), title: 'The Ruthless Elimination of Hurry', author: 'John Mark Comer', status: 'reading', lesson: '', end: '' },
      { id: uid(), title: 'Deep Work', author: 'Cal Newport', status: 'want', lesson: '', end: '' },
    ],
    wins: [{ id: uid(), date: plus(t, -10), kind: 'milestone', text: 'Ran my first 10 km' }, { id: uid(), date: plus(t, -3), kind: 'proud', text: 'Said no to a project that didn’t fit' }],
    prayers: [{ id: uid(), date: plus(t, -2), kind: 'request', text: 'Wisdom for the new contract', answered: '' }, { id: uid(), date: plus(t, -1), kind: 'journal', text: 'Thank you for strength this week.', answered: '' }],
    growth: [{ id: uid(), kind: 'skill', title: 'Public speaking', note: 'Toastmasters on Tuesdays', done: false, date: t }, { id: uid(), kind: 'challenge', title: '30 days without social media before noon', note: '', done: false, date: t }, { id: uid(), kind: 'lesson', title: 'Busy is not the same as fruitful', note: '', done: false, date: plus(t, -4) }],
    events: [{ id: uid(), date: `${s.year}-01-01`, title: 'New Year’s Day', note: '' }, { id: uid(), date: plus(t, 9), title: 'Mum’s birthday', note: '' }],
    appts: [{ id: uid(), date: plus(t, 12), time: '10:00', title: 'Dentist check-up', note: '' }],
    bounds: { attention: 'My health, my family and my top three goals.', stop: 'Late-night scrolling.', distract: 'Notifications during deep work.', limits: 'No work calls after 7 pm.' },
  });
  s.top3[t] = [{ text: 'Send the quote before noon', done: true }, { text: 'Draft chapter two of my guide', done: false }, { text: 'Gym at 6 pm', done: false }];
  s.days[t] = { intent: 'Be fully present at dinner tonight.' };
  s.focus[monday(t)] = ['Win two new clients', 'Move three times', 'One screen-free evening'];
  s.journal[plus(t, -1)] = { text: 'A full day, but a good one. The client call went better than I feared.', thanks: 'Dad’s voice, a quiet morning, fresh mangoes', mood: '4' };
  ['3', '4', '', '5', '3', '4'].forEach((mood, i) => { if (mood && i !== 5) s.journal[plus(t, -6 + i)] ||= { text: '', thanks: '', mood }; });
  s.water[t] = 5;
  s.sessions[t] = 2;
  s.roadmap[s.year] = [['Safety net at ₦600,000', 'Launch the new offer', 'Read 5 books'], ['Reach 25 clients', 'Run 10 km'], ['Family holiday'], [`Plan ${s.year + 1}`]]
    .map((q, i) => ({ name: SEASONS[i], items: q.map((text, j) => ({ id: uid(), text, done: !i && !j })) }));
  for (let i = 0; i < 160; i++) s.habitLog[plus(t, -i)] = s.habits.filter((h, j) => i === 0 ? j === 0 || j === 3 : (i * 7 + j * 3) % 5 < 3).map(h => h.id);
  for (let i = 1; i < 9; i++) if (i % 3) s.readLog.push(plus(t, -i));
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
  const dated = x => ({ date: isDate(x.date) ? x.date : today() });
  s.photo = pic(s.photo);
  s.theme = { sunset: 'terracotta' }[s.theme] || s.theme; // an early palette name
  s.theme = Object.hasOwn(THEMES, s.theme) ? s.theme : 'brand';
  s.look = one(s.look, ['auto', 'light', 'dark'], 'auto');
  s.bible = Object.hasOwn(PLANS, s.bible) ? s.bible : 'proverbs';
  s.year = Math.round(n(s.year)) || EDITION;
  if (!/^[A-Z]{3}$/.test(s.currency)) s.currency = 'USD';
  s.areas = s.areas.map(String);
  s.tiles = [...new Set(s.tiles.filter(k => Object.hasOwn(SECTIONS, k)))];
  s.readLog = [...new Set(s.readLog.filter(isDate))];
  s.remind = ['06:30', '21:00'].map((d, i) => isTime(s.remind[i]) ? s.remind[i] : d);
  s.remindOn = [0, 1].map(i => !Array.isArray(s.remindOn) || s.remindOn[i] !== false);
  s.paid = [...new Set(s.paid.map(Number).filter(y => Number.isInteger(y) && y >= 2027 && y < 2100))]; // years unlocked with a code
  s.colours = raw.colours === true; // has chosen colours (setup or the one-time picker)
  if (!isDate(s.lastBackup)) s.lastBackup = '';
  s.bounds = Object.fromEntries(['attention', 'stop', 'distract', 'limits'].map(k => [k, typeof s.bounds[k] === 'string' ? s.bounds[k] : '']));
  rows('habits', () => ({}));
  rows('selfcare', () => ({}));
  rows('affirm', x => ({ text: String(x.text || '') }));
  rows('rhythm', x => ({ time: isTime(x.time) ? x.time : '09:00' }));
  rows('tasks', x => ({ due: isDate(x.due) ? x.due : '', doneAt: isDate(x.doneAt) ? x.doneAt : '', priority: one(x.priority, ['high', 'medium', 'low'], 'medium'), status: one(x.status, ['todo', 'doing', 'waiting', 'done', 'dropped'], 'todo'), repeat: one(x.repeat, ['none', 'daily', 'weekdays', 'weekly', 'monthly'], 'none') }));
  rows('goals', x => ({ target: n(x.target), now: n(x.now), by: isDate(x.by) ? x.by : '', steps: (Array.isArray(x.steps) ? x.steps : []).filter(obj) }));
  rows('money', x => ({ type: one(x.type, ['in', 'out'], 'out'), amount: n(x.amount), cat: String(x.cat || 'Other'), date: isDate(x.date) ? x.date : today() }));
  rows('board', x => ({ img: pic(x.img) }));
  rows('reviews', x => ({ kind: one(x.kind, ['week', 'month', 'year'], 'week'), score: n(x.score), period: isDate(x.period) ? x.period : today(), a: Array.isArray(x.a) ? x.a : [] }));
  rows('ideas', x => ({ date: isDate(x.date) ? x.date : today() }));
  rows('prayers', x => ({ ...dated(x), kind: one(x.kind, ['journal', 'request'], 'journal'), answered: isDate(x.answered) ? x.answered : '' }));
  rows('scriptures', () => ({}));
  rows('growth', x => ({ ...dated(x), kind: one(x.kind, ['lesson', 'skill', 'challenge'], 'lesson'), done: !!x.done }));
  rows('books', x => ({ status: one(x.status, ['want', 'reading', 'done'], 'want'), end: isDate(x.end) ? x.end : '' }));
  rows('appts', x => ({ ...dated(x), time: isTime(x.time) ? x.time : '' }));
  rows('wins', x => ({ ...dated(x), kind: one(x.kind, WIN_KINDS.map(k => k[0]), 'milestone') }));
  rows('events', dated);
  rows('widgets', x => ({ k: Object.hasOwn(WIDGETS, x.k) ? x.k : '', size: one(x.size, ['s', 'm', 'l'], 'm') }));
  s.widgets = s.widgets.filter(w => w.k);
  dict('water', v => Number.isInteger(v) && v >= 0);
  dict('sessions', v => Number.isInteger(v) && v >= 0);
  dict('habitLog', Array.isArray);
  dict('said', Array.isArray);
  dict('careLog', Array.isArray);
  dict('days', obj);
  dict('journal', obj);
  dict('resets', obj);
  dict('budget', v => Number.isFinite(+v) && +v > 0);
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
  if (mode === 'own' && access().state === 'locked') {
    S = read(KEY.own) || S; // keep what's stored; the change is dropped
    renewSheet();
    render();
    return false;
  }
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
const goalAvg = (l = S.goals) => l.length ? Math.round(l.reduce((a, g) => a + goalPct(g), 0) / l.length) : 0;
const inMonth = m => S.money.filter(x => x.date.startsWith(m));
const total = (l, type) => sum(l.filter(x => x.type === type));
const road = () => S.roadmap[S.year] || SEASONS.map(name => ({ name, items: [] }));
const careKept = d => (S.careLog[d] || []).filter(id => S.selfcare.some(c => c.id === id)).length;
const wrote = d => !!(S.journal[d] && (S.journal[d].text || S.journal[d].thanks || '').trim());
function runOf(has) {
  let d = today(), n = 0;
  if (!has(d)) d = plus(d, -1);
  while (has(d)) { n++; d = plus(d, -1); }
  return n;
}
const streak = id => runOf(x => (S.habitLog[x] || []).includes(id));
// Share of habits kept over the days from `from` to `to` (inclusive), never counting the future.
function habitRate(from, to) {
  let days = 0, ticks = 0;
  for (let d = from; d <= to && d <= today(); d = plus(d, 1)) { days++; ticks += kept(d); }
  return pct(ticks, days * S.habits.length);
}
function reading(d) {
  const [name, books] = PLANS[S.bible];
  if (S.bible === 'proverbs') return `Proverbs ${day(d).getDate()}`;
  const list = books.flatMap(([b, n]) => Array.from({ length: n }, (_, i) => `${b} ${i + 1}`));
  return list[yearDay(d) % list.length] || name;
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
// Numbers for a month ("2027-03") or a whole year ("2027").
function stats(p) {
  const y = p.length === 4, from = y ? `${p}-01-01` : `${p}-01`, to = y ? `${p}-12-31` : `${p}-${pad(daysIn(p))}`;
  const m = S.money.filter(x => x.date.startsWith(p));
  return {
    tasks: S.tasks.filter(x => x.status === 'done' && x.doneAt.startsWith(p)).length,
    habits: habitRate(from, to),
    in: total(m, 'in'), out: total(m, 'out'),
    journal: Object.keys(S.journal).filter(d => d.startsWith(p) && wrote(d)).length,
    bible: S.readLog.filter(d => d.startsWith(p)).length,
    prayers: S.prayers.filter(x => x.date.startsWith(p)).length,
    answered: S.prayers.filter(x => x.answered.startsWith(p)).length,
    books: S.books.filter(b => b.status === 'done' && b.end.startsWith(p)),
    wins: S.wins.filter(w => w.date.startsWith(p)).sort((a, b) => a.date.localeCompare(b.date)),
    goals: goalAvg(), done: S.goals.filter(g => goalPct(g) >= 100).length,
  };
}
function countdown() {
  const t = today(), until = Math.round((new Date(S.year, 0, 1) - day(t)) / 864e5);
  const len = Math.round((new Date(S.year + 1, 0, 1) - new Date(S.year, 0, 1)) / 864e5);
  if (until > 0) return { big: until, text: `day${until > 1 ? 's' : ''} until ${S.year}`, p: 0 };
  const n = yearDay(t) + 1;
  return t.startsWith(String(S.year)) ? { big: n, text: `Day ${n} of ${len} · ${len - n} to go`, p: pct(n, len) } : { big: S.year, text: 'Your year in review', p: 100 };
}

/* ---------- components ---------- */
const btn = (act, label, icon, cls = '', data = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${data}>${icon ? ic(icon) : ''}${label}</button>`;
const link = (act, label, data = '') => `<button type="button" class="link" data-act="${act}" ${data}>${label}</button>`;
const check = (act, on, label, data, cls = '') => `<button type="button" class="check ${cls}" data-act="${act}" ${data} aria-pressed="${!!on}" aria-label="${esc(label)}">${ic('check')}</button>`;
const bar = p => `<div class="bar" aria-hidden="true"><i style="width:${p}%"></i></div>`;
const ring = (p, label, cls = '') => `<div class="ring ${cls}"><svg viewBox="0 0 80 80" aria-hidden="true"><circle class="a" cx="40" cy="40" r="34"/>${p ? `<circle class="z" cx="40" cy="40" r="34" pathLength="100" stroke-dasharray="${p} 100"/>` : ''}</svg><span>${label ?? p + '%'}</span></div>`;
const xp = p => SECTIONS[p] ? EXPERIENCES.find(e => e[0] === SECTIONS[p][2])[1] : '';
const head = (t, lead, extra = '', eyebrow = '') => `<header class="phead">${eyebrow ? `<span class="pill-label">${eyebrow}</span>` : ''}<h1 class="display">${t}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${extra ? `<div class="row">${extra}</div>` : ''}</header>`;
// Lower-cases the first letter only, so “God” and names keep their capitals.
const lower = s => s && s[0].toLowerCase() + s.slice(1);
const sec = (k, lead, extra) => head(`${esc(SECTIONS[k][0])}<span class="dim">, ${esc(lower(SECTIONS[k][1]))}</span>`, lead, extra, xp(k));
const stat = (l, v, s, cls = '') => `<div class="stat ${cls}"><p>${l}</p><div class="num">${v}</div><p>${s || ''}</p></div>`;
const card = (title, body, cls = '', action = '') => `<article class="card ${cls}">${title ? `<div class="between"><h2>${title}</h2>${action}</div>` : ''}${body}</article>`;
const empty = t => `<p class="empty">${t}</p>`;
const subnav = (p, items, cur) => `<nav class="subnav" aria-label="${esc(PAGES[p])}">${items.map(([k, l]) => `<a href="#${p}/${k}" ${k === cur ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
const quick = (form, ph, data = '') => `<form class="quick" data-form="${form}" ${data}><input name="v" maxlength="200" required placeholder="${esc(ph)}" aria-label="${esc(ph)}"><button class="btn" aria-label="Add">${ic('plus')}</button></form>`;
const face = big => `<button type="button" class="face ${big ? 'big' : ''}" data-act="photo" aria-label="${S.photo ? 'Change' : 'Add'} my photo" ${S.photo ? `style="background-image:url(${S.photo})"` : ''}>${S.photo ? '' : esc((S.name || 'Me')[0].toUpperCase())}${big ? '' : `<span>${ic('camera')}</span>`}</button>`;
const opts = (l, v) => l.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a)}" ${a === v ? 'selected' : ''}>${esc(b)}</option>`; }).join('');
function currencyOpts(v) {
  const names = new Intl.DisplayNames(['en'], { type: 'currency' });
  const all = Intl.supportedValuesOf ? Intl.supportedValuesOf('currency') : [];
  return opts([...new Set([...TOP_CURRENCIES, v, ...all])].map(c => [c, `${symbol(c)} · ${names.of(c)} (${c})`]), v);
}
const themes = cur => `<div class="themes">${Object.entries(THEMES).map(([k, [n, a, b, , paper, tint]]) => `<button type="button" class="theme" data-act="theme" data-k="${k}" aria-pressed="${k === cur}"><span class="dots"><i style="background:${a}"></i><i style="background:${paper || b}"></i><i style="background:${tint || '#141414'}"></i></span><b>${n}</b></button>`).join('')}</div>`;
const looks = cur => `<div class="filters">${[['auto', 'Match my device'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button type="button" class="chip" data-act="look" data-k="${k}" aria-pressed="${k === cur}">${l}</button>`).join('')}</div>`;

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
function top3Body() {
  const t = top3(today()), ph = ['What matters most today?', 'Then this', 'And this'];
  return `<p class="sm mute">${t.filter(x => x.done && x.text).length} of 3 done</p>
    <div>${t.map((x, i) => `<div class="top ${x.done ? 'done' : ''}"><span class="num">${i + 1}</span><textarea class="t" rows="1" maxlength="160" data-top="${today()}" data-i="${i}" aria-label="Priority ${i + 1}" placeholder="${ph[i]}">${esc(x.text)}</textarea>${check('top-done', x.done, `Priority ${i + 1} done`, `data-i="${i}"`)}</div>`).join('')}</div>`;
}
const topCard = () => card('Today’s top three', top3Body());
function todoCard() {
  const l = todays();
  return card('Today’s to-do list', `<p class="sm mute">${l.filter(t => !isOpen(t)).length} of ${l.length} done</p>
    <div class="list">${l.map(taskRow).join('') || empty('Nothing due today. Add one small thing below.')}</div>${quick('quick', 'Add a to-do for today')}`);
}
function habitList() {
  const log = S.habitLog[today()] || [];
  return `<div class="list">${S.habits.map(h => { const on = log.includes(h.id), n = streak(h.id); return `<div class="item ${on ? 'on' : ''}">${check('habit', on, h.name, `data-id="${esc(h.id)}"`)}<span class="grow">${esc(h.name)}${n ? `<span class="meta">🔥 ${n} day streak</span>` : ''}</span></div>`; }).join('') || empty('No habits yet. Add a few in My settings.')}</div>`;
}
const habitCard = title => card(title, habitList(), '', `<span class="sm mute">${kept(today())} of ${S.habits.length}</span>`);
function careList() {
  const log = S.careLog[today()] || [];
  return `<div class="list">${S.selfcare.map(c => `<div class="item ${log.includes(c.id) ? 'on' : ''}">${check('care', log.includes(c.id), c.name, `data-id="${esc(c.id)}"`)}<span class="grow">${esc(c.name)}</span></div>`).join('') || empty('Add self-care habits in Health & Wellness.')}</div>`;
}
// A vertical day timeline, in the style of visual planners: past blocks fade, the current one glows.
function timeline(max = 99) {
  const d = new Date(), now = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const r = [...S.rhythm].sort((a, b) => a.time.localeCompare(b.time));
  let i = r.findIndex((x, j) => x.time <= now && (r[j + 1]?.time || '24:00') > now), from = Math.max(0, Math.min(i < 0 ? 0 : i - 1, r.length - max));
  return r.length ? `<ol class="timeline">${r.slice(from, from + max).map((x, j) => {
    const k = from + j, next = r[k + 1]?.time || '24:00', st = k === i ? 'now' : x.time < now ? 'past' : '';
    const p = st === 'now' ? pct((+now.slice(0, 2) * 60 + +now.slice(3)) - (+x.time.slice(0, 2) * 60 + +x.time.slice(3)), (+next.slice(0, 2) * 60 + +next.slice(3)) - (+x.time.slice(0, 2) * 60 + +x.time.slice(3))) : 0;
    return `<li class="${st}"><time>${clock(x.time)}</time><span class="node"></span><div><b>${esc(x.text)}</b>${st === 'now' ? `<span class="meta">Now · until ${next === '24:00' ? 'midnight' : clock(next)}</span>${bar(p)}` : ''}</div></li>`;
  }).join('')}</ol>` : empty('No blocks yet. Build your timetable in Time Management.');
}
const rhythmCard = () => card('Today’s timeline', timeline(), 'soft', '<a class="link" href="#time/timetable">Edit</a>');
const moodsHTML = (d, cur) => `<div class="moods">${MOODS.map(([k, f]) => `<button type="button" data-act="mood" data-k="${k}" data-d="${d}" aria-pressed="${cur === k}" aria-label="Mood ${k} of 5">${f}</button>`).join('')}</div>`;
// The planner's year only, January to December, a column per week starting on a Monday.
function heatmap() {
  const t = today(), y = S.year, first = `${y}-01-01`, last = `${y}-12-31`, start = monday(first), cols = [];
  const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  for (let w = 0; plus(start, w * 7) <= last; w++) {
    const cells = [];
    let label = '';
    for (let i = 0; i < 7; i++) {
      const d = plus(start, w * 7 + i);
      if (d.slice(8) === '01' && d >= first && d <= last) label = SHORT[+d.slice(5, 7) - 1];
      if (d < first || d > last) cells.push('<i class="o"></i>');
      else if (d > t) cells.push('<i class="f"></i>');
      else { const p = pct(kept(d), S.habits.length); cells.push(`<i style="--p:${p}%" title="${fdate(d)}: ${p}%"></i>`); }
    }
    cols.push(`<span><b>${label}</b>${cells.join('')}</span>`);
  }
  const note = t < first ? `Starts 1 January ${y}` : `January to December ${y}`;
  return `<div class="heat" role="img" aria-label="Habits kept each day in ${y}">${cols.join('')}</div><div class="between sm mute"><span>${note}</span><span class="legend">Less ${[0, 34, 67, 100].map(p => `<i style="--p:${p}%"></i>`).join('')} More</span></div>`;
}
const speakBtn = t => btn('speak', '', 'speak', 'icon ghost tiny', `data-t="${esc(t)}" aria-label="Hear it"`);
// The focus timer keeps running while you move between pages.
const timer = { mode: 'focus', left: FOCUS.focus, end: 0, running: false };
const mmss = s => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
function focusBody() {
  const p = 100 - pct(timer.left, FOCUS[timer.mode]), n = S.sessions[today()] || 0;
  return `<div class="wcenter"><div class="ring big timer ${timer.running ? 'on' : ''}" data-timer-ring><svg viewBox="0 0 80 80" aria-hidden="true"><circle class="a" cx="40" cy="40" r="34"/><circle class="z" cx="40" cy="40" r="34" pathLength="100" stroke-dasharray="${p} 100"/></svg><span data-timer role="timer">${mmss(timer.left)}</span></div>
    <p class="sm mute">${timer.mode === 'focus' ? 'Focus' : 'Break'} · ${n} session${n === 1 ? '' : 's'} today</p>
    <div class="row">${btn('timer', timer.running ? 'Pause' : 'Start', '', 'main', `data-k="${timer.running ? 'pause' : 'start'}"`)}${btn('timer', '', 'reset', 'icon', 'data-k="reset" aria-label="Reset the timer"')}</div></div>`;
}
const WBODY = {
  today3: () => top3Body(),
  todo: () => { const l = todays(); return `<div class="list">${l.map(taskRow).join('') || empty('Nothing due today.')}</div>${quick('quick', 'Add a to-do… try “tomorrow #Health”')}`; },
  habits: () => habitList(),
  timeline: size => timeline(size === 'l' ? 99 : 5),
  focus: () => focusBody(),
  countdown: () => { const c = countdown(); return `<div class="wcenter">${ring(c.p, `<b>${c.big}</b>`, 'big')}<p class="sm">${esc(c.text)}</p></div>`; },
  water: () => { const n = S.water[today()] || 0; return `<p class="wbig">${n}<span class="dim"> / ${WATER}</span></p><div class="glasses">${Array.from({ length: WATER }, (_, i) => `<button type="button" data-act="water" data-n="${i + 1}" aria-pressed="${i < n}" aria-label="${i + 1} glass${i ? 'es' : ''}"></button>`).join('')}</div><p class="sm mute">${n >= WATER ? 'Well done, fully hydrated.' : 'Tap a glass as you drink.'}</p>`; },
  bible: () => { const t = today(), r = S.readLog.includes(t); return `<p class="eyebrow">${esc(PLANS[S.bible][0])}</p><p class="wbig">${esc(reading(t))}</p><p class="sm mute">${runOf(d => S.readLog.includes(d))} day streak</p><div>${btn('read-today', r ? 'Read ✓' : 'Mark as read', r ? '' : 'check', r ? '' : 'main')}</div>`; },
  goals: size => { const l = S.goals.slice(0, size === 'l' ? 6 : 3); return l.length ? `<div class="grings">${l.map(g => `<a href="#goals" class="gring">${ring(goalPct(g))}<span class="sm">${esc(g.title)}</span></a>`).join('')}</div>` : `${empty('No goals yet.')}<div>${btn('goal', 'Add a goal', 'plus', 'main')}</div>`; },
  vision: size => S.board.length ? `<div class="wboard ${size}">${S.board.slice(0, size === 'l' ? 6 : 4).map(b => visTile(b)).join('')}</div>` : `${empty('Add pictures of the life you are building.')}<div>${btn('pictures', 'Add pictures', 'camera', 'main')}</div>`,
  calendar: size => { const t = today(), up = [...S.events].filter(e => e.date >= t).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3); return `<div class="wcal ${size}">${monthGrid(t.slice(0, 7), true)}<div class="list">${up.map(e => `<button type="button" class="item" data-act="event" data-id="${esc(e.id)}"><span class="datebox"><b>${day(e.date).getDate()}</b>${fdate(e.date, { month: 'short' })}</span><span class="grow b">${esc(e.title)}</span></button>`).join('') || empty('No dates coming up.')}</div></div>`; },
  word: size => { const [w, say, part, mean, ex] = daily(WORDS); return `<p class="wbig serif">${esc(w)}</p><p class="sm mute">/${esc(say)}/ · ${esc(part)} ${speakBtn(w)}</p><p class="sm">${esc(mean)}</p>${size !== 's' ? `<p class="sm mute">“${esc(ex)}”</p>` : ''}`; },
  thought: () => `<blockquote class="wquote">${esc(daily(THOUGHTS, 7))}</blockquote>`,
  verse: () => { const v = daily(VERSES, 3); return `<blockquote class="wquote serif">${esc(v[0])}</blockquote><div class="between"><b class="sm">${esc(v[1])}</b>${link('verse-save', 'Save', `data-t="${esc(v[0])}" data-r="${esc(v[1])}"`)}</div>`; },
  affirm: () => { const a = daily(S.affirm); if (!a) return empty('Write your first affirmation.'); const on = (S.said[today()] || []).includes(a.id); return `<blockquote class="wquote big">${esc(a.text)}</blockquote><div class="row">${btn('affirm-say', on ? 'Declared ✓' : 'I declare it', on ? '' : 'check', on ? '' : 'main', `data-id="${esc(a.id)}"`)}${btn('speak', '', 'speak', 'icon', `data-t="${esc(a.text)}" aria-label="Read it aloud"`)}</div>`; },
  mood: () => { const days = Array.from({ length: 7 }, (_, i) => plus(today(), i - 6)), m = days.map(d => S.journal[d]?.mood).filter(Boolean); return `<div class="week-moods">${days.map(d => { const v = S.journal[d]?.mood; return `<span><i>${v ? MOODS[v - 1][1] : '·'}</i>${fdate(d, { weekday: 'short' }).slice(0, 2)}</span>`; }).join('')}</div><p class="sm mute">${m.length ? `Average ${(m.reduce((a, b) => a + +b, 0) / m.length).toFixed(1)} of 5` : 'Log your mood in the journal.'}</p>${moodsHTML(today(), S.journal[today()]?.mood)}`; },
  journal: () => { const t = today(), e = S.journal[t] || {}; return `${moodsHTML(t, e.mood)}<textarea data-jr="text" data-d="${t}" placeholder="One line about today…">${esc(e.text)}</textarea>`; },
  money: () => { const m = today().slice(0, 7), l = inMonth(m), i = total(l, 'in'), o = total(l, 'out'), top = Math.max(i, o, 1); return `<p class="wbig">${cash(i - o)}</p><p class="sm mute">left over in ${fdate(m + '-01', { month: 'long' })}</p><div class="sm"><div class="between"><span>In</span><b>${cash(i)}</b></div>${bar(pct(i, top))}<div class="between" style="margin-top:8px"><span>Out</span><b>${cash(o)}</b></div>${bar(pct(o, top))}</div>`; },
  selfcare: () => careList(),
  wins: () => `<div class="list">${[...S.wins].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3).map(w => `<div class="item"><span class="grow"><span class="b">🏆 ${esc(w.text)}</span><span class="meta">${fdate(w.date)}</span></span></div>`).join('') || empty('Every win counts. Record your first.')}</div>`,
  reminder: () => `<p class="eyebrow">My daily reminder</p><blockquote class="wquote big">“${esc(REMINDER)}”</blockquote>`,
  heatmap: () => heatmap(),
  shortcuts: () => `<div class="scards">${(S.tiles.length ? S.tiles : DEFAULT_TILES).map(secCard).join('')}</div>`,
};
let editing = false, dragId = null;
function widgetHTML(w, i, all) {
  const [name, , icon, href, sizes] = WIDGETS[w.k], size = sizes.includes(w.size) ? w.size : sizes[0], id = `data-id="${esc(w.id)}"`;
  const ctl = editing ? `<div class="wctl">${sizes.length > 1 ? sizes.map(s => `<button type="button" data-act="widget-size" ${id} data-k="${s}" aria-pressed="${s === size}" aria-label="${{ s: 'Small', m: 'Medium', l: 'Large' }[s]}">${s.toUpperCase()}</button>`).join('') : ''}<button type="button" data-act="widget-move" ${id} data-n="-1" aria-label="Move ${esc(name)} earlier" ${i ? '' : 'disabled'}>${ic('left')}</button><button type="button" data-act="widget-move" ${id} data-n="1" aria-label="Move ${esc(name)} later" ${i < all.length - 1 ? '' : 'disabled'}>${ic('right')}</button><button type="button" class="wx" data-act="widget-x" ${id} aria-label="Remove ${esc(name)}">×</button></div>` : '';
  return `<section class="widget w-${size} wk-${w.k} ${editing ? 'editing' : ''}" data-wid="${esc(w.id)}" ${editing ? 'draggable="true"' : ''} aria-label="${esc(name)}"><header class="whead"><span class="wtitle">${ic(icon)}${esc(name)}</span>${editing ? '<span class="grip" aria-hidden="true">⋮⋮</span>' : `<a class="wlink" href="#${href}" aria-label="Open ${esc(name)}">${ic('arrow')}</a>`}</header><div class="wbody">${WBODY[w.k](size)}</div>${ctl}</section>`;
}
// Plain-English quick add: “Call mum tomorrow #Family !high”.
function parseTask(text) {
  let t = ` ${text} `, due = '', area = '', priority = 'medium', m;
  const take = re => { const x = t.match(re); if (x) t = t.replace(x[0], ' '); return x; };
  if (take(/\s!(high|h|urgent)(?=\s)/i)) priority = 'high';
  else if (take(/\s!(low|l)(?=\s)/i)) priority = 'low';
  else take(/\s!(medium|med|m)(?=\s)/i);
  if ((m = take(/\s#([\p{L}\p{N}-]+)/u))) { const a = m[1].replace(/-/g, ' '); area = [...S.areas, ...GOAL_KINDS].find(x => x.toLowerCase() === a.toLowerCase()) || a[0].toUpperCase() + a.slice(1); }
  const td = today(), names = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const next = w => { let d = plus(td, 1); while (day(d).getDay() !== w) d = plus(d, 1); return d; };
  if (take(/\s(today|tonight)(?=\s)/i)) due = td;
  else if (take(/\s(tomorrow|tmrw?)(?=\s)/i)) due = plus(td, 1);
  else if ((m = take(/\sin (\d{1,3}) days?(?=\s)/i))) due = plus(td, +m[1]);
  else if (take(/\snext week(?=\s)/i)) due = plus(monday(td), 7);
  else if ((m = take(/\s(?:on |next |this )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)(?=\s)/i)) || (m = take(/\son (sun|mon|tue|wed|thu|fri|sat)(?=\s)/i))) due = next(names.indexOf(m[1].slice(0, 3).toLowerCase()));
  return { title: t.replace(/\s+/g, ' ').trim() || text.trim(), due, area, priority };
}
const newTask = p => ({ id: uid(), title: p.title, area: p.area || '', due: p.due || today(), priority: p.priority || 'medium', status: 'todo', repeat: 'none', notes: '', doneAt: '' });
function goalCard(g) {
  const p = goalPct(g), id = `data-id="${esc(g.id)}"`, strong = n => `<b class="ink">${n}</b>`;
  const measure = g.target ? `${strong(num(g.now))} of ${num(g.target)} ${esc(g.unit)}` : g.steps.length ? `${strong(g.steps.filter(s => s.done).length)} of ${g.steps.length} steps` : 'Add a number or steps to track this';
  return `<article class="card goal ${p >= 100 ? 'won' : ''}"><div class="between"><span class="${g.area ? 'pill' : ''}">${esc(g.area)}</span>${link('goal', 'Edit', id)}</div>
    <h3>${esc(g.title)}</h3>${bar(p)}<div class="between sm"><span class="mute">${measure}</span><b>${p >= 100 ? '🎉 ' : ''}${p}%</b></div>
    ${g.why ? `<p class="sm mute">Why: ${esc(g.why)}</p>` : ''}
    ${g.steps.length ? `<div>${g.steps.map((s, i) => `<div class="step sm ${s.done ? 'done' : ''}">${check('step', s.done, s.text, `${id} data-i="${i}"`, 's')}<span class="t grow">${esc(s.text)}</span></div>`).join('')}</div>` : ''}
    <div class="between foot"><span class="sm mute">${g.by ? 'By ' + fdate(g.by, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}</span>${g.target ? link('progress', 'Update progress', id) : ''}</div></article>`;
}
function visTile(b, edit) {
  return `<div class="vtile ${b.img ? 'pic' : esc(b.bg)}">${b.img ? `<img src="${b.img}" alt="${esc(b.caption || 'Vision board picture')}">` : `<q>${esc(b.text)}</q>`}
    ${b.caption ? `<span class="cap sm b">${esc(b.caption)}</span>` : ''}
    ${edit ? `<button type="button" class="pen" data-act="tile" data-id="${esc(b.id)}" aria-label="Edit ${esc(b.caption || b.text || 'picture')}">${ic('pen')}</button>` : ''}</div>`;
}
function dots(n) {
  return `<div class="dots">${Array.from({ length: n }, (_, i) => {
    const d = plus(today(), i - n + 1), p = pct(kept(d), S.habits.length);
    return `<span title="${fdate(d)}: ${p}%"><i style="background:color-mix(in srgb,var(--accent) ${p}%,var(--track))"></i>${n <= 14 ? fdate(d, { weekday: 'short' }).slice(0, 2) : ''}</span>`;
  }).join('')}</div>`;
}
function monthGrid(m, mini) {
  const t = today(), end = `${m}-${pad(daysIn(m))}`, cells = [];
  for (let d = monday(m + '-01'); d <= end || cells.length % 7; d = plus(d, 1)) cells.push(d);
  const heads = (mini ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']).map(x => `<b>${x}</b>`).join('');
  return `<div class="cal ${mini ? 'small' : ''}">${heads}${cells.map(d => {
    const out = !d.startsWith(m), ev = S.events.filter(e => e.date === d), tk = S.tasks.filter(x => x.due === d && x.status !== 'dropped').sort(order);
    const cls = `${out ? 'out' : ''} ${d === t ? 'now' : ''}`;
    if (mini) return `<span class="${cls} ${out ? '' : ev.length ? 'has-ev' : tk.length ? 'has-tk' : ''}">${out ? '' : day(d).getDate()}</span>`;
    if (out) return '<div class="cell out"></div>';
    return `<div class="cell ${cls}"><button type="button" class="dn" data-act="day-add" data-date="${d}" aria-label="Add something on ${fdate(d, LONG)}">${day(d).getDate()}</button>
      ${ev.map(e => `<button type="button" class="ev" data-act="event" data-id="${esc(e.id)}">${esc(e.title)}</button>`).join('')}
      ${tk.slice(0, 3).map(x => `<button type="button" class="tk ${isOpen(x) ? '' : 'done'}" data-act="task" data-id="${esc(x.id)}">${esc(x.title)}</button>`).join('')}${tk.length > 3 ? `<span class="more">+${tk.length - 3} more</span>` : ''}</div>`;
  }).join('')}</div>`;
}
function tileStat(k) {
  const t = today(), m = t.slice(0, 7);
  switch (k) {
    case 'planner': { const n = S.events.filter(e => e.date >= t && e.date <= plus(t, 30)).length; return n ? `${n} date${n > 1 ? 's' : ''} this month` : countdown().text; }
    case 'vision': return `${S.board.length} on my board`;
    case 'goals': return S.goals.length ? `${goalAvg()}% · ${S.goals.length} goals` : 'Set your first goal';
    case 'today': return `${top3(t).filter(x => x.done && x.text).length} of 3 priorities`;
    case 'spirit': return S.readLog.includes(t) ? '✓ Read today' : `Today: ${reading(t)}`;
    case 'growth': return `${S.growth.length} lessons and skills`;
    case 'wellness': return `${careKept(t)} of ${S.selfcare.length} self-care today`;
    case 'money': { const l = inMonth(m); return l.length ? `${cash(total(l, 'in') - total(l, 'out'))} this month` : 'Log your first entry'; }
    case 'time': { const n = todays().filter(isOpen).length; return n ? `${n} to-do${n > 1 ? 's' : ''} today` : 'All clear today'; }
    case 'journal': return wrote(t) ? '✓ Written today' : 'Not written yet today';
    case 'affirm': return `${(S.said[t] || []).length} declared today`;
    case 'progress': return `${habitRate(plus(t, -29), t)}% habit consistency`;
    case 'word': return daily(WORDS)[0];
    case 'reading': return `${S.books.filter(b => b.status === 'done').length} of ${S.books.length} books read`;
    case 'boundaries': return `${Object.values(S.bounds).filter(v => v.trim()).length} of 4 answered`;
    case 'wins': return `${S.wins.length} achievement${S.wins.length === 1 ? '' : 's'}`;
    case 'reset': return S.resets[m] ? `✓ ${fdate(m + '-01', { month: 'long' })} is set` : `Set up ${fdate(m + '-01', { month: 'long' })}`;
    case 'ideas': return `${S.ideas.filter(x => x.status === 'parked').length} parked`;
  }
  return '';
}
// Each section's photo (images/sections, Unsplash licence). The vision board shows the person's own first picture.
const PIC = k => `images/sections/${k}.webp`;
// Section cards in the style of a template gallery: a photo cover, a title and a small category label.
function secCard(k) {
  const [t, s, x] = SECTIONS[k], img = (k === 'vision' && S.board.find(b => b.img)?.img) || PIC(k);
  return `<a class="scard x-${x}" href="#${k}" style="--i:${Object.keys(SECTIONS).indexOf(k)}"><span class="cover photo" style="background-image:url(${img})"><span class="cico">${ic(k)}</span><span class="cstat">${esc(tileStat(k))}</span></span><span class="smeta"><b>${esc(t)}</b><code>${esc(EXPERIENCES.find(e => e[0] === x)[1])}</code></span><span class="ssub">${esc(s)}</span></a>`;
}
const secTile = secCard;
function wordCard(full) {
  const [w, say, part, mean, ex, use] = daily(WORDS);
  return `<article class="card word"><p class="eyebrow">Word of the day</p><h2 class="big">${esc(w)}</h2><p class="sm mute">/${esc(say)}/ · <i>${esc(part)}</i> ${btn('speak', '', 'speak', 'icon ghost', `data-t="${esc(w)}" aria-label="Hear ${esc(w)}"`)}</p><p>${esc(mean)}</p>${full ? `<p class="sm"><b>Example:</b> “${esc(ex)}”</p><p class="sm"><b>How to use it:</b> ${esc(use)}</p>` : `<a class="link" href="#word">Example and how to use it</a>`}</article>`;
}
const thoughtCard = () => `<article class="card thought"><p class="eyebrow">Thought for the day</p><blockquote>${esc(daily(THOUGHTS, 7))}</blockquote></article>`;
function verseCard() {
  const v = daily(VERSES, 3);
  return `<article class="card verse"><p class="eyebrow">Today’s verse</p><blockquote>${esc(v[0])}</blockquote><div class="between"><p class="sm"><b>${esc(v[1])}</b> <span class="mute">· KJV</span></p>${link('verse-save', 'Save', `data-t="${esc(v[0])}" data-r="${esc(v[1])}"`)}</div></article>`;
}

/* ---------- pages ---------- */
let filter = { tab: 'open', q: '', area: '', prio: '' }, weekOf = null, monthOf = null, calOf = null, jrOf = null, repOf = null, resetOf = null, goalArea = '';
/* ---------- reminders and installing ---------- */
const remindTimes = () => S.remind.map((t, i) => S.remindOn[i] ? t : '');
const REMINDERS = [['Plan my day', 'Your intention and top three'], ['Close my day', 'Habits, journal and tomorrow’s plan']];
let installPrompt = null;
const nudged = k => { try { return !!JSON.parse(localStorage.getItem(KEY.nudge) || '{}')[k]; } catch { return true; } };
function markNudge(k) { try { localStorage.setItem(KEY.nudge, JSON.stringify({ ...JSON.parse(localStorage.getItem(KEY.nudge) || '{}'), [k]: 1 })); } catch { /* fine */ } }
function remindCard() {
  const st = Push.state, on = st === 'on';
  const rows = REMINDERS.map(([l, sub], i) => `<div class="remind ${S.remindOn[i] ? '' : 'off'}"><label class="switch"><input type="checkbox" data-act="remind-on" data-n="${i}" ${S.remindOn[i] ? 'checked' : ''} aria-label="${l}"><span></span></label>
    <span class="grow"><b>${l}</b><small>${sub}</small></span><input type="time" data-remind="${i}" value="${esc(S.remind[i])}" aria-label="${l} time" ${S.remindOn[i] ? '' : 'disabled'}></div>`).join('');
  const say = {
    checking: '<p class="sm mute">Checking this device…</p>',
    on: `<p class="pstat on"><i></i>Reminders are on for this device.</p><div class="row">${btn('push-test', 'Send a test', 'bell')}${btn('push-local', 'Show one now', '', 'ghost')}${btn('push-off', 'Turn off', '', 'ghost')}</div><p class="sm mute">“Send a test” goes through your phone’s push service, like a real reminder. “Show one now” is made on the phone itself.</p>`,
    off: `<div class="row">${btn('push-on', 'Turn on reminders', 'bell', 'main')}</div><p class="sm mute">Your phone will ask for permission. You can turn them off any time.</p>`,
    ask: `<p class="pstat"><i></i>Your browser didn’t ask for permission.</p>${allowHelp()}<div class="row">${btn('push-on', 'Try again', 'bell', 'main')}</div>`,
    blocked: `<p class="pstat"><i></i>Notifications are blocked for Intentional ME.</p>${allowHelp()}<div class="row">${btn('push-on', 'Try again', 'bell')}</div>`,
    install: `<p class="pstat"><i></i>Add the app to your Home Screen first.</p><p class="sm mute">On iPhone and iPad, reminders only work in the installed app. Add it, open Intentional ME from your Home Screen, then turn reminders on here.</p><div class="row">${btn('install', 'Show me how', 'install', 'main')}</div>`,
    unsupported: '<p class="sm mute">This browser can’t show reminders. Try Chrome, Edge, Firefox or Safari, or add them to your calendar below.</p>',
    unavailable: '<p class="sm mute">Reminders aren’t available right now. You can still add them to your calendar below.</p>',
    offline: '<p class="sm mute">You’re offline. Connect to the internet to turn reminders on.</p>',
  }[st] || '';
  return card('Daily reminders', `<p class="sm">A gentle nudge each morning and evening, even when the app is closed.</p><div class="reminds">${rows}</div>${say}${pushProblem()}
    <div class="between cal-alt"><span class="sm mute">${on ? 'Prefer your calendar too?' : 'Or use your phone’s calendar. Works offline.'}</span>${btn('calendar', 'Add to my calendar', 'planner', 'ghost')}</div>`, 'glow');
}
// Where turning on or testing stopped, in plain words, with the browser's own message for support.
function pushProblem() {
  const p = Push.problem;
  if (!p || p.stage === 'permission') return '';
  const t = p.text || '', svc = /push service|registration failed|AbortError/i.test(t);
  const why = {
    server: 'The app couldn’t reach its server. Check your connection and try again.',
    worker: 'The app’s background helper hadn’t started yet. Reload the page, wait a few seconds, and try again.',
    subscribe: svc
      ? 'Your phone’s push service didn’t answer. On Android this comes from Google Play services: make sure it’s installed and up to date (Play Store → search “Google Play services”), that Chrome is up to date, and that data saver or battery saver isn’t blocking Chrome. Then try again.'
      : 'Your phone wouldn’t set up reminders for this site. Update Chrome, then try again.',
    save: 'The app couldn’t save your reminder times. Check your connection and try again.',
    test: p.status === 'not-found' || p.status === 404 ? 'The server didn’t know this phone. Turn reminders off and on again.' : `The push service refused the message${p.status ? ` (code ${esc(String(p.status))})` : ''}. Turn reminders off and on again.`,
  }[p.stage] || 'Something went wrong. Try again.';
  return `<div class="notice push-problem"><p class="sm"><b>Reminders stopped at the “${esc(p.stage)}” step.</b> ${why}</p>${t ? `<p class="sm mute"><code>${esc(t)}</code></p>` : ''}</div>`;
}
// How to allow notifications by hand, for the phone in use.
function allowHelp() {
  const steps = Push.android
    ? ['Tap the lock or settings icon to the left of the web address.', 'Open <b>Permissions</b> (or <b>Site settings</b>) and set <b>Notifications</b> to <b>Allow</b>.', 'Check that Chrome itself may notify you: Android <b>Settings → Apps → Chrome → Notifications</b>.', 'Come back and tap <b>Try again</b>. Installing the app from Chrome’s menu also helps.']
    : ['Click the icon to the left of the web address.', 'Set <b>Notifications</b> to <b>Allow</b>.', 'Come back and tap <b>Try again</b>.'];
  return `<ol class="steps-help sm">${steps.map(x => `<li>${x}</li>`).join('')}</ol><p class="sm mute">Browser permission: ${esc(Push.permission())}</p>`;
}
function installCard() {
  if (Push.installed()) return card('Installed', '<p class="pstat on"><i></i>You’re using the installed app.</p><p class="sm mute">It opens from your home screen like any app, and works offline.</p>');
  return card('Install on your phone', `<p class="sm">Put Intentional ME on your home screen. It opens full screen like any app, works offline and can send you reminders. No app store needed.</p><div class="row">${btn('install', installPrompt && !PHONE ? 'Install the app' : 'Show me how', 'install', 'main')}</div>`);
}
// One gentle prompt on Home at a time: reminders first, then installing.
function nudge() {
  if (mode !== 'own') return '';
  if (Push.state === 'off' && !nudged('push')) return `<div class="notice glow nudge"><span>${ic('bell')}<span><b>Never miss your daily intention.</b> A reminder each morning and evening.</span></span><span class="row">${btn('nudge-x', 'Not now', '', 'ghost', 'data-k="push"')}${btn('push-on', 'Turn on', '', 'main')}</span></div>`;
  return '';
}

const VIEW = {
  home() {
    const h = new Date().getHours(), t = today(), c = countdown(), m = t.slice(0, 7), v = daily(VERSES, 3);
    const resetDue = +t.slice(8) <= 7 && !S.resets[m], ws = S.widgets.filter(w => WIDGETS[w.k]);
    return `<section class="stage"><div class="stage-bg" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="stage-in">
        <span class="pill-label">${EDITION} Edition · ${c.p ? "" : c.big + " "}${esc(c.text)}</span>
        <h1 class="display hero-title">Good ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}, ${esc(S.name || 'Intentional Me')}. <span class="dim">Make today count.</span></h1>
        <p class="stage-sub">${fdate(t, LONG)}${S.word ? ` · My word for ${S.year} is <b>${esc(S.word)}</b>` : ''}</p>
        <label class="intent"><span class="vh">What will you do intentionally today?</span><input data-day="intent" maxlength="160" placeholder="What will you do intentionally today?" value="${esc((S.days[t] || {}).intent)}"><a class="go" href="#today" aria-label="Plan my day">${ic('arrow')}</a></label>
        <div class="stage-chips">${btn('task', 'Add a to-do', 'plus', 'glass')}${btn('jr-open', 'Journal', 'journal', 'glass')}${btn('palette', 'Search', 'search', 'glass')}</div>
        <p class="stage-note">“${esc(S.verse ? v[0] : REMINDER)}”${S.verse ? ` <span>${esc(v[1])}</span>` : ''}</p></div></section>
    ${nudge()}${resetDue ? `<a class="notice glow" href="#reset"><span>${ic('reset')}<span><b>It’s a new month.</b> Take ten minutes for your ${fdate(m + '-01', { month: 'long' })} reset.</span></span><span class="btn main">Start my reset</span></a>` : ''}
    <div class="dashhead"><div><span class="pill-label">My dashboard</span><h2 class="display h2">${editing ? 'Make it yours. <span class="dim">Drag, resize or remove.</span>' : `Your ${S.year}, <span class="dim">at a glance.</span>`}</h2></div>
      <div class="row">${editing ? btn('widget-reset', 'Reset', '', 'ghost') + btn('widget-gallery', 'Add widget', 'plus') + btn('widget-edit', 'Done', 'check', 'main') : btn('widget-gallery', 'Add widget', 'plus') + btn('widget-edit', 'Customise', 'pen')}</div></div>
    <div class="widgets ${editing ? 'editing' : ''}">${ws.map(widgetHTML).join('')}${editing || !ws.length ? `<button type="button" class="widget w-s addw" data-act="widget-gallery">${ic('plus')}<span>Add a widget</span></button>` : ''}</div>`;
  },
  space(sub) {
    if (sub === 'dashboard') return `${head('Section shortcuts', 'Choose which sections appear in the Sections widget on Home, and in which order. To add or remove widgets, use Customise on Home.', '<a class="btn main" href="#home">Done</a>', 'My Space')}
      <article class="card"><div class="list">${[...S.tiles, ...Object.keys(SECTIONS).filter(k => !S.tiles.includes(k))].map(k => { const on = S.tiles.includes(k), i = S.tiles.indexOf(k); return `<div class="item ${on ? 'on' : ''}">${check('tile-toggle', on, `Show ${SECTIONS[k][0]}`, `data-k="${k}"`)}<span class="ico sm-ico x-${SECTIONS[k][2]}">${ic(k)}</span><span class="grow"><span class="b">${esc(SECTIONS[k][0])}</span><span class="meta">${esc(SECTIONS[k][1])}</span></span>${on ? `${btn('tile-move', ic('up'), '', 'icon ghost', `data-k="${k}" data-n="-1" aria-label="Move up" ${i ? '' : 'disabled'}`)}${btn('tile-move', ic('down'), '', 'icon ghost', `data-k="${k}" data-n="1" aria-label="Move down" ${i < S.tiles.length - 1 ? '' : 'disabled'}`)}` : ''}</div>`; }).join('')}</div>
      <div class="row">${btn('tile-reset', 'Back to the original order')}</div></article>`;
    const u = Sync.me.user;
    return `<section class="stage profile"><div class="stage-bg" aria-hidden="true"><i></i><i></i><i></i></div><div class="stage-in">
      ${face(true)}<span class="pill-label">${EDITION} Edition · <span data-saved></span></span>
      <h1 class="display hero-title">${esc(S.name || 'My Space')}<span class="dim">${S.word ? `, living ${esc(S.word.toLowerCase())}.` : '.'}</span></h1>
      <p class="stage-sub">Intentional ME ${EDITION}: your personal companion for purposeful living.</p>
      <div class="stage-chips"><a class="btn glass" href="#settings">${ic('settings')}My settings</a><a class="btn glass" href="#home">${ic('home')}My dashboard</a>${u ? '' : Sync.me.ready && mode === 'own' ? btn('signin', 'Sign in with Google', '', 'main') : ''}</div></div></section>
      ${EXPERIENCES.map(([k, name, lead]) => `<section class="exp x-${k}"><div class="exphead"><h2 class="display h2">${name}<span class="dim">, ${lower(lead)}.</span></h2></div><div class="scards">${Object.keys(SECTIONS).filter(s => SECTIONS[s][2] === k).map(secCard).join('')}</div></section>`).join('')}
      ${showing('book') ? `<a class="notice" href="#book"><span>${ic('book')}<span><b>Want someone beside you?</b> Book a session with ${esc(BOOKING.coach)}.</span></span><span class="btn">Book</span></a>` : ''}`;
  },
  vision() {
    return `${sec('vision', 'Keep the life you are building in sight. Add pictures, words and dreams.', btn('pictures', 'Add pictures', 'camera', 'main') + btn('tile', 'Add words', 'pen') + (S.board.length ? btn('board-png', 'Download my board', 'download') : ''))}
    <article class="card soft"><label class="field"><span>My vision for ${S.year}</span><textarea data-set="vision" placeholder="By the end of ${S.year}, I want to…">${esc(S.vision)}</textarea></label></article>
    ${S.board.length ? `<div class="board">${S.board.map(b => visTile(b, true)).join('')}</div>` : empty('Your board is empty. What does a good year look like?')}
    <p class="sm mute" style="margin-top:20px">${S.board.filter(b => b.img).length} of 24 pictures used. Tap the pencil to add a caption or remove a tile.</p>`;
  },
  goals() {
    const n = S.goals.length, areas = [...new Set(S.goals.map(g => g.area).filter(Boolean))];
    const list = S.goals.filter(g => !goalArea || g.area === goalArea);
    return `${sec('goals', 'Personal, spiritual, financial, career and family goals. Give each one a measure, a reason and small steps.', btn('goal', 'Add a goal', 'plus', 'main'))}
    ${n ? `<div class="grid"><article class="card soft row" style="gap:20px">${ring(goalAvg())}<div><h2>Overall progress</h2><p class="sm mute">${n} goal${n > 1 ? 's' : ''} · ${S.goals.filter(g => goalPct(g) >= 100).length} completed</p></div></article>
      <article class="card"><h2>By area</h2>${GOAL_KINDS.concat(areas.filter(a => !GOAL_KINDS.includes(a))).map(a => { const l = S.goals.filter(g => g.area === a); return l.length ? `<div><div class="between sm"><span>${esc(a)}</span><b>${goalAvg(l)}%</b></div>${bar(goalAvg(l))}</div>` : ''; }).join('')}</article></div>
      ${areas.length > 1 ? `<div class="filters">${[['', 'All'], ...areas].map(([a, l]) => `<button type="button" class="chip" data-act="goal-area" data-k="${esc(a)}" aria-pressed="${a === goalArea}">${esc(l || a)}</button>`).join('')}</div>` : ''}
      <div class="grid fill">${list.map(goalCard).join('')}</div>` : empty('No goals yet. Start with the one you would be proudest of.')}`;
  },
  planner(sub = 'year') {
    const tabs = subnav('planner', [['year', 'Year'], ['month', 'Month'], ['week', 'Week'], ['seasons', 'Seasons']], sub);
    const t = today();
    if (sub === 'month') {
      const m = calOf || t.slice(0, 7), r = S.resets[m];
      return `${sec('planner', 'Your monthly plan at a glance. Tap a day to add a date or a to-do.')}${tabs}
      <div class="nav2">${btn('cal-go', ic('left'), '', 'icon', 'data-n="-1" aria-label="Previous month"')}<span class="num">${fdate(m + '-01', MONTH)}</span>${btn('cal-go', ic('right'), '', 'icon', 'data-n="1" aria-label="Next month"')}</div>
      ${card(`${fdate(m + '-01', { month: 'long' })} plan`, r && (r.targets || r.priorities) ? `${r.targets ? `<p class="sm"><b>Targets:</b> ${esc(r.targets)}</p>` : ''}${r.priorities ? `<p class="sm"><b>Priorities:</b> ${esc(r.priorities)}</p>` : ''}` : '<p class="sm mute">No plan for this month yet.</p>', 'soft', `<button type="button" class="link" data-act="reset-go" data-m="${m}">${r ? 'Edit' : 'Plan this month'}</button>`)}
      ${monthGrid(m)}`;
    }
    if (sub === 'week') {
      const w = weekOf || monday(t), f = S.focus[w] || [];
      return `${sec('planner', 'Spread the load. A few clear tasks a day beats one endless list.')}${tabs}
      <div class="nav2">${btn('week-go', ic('left'), '', 'icon', 'data-n="-7" aria-label="Previous week"')}<span class="num">${fdate(w)} to ${fdate(plus(w, 6))}</span>${btn('week-go', ic('right'), '', 'icon', 'data-n="7" aria-label="Next week"')}${w !== monday(t) ? link('week-go', 'This week', 'data-n="0"') : ''}</div>
      ${card('This week’s focus', [0, 1, 2].map(i => `<div class="row"><span class="num mute">${i + 1}</span><span class="grow ${f[i] ? '' : 'mute'}">${esc(f[i] || 'Not set yet')}</span></div>`).join(''), 'soft', link('focus', 'Edit'))}
      <div class="days">${[0, 1, 2, 3, 4, 5, 6].map(i => {
        const d = plus(w, i);
        return `<section class="day ${d === t ? 'now' : ''}"><div><span class="sm b">${fdate(d, { weekday: 'short' })}</span><div class="num">${day(d).getDate()}</div></div>
          ${S.events.filter(e => e.date === d).map(e => `<button type="button" class="ev" data-act="event" data-id="${esc(e.id)}">${esc(e.title)}</button>`).join('')}
          ${S.tasks.filter(x => x.due === d && x.status !== 'dropped').sort(order).map(x => `<div class="mini ${isOpen(x) ? '' : 'done'}">${check('task-done', x.status === 'done', 'Done: ' + x.title, `data-id="${esc(x.id)}"`)}<button type="button" class="t grow" data-act="task" data-id="${esc(x.id)}">${esc(x.title)}</button></div>`).join('')}
          <button type="button" class="add" data-act="task" data-due="${d}" aria-label="Add a task on ${fdate(d)}">+ Add</button></section>`;
      }).join('')}</div>`;
    }
    if (sub === 'seasons') {
      const span = ['January to March', 'April to June', 'July to September', 'October to December'];
      return `${sec('planner', 'Four seasons of about 90 days. What needs to be true when each one ends?')}${tabs}<div class="grid">${road().map((q, i) => {
        const n = q.items.filter(x => x.done).length, s = `data-q="${i}"`;
        return `<article class="card"><div><h2>Q${i + 1} · ${esc(q.name)}</h2><p class="sm mute">${span[i]} · ${n} of ${q.items.length}</p></div>${bar(pct(n, q.items.length))}
          <div>${q.items.map(x => `<div class="line ${x.done ? 'done' : ''}">${check('mile', x.done, x.text, `${s} data-id="${esc(x.id)}"`)}<span class="t grow">${esc(x.text)}</span><button type="button" class="x" data-act="mile-x" ${s} data-id="${esc(x.id)}" aria-label="Remove ${esc(x.text)}">×</button></div>`).join('')}</div>
          ${quick('mile', `Add a milestone for Q${i + 1}`, s)}${link('season', 'Name this season', s)}</article>`;
      }).join('')}</div>`;
    }
    const up = [...S.events].filter(e => e.date >= t).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8);
    return `${sec('planner', `Your whole ${S.year} on one page. Tap a month to plan it.`, btn('event', 'Add an important date', 'plus', 'main') + (S.events.length ? btn('cal-export', 'Add to my calendar', 'download') : ''))}${tabs}
    <div class="grid side yearview">${card('Important dates', `<div class="list">${up.map(e => `<button type="button" class="item" data-act="event" data-id="${esc(e.id)}"><span class="datebox"><b>${day(e.date).getDate()}</b>${fdate(e.date, { month: 'short' })}</span><span class="grow"><span class="b">${esc(e.title)}</span>${e.note ? `<span class="meta">${esc(e.note)}</span>` : ''}</span></button>`).join('') || empty('Birthdays, anniversaries, exams, trips: add the dates that matter.')}</div>`)}
      <div class="months">${Array.from({ length: 12 }, (_, i) => { const m = `${S.year}-${pad(i + 1)}`; return `<button type="button" class="month" data-act="cal-month" data-m="${m}"><span class="b">${fdate(m + '-01', { month: 'long' })}</span>${monthGrid(m, true)}</button>`; }).join('')}</div></div>`;
  },
  today() {
    const t = today(), n = plus(t, 1), d = S.days[t] || {};
    return `${sec('today', fdate(t, LONG))}
    <article class="card glow"><label class="field"><span>What will I do intentionally today?</span><input data-day="intent" maxlength="160" placeholder="Today I will…" value="${esc(d.intent)}"></label>
      <label class="field"><span>My commitments today</span><textarea data-day="commit" placeholder="I will keep my word on…">${esc(d.commit)}</textarea></label></article>
    <div class="grid">${topCard()}${todoCard()}</div><div class="grid">${habitCard('Daily habits')}${rhythmCard()}</div>
    <div class="grid"><form class="card blush" data-form="close"><div><h2>Close the day</h2><p class="sm mute">Five quiet minutes before bed</p></div>
      ${[['well', 'What went well today'], ['learnt', 'What I learnt']].map(([k, l]) => `<label class="field"><span>${l}</span><textarea data-day="${k}">${esc(d[k])}</textarea></label>`).join('')}
      ${top3(n).map((x, i) => `<label class="field"><span>Tomorrow’s top ${i + 1}</span><input maxlength="160" data-top="${n}" data-i="${i}" value="${esc(x.text)}"></label>`).join('')}
      <button class="btn main">Finish my day</button></form>
    ${card('Last 14 days', `${dots(14)}<p class="sm mute">The deeper the colour, the more habits you kept.</p>`)}</div>`;
  },
  spirit() {
    const t = today(), isRead = S.readLog.includes(t), [plan, , about] = PLANS[S.bible];
    const reqs = S.prayers.filter(p => p.kind === 'request').sort((a, b) => !!a.answered - !!b.answered || b.date.localeCompare(a.date));
    const notes = S.prayers.filter(p => p.kind === 'journal').sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
    const row = p => `<div class="item ${p.answered ? 'done' : ''}">${p.kind === 'request' ? check('prayer-answer', !!p.answered, 'Answered: ' + p.text, `data-id="${esc(p.id)}"`) : ''}<button type="button" class="grow" data-act="prayer" data-id="${esc(p.id)}"><span class="t">${esc(p.text)}</span><span class="meta"><span>${fdate(p.date)}</span>${p.answered ? `<span class="pill on">Answered ${fdate(p.answered)}</span>` : ''}</span></button></div>`;
    return `${sec('spirit', 'Prayer, scripture and gratitude. Make room to grow in God every day.')}
    <div class="grid three"><article class="card glow"><p class="eyebrow">Today’s reading · ${esc(plan)}</p><h2 class="big">${esc(reading(t))}</h2><p class="sm mute">${esc(about)}</p>
        <div class="row">${btn('read-today', isRead ? 'Read today ✓' : 'Mark as read', isRead ? '' : 'check', isRead ? '' : 'main')}</div>
        <p class="sm"><b>${runOf(d => S.readLog.includes(d))}</b> day streak · <b>${S.readLog.filter(d => d.startsWith(String(S.year))).length}</b> days in ${S.year}</p>
        <label class="field"><span>Reading plan</span><select data-set="bible">${opts(Object.entries(PLANS).map(([k, v]) => [k, v[0]]), S.bible)}</select></label></article>
      ${verseCard()}
      <article class="card"><h2>Gratitude today</h2><p class="sm mute">Three things I thank God for.</p><textarea data-jr="thanks" data-d="${t}" placeholder="1. \n2. \n3. ">${esc((S.journal[t] || {}).thanks)}</textarea></article></div>
    <div class="grid">${card('Prayer journal', `${quick('prayer', 'Write a prayer or what God is saying', 'data-kind="journal"')}<div class="list">${notes.map(row).join('') || empty('Your prayers and reflections will collect here.')}</div>`)}
      ${card('Prayer requests', `${quick('prayer', 'Add a prayer request', 'data-kind="request"')}<div class="list">${reqs.map(row).join('') || empty('Tick a request when it is answered, and remember His faithfulness.')}</div>`, 'soft')}</div>
    ${card('My scriptures', `<div class="list">${S.scriptures.map(x => `<button type="button" class="item" data-act="scripture" data-id="${esc(x.id)}"><span class="grow"><span class="t">“${esc(x.text)}”</span><span class="meta"><b>${esc(x.ref)}</b></span></span></button>`).join('') || empty('Save verses that speak to you this year.')}</div>`, '', link('scripture', 'Add a verse'))}`;
  },
  growth() {
    const kinds = [['lesson', 'Self-development lessons', 'What life, books and people are teaching me.', 'Add a lesson'], ['skill', 'Skills I’m building', 'Tick a skill once you can do it with confidence.', 'Add a skill'], ['challenge', 'Personal challenges', 'Stretch goals with a clear finish line.', 'Add a challenge']];
    const onGo = S.books.filter(b => b.status === 'reading');
    return `${sec('growth', 'Become a little better every day. Learn, practise and stretch yourself.')}
    <div class="grid three">${kinds.map(([k, title, lead, ph]) => card(title, `<p class="sm mute">${lead}</p><div class="list">${S.growth.filter(g => g.kind === k).map(g => `<div class="item ${g.done ? 'done' : ''}">${k === 'lesson' ? '' : check('growth-done', g.done, g.title, `data-id="${esc(g.id)}"`)}<button type="button" class="grow" data-act="growth" data-id="${esc(g.id)}"><span class="t b">${esc(g.title)}</span>${g.note ? `<span class="meta">${esc(g.note)}</span>` : ''}</button></div>`).join('') || empty('Nothing yet.')}</div>${quick('growth', ph, `data-kind="${k}"`)}`)).join('')}</div>
    <div class="grid">${card('My reading list', `<div class="list">${onGo.map(b => `<a class="item" href="#reading"><span class="grow"><span class="b">${esc(b.title)}</span><span class="meta">${esc(b.author)}</span></span><span class="pill on">Reading</span></a>`).join('') || empty('Nothing on the go. Choose your next book.')}</div>`, 'soft', '<a class="link" href="#reading">Reading corner</a>')}${wordCard()}</div>`;
  },
  wellness() {
    const t = today(), log = S.careLog[t] || [], health = S.goals.filter(g => g.area === 'Health');
    const ap = [...S.appts].sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)), soon = ap.filter(a => a.date >= t), past = ap.filter(a => a.date < t).reverse().slice(0, 3);
    const apRow = a => `<button type="button" class="item ${a.date < t ? 'done' : ''}" data-act="appt" data-id="${esc(a.id)}"><span class="datebox"><b>${day(a.date).getDate()}</b>${fdate(a.date, { month: 'short' })}</span><span class="grow"><span class="b">${esc(a.title)}</span><span class="meta">${a.time ? `<span>${clock(a.time)}</span>` : ''}${a.note ? `<span>${esc(a.note)}</span>` : ''}</span></span></button>`;
    return `${sec('wellness', 'Your body carries your dreams. Care for it on purpose.', btn('goal', 'Add a fitness goal', 'plus', 'main', 'data-area="Health"'))}
    <div class="grid">${card('Self-care today', `<p class="sm mute">${careKept(t)} of ${S.selfcare.length} done</p><div class="list">${S.selfcare.map(c => `<div class="item ${log.includes(c.id) ? 'on' : ''}">${check('care', log.includes(c.id), c.name, `data-id="${esc(c.id)}"`)}<span class="grow">${esc(c.name)}</span><button type="button" class="x" data-act="list-x" data-k="selfcare" data-i="${S.selfcare.indexOf(c)}" aria-label="Remove ${esc(c.name)}">×</button></div>`).join('')}</div>${quick('list', 'Add a self-care habit', 'data-k="selfcare"')}`, 'glow')}
      ${habitCard('Wellness habits')}</div>
    ${health.length ? `<h2 class="sechead">Fitness and health goals</h2><div class="grid fill">${health.map(goalCard).join('')}</div>` : ''}
    ${card('Health appointments', `<div class="list">${soon.map(apRow).join('') || empty('No appointments coming up.')}</div>${past.length ? `<p class="sm mute" style="margin-top:8px">Recent</p><div class="list">${past.map(apRow).join('')}</div>` : ''}`, '', link('appt', 'Add an appointment'))}`;
  },
  money() {
    const m = monthOf || today().slice(0, 7), l = inMonth(m), y = m.slice(0, 4), g = S.moneyGoal;
    const i = total(l, 'in'), o = total(l, 'out'), give = sum(l.filter(x => x.type === 'out' && x.cat === GIVING));
    const saved = g ? sum(S.money.filter(x => x.type === 'out' && x.cat === SAVING && x.date >= g.from)) : 0;
    const by = new Map(Object.keys(S.budget).map(k => [k, 0]));
    for (const x of l) if (x.type === 'out') by.set(x.cat, (by.get(x.cat) || 0) + x.amount);
    const cats = [...by].sort((a, b) => b[1] - a[1]), top = Math.max(1, ...cats.map(c => Math.max(c[1], S.budget[c[0]] || 0)));
    const fin = S.goals.filter(x => ['Financial', 'Money'].includes(x.area));
    const yr = Array.from({ length: 12 }, (_, k) => { const a = inMonth(`${y}-${pad(k + 1)}`); return [total(a, 'in'), total(a, 'out')]; }), max = Math.max(1, ...yr.flat());
    const told = yr.map((a, k) => a[0] || a[1] ? `${fdate(`${y}-${pad(k + 1)}-01`, { month: 'long' })}: in ${cash(a[0])}, out ${cash(a[1])}` : '').filter(Boolean).join('; ') || 'No entries';
    return `${sec('money', 'Budget, savings targets and expense tracking. See what comes in, what goes out and what you keep.', btn('money', 'Log money', 'plus', 'main') + btn('budget', 'Set my budget', 'money'))}
    <div class="nav2">${btn('month-go', ic('left'), '', 'icon', 'data-n="-1" aria-label="Previous month"')}<span class="num">${fdate(m + '-01', MONTH)}</span>${btn('month-go', ic('right'), '', 'icon', 'data-n="1" aria-label="Next month"')}</div>
    <div class="stats">${stat('Money in', cash(i))}${stat('Money out', cash(o))}${stat('Left over', cash(i - o), i ? `${Math.round((i - o) / i * 100)}% of income` : '', 'hi')}${stat('Giving', cash(give), i ? `${Math.round(give / i * 100)}% of income` : '')}</div>
    <div class="grid"><article class="card glow"><div class="between"><h2>My savings target</h2>${link('money-goal', g ? 'Edit' : 'Set a target')}</div>
      ${g ? `<div class="row" style="gap:20px">${ring(pct(saved, g.target))}<div class="grow"><span class="num" style="font-size:1.6rem">${cash(saved)}</span> <span class="sm mute">of ${cash(g.target)}</span><p class="sm mute">${saved >= g.target ? 'You did it!' : cash(g.target - saved) + ' to go'} · counting since ${fdate(g.from)}</p></div></div>` : ''}
      <p class="sm mute">This fills up on its own whenever you log money out to “${SAVING}”.</p></article>
      ${card('Financial goals', fin.length ? fin.map(x => `<div><div class="between sm"><span>${esc(x.title)}</span><b>${goalPct(x)}%</b></div>${bar(goalPct(x))}</div>`).join('') : empty('Add a goal with the area “Financial” to see it here.'), '', btn('goal', 'Add', 'plus', 'ghost', 'data-area="Financial"'))}</div>
    <div class="grid">${card('Spending and budget', cats.map(([c, a]) => { const b = S.budget[c]; return `<div><div class="between sm"><span>${esc(c)}</span><b class="${b && a > b ? 'red' : ''}">${cash(a)}${b ? ` <span class="mute">of ${cash(b)}</span>` : ''}</b></div>${bar(pct(a, b || top))}</div>`; }).join('') || empty('Nothing spent this month.'))}
    <article class="card"><h2>${y} month by month</h2><div class="chart" role="img" aria-label="${esc(told)}">${yr.map((a, k) => `<div title="In ${esc(cash(a[0]))} · Out ${esc(cash(a[1]))}"><div class="cols"><i style="height:${a[0] / max * 100}%"></i><i style="height:${a[1] / max * 100}%"></i></div>${'JFMAMJJASOND'[k]}</div>`).join('')}</div>
      <div class="row sm mute"><span class="key">Money in</span><span class="key out">Money out</span></div></article></div>
    ${card('Entries', `<div class="list">${[...l].sort((a, b) => b.date.localeCompare(a.date)).map(x => `<button type="button" class="item" data-act="money" data-id="${esc(x.id)}"><span class="grow"><span class="b">${esc(x.note || x.cat)}</span><span class="meta"><span>${fdate(x.date)}</span><span class="pill">${esc(x.cat)}</span></span></span><span class="b ${x.type === 'in' ? '' : 'mute'}">${x.type === 'in' ? '+' : '−'}${cash(x.amount)}</span></button>`).join('') || empty('No entries this month.')}</div>`)}`;
  },
  time(sub = 'timetable') {
    const tabs = subnav('time', [['timetable', 'Timetable'], ['priorities', 'Priorities'], ['habits', 'Habit tracker']], sub);
    if (sub === 'priorities') return `${sec('time', 'Every commitment in one place. Tap a task to change it.', btn('task', 'Add a task', 'plus', 'main'))}${tabs}
      <div class="filters" id="filters"></div>
      <div class="find"><input type="search" data-filter="q" value="${esc(filter.q)}" placeholder="Search" aria-label="Search tasks">
        <select data-filter="area" aria-label="Life area">${opts([['', 'All areas'], ...S.areas], filter.area)}</select>
        <select data-filter="prio" aria-label="Priority">${opts([['', 'Any priority'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], filter.prio)}</select></div>
      <div class="list" id="tasks"></div>`;
    if (sub === 'habits') return `${sec('time', 'Small things, done daily, quietly change a year.')}${tabs}
      <div class="grid">${habitCard('Today')}${card('Last 30 days', dots(30))}</div>
      ${card('Streaks and consistency', S.habits.map(h => {
        let n = 0;
        for (let i = 0; i < 30; i++) if ((S.habitLog[plus(today(), -i)] || []).includes(h.id)) n++;
        return `<div><div class="between sm"><span>${esc(h.name)}</span><b>${n} of 30 days · ${streak(h.id)} day streak</b></div>${bar(pct(n, 30))}</div>`;
      }).join('') || empty('Your streaks will show here.'), '', '<a class="link" href="#settings">Edit my habits</a>')}`;
    return `${sec('time', 'Your daily timetable and routines. Give every hour a job, including rest.')}${tabs}
      <div class="grid">${rhythmCard()}<article class="card"><h2>Edit my timetable</h2><div class="list">${S.rhythm.map((x, i) => `<div class="edit"><input type="time" data-rhythm="time" data-i="${i}" value="${esc(x.time)}" aria-label="Time"><input data-rhythm="text" data-i="${i}" maxlength="80" value="${esc(x.text)}" aria-label="What happens at ${esc(x.time)}"><button type="button" class="x" data-act="list-x" data-k="rhythm" data-i="${i}" aria-label="Remove ${esc(x.text)}">×</button></div>`).join('')}</div>${btn('rhythm-add', 'Add a block', 'plus')}</article></div>
      <div class="grid">${topCard()}${card('Before you add one more thing', '<ol><li>Is this mine to do?</li><li>Does it serve one of my goals?</li><li>What will I stop doing to make room?</li><li>Can it wait for next week?</li></ol>', 'blush')}</div>`;
  },
  journal() {
    const t = today(), d = jrOf || t, e = S.journal[d] || {}, past = Object.keys(S.journal).filter(x => x !== d && wrote(x)).sort().reverse().slice(0, 12);
    return `${sec('journal', 'Write, reflect and notice how you are growing. Private to you.', `<button type="button" class="btn" data-act="review" data-kind="month">${ic('pen')}Monthly reflection</button>`)}
    <div class="nav2">${btn('jr-go', ic('left'), '', 'icon', 'data-n="-1" aria-label="Previous day"')}<span class="num">${fdate(d, LONG)}</span>${d < t ? btn('jr-go', ic('right'), '', 'icon', 'data-n="1" aria-label="Next day"') + link('jr-go', 'Today', 'data-n="0"') : ''}</div>
    <div class="grid side"><article class="card glow"><div class="between"><h2>How am I today?</h2>${moodsHTML(d, e.mood)}</div>
      <label class="field"><span>Today’s entry</span><textarea class="tall" data-jr="text" data-d="${d}" placeholder="What happened, what I felt, what I noticed…">${esc(e.text)}</textarea></label>
      <label class="field"><span>Gratitude: three things I’m thankful for</span><textarea data-jr="thanks" data-d="${d}">${esc(e.thanks)}</textarea></label><p class="sm mute">Saved as you type.</p></article>
    ${card('Earlier entries', `<div class="list">${past.map(x => `<button type="button" class="item" data-act="jr-day" data-d="${x}"><span class="grow"><span class="b">${fdate(x, { weekday: 'short', day: 'numeric', month: 'short' })} ${S.journal[x].mood ? MOODS[S.journal[x].mood - 1]?.[1] || '' : ''}</span><span class="meta clip">${esc(S.journal[x].text || S.journal[x].thanks)}</span></span></button>`).join('') || empty('Your entries will collect here.')}</div>`)}</div>`;
  },
  affirm() {
    const t = today(), said = S.said[t] || [], a = daily(S.affirm);
    return `${sec('affirm', 'Speak life over yourself. Say them out loud, and mean them.')}
    ${a ? `<article class="card declare"><p class="eyebrow">Today’s declaration</p><blockquote>${esc(a.text)}</blockquote><div class="row">${btn('affirm-say', said.includes(a.id) ? 'Declared ✓' : 'I declare it', said.includes(a.id) ? '' : 'check', said.includes(a.id) ? '' : 'main', `data-id="${esc(a.id)}"`)}${btn('speak', 'Read it aloud', 'speak', '', `data-t="${esc(a.text)}"`)}</div></article>` : ''}
    <div class="grid side">${card('My affirmations', `<p class="sm mute">${said.length} declared today</p><div class="list">${S.affirm.map(x => `<div class="item ${said.includes(x.id) ? 'on' : ''}">${check('affirm-say', said.includes(x.id), x.text, `data-id="${esc(x.id)}"`)}<button type="button" class="grow t" data-act="affirm" data-id="${esc(x.id)}">${esc(x.text)}</button>${btn('speak', '', 'speak', 'icon ghost', `data-t="${esc(x.text)}" aria-label="Read aloud"`)}</div>`).join('') || empty('Write your first affirmation below.')}</div>${quick('affirm', 'Write a new affirmation: I am…')}`)}
      <div class="stack">${thoughtCard()}${verseCard()}</div></div>`;
  },
  progress(sub = 'overview') {
    const tabs = subnav('progress', [['overview', 'Overview'], ['reviews', 'Reviews'], ['report', 'Monthly report'], ['year', `${S.year} review`]], sub);
    const t = today();
    if (sub === 'reviews') {
      const has = (k, p) => S.reviews.some(r => r.kind === k && r.period === p) ? 'Open' : 'Start';
      return `${sec('progress', 'Pause, look back and choose what comes next. A short one weekly, a longer one monthly.')}${tabs}
      <div class="grid"><article class="card soft"><h2>Weekly review</h2><p>Notice what worked this week and set up the next one.</p>${btn('review', `${has('week', monday(t))} this week’s review`, 'pen', 'main', 'data-kind="week"')}</article>
        <article class="card blush"><h2>Monthly review</h2><p>Step back and look at your goals, habits, money and lessons.</p>${btn('review', `${has('month', t.slice(0, 8) + '01')} this month’s review`, 'pen', 'main', 'data-kind="month"')}</article></div>
      ${card('Past reviews', `<div class="list">${[...S.reviews].sort((a, b) => b.period.localeCompare(a.period)).map(r => `<button type="button" class="item" data-act="review" data-id="${esc(r.id)}"><span class="grow"><span class="b">${r.kind === 'week' ? 'Week of ' + fdate(r.period) : r.kind === 'year' ? `${r.period.slice(0, 4)} year review` : fdate(r.period, MONTH)}</span><span class="meta">${r.score ? `<span class="pill on">${r.score} / 10</span>` : ''}<span class="grow clip">${esc(r.a.find(Boolean) || '')}</span></span></span></button>`).join('') || empty('Your finished reviews will collect here.')}</div>`)}`;
    }
    if (sub === 'report' || sub === 'year') {
      const y = sub === 'year', p = y ? String(S.year) : repOf || t.slice(0, 7), s = stats(p);
      const rv = S.reviews.find(r => r.kind === (y ? 'year' : 'month') && r.period === (y ? `${p}-01-01` : `${p}-01`));
      const months = y ? Array.from({ length: 12 }, (_, k) => [k, stats(`${p}-${pad(k + 1)}`)]) : [];
      return `${sec('progress', y ? `Your ${p} journey, from the first day to the last. Keep it, print it, celebrate it.` : 'An end-of-month look at how you lived.', btn('print', 'Print or save as PDF', 'print'))}${tabs}
      ${y ? '' : `<div class="nav2 noprint">${btn('rep-go', ic('left'), '', 'icon', 'data-n="-1" aria-label="Previous month"')}<span class="num">${fdate(p + '-01', MONTH)}</span>${btn('rep-go', ic('right'), '', 'icon', 'data-n="1" aria-label="Next month"')}</div>`}
      <section class="report"><div class="report-head"><p class="eyebrow">Intentional ME ${EDITION} · ${y ? 'Year-end review' : 'Monthly report'}</p><h2 class="big">${y ? `My ${p}` : fdate(p + '-01', MONTH)}</h2><p class="mute">${esc(S.name)}${S.word ? ` · My word: ${esc(S.word)}` : ''}</p></div>
      <div class="stats">${stat('Tasks done', s.tasks)}${stat('Habits kept', s.habits + '%')}${stat('Journal days', s.journal)}${stat('Bible reading days', s.bible)}${stat('Prayers written', s.prayers, s.answered ? `${s.answered} answered` : '')}${stat('Books finished', s.books.length)}${stat('Money in', cash(s.in))}${stat('Money out', cash(s.out), '', 'hi')}</div>
      ${y ? `<article class="card"><h2>Month by month</h2><div class="chart" role="img" aria-label="Habits kept each month">${months.map(([k, m]) => `<div title="${fdate(`${p}-${pad(k + 1)}-01`, { month: 'long' })}: ${m.habits}% habits, ${m.tasks} tasks"><div class="cols"><i style="height:${m.habits}%"></i></div>${'JFMAMJJASOND'[k]}</div>`).join('')}</div><p class="sm mute">Share of daily habits kept each month.</p></article>` : ''}
      <div class="grid">${card('Goals', `<p class="sm mute">${s.done} of ${S.goals.length} completed · ${s.goals}% overall</p>${S.goals.map(g => `<div><div class="between sm"><span>${esc(g.title)}</span><b>${goalPct(g)}%</b></div>${bar(goalPct(g))}</div>`).join('') || empty('No goals set.')}`)}
        ${card('Achievements', `<div class="list">${s.wins.map(w => `<div class="item"><span class="grow"><span class="b">${esc(w.text)}</span><span class="meta"><span>${fdate(w.date)}</span><span class="pill">${esc(WIN_KINDS.find(k => k[0] === w.kind)[1])}</span></span></span></div>`).join('') || empty('No achievements recorded yet.')}</div>${s.books.length ? `<p class="sm"><b>Books finished:</b> ${s.books.map(b => esc(b.title)).join(', ')}</p>` : ''}`, 'blush')}</div>
      ${card(y ? 'My year-end reflection' : 'My monthly reflection', rv ? `${rv.score ? `<p><span class="pill on">${rv.score} / 10</span></p>` : ''}${rv.a.map((a, i) => a ? `<p class="sm"><b>${esc(QUESTIONS[y ? 'year' : 'month'][i])}</b><br>${esc(a)}</p>` : '').join('')}` : '<p class="sm mute">Not written yet.</p>', 'soft', `<button type="button" class="link noprint" data-act="review" data-kind="${y ? 'year' : 'month'}" data-p="${y ? p + '-01-01' : p + '-01'}">${rv ? 'Edit' : 'Write it now'}</button>`)}</section>`;
    }
    const s = stats(String(S.year)), m = t.slice(0, 7);
    return `${sec('progress', 'Goal completion, habit consistency and the wins along the way.')}${tabs}
    <div class="stats">${stat('Goals', s.goals + '%', `${s.done} of ${S.goals.length} complete`, 'hi')}${stat('Habits, last 30 days', habitRate(plus(t, -29), t) + '%', 'consistency')}${stat('Tasks this month', stats(m).tasks, 'completed')}${stat('Achievements', S.wins.length, 'recorded')}</div>
    <div class="grid">${card('My goals', S.goals.map(g => `<div><div class="between sm"><span>${esc(g.title)}</span><b>${goalPct(g)}%</b></div>${bar(goalPct(g))}</div>`).join('') || empty('No goals yet.'), '', '<a class="link" href="#goals">All goals</a>')}
      ${card('Habit consistency', `${dots(30)}${S.habits.map(h => { let n = 0; for (let i = 0; i < 30; i++) if ((S.habitLog[plus(t, -i)] || []).includes(h.id)) n++; return `<div><div class="between sm"><span>${esc(h.name)}</span><b>${pct(n, 30)}%</b></div>${bar(pct(n, 30))}</div>`; }).join('')}`)}</div>
    ${card('Habit heatmap', heatmap(), '', '<span class="sm mute">Like a year of commits, but for your life</span>')}
    <div class="grid three">${stat('Journal days this year', s.journal)}${stat('Bible reading days', s.bible)}${stat('Books finished', s.books.length)}</div>
    <div class="grid"><a class="card notice-card" href="#progress/report"><h2>Monthly report</h2><p class="sm mute">Your month in numbers, ready to print.</p>${ic('arrow')}</a><a class="card notice-card" href="#progress/year"><h2>${S.year} year-end review</h2><p class="sm mute">Your whole journey in one place.</p>${ic('arrow')}</a></div>`;
  },
  word() {
    const [w, say] = daily(WORDS, -1);
    return `${sec('word', 'A new word, a new thought and a verse each day. Small seeds for a growing mind.')}
    <div class="grid">${wordCard(true)}<div class="stack">${thoughtCard()}${verseCard()}</div></div>
    <p class="sm mute">Yesterday’s word: <b>${esc(w)}</b> /${esc(say)}/</p>`;
  },
  reading() {
    const cols = [['reading', 'Currently reading'], ['want', `To read in ${S.year}`], ['done', 'Completed']];
    return `${sec('reading', 'Books to read, books on the go and the lessons they leave behind.', btn('book-add', 'Add a book', 'plus', 'main'))}
    <div class="stats">${stat('Completed', S.books.filter(b => b.status === 'done').length, `in ${S.year}: ${S.books.filter(b => b.status === 'done' && b.end.startsWith(String(S.year))).length}`, 'hi')}${stat('Reading now', S.books.filter(b => b.status === 'reading').length)}${stat('On my list', S.books.filter(b => b.status === 'want').length)}</div>
    <div class="grid three">${cols.map(([k, l]) => card(l, `<div class="list">${S.books.filter(b => b.status === k).map(b => `<button type="button" class="item book" data-act="book-add" data-id="${esc(b.id)}"><span class="spine"></span><span class="grow"><span class="b">${esc(b.title)}</span><span class="meta">${esc(b.author)}${b.end ? ` · finished ${fdate(b.end)}` : ''}</span>${b.lesson ? `<span class="meta">💡 ${esc(b.lesson)}</span>` : ''}</span></button>`).join('') || empty('Nothing here yet.')}</div>`, k === 'reading' ? 'glow' : '')).join('')}</div>`;
  },
  boundaries() {
    const q = [['attention', 'What deserves my attention?', 'The people, goals and things that get my best energy.'], ['stop', 'What must I stop tolerating?', 'Habits, situations or treatment I will no longer accept.'], ['distract', 'What distractions must I eliminate?', 'What steals my time and focus.'], ['limits', 'Which relationships and activities need boundaries?', 'Where I need to say no, or say less.']];
    return `${sec('boundaries', 'Boundaries protect your priorities. Decide once, then live by it.')}
    <div class="grid">${q.map(([k, l, s], i) => `<article class="card ${i % 3 ? '' : 'glow'}"><label class="field"><span class="b">${l}</span><span class="sm mute">${s}</span><textarea class="tall" data-bound="${k}">${esc(S.bounds[k])}</textarea></label></article>`).join('')}</div>
    <a class="notice" href="#ideas"><span>${ic('ideas')}<span><b>Tempted by a new idea?</b> Park it, and stay with what you chose.</span></span><span class="btn">Idea parking lot</span></a>`;
  },
  wins() {
    const done = S.goals.filter(g => goalPct(g) >= 100 && !S.wins.some(w => w.goal === g.id));
    const byMonth = [...S.wins].sort((a, b) => b.date.localeCompare(a.date)).reduce((m, w) => { const k = w.date.slice(0, 7); (m[k] ||= []).push(w); return m; }, {});
    return `${sec('wins', 'Milestones, completed goals, new skills, breakthroughs and things you are proud of.', btn('win', 'Add an achievement', 'plus', 'main'))}
    <div class="stats">${WIN_KINDS.map(([k, l]) => stat(l, S.wins.filter(w => w.kind === k).length)).join('')}</div>
    ${done.length ? card('Completed goals to celebrate', `<div class="list">${done.map(g => `<div class="item on"><span class="grow b">🎉 ${esc(g.title)}</span>${btn('win-goal', 'Add to my wins', '', 'main', `data-id="${esc(g.id)}"`)}</div>`).join('')}</div>`, 'glow') : ''}
    ${Object.keys(byMonth).length ? Object.entries(byMonth).map(([m, l]) => `<h2 class="sechead">${fdate(m + '-01', MONTH)}</h2><div class="grid fill">${l.map(w => `<button type="button" class="card win" data-act="win" data-id="${esc(w.id)}"><span class="pill">${esc(WIN_KINDS.find(k => k[0] === w.kind)[1])}</span><h3>${esc(w.text)}</h3><span class="sm mute">${fdate(w.date, LONG)}</span></button>`).join('')}</div>`).join('') : empty('Every win counts. Record your first one, however small.')}`;
  },
  reset() {
    const t = today(), m = resetOf || t.slice(0, 7), prev = shiftMonth(m, -1), r = S.resets[m] || {}, last = S.resets[prev], ps = stats(prev);
    const f = (k, l, s) => `<label class="field"><span class="b">${l}</span>${s ? `<span class="sm mute">${s}</span>` : ''}<textarea data-reset="${k}" data-m="${m}">${esc(r[k])}</textarea></label>`;
    return `${sec('reset', 'At the start of each month: look back, then choose on purpose.')}
    <div class="nav2">${btn('reset-shift', ic('left'), '', 'icon', 'data-n="-1" aria-label="Previous month"')}<span class="num">${fdate(m + '-01', MONTH)}</span>${btn('reset-shift', ic('right'), '', 'icon', 'data-n="1" aria-label="Next month"')}</div>
    <div class="grid side"><div class="stack">
      <article class="card glow"><p class="eyebrow">Step 1 · Look back at ${fdate(prev + '-01', { month: 'long' })}</p>
        <div class="stats mini">${stat('Tasks done', ps.tasks)}${stat('Habits kept', ps.habits + '%')}${stat('Journal days', ps.journal)}${stat('Wins', ps.wins.length)}</div>
        ${last?.targets ? `<p class="sm"><b>Last month’s targets:</b> ${esc(last.targets)}</p>` : ''}
        ${f('review', 'Review my previous goals', 'What moved, what stalled, and why?')}</article>
      <article class="card"><p class="eyebrow">Step 2 · Choose for ${fdate(m + '-01', { month: 'long' })}</p>
        ${f('intent', 'My intentions for this month', 'Who do I want to be this month?')}
        ${f('targets', 'My monthly targets', 'Measurable results: numbers, dates, finish lines.')}
        ${f('priorities', 'My priorities', 'The few things that come first.')}
        ${f('plan', 'My action plan', 'The first steps, and when I’ll take them.')}<p class="sm mute">Saved as you type.</p></article></div>
      ${card('My goals right now', S.goals.map(g => `<div><div class="between sm"><span>${esc(g.title)}</span><b>${goalPct(g)}%</b></div>${bar(goalPct(g))}</div>`).join('') || empty('No goals yet.'), 'soft', '<a class="link" href="#goals">Update</a>')}</div>`;
  },
  ideas() {
    return `${sec('ideas', 'A good idea will still be good later. Park it here and stay with what you chose.', btn('idea', 'Park an idea', 'ideas', 'main'))}
    <div class="grid"><div class="list" style="align-content:start">${S.ideas.map(x => `<button type="button" class="item" data-act="idea" data-id="${esc(x.id)}"><span class="grow"><span class="b">${esc(x.title)}</span><span class="meta"><span class="pill">${{ doing: 'Doing it', no: 'Not doing it' }[x.status] || 'Parked'}</span><span>${fdate(x.date)}</span></span>${x.away ? `<span class="meta">Would pull me from: ${esc(x.away)}</span>` : ''}</span></button>`).join('') || empty('Nothing parked yet.')}</div>
    ${card('Before you say yes', `<ol><li>Does this serve a goal I set for ${S.year}?</li><li>What would I stop doing to make room?</li><li>What proof do I have that it could work?</li><li>What happens if I wait three months?</li></ol>`, 'blush')}</div>`;
  },
  book() {
    const c = esc(BOOKING.coach);
    return `${head('Book a session', `Some things move faster with someone beside you. Choose a time to talk with ${c}.`, '', 'My Space')}
    <div class="grid"><article class="card glow"><h2>Time with ${c}</h2><p>Pick a day and time that suit you. Booking opens in a new tab.</p>
      <a class="btn main" href="${esc(BOOKING.url)}" target="_blank" rel="noopener noreferrer">${ic('planner')}See available times</a>
      <p class="sm mute">Your planner stays private. Nothing in it is sent with your booking.</p></article>
    ${card('Before you talk', `<ol><li>What do I most want to be different?</li><li>Which of my ${S.year} goals feels stuck, and why?</li><li>What have I already tried?</li><li>What would make this session worth it?</li></ol><a class="link" href="#goals">Look over my goals</a>`)}</div>`;
  },
  settings() {
    const list = (k, title, ph) => card(title, `<div>${S[k].map((x, i) => `<div class="edit"><span class="grow">${esc(x.name ?? x)}</span><button type="button" class="x" data-act="list-x" data-k="${k}" data-i="${i}" aria-label="Remove ${esc(x.name ?? x)}">×</button></div>`).join('')}</div>${quick('list', ph, `data-k="${k}"`)}`);
    const field = (l, el) => `<label class="field"><span>${l}</span>${el}</label>`;
    return `${head('My settings', 'Shape it around your life. You can change anything, any time.', '', 'My Space')}<div class="grid">${accountCard()}
    ${card('About me', `${field('My first name', `<input data-set="name" maxlength="40" value="${esc(S.name)}">`)}
      ${field(`My word for ${S.year}`, `<input data-set="word" maxlength="40" value="${esc(S.word)}">`)}
      ${field(`My vision for ${S.year}`, `<textarea data-set="vision">${esc(S.vision)}</textarea>`)}
      ${field('My currency', `<select data-set="currency">${currencyOpts(S.currency)}</select>`)}
      ${field('Daily Bible verse', `<select data-set="verse">${opts([['1', 'Show it on my home page'], ['', 'Show an affirmation instead']], S.verse ? '1' : '')}</select>`)}`)}
    ${card('My photo and look', `${face(true)}<div class="row">${btn('photo', S.photo ? 'Change my photo' : 'Add my photo', 'camera', 'main')}${S.photo ? btn('photo-x', 'Remove') : ''}</div>
      <p class="sm mute">Your photo is made smaller before it is saved.</p><h2 style="margin-top:20px">My colours</h2>${themes(S.theme)}<h2 style="margin-top:20px">Light or dark</h2>${looks(S.look)}`)}
    ${list('areas', 'Life areas', 'Add a life area')}${list('habits', 'Daily habits', 'Add a habit')}
    ${card('Back up and restore', `<p class="sm">${linked() ? 'Your planner is saved to your account automatically. You can also download your own copy whenever you like.' : 'Your planner is stored only in this browser, on this device. Clearing your browser or losing your phone would erase it. Save a backup each week and keep it somewhere safe, like your email or cloud drive.'}</p>
      <p class="sm b">Last backup: ${S.lastBackup ? fdate(S.lastBackup, LONG) : 'never'}</p><div class="row">${btn('backup', 'Download my backup', '', 'main')}${btn('restore', 'Restore from a backup')}</div>`, 'blush')}
    ${remindCard()}
    ${installCard()}
    ${card('Start again', `<p class="sm">Looking at the sample never touches your own planner. ${linked() && Sync.me.user ? 'Deleting your account removes your planner, pictures and every saved copy for good.' : 'Erasing removes your planner from this device for good.'}</p><div class="row">${mode === 'own' ? btn('sample', 'Show sample data') : ''}${linked() && Sync.me.user ? (mode === 'own' ? btn('delete-account', 'Delete my account', '', 'danger') : '') : btn('erase', 'Erase everything', '', 'danger')}</div>`)}</div>`;
  },
};
function affirmCard() {
  const a = daily(S.affirm);
  return a ? `<article class="card declare small"><p class="eyebrow">Today’s affirmation</p><blockquote>${esc(a.text)}</blockquote><a class="link" href="#affirm">Speak life</a></article>` : thoughtCard();
}

/* ---------- account ---------- */
const linked = () => !!Sync.link();
function accountCard() {
  const u = Sync.me.user, l = Sync.link();
  if (!Sync.me.ready || mode !== 'own') return '';
  const mine = localStorage.getItem(KEY.mycode);
  if (u) return card('My account', `<p>Signed in as <b>${esc(u.email)}</b></p>${mine ? `<p class="sm">My access code: <b>${esc(mine)}</b> ${link('paid-copy', 'Copy', `data-code="${esc(mine)}"`)}</p>` : ''}<p class="sm mute" data-saved></p><div class="row">${Sync.me.state === 'choose' ? btn('choose', 'Finish connecting', '', 'main') : btn('copies', 'See earlier copies')}${btn('signout', 'Sign out')}</div><p class="sm"><a class="link" href="privacy.html">Privacy</a></p>`, 'glow');
  return card(l ? 'Sign in again' : 'Keep my planner safe', `<p class="sm">${l ? `You were signed out of ${esc(l.user.email)}. Your planner is still here, but new changes are only on this device until you sign in.` : 'Sign in and your planner saves to your account by itself. If you lose your phone or clear your browser, it will still be there.'}</p>${btn('signin', 'Sign in with Google', '', 'main')}<p class="sm"><a class="link" href="privacy.html">How your information is used</a></p>`, 'glow');
}
function savedText() {
  if (mode === 'sample') return 'Sample data on this device';
  if (!Sync.me.user) return linked() ? (Sync.me.state === 'offline' ? 'Offline. Saved on this device' : 'Signed out. Saved on this device') : 'Saved on this device only';
  return { idle: 'Saved to your account', saving: 'Saving…', offline: 'Offline. Will save when you reconnect', choose: 'Finish connecting in Settings', full: 'Too large for your account. Remove a picture', error: 'Saved here. Retrying your account' }[Sync.me.state];
}
function showSaved() { $('#where').textContent = savedText(); $('#where').title = savedText(); document.querySelectorAll('[data-saved]').forEach(e => { e.textContent = savedText(); }); }

/* ---------- drawing ---------- */
const showing = k => k !== 'book' || /^https:\/\//.test(BOOKING.url);
function route() {
  let [p, sub] = location.hash.slice(1).split('/');
  if (Object.hasOwn(ALIAS, p)) [p, sub] = ALIAS[p].split('/');
  return Object.hasOwn(VIEW, p) && showing(p) ? [p, sub] : ['home'];
}
const tabOf = p => TABS.some(t => t[0] === p) ? p : ['settings', 'book'].includes(p) || SECTIONS[p] ? 'space' : 'home';
let drawnDay;
function paint(theme, look) {
  const [, accent, second, on = '#fff'] = THEMES[theme], r = document.documentElement;
  r.style.setProperty('--accent', accent);
  r.style.setProperty('--second', second);
  r.style.setProperty('--on-accent', on);
  r.dataset.theme = look;
  const dark = look === 'dark' || (look === 'auto' && !matchMedia('(prefers-color-scheme: light)').matches), paper = THEMES[theme][4];
  // Soft palettes tint the page in light mode, like coloured paper.
  if (paper && !dark) r.style.setProperty('--bg', paper);
  else r.style.removeProperty('--bg');
  document.querySelector('meta[name=theme-color]').content = dark ? '#060606' : paper || '#f4f3ef';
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
    && (!filter.prio || x.priority === filter.prio)).sort(order).map(taskRow).join('') || empty('Nothing here.');
}
function render() {
  const [p, sub] = route(), main = $('#main'), a = document.activeElement, tab = tabOf(p);
  // Remember which control had keyboard focus, so a redraw doesn't lose it.
  const spot = a && main.contains(a) && a.dataset.act ? `[data-act="${a.dataset.act}"]` + ['id', 'i', 'q', 'k', 'n'].filter(k => a.dataset[k] !== undefined).map(k => `[data-${k}="${CSS.escape(a.dataset[k])}"]`).join('') : '';
  drawnDay = today();
  paint(S.theme, S.look);
  document.title = (p === 'home' ? '' : PAGES[p] + ' · ') + `Intentional ME ${EDITION}`;
  const notice = mode === 'sample' ? `<div class="notice"><span><b>This is sample data.</b> Explore freely, none of it is real.</span>${btn('own', localStorage.getItem(KEY.own) ? 'Back to my planner' : 'Start my own planner', '', 'main')}</div>` : '';
  const safe = mode === 'own' && p === 'home' && Sync.me.ready && !Sync.me.user && Sync.me.state !== 'offline' ? `<div class="notice"><span><b>${linked() ? 'You’ve been signed out.' : 'Your planner is only on this device.'}</b> Sign in so you never lose it.</span>${btn('signin', 'Sign in with Google', '', 'main')}</div>` : '';
  const moved = main.dataset.page !== p || main.dataset.sub !== (sub || '');
  main.innerHTML = notice + safe + renewBar() + VIEW[p](sub);
  main.classList.toggle('enter', moved);
  main.dataset.page = p;
  main.dataset.sub = sub || '';
  // A locked year can be read, not changed: typing would only bring up the renewal sheet.
  if (mode === 'own' && access().state === 'locked') main.querySelectorAll('input, textarea, select').forEach(e => { e.disabled = true; });
  // Section pages open on their photo. A full address: inside a CSS variable a relative one would be read from css/.
  const ph = SECTIONS[p] && main.querySelector('.phead');
  if (ph) { ph.classList.add('pic'); ph.style.setProperty('--pic', `url("${new URL(PIC(p), location.href).href}")`); }
  if (p === 'time' && sub === 'priorities') drawTasks();
  main.querySelectorAll('.top textarea').forEach(fit);
  const inSection = SECTIONS[p] && !TABS.some(t => t[0] === p);
  $('#nav').innerHTML = TABS.map(([k, l]) => `<a href="#${k}" ${k === p || (k === 'space' && ['book', 'settings'].includes(p)) ? 'aria-current="page"' : ''}>${l}</a>`).join('');
  $('#megabtn').classList.toggle('on', !!inSection);
  $('#mega').innerHTML = `<div class="megagrid">${EXPERIENCES.map(([e, name, lead]) => `<div class="megacol x-${e}"><p class="megahead">${name}<span>${lead}</span></p>${Object.keys(SECTIONS).filter(s => SECTIONS[s][2] === e).map(s => `<a href="#${s}" ${s === p ? 'aria-current="page"' : ''}><span class="ico sm-ico">${ic(s)}</span><span><b>${esc(SECTIONS[s][0])}</b><small>${esc(SECTIONS[s][1])}</small></span></a>`).join('')}</div>`).join('')}</div>
    <div class="megafoot"><span class="sm mute" data-saved></span><a class="link" href="#settings">My settings</a></div>`;
  $('#me').innerHTML = S.photo ? `<img src="${S.photo}" alt="">` : esc((S.name || 'Me')[0].toUpperCase());
  $('#me').setAttribute('aria-current', p === 'space' ? 'page' : 'false');
  $('#tabs').innerHTML = TABS.map(([k, l]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${ic(k)}<span>${l}</span></a>`).join('');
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
function openSheet(html, cls = '') {
  if (dlg.open) dlg.close();
  dlg.className = cls;
  dlg.innerHTML = `<div class="sheet-in">${html}</div>`;
  dlg.showModal();
}
/* ---------- installing ---------- */
// A floating "Install app" button stays until the app is installed. On phones it opens a guide with the steps for
// that phone, plus a one-tap install where Chrome offers it. The guide also opens by itself once per visit.
const PHONE = Push.ios ? 'ios' : Push.android ? 'android' : '';
const IN_APP = /FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly|Snapchat|; wv\)/.test(navigator.userAgent); // browsers inside other apps can't install
const STEP_PIC = {
  dots: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', menu: '<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="3"/>',
  share: '<path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/>', add: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>', check: '<path d="M5 12l5 5 9-10"/>',
};
const INSTALL_STEPS = {
  ios: [['share', 'In <b>Safari</b>, tap <b>Share</b>. On newer iPhones it’s under <b>•••</b>.'], ['add', 'Scroll down and tap <b>Add to Home Screen</b>.'], ['check', 'Tap <b>Add</b>, then open Intentional ME from your Home Screen.']],
  android: [['menu', 'In <b>Chrome</b>, tap <b>⋮</b> at the top right.'], ['add', 'Tap <b>Install app</b> or <b>Add to Home screen</b>.'], ['check', 'Tap <b>Install</b>, then open Intentional ME from your home screen.']],
  desktop: [['add', 'In Chrome or Edge, click the <b>install icon</b> at the right of the address bar.'], ['check', 'Click <b>Install</b>.']],
};
function installNow() {
  if (!installPrompt) return Promise.resolve(false);
  const ev = installPrompt;
  installPrompt = null;
  ev.prompt();
  return ev.userChoice.then(c => { installFab(); return c.outcome === 'accepted'; }, () => false);
}
function installGuide() {
  const steps = INSTALL_STEPS[PHONE || 'desktop'], where = PHONE === 'ios' ? 'Safari' : 'Chrome';
  const pic = k => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STEP_PIC[k]}</svg>`;
  openSheet(`<div class="ig-head"><img src="icons/icon-192.png" alt="" width="56" height="56"><div><h2 id="dlg-title">Add Intentional ME to your home screen</h2><p class="sm mute">It opens full screen like an app, works offline and can remind you each day. No app store needed.</p></div></div>
    ${IN_APP ? `<p class="ig-warn">You’re inside another app’s browser, which can’t install apps. Open <b>${esc(location.host)}</b> in ${where} first.</p>` : ''}
    <ol class="ig-steps">${steps.map(([k, t], i) => `<li><span class="ig-no">${i + 1}</span><span class="ig-text">${t}</span><span class="ig-pic">${pic(k)}</span></li>`).join('')}</ol>
    <div class="ig-btns">${btn('install-now', 'Install now', 'install', 'main', installPrompt ? '' : 'hidden')}${btn('install-x', 'Not now', '', 'ghost')}</div>`, 'install');
  dlg.setAttribute('aria-labelledby', 'dlg-title');
}
// Shows or hides the floating button. It needs a phone or a browser that offers installing.
function installFab(on = !Push.installed() && (!!PHONE || !!installPrompt)) {
  let f = $('#installfab');
  if (!f) {
    f = document.createElement('button');
    f.type = 'button'; f.id = 'installfab'; f.dataset.act = 'install'; f.hidden = true;
    f.setAttribute('aria-label', 'Install the Intentional ME app');
    f.innerHTML = '<img src="icons/icon-192.png" alt="" width="30" height="30"><span>Install app</span>';
    document.body.append(f);
  }
  f.hidden = !on;
  document.body.classList.toggle('has-fab', on);
}
function offerInstall() {
  if (!PHONE || Push.installed() || draft || !$('#setup').hidden || dlg.open) return;
  try { if (sessionStorage.getItem('im.install-shown')) return; sessionStorage.setItem('im.install-shown', '1'); } catch { return; }
  installGuide();
}

/* ---------- renewing after the year ---------- */
// The planner covers one year (S.year). From 1 January of each later year it needs a code for that year,
// bought on Selar or Nestuge. Until then there are a few days' grace; after that the planner can be read
// and backed up, but nothing new is saved. Sample data is never locked.
function access(on = today()) {
  const y = +on.slice(0, 4);
  if (mode !== 'own' || y <= S.year || S.paid.includes(y)) return { state: 'open', year: y };
  const until = plus(`${y}-01-01`, RENEW.graceDays - 1);
  return { state: on <= until ? 'grace' : 'locked', year: y, until };
}
function renewBar() {
  const a = access();
  if (a.state === 'open') return '';
  const lead = a.state === 'grace'
    ? `<b>Renew for ${a.year}.</b> Your ${S.year} year has ended. Renew by ${fdate(a.until, { day: 'numeric', month: 'long' })} to keep planning.`
    : `<b>Your ${S.year} year has ended.</b> Your records are safe to read and download. Renew for ${a.year} to keep planning.`;
  return `<div class="notice glow renew-bar"><span>${ic('wins')}<span>${lead}</span></span>${btn('renew', `Renew for ${RENEW.price}`, '', 'main')}</div>`;
}
const deviceId = () => {
  let d = '';
  try { d = localStorage.getItem(KEY.device) || ''; if (!d) { d = Array.from(crypto.getRandomValues(new Uint8Array(18)), b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem(KEY.device, d); } } catch { /* private mode */ }
  return d || 'unknown-device-000';
};
function renewSheet(msg = '') {
  const a = access(), y = a.year, links = [['selar', 'Pay on Selar'], ['nestuge', 'Pay on Nestuge']].filter(([k]) => RENEW[k]);
  if (dlg.open && dlg.classList.contains('renew')) { const e = dlg.querySelector('.err'); if (e) e.textContent = msg; return; }
  openSheet(`<p class="eyebrow">${S.year} Edition</p><h2 id="dlg-title">Renew for ${y}</h2>
    <p class="sm">Keep planning, journalling and tracking your growth for another year. Your ${S.year} records stay with you.</p>
    <ol class="ig-steps"><li><span class="ig-no">1</span><span class="ig-text">Pay <b>${RENEW.price}</b>${links.length ? '' : ' (the payment link is coming soon)'}.</span></li><li><span class="ig-no">2</span><span class="ig-text">You’ll get an access code like <b>IM${String(y).slice(2)}-XXXXX-XXXXX</b>.</span></li><li><span class="ig-no">3</span><span class="ig-text">Enter it below.</span></li></ol>
    ${links.length ? `<div class="ig-btns">${links.map(([k, l]) => `<a class="btn main" href="${esc(RENEW[k])}" target="_blank" rel="noopener">${l}</a>`).join('')}</div>` : ''}
    <form class="redeem" data-form="redeem" novalidate><label class="field"><span>My access code</span><input name="code" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" maxlength="24" placeholder="IM${String(y).slice(2)}-XXXXX-XXXXX" required></label>
    <p class="err" role="alert">${esc(msg)}</p>
    ${Sync.me.ready && !Sync.me.user ? `<p class="sm mute">Sign in with Google first so your code works on all your devices. ${link('signin', 'Sign in')}</p>` : ''}
    <div class="ig-btns"><button class="btn main">Unlock ${y}</button>${btn('backup', `Download my ${S.year} backup`, '', 'ghost')}${btn('install-x', a.state === 'locked' ? 'Just look at my records' : 'Not now', '', 'ghost')}</div></form>`, 'install renew');
  dlg.setAttribute('aria-labelledby', 'dlg-title');
}
async function redeem(form) {
  const code = form.code.value.trim(), b = form.querySelector('button.main');
  if (!code) return renewSheet('Enter the code you were sent after paying.');
  b.disabled = true;
  try {
    const r = await fetch('api/access/redeem', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, device: deviceId() }), signal: AbortSignal.timeout(15000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      renewSheet({ 'bad-code': 'That doesn’t look like an access code. It looks like IM28-XXXXX-XXXXX.', unknown: 'We couldn’t find that code. Check it and try again.', used: 'That code has already been used on another account or device.' }[j.error] || 'Something went wrong. Please try again.');
      return;
    }
    S.paid = [...new Set([...S.paid, j.year])];
    store(); Sync.changed(); // saved straight away: this is the change that unlocks
    dlg.close();
    render();
    toast(`You’re all set for ${j.year}. Thank you!`);
  } catch { renewSheet(navigator.onLine ? 'Couldn’t reach the server. Please try again.' : 'You’re offline. Connect to the internet to enter your code.'); }
  finally { b.disabled = false; }
}

/* ---------- access codes: getting into the app ---------- */
// A planner of your own needs an access code, bought on Selar or Nestuge and emailed to the buyer.
// Planners made before codes existed keep working. Looking around the sample is always free.
// Signing in with a code also makes an account for it, so the planner saves and follows you to other devices.
const passYears = () => { try { const p = JSON.parse(localStorage.getItem(KEY.pass)); return Array.isArray(p) ? p.filter(Number.isInteger) : []; } catch { return []; } };
const addPass = y => { try { localStorage.setItem(KEY.pass, JSON.stringify([...new Set([...passYears(), y])])); } catch { /* private mode */ } };
const paidYears = () => [...new Set([...passYears(), ...(Sync.me.user?.paid || [])])];
const entitled = () => paidYears().some(y => y >= EDITION);
const CODE_ERRORS = {
  'bad-code': `That doesn’t look like an access code. It looks like IM${String(EDITION).slice(2)}-XXXXX-XXXXX.`,
  unknown: 'We couldn’t find that code. Check it against your email and try again.',
  used: `That code is already in use on another account. If it’s yours, email ${RENEW.help}.`,
  google: 'That code is linked to a Google account. Sign in with Google instead.',
  linked: 'That code was added to another account. Sign in with the code you used first.',
  devices: `That code is already signed in on 5 devices. Sign out on one of them, or email ${RENEW.help}.`,
  'not-set-up': 'Access codes aren’t available right now. Please try again later.',
};
let gate = { welcome: false, code: '', msg: '' };
function drawGate(o = {}) {
  gate = { ...gate, msg: '', ...o };
  const yy = String(EDITION).slice(2), w = gate.welcome, google = Sync.me.ready && !Sync.me.user;
  paint(draft?.theme || 'layers', draft?.look || 'dark');
  $('#setup').hidden = false; $('#app').inert = true;
  $('#setup').innerHTML = `<form class="setup gate enter" data-form="gate" novalidate>
    <div class="brandline"><img src="icons/icon-192.png" alt="" width="44" height="44"><span><b>INTENTIONAL ME</b><small>${EDITION} Edition</small></span></div>
    ${w ? '<span class="pill-label">Thank you for your purchase</span>' : ''}
    <h1>${w ? 'Your code is<br><em>on its way</em>.' : `Unlock your<br><em>${EDITION}</em>.`}</h1>
    <p class="lead">${w ? 'We’ve emailed your access code to the address you paid with. It can take a few minutes, so check Spam or Promotions too.' : `Enter the access code from your email. It looks like <b>IM${yy}-XXXXX-XXXXX</b>.`}</p>
    ${PHONE && !Push.installed() ? `<div class="gate-tip"><span>${ic('install')}<span><b>Add the app to your home screen first.</b> Then open it from there and sign in with your code.</span></span>${btn('install', 'Show me how')}</div>` : ''}
    <label class="field"><span>My access code</span><input name="code" value="${esc(gate.code)}" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" maxlength="24" placeholder="IM${yy}-XXXXX-XXXXX"></label>
    <p class="err" role="alert">${esc(gate.msg)}</p>
    <div class="between">${btn('gate-back', 'Back')}<button class="btn main">Sign in with my access code</button></div>
    <div class="gate-more">
      ${RENEW.selar || RENEW.nestuge ? `<p>Don’t have a code yet? ${[['selar', 'Selar'], ['nestuge', 'Nestuge']].filter(([k]) => RENEW[k]).map(([k, n], i) => `<a class="link" href="${esc(RENEW[k])}" target="_blank" rel="noopener">${i ? `or on ${n}` : `Get it for ${RENEW.price} on ${n}`}</a>`).join(' ')}</p>` : ''}
      <p>Lost your code? ${link('gate-lost', 'Email it to me again')}</p>
      ${google ? `<p>Already have a planner with Google? ${link('signin', 'Sign in with Google')}</p>` : ''}
      <p>${link('sample', 'Just look around first')}</p>
    </div></form>`;
  hideToast();
  $('#setup').scrollTop = 0;
  if (!PHONE || Push.installed()) $('#setup [name=code]')?.focus();
}
async function codeSignIn(form) {
  const code = form.code.value.trim(), b = form.querySelector('button.main'), say = m => { gate.msg = m; form.querySelector('.err').textContent = m; };
  gate.code = code;
  if (!code) return say(`Enter the code from your email. It looks like IM${String(EDITION).slice(2)}-XXXXX-XXXXX.`);
  b.disabled = true; b.textContent = 'Checking…';
  try {
    const path = Sync.me.user ? 'api/access/redeem' : 'api/access/signin';
    const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, device: deviceId() }), signal: AbortSignal.timeout(15000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return say(CODE_ERRORS[j.error] || 'Something went wrong. Please try again.');
    addPass(j.year);
    try { localStorage.setItem(KEY.mycode, code.toUpperCase()); } catch { /* private mode */ }
    if (j.signedIn) {
      await Sync.start();
      const saved = read(KEY.own);
      if (saved) { // this code's account already has a planner: open it
        localStorage.removeItem(KEY.draft); endSetup();
        mode = 'own'; S = saved; localStorage.setItem(KEY.mode, 'own');
        location.hash = 'home'; render();
        return toast(`Welcome back${S.name ? ', ' + S.name : ''}. Your planner is here.`);
      }
    }
    gate.code = '';
    step = Math.max(step, 1);
    drawSetup(true);
    toast('You’re in. Let’s set up your planner.');
  } catch { say(navigator.onLine ? 'Couldn’t reach the server. Please try again.' : 'You’re offline. Connect to the internet to sign in with your code.'); }
  finally { b.disabled = false; b.textContent = 'Sign in with my access code'; }
}
/* ---------- arriving from the payment link ---------- */
// Selar sends buyers to /#paid=<token> after paying (and the PDF it emails has the same link).
// The server makes this device's own code, the app signs in with it, and setup starts. No email needed.
function drawPaid(state, code = '', msg = '') {
  paint(draft?.theme || 'layers', draft?.look || 'dark');
  $('#setup').hidden = false; $('#app').inert = true;
  const install = PHONE && !Push.installed();
  const body = state === 'wait'
    ? `<h1>Payment received.<br><em>One moment…</em></h1><p class="lead">We’re making your personal access code.</p>`
    : state === 'fail'
      ? `<h1>Your code didn’t<br><em>come through</em>.</h1><p class="lead">${esc(msg)}</p>
        <div class="between">${btn('paid-retry', 'Try again', '', 'main')}</div>
        <div class="gate-more"><p>Still stuck? Email <a class="link" href="mailto:${RENEW.help}">${RENEW.help}</a> with your Selar receipt and we’ll send your code.</p><p>Already have a code? ${link('code-signin', 'Sign in with my access code')}</p></div>`
      : `<span class="pill-label">Payment received · thank you</span>
        <h1>You’re in.<br><em>Welcome.</em></h1>
        <p class="lead">This is your personal access code. You’re already signed in here.</p>
        <div class="paid-code"><b>${esc(code)}</b>${btn('paid-copy', 'Copy', '', '', `data-code="${esc(code)}"`)}</div>
        <p class="sm">Keep it safe: take a screenshot or write it down. You’ll use it to sign in ${install ? 'from your home-screen app and ' : ''}on your other devices.</p>
        ${install ? `<div class="gate-tip"><span>${ic('install')}<span><b>Next: add the app to your home screen.</b> Open it from there and choose “Sign in with my access code”.</span></span>${btn('install', 'Show me how')}</div>` : ''}
        <div class="between"><span></span><button type="button" class="btn main" data-act="paid-go">Set up my planner</button></div>`;
  $('#setup').innerHTML = `<div class="setup gate enter"><div class="brandline"><img src="icons/icon-192.png" alt="" width="44" height="44"><span><b>INTENTIONAL ME</b><small>${EDITION} Edition</small></span></div>${body}</div>`;
  $('#setup').scrollTop = 0;
}
let paidToken = '';
async function claimPaid(token = paidToken) {
  paidToken = token;
  drawPaid('wait');
  const post = (path, body) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) }).then(async r => ({ ok: r.ok, ...(await r.json().catch(() => ({}))) }));
  try {
    const c = await post('api/access/claim', { token, device: deviceId() });
    if (!c.ok) return drawPaid('fail', '', { 'bad-link': 'This payment link isn’t valid any more.', 'too-many': `We couldn’t create your code just now. Please email ${RENEW.help} with your Selar receipt and we’ll send it to you.` }[c.error] || 'Something went wrong on our side.');
    // Sign in with it: a new account for the code, or the account this device is already signed in to.
    const s = await post(Sync.me.user ? 'api/access/redeem' : 'api/access/signin', { code: c.code, device: deviceId() });
    if (!s.ok && s.error !== 'devices') return drawPaid('fail', '', CODE_ERRORS[s.error] || 'Something went wrong on our side.');
    addPass(c.year);
    try { localStorage.setItem(KEY.mycode, c.code); } catch { /* private mode */ }
    if (s.signedIn) await Sync.start();
    const own = read(KEY.own);
    if (own) { // renewing, or this device already has the planner
      mode = 'own'; S = own;
      S.paid = [...new Set([...S.paid, c.year])];
      store(); Sync.changed(); localStorage.setItem(KEY.mode, 'own');
      localStorage.removeItem(KEY.draft); endSetup(); render();
      openSheet(`<span class="pill-label">Payment received · thank you</span><h2 id="dlg-title">You’re all set for ${c.year}</h2><p class="sm">Your access code, for signing in on other devices:</p><div class="paid-code"><b>${esc(c.code)}</b>${btn('paid-copy', 'Copy', '', '', `data-code="${esc(c.code)}"`)}</div><div class="ig-btns">${btn('install-x', 'Done', '', 'main')}</div>`, 'install');
      return;
    }
    drawPaid('done', c.code);
  } catch { drawPaid('fail', '', navigator.onLine ? 'We couldn’t reach the server.' : 'You’re offline. Connect to the internet, then tap Try again.'); }
}

function lostSheet(msg = '', ok = false) {
  openSheet(`<h2 id="dlg-title">Email my code again</h2><p class="sm">Enter the email address you paid with. We’ll send your code to it again.</p>
    <form data-form="lost" novalidate><label class="field"><span>My email</span><input name="email" type="email" autocomplete="email" required></label>
    <p class="${ok ? 'sm' : 'err'}" role="alert">${esc(msg)}</p>
    <div class="ig-btns"><button class="btn main">Send my code</button>${btn('install-x', ok ? 'Done' : 'Cancel', '', 'ghost')}</div>
    <p class="sm mute">Still stuck? Email <a class="link" href="mailto:${RENEW.help}">${RENEW.help}</a> with your payment receipt.</p></form>`, 'install');
  dlg.setAttribute('aria-labelledby', 'dlg-title');
}
async function lostCode(form) {
  const email = form.email.value.trim(), b = form.querySelector('button.main');
  if (!/^\S+@\S+\.\S+$/.test(email)) return lostSheet('Enter the email address you paid with.');
  b.disabled = true;
  try {
    const r = await fetch('api/access/resend', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email }), signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error();
    lostSheet(`If ${email} bought a code, it’s on its way. Check Spam or Promotions too. Bought on Selar in the last few hours? Your code may still be on its way.`, true);
  } catch { lostSheet(navigator.onLine ? 'Couldn’t reach the server. Please try again.' : 'You’re offline. Connect to the internet and try again.'); }
}

// Choosing colours, once, for planners made before setup asked for them. Closing it in any way counts as chosen.
function colourSheet(refresh) {
  const body = `<p class="eyebrow">New in your planner</p><h2 id="dlg-title">Choose your colours</h2><p class="sm mute">Tap one to see it on your planner. You can change it any time in My settings.</p>${themes(S.theme)}<p class="field-label">Light or dark</p>${looks(S.look)}<div class="row end">${btn('colours-done', 'Save my colours', '', 'main')}</div>`;
  if (refresh) { if (dlg.open && dlg.classList.contains('colours')) dlg.querySelector('.sheet-in').innerHTML = body; return; }
  openSheet(body, 'colours');
  dlg.setAttribute('aria-labelledby', 'dlg-title');
  dlg.addEventListener('close', () => { if (mode === 'own' && !S.colours) commit(() => { S.colours = true; }); }, { once: true });
}
function offerColours() {
  if (mode === 'own' && !S.colours && !draft && $('#setup').hidden && !dlg.open) colourSheet();
}
// Search and quick add, opened with "/" or Ctrl+K.
let palItems = [], palSel = 0;
function palList(raw) {
  const q = raw.trim().toLowerCase(), go = (label, hint, icon, run) => ({ label, hint, icon, run });
  const nav = h => () => { location.hash = h; };
  const acts = [
    go('Add a to-do', 'Daily Intentions', 'plus', () => ACT.task({})),
    go('Log money', 'Financial Goals', 'money', () => ACT.money({})),
    go('Add a goal', 'My Goals', 'goals', () => ACT.goal({})),
    go('Add an important date', 'My 2027 Planner', 'planner', () => ACT.event({})),
    go('Write in my journal', 'My Journal', 'journal', () => ACT['jr-open']()),
    go('Add an achievement', 'My Achievements', 'wins', () => ACT.win({})),
    go('Park an idea', 'Idea Parking Lot', 'ideas', () => ACT.idea({})),
    go('Start a focus session', 'Focus timer', 'time', () => { location.hash = 'home'; ACT.timer({ k: 'start' }); }),
    go('Add a widget', 'Home dashboard', 'home', () => { location.hash = 'home'; setTimeout(() => ACT['widget-gallery'](), 50); }),
    go(S.look === 'light' ? 'Switch to dark mode' : 'Switch to light mode', 'Appearance', 'settings', () => commit(() => { S.look = S.look === 'light' ? 'dark' : 'light'; })),
  ];
  const pages = [go('Home', 'My dashboard', 'home', nav('home')), go('My Space', 'All sections', 'space', nav('space')), go('My settings', 'Name, colours, backup', 'settings', nav('settings')),
    ...Object.entries(SECTIONS).map(([k, v]) => go(v[0], v[1], k, nav(k)))];
  let l = [...acts, ...pages];
  if (q) l = l.filter(x => `${x.label} ${x.hint}`.toLowerCase().includes(q));
  if (q.length > 1) {
    const p = parseTask(raw), hint = [p.due && p.due !== today() ? fdate(p.due, { weekday: 'short', day: 'numeric', month: 'short' }) : 'Today', p.area && '#' + p.area, p.priority !== 'medium' && p.priority + ' priority'].filter(Boolean).join(' · ');
    const add = go(`Add to-do: “${p.title}”`, hint, 'plus', () => { if (commit(() => { S.tasks.push(newTask(p)); })) toast(`Added for ${p.due && p.due !== today() ? fdate(p.due, LONG) : 'today'}.`); });
    l = l.length ? [...l.slice(0, 7), add] : [add];
  }
  return l.slice(0, 8);
}
function drawPal() {
  $('#pl').innerHTML = palItems.map((x, i) => `<button type="button" class="pitem ${i === palSel ? 'sel' : ''}" data-act="pal-go" data-i="${i}" role="option" aria-selected="${i === palSel}"><span class="ico sm-ico">${ic(ICON[x.icon] ? x.icon : 'arrow')}</span><span class="grow"><b>${esc(x.label)}</b><small>${esc(x.hint)}</small></span><kbd>↵</kbd></button>`).join('') || empty('Nothing matches.');
}
function openForm({ title, sub, fields, saveLabel = 'Save', onSave, onDelete, onChange }) {
  dlg.className = '';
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
const areaOpts = cur => [['', 'No area'], ...new Set([...S.areas, ...GOAL_KINDS, ...(cur ? [cur] : [])])];
const editRoad = () => S.roadmap[S.year] = road();
const QUESTIONS = {
  week: ['What went well this week?', 'What was harder than it should have been?', 'What did I learn?', 'What are my three priorities for next week?'],
  month: ['What am I proudest of this month?', 'What will I stop doing?', 'What will I start doing?', 'What will I keep doing?', 'Which three results matter most next month?'],
  year: ['What am I most proud of this year?', 'How have I grown, spiritually and personally?', 'What did this year teach me?', 'What am I leaving behind?', 'Who do I want to thank?', 'What word do I carry into next year, and why?'],
};
function speak(text) {
  if (!('speechSynthesis' in window)) return toast('Reading aloud isn’t available on this device.');
  speechSynthesis.cancel();
  speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text), { rate: .95 }));
}

const ACT = {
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
  care(d) { commit(() => { const l = S.careLog[today()] || []; S.careLog[today()] = l.includes(d.id) ? l.filter(x => x !== d.id) : [...l, d.id]; }); },
  tab(d) { filter.tab = d.k; drawTasks(); $(`[data-act=tab][data-k=${d.k}]`).focus(); },
  'goal-area'(d) { goalArea = d.k; render(); },
  'week-go'(d) { weekOf = +d.n ? plus(weekOf || monday(today()), +d.n) : null; render(); },
  'month-go'(d) { monthOf = shiftMonth(monthOf || today().slice(0, 7), +d.n); render(); },
  'cal-go'(d) { calOf = shiftMonth(calOf || today().slice(0, 7), +d.n); render(); },
  'cal-month'(d) { calOf = d.m; location.hash = 'planner/month'; },
  'rep-go'(d) { repOf = shiftMonth(repOf || today().slice(0, 7), +d.n); render(); },
  'reset-shift'(d) { resetOf = shiftMonth(resetOf || today().slice(0, 7), +d.n); render(); },
  'reset-go'(d) { resetOf = d.m; location.hash = 'reset'; },
  'jr-go'(d) { jrOf = +d.n && plus(jrOf || today(), +d.n) < today() ? plus(jrOf || today(), +d.n) : null; render(); },
  'jr-day'(d) { jrOf = d.d; render(); window.scrollTo(0, 0); },
  'jr-open'() { jrOf = null; location.hash = 'journal'; },
  mood(d) { commit(() => { const e = S.journal[d.d] ||= {}; e.mood = e.mood === d.k ? '' : d.k; }); },
  focus() {
    const w = weekOf || monday(today()), f = S.focus[w] || [];
    openForm({ title: 'This week’s focus', sub: 'If only three things happened, which would make it a good week?', fields: [0, 1, 2].map(i => ({ k: 'f' + i, label: `Focus ${i + 1}`, value: f[i] })), onSave: o => commit(() => { S.focus[w] = [o.f0, o.f1, o.f2]; }) });
  },
  goal(d) {
    const g = byId('goals', d.id), v = g || { by: `${S.year}-12-31`, steps: [], area: d.area || '' };
    openForm({
      title: g ? 'Edit goal' : 'New goal', sub: 'Track it with a number, a list of steps, or both.', saveLabel: 'Save goal', onDelete: drop('goals', g, 'Goal'),
      fields: [
        { k: 'title', label: 'Goal', value: v.title, ph: 'e.g. Save for a family trip', req: 1 },
        { k: 'area', label: 'Area', type: 'select', options: areaOpts(v.area), value: v.area || '', half: 1 },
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
        const before = g ? goalPct(g) : 0;
        if (put('goals', g, o)) cheer(g ? byId('goals', g.id) : S.goals[0], before);
      },
    });
  },
  progress(d) { const g = byId('goals', d.id), before = goalPct(g); openForm({ title: 'Update progress', sub: g.title, fields: [{ k: 'now', label: `Where I am now (of ${num(g.target)} ${g.unit || ''})`, type: 'num', value: g.now }], onSave: o => { if (put('goals', g, o)) cheer(byId('goals', g.id), before); } }); },
  step(d) { const g = byId('goals', d.id), before = goalPct(g); if (commit(() => { const s = byId('goals', d.id).steps[d.i]; s.done = !s.done; })) cheer(byId('goals', d.id), before); },
  'win-goal'(d) { const g = byId('goals', d.id); commit(() => { S.wins.unshift({ id: uid(), date: today(), kind: 'goal', text: g.title, goal: g.id }); }); toast('Added to your achievements. Well done!'); },
  win(d) {
    const w = byId('wins', d.id);
    openForm({ title: w ? 'Edit achievement' : 'New achievement', sub: 'Big or small, it counts.', onDelete: drop('wins', w, 'Achievement'),
      fields: [{ k: 'text', label: 'What did you achieve?', value: w?.text, req: 1 }, { k: 'kind', label: 'Kind', type: 'select', options: WIN_KINDS, value: w?.kind || 'milestone', half: 1 }, { k: 'date', label: 'Date', type: 'date', value: w?.date || today(), req: 1, half: 1 }],
      onSave: o => put('wins', w, o) });
  },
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
  budget() {
    openForm({ title: 'My monthly budget', sub: 'Set a limit for the categories you want to watch. Leave the rest empty.',
      fields: CAT_OUT.filter(c => c !== SAVING && c !== GIVING).map((c, i) => ({ k: 'c' + i, label: c, type: 'num', value: S.budget[c] || '', half: 1, cat: c })),
      onSave: o => commit(() => { S.budget = Object.fromEntries(CAT_OUT.filter(c => c !== SAVING && c !== GIVING).map((c, i) => [c, o['c' + i]]).filter(([, v]) => v > 0)); }) });
  },
  'money-goal'() {
    const g = S.moneyGoal || { from: today() };
    openForm({
      title: 'My savings target', sub: `Everything logged to “${SAVING}” from the start date counts.`,
      fields: [{ k: 'target', label: `Target (${symbol(S.currency)})`, type: 'num', value: g.target, req: 1, half: 1 }, { k: 'from', label: 'Count from', type: 'date', value: g.from, req: 1, half: 1 }],
      onSave: o => commit(() => { S.moneyGoal = o; }),
      onDelete: S.moneyGoal && (() => commit(() => { S.moneyGoal = null; }, 'Savings target removed.')),
    });
  },
  event(d) {
    const e = byId('events', d.id);
    openForm({ title: e ? 'Edit date' : 'Important date', onDelete: drop('events', e, 'Date'),
      fields: [{ k: 'title', label: 'What is it?', value: e?.title, ph: 'e.g. Mum’s birthday', req: 1 }, { k: 'date', label: 'Date', type: 'date', value: e?.date || d.date || today(), req: 1, half: 1 }, { k: 'note', label: 'Note', value: e?.note, half: 1 }],
      onSave: o => put('events', e, o) });
  },
  'day-add'(d) {
    openForm({ title: fdate(d.date, LONG), fields: [{ k: 'kind', label: 'Add', type: 'seg', value: 'task', options: [['task', 'A to-do'], ['event', 'An important date']] }, { k: 'title', label: 'What is it?', req: 1 }],
      onSave: o => commit(() => {
        if (o.kind === 'event') S.events.push({ id: uid(), date: d.date, title: o.title, note: '' });
        else S.tasks.push({ id: uid(), title: o.title, area: '', due: d.date, priority: 'medium', status: 'todo', repeat: 'none', notes: '', doneAt: '' });
      }) });
  },
  'cal-export'() {
    const st = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), clip = s => s.replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, ' ');
    const ev = S.events.flatMap(e => ['BEGIN:VEVENT', `UID:${e.id}@intentional-me`, `DTSTAMP:${st}`, `DTSTART;VALUE=DATE:${e.date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${plus(e.date, 1).replace(/-/g, '')}`, `SUMMARY:${clip(e.title)}`, ...(e.note ? [`DESCRIPTION:${clip(e.note)}`] : []), 'END:VEVENT']);
    download(`intentional-me-${S.year}-dates.ics`, 'text/calendar', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Intentional ME//Planner//EN', ...ev, 'END:VCALENDAR', ''].join('\r\n'));
  },
  tile(d) {
    const b = byId('board', d.id), cap = { k: 'caption', label: 'Caption (optional)', value: b?.caption };
    openForm({
      title: b ? 'Edit tile' : 'Add words', onDelete: drop('board', b, 'Tile'),
      fields: b?.img ? [cap] : [{ k: 'text', label: 'A dream, a phrase or a promise to yourself', type: 'area', value: b?.text, req: 1 }, { k: 'bg', label: 'Background', type: 'seg', options: [['soft', 'Soft'], ['accent', 'Accent'], ['second', 'Second'], ['bold', 'Bold']], value: b?.bg || 'soft' }, cap],
      onSave: o => put('board', b, b ? o : { img: '', ...o }),
    });
  },
  async 'board-png'() {
    try { download(`my-${S.year}-vision-board.png`, 'image/png', await boardImage()); }
    catch { toast('The board could not be drawn on this device.'); }
  },
  mile(d) { commit(() => { const x = editRoad()[d.q].items.find(i => i.id === d.id); x.done = !x.done; }); },
  'mile-x'(d) { commit(() => { const q = editRoad()[d.q]; q.items = q.items.filter(i => i.id !== d.id); }, 'Milestone removed.'); },
  season(d) { openForm({ title: 'Name this season', fields: [{ k: 'name', label: `Q${+d.q + 1} is my season of…`, value: road()[d.q].name, req: 1 }], onSave: o => commit(() => { editRoad()[d.q].name = o.name; }) }); },
  review(d) {
    const t = today(), old = d.id && byId('reviews', d.id), kind = old ? old.kind : d.kind, wk = kind === 'week';
    const p = old ? old.period : d.p || (wk ? monday(t) : kind === 'year' ? `${S.year}-01-01` : t.slice(0, 8) + '01');
    const r = old || S.reviews.find(x => x.kind === kind && x.period === p);
    const s = stats(kind === 'year' ? p.slice(0, 4) : p.slice(0, 7));
    const done = wk ? S.tasks.filter(x => x.status === 'done' && x.doneAt >= p && x.doneAt <= plus(p, 6)).length : s.tasks;
    const qs = QUESTIONS[kind];
    openForm({
      title: { week: 'Weekly review', month: 'Monthly reflection', year: `${p.slice(0, 4)} year-end review` }[kind],
      sub: wk ? `Week of ${fdate(p)} · tasks done: ${done} · ${habitRate(p, plus(p, 6))}% of habits kept` : `${kind === 'year' ? p.slice(0, 4) : fdate(p, MONTH)} · tasks done: ${done} · ${s.habits}% of habits kept · ${s.wins.length} achievements`,
      saveLabel: 'Save', onDelete: drop('reviews', r, 'Review'),
      fields: [...qs.map((label, i) => ({ k: 'q' + i, label, type: 'area', value: r?.a[i] })), { k: 'score', label: `My score for this ${kind}, out of 10`, type: 'seg', options: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], value: r?.score }],
      onSave: o => {
        const ok = put('reviews', r, { kind, period: p, score: +o.score || 0, a: qs.map((_, i) => o['q' + i]) });
        if (ok && kind === 'month' && showing('book')) toast(`Saved. Talk it through with ${BOOKING.coach}?`, () => { location.hash = 'book'; }, 'Book a session');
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
  prayer(d) {
    const p = byId('prayers', d.id);
    openForm({ title: p.kind === 'request' ? 'Prayer request' : 'Prayer journal', onDelete: drop('prayers', p, 'Entry'),
      fields: [{ k: 'text', label: p.kind === 'request' ? 'Request' : 'Prayer', type: 'area', value: p.text, req: 1 }, { k: 'date', label: 'Date', type: 'date', value: p.date, req: 1 }],
      onSave: o => put('prayers', p, o) });
  },
  'prayer-answer'(d) { commit(() => { const p = byId('prayers', d.id); p.answered = p.answered ? '' : today(); }); if (byId('prayers', d.id).answered) toast('Answered! Remember His faithfulness.'); },
  'read-today'() { commit(() => { const t = today(); S.readLog = S.readLog.includes(t) ? S.readLog.filter(x => x !== t) : [...S.readLog, t]; }); },
  'verse-save'(d) { if (S.scriptures.some(x => x.ref === d.r)) return toast('Already in My scriptures.'); commit(() => { S.scriptures.unshift({ id: uid(), text: d.t, ref: d.r }); }); toast('Saved to My scriptures.'); },
  scripture(d) {
    const x = byId('scriptures', d.id);
    openForm({ title: x ? 'Edit verse' : 'Add a verse', onDelete: drop('scriptures', x, 'Verse'), fields: [{ k: 'text', label: 'Verse', type: 'area', value: x?.text, req: 1 }, { k: 'ref', label: 'Reference', value: x?.ref, ph: 'e.g. Jeremiah 29:11', req: 1 }], onSave: o => put('scriptures', x, o) });
  },
  growth(d) {
    const g = byId('growth', d.id);
    openForm({ title: { lesson: 'Lesson', skill: 'Skill', challenge: 'Challenge' }[g.kind], onDelete: drop('growth', g, 'Item'),
      fields: [{ k: 'title', label: 'Title', value: g.title, req: 1 }, { k: 'note', label: 'Notes', type: 'area', value: g.note }], onSave: o => put('growth', g, o) });
  },
  'growth-done'(d) { commit(() => { const g = byId('growth', d.id); g.done = !g.done; }); if (byId('growth', d.id).done) toast('Well done! Add it to your achievements?', () => commit(() => { const g = byId('growth', d.id); S.wins.unshift({ id: uid(), date: today(), kind: g.kind === 'skill' ? 'skill' : 'milestone', text: g.title }); }), 'Add'); },
  'book-add'(d) {
    const b = byId('books', d.id);
    openForm({ title: b ? 'Edit book' : 'Add a book', onDelete: drop('books', b, 'Book'),
      fields: [{ k: 'title', label: 'Title', value: b?.title, req: 1 }, { k: 'author', label: 'Author', value: b?.author }, { k: 'status', label: 'Status', type: 'seg', value: b?.status || 'want', options: [['want', 'To read'], ['reading', 'Reading'], ['done', 'Completed']] }, { k: 'lesson', label: 'My lessons from this book', type: 'area', value: b?.lesson }],
      onSave: o => put('books', b, { ...o, end: o.status === 'done' ? b?.end || today() : '' }) });
  },
  appt(d) {
    const a = byId('appts', d.id);
    openForm({ title: a ? 'Edit appointment' : 'Health appointment', onDelete: drop('appts', a, 'Appointment'),
      fields: [{ k: 'title', label: 'What is it?', value: a?.title, ph: 'e.g. Annual check-up', req: 1 }, { k: 'date', label: 'Date', type: 'date', value: a?.date || today(), req: 1, half: 1 }, { k: 'time', label: 'Time', type: 'time', value: a?.time, half: 1 }, { k: 'note', label: 'Note', value: a?.note }],
      onSave: o => put('appts', a, o) });
  },
  affirm(d) {
    const a = byId('affirm', d.id);
    openForm({ title: 'Edit affirmation', onDelete: drop('affirm', a, 'Affirmation'), fields: [{ k: 'text', label: 'Affirmation', type: 'area', value: a.text, req: 1 }], onSave: o => put('affirm', a, o) });
  },
  'affirm-say'(d) { commit(() => { const t = today(), l = S.said[t] || []; S.said[t] = l.includes(d.id) ? l.filter(x => x !== d.id) : [...l, d.id]; }); },
  speak(d) { speak(d.t); },
  print() { window.print(); },
  'tile-toggle'(d) { commit(() => { S.tiles = S.tiles.includes(d.k) ? S.tiles.filter(k => k !== d.k) : [...S.tiles, d.k]; }); },
  'tile-move'(d) { commit(() => { const i = S.tiles.indexOf(d.k), j = i + +d.n; if (j < 0 || j >= S.tiles.length) return; [S.tiles[i], S.tiles[j]] = [S.tiles[j], S.tiles[i]]; }); },
  'tile-reset'() { commit(() => { S.tiles = [...DEFAULT_TILES]; }, 'Dashboard reset.'); },
  theme(d) { if (draft) { grab(); draft.theme = d.k; drawSetup(); } else { commit(() => { S.theme = d.k; }); colourSheet(true); } },
  look(d) { if (draft) { grab(); draft.look = d.k; drawSetup(); } else { commit(() => { S.look = d.k; }); colourSheet(true); } },
  'colours-done'() { dlg.close(); },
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
    if (access().state !== 'locked') commit(() => { S.lastBackup = today(); });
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
  'push-on'() {
    Push.on(remindTimes()).then(ok => {
      if (ok) { toast('Daily reminders are on.'); markNudge('push'); return; }
      if (route()[0] !== 'settings') location.hash = 'settings';
      toast(Push.state === 'blocked' ? 'Notifications are blocked. Follow the steps under Daily reminders to allow them.' : 'Your browser didn’t ask for permission. Follow the steps under Daily reminders.');
      setTimeout(() => $('.reminds')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 150);
    })
      .catch(() => {
        if (route()[0] !== 'settings') location.hash = 'settings';
        toast('Reminders couldn’t be turned on. The reason is under Daily reminders.');
        setTimeout(() => $('.reminds')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 150);
      });
  },
  'push-local'() { Push.local().then(() => toast('Shown. If nothing appeared, this phone is hiding Chrome’s notifications.'), () => toast('This phone wouldn’t show a notification. Check that notifications are allowed for Chrome.')); },
  'push-off'() { Push.off().then(() => toast('Reminders are off for this device.')); },
  'push-test'() { Push.test().then(() => toast('Test sent. It should arrive in a few seconds. If it doesn’t, tap “Show one now”.'), () => toast('The test didn’t send. The reason is under Daily reminders.')); },
  'remind-on'(d) {
    S.remindOn[d.n] = !S.remindOn[d.n];
    save(); render();
    if (Push.state === 'on') Push.sync(remindTimes());
  },
  'nudge-x'(d) { markNudge(d.k); render(); },
  install() { if (PHONE || !installPrompt) installGuide(); else installNow(); },
  'install-now'() { installNow().then(() => { if (dlg.classList.contains('install')) dlg.close(); }); },
  'install-x'() { dlg.close(); },
  renew() { renewSheet(); },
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
  'widget-edit'() { editing = !editing; render(); },
  'widget-gallery'() {
    openSheet(`<div class="between"><div><span class="pill-label">Widgets</span><h2 id="dlg-title" class="display h2">Add a widget<span class="dim">, build your dashboard.</span></h2></div><button type="button" class="x" data-act="close-dlg" aria-label="Close">×</button></div>
      <div class="gallery">${Object.entries(WIDGETS).map(([k, [n, desc, icon, , sizes]]) => { const has = S.widgets.some(w => w.k === k); return `<button type="button" class="gitem" data-act="widget-add" data-k="${k}" ${has ? 'disabled' : ''}><span class="ico sm-ico">${ic(icon)}</span><b>${esc(n)}</b><span class="sm mute">${esc(desc)}</span><span class="sizes">${has ? '<i>On your dashboard</i>' : sizes.map(s => `<i>${s.toUpperCase()}</i>`).join('')}</span></button>`; }).join('')}</div>`, 'sheet');
  },
  'widget-add'(d) {
    dlg.close();
    const sizes = WIDGETS[d.k][4], id = uid();
    if (commit(() => { S.widgets.push({ id, k: d.k, size: sizes.includes('m') ? 'm' : sizes[0] }); })) {
      toast(`${WIDGETS[d.k][0]} added to your dashboard.`);
      document.querySelector(`[data-wid="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  },
  'widget-x'(d) { commit(() => { S.widgets = S.widgets.filter(w => w.id !== d.id); }, 'Widget removed.'); },
  'widget-size'(d) { commit(() => { byId('widgets', d.id).size = d.k; }); },
  'widget-move'(d) { commit(() => { const i = S.widgets.findIndex(w => w.id === d.id), j = i + +d.n; if (j < 0 || j >= S.widgets.length) return; [S.widgets[i], S.widgets[j]] = [S.widgets[j], S.widgets[i]]; }); },
  'widget-reset'() { commit(() => { S.widgets = defaultWidgets(); }, 'Dashboard reset.'); },
  'close-dlg'() { dlg.close(); },
  palette() {
    palItems = palList(''); palSel = 0;
    openSheet(`<div class="palette"><label class="palin">${ic('search')}<input id="pq" placeholder="Search, or type a to-do: “Call mum tomorrow #Family !high”" aria-label="Search or quick add" autocomplete="off"><kbd>esc</kbd></label><div id="pl" role="listbox"></div></div>`, 'pal');
    drawPal();
    $('#pq').focus();
  },
  'pal-go'(d) { const x = palItems[+d.i]; dlg.close(); x?.run(); },
  mega() { const m = $('#mega'); m.hidden = !m.hidden; $('#megabtn').setAttribute('aria-expanded', !m.hidden); },
  timer(d) {
    if (d.k === 'start') { timer.end = Date.now() + timer.left * 1000; timer.running = true; }
    else if (d.k === 'pause') { timer.left = Math.max(0, Math.round((timer.end - Date.now()) / 1000)); timer.running = false; }
    else Object.assign(timer, { mode: 'focus', left: FOCUS.focus, running: false });
    render();
  },
  water(d) { commit(() => { const t = today(), n = +d.n; S.water[t] = S.water[t] === n ? n - 1 : n; }); },
  'set-next'() {
    grab();
    if (!step && !entitled()) return drawGate();
    if (step < LAST) { step++; return drawSetup(true); }
    const signIn = Sync.me.ready && !Sync.me.user;
    if (!finishSetup() || !signIn) return; // the planner is stored here before leaving for Google
    if (navigator.onLine) Sync.signIn(); else toast('You’re offline. Your planner is saved on this device, and you can sign in later.');
  },
  'set-skip'() { grab(); finishSetup(); },
  'set-back'() { grab(); step--; if (step) drawSetup(true); else drawIntro(true); },
  'intro-next'() { introTo(introAt + 1); },
  'intro-go'(d) { introTo(+d.n); },
  'intro-skip'() { introTo(SLIDES.length - 1); },
  'code-signin'() { drawGate({ welcome: false }); },
  'gate-back'() { step = 0; drawIntro(true); },
  'gate-lost'() { lostSheet(); },
  'paid-retry'() { claimPaid(); },
  'paid-go'() { if (!draft) startSetup(); step = Math.max(step, 1); drawSetup(true); },
  async 'paid-copy'(d) { try { await navigator.clipboard.writeText(d.code); toast('Code copied.'); } catch { toast('Copy didn’t work. Write the code down instead.'); } },
  'set-chip'(d) { const l = draft[d.k]; draft[d.k] = l.includes(d.v) ? l.filter(x => x !== d.v) : [...l, d.v]; drawSetup(); document.querySelector(`#setup [data-v="${CSS.escape(d.v)}"]`)?.focus(); },
  'set-own'(d) { const v = $('#own').value.trim(); if (v && !draft[d.k].includes(v)) draft[d.k].push(v); drawSetup(); $('#own').focus(); },
};
// A goal that has just reached 100% is worth celebrating.
function cheer(g, before) {
  if (g && before < 100 && goalPct(g) >= 100 && !S.wins.some(w => w.goal === g.id)) toast(`🎉 “${g.title}” is complete! Add it to your achievements?`, () => ACT['win-goal']({ id: g.id }), 'Add');
}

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
function download(name, type, body) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(body instanceof Blob ? body : new Blob([body], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
// Draws the vision board as a picture to keep, print or set as a wallpaper.
async function boardImage() {
  const W = 1200, cols = 3, gap = 24, side = 48, size = (W - side * 2 - gap * (cols - 1)) / cols, top = 230;
  const rows = Math.ceil(S.board.length / cols), H = top + rows * (size + gap) + side + 40;
  const c = document.createElement('canvas'), x = c.getContext('2d'), [, accent, second] = THEMES[S.theme];
  c.width = W; c.height = H;
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#fbfaf7'); g.addColorStop(1, '#f1eee6');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const glow = x.createRadialGradient(W * .8, 0, 0, W * .8, 0, 700);
  glow.addColorStop(0, accent + '55'); glow.addColorStop(1, accent + '00');
  x.fillStyle = glow; x.fillRect(0, 0, W, H);
  const font = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  x.fillStyle = '#17171c'; x.font = `700 64px ${font}`; x.fillText(`My ${S.year} Vision Board`, side, 110);
  x.fillStyle = '#5c5c66'; x.font = `400 28px ${font}`; x.fillText([S.name, S.word && `My word: ${S.word}`].filter(Boolean).join('  ·  ') || 'Intentional ME', side, 160);
  const wrap = (text, maxW, lh, cx, cy, maxLines) => {
    const words = text.split(/\s+/), lines = [];
    let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
    lines.push(line);
    const shown = lines.slice(0, maxLines), y0 = cy - (shown.length - 1) * lh / 2;
    shown.forEach((l, i) => x.fillText(l, cx, y0 + i * lh));
  };
  const round = (px, py, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(px, py, w, h, r) : x.rect(px, py, w, h); };
  for (const [i, b] of S.board.entries()) {
    const px = side + (i % cols) * (size + gap), py = top + Math.floor(i / cols) * (size + gap);
    x.save(); round(px, py, size, size, 28); x.clip();
    if (b.img) {
      const im = new Image(); im.src = b.img; await im.decode();
      const r = Math.max(size / im.width, size / im.height), w = im.width * r, h = im.height * r;
      x.drawImage(im, px + (size - w) / 2, py + (size - h) / 2, w, h);
    } else {
      x.fillStyle = { accent, second, bold: '#17171c' }[b.bg] || '#ffffff'; x.fillRect(px, py, size, size);
      x.fillStyle = ['accent', 'second', 'bold'].includes(b.bg) ? '#ffffff' : '#17171c';
      x.font = `600 34px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      wrap(b.text, size - 60, 44, px + size / 2, py + size / 2, 6);
      x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    }
    if (b.caption) {
      x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(px, py + size - 56, size, 56);
      x.fillStyle = '#fff'; x.font = `600 22px ${font}`; x.fillText(b.caption.slice(0, 40), px + 20, py + size - 21);
    }
    x.restore();
  }
  x.fillStyle = '#8a8a94'; x.font = `400 20px ${font}`; x.fillText(`Intentional ME ${EDITION} Edition`, side, H - 30);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('canvas')), 'image/png'));
}

/* ---------- setup wizard ---------- */
let draft = null, step = 0;
const LAST = 7;
// Answers are kept on the device as they are given, so leaving halfway loses nothing.
function keepDraft() {
  const { name, word, vision, areas, habits, goalText, theme, look, currency, verse } = draft;
  try { localStorage.setItem(KEY.draft, JSON.stringify({ step, name, word, vision, areas, habits, goalText, theme, look, currency, verse })); } catch { /* no room: setup still works */ }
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
  if (['auto', 'light', 'dark'].includes(r.look)) draft.look = r.look;
  if (/^[A-Z]{3}$/.test(r.currency)) draft.currency = r.currency;
  if (typeof r.verse === 'boolean') draft.verse = r.verse;
  if (Number.isInteger(r.step) && r.step > 0 && r.step <= LAST) step = r.step;
}
function startSetup() {
  draft = { ...blank(), word: '', areas: ['Personal', 'Spiritual', 'Family', 'Health', 'Career', 'Financial'], habits: ['Prayer and Bible time', 'Exercise', 'Plan tomorrow'], goalText: ['', '', ''] };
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
  if (!step) return drawIntro();
  if (!entitled()) return drawGate();
  const y = draft.year;
  const input = (at, l, ph, v) => `<label class="field"><span>${l}</span><input ${at} maxlength="120" placeholder="${ph}" value="${esc(v)}"></label>`;
  const chips = (k, all) => `<div class="filters">${[...new Set([...all, ...draft[k]])].map(v => `<button type="button" class="chip" data-act="set-chip" data-k="${k}" data-v="${esc(v)}" aria-pressed="${draft[k].includes(v)}">${esc(v)}</button>`).join('')}</div>
    <div class="quick"><input id="own" maxlength="60" placeholder="Add your own" aria-label="Add your own"><button type="button" class="btn" data-act="set-own" data-k="${k}" aria-label="Add">${ic('plus')}</button></div>`;
  const [t, s, body] = [
    () => [`${y} is your year<br>to <em>become</em>.`, 'This is your personal space to dream, plan, grow, reflect and become more intentional about the life you are building.', `<p class="welcome-line">Don’t just let the days pass. Give each day a purpose.</p><ul class="xp-list">${EXPERIENCES.map(([k, n, l]) => `<li class="x-${k}"><b>${n}</b><span>${l}</span></li>`).join('')}</ul>`],
    () => ['Hello, Intentional Me!', `This app belongs to you. Let’s make it yours in two minutes.`, input('data-d="name"', 'What should we call you?', 'Your first name', draft.name)],
    () => ['Choose your colours.', 'Tap one to see it. You can change it any time in My settings.', `${themes(draft.theme)}<p class="field-label">Light or dark</p>${looks(draft.look)}`],
    () => [`Your word for ${y}.`, 'A word to return to when things get loud, and a sentence about where you are heading.', input('data-d="word"', `My word for ${y}`, 'e.g. Intentional, Courage, Rest', draft.word) + `<label class="field"><span>My vision</span><textarea data-d="vision" placeholder="By the end of ${y}, I want to…">${esc(draft.vision)}</textarea></label>`],
    () => ['The parts of your life.', 'Choose the areas you want to be intentional about. You can change them later.', chips('areas', AREAS)],
    () => ['Three goals that matter.', `What would make you proud of ${y}? Numbers and steps can come later.`, ['e.g. Build a safety net', 'e.g. Read 20 books', 'e.g. Pray every morning'].map((p, i) => input(`data-g="${i}"`, `Goal ${i + 1}`, p, draft.goalText[i])).join('')],
    () => ['Small daily habits.', 'Three to five is plenty. You’ll tick them off each day.', chips('habits', HABITS)],
    () => ['A couple of last details.', 'Both can be changed later in My settings.', `<label class="field"><span>Daily Bible verse on my home page</span><select data-d="verse">${opts([['1', 'Yes, please'], ['', 'No, thank you']], draft.verse ? '1' : '')}</select></label><label class="field"><span>My currency</span><select data-d="currency">${currencyOpts(draft.currency)}</select></label>`],
  ][step]();
  paint(draft.theme, draft.look);
  keepDraft();
  const offer = Sync.me.ready && !Sync.me.user, last = offer && step === LAST;
  $('#setup').innerHTML = `<form class="setup ${step ? '' : 'first'} ${move ? 'enter' : ''}" data-form="setup">${step ? `<div class="steps" role="img" aria-label="Step ${step} of ${LAST}">${Array.from({ length: LAST }, (_, i) => `<i class="${i < step ? 'on' : ''}"></i>`).join('')}</div>` : `<div class="brandline"><img src="icons/icon-192.png" alt="" width="44" height="44"><span><b>INTENTIONAL ME</b><small>${EDITION} Edition</small></span></div>`}
    <h1>${t}</h1><p class="lead">${s}</p>${body}
    <div class="between">${step ? btn('set-back', 'Back') : btn('sample', 'Just look around first')}<button class="btn main">${step ? step === LAST ? last ? 'Save my planner with Google' : 'Open my planner' : 'Next' : `Let’s make ${y} count!`}</button></div>${last ? `<p class="sm" style="margin-top:26px">Signing in keeps your planner safe if you lose this device or clear your browser. ${link('set-skip', 'Not now')}</p>` : ''}${!step && offer ? `<p class="sm" style="margin-top:26px">Already have a planner? ${link('signin', 'Sign in with Google')}</p>` : ''}</form>`;
  if (move) { hideToast(); $('#setup').scrollTop = 0; $('#setup').querySelector('input,textarea')?.focus(); }
}
/* ---------- the welcome screens: swipe through, like a phone app ---------- */
const SLIDES = [
  ['hello', y => `${y} is your year<br>to <em>become</em>.`, 'Your personal space to dream, plan, grow and reflect. This app belongs to you.'],
  ['vision', () => 'Know what<br><em>you want</em>.', 'Build a vision board with your own pictures and words, and set the goals that matter most.'],
  ['planning', () => 'Decide how<br>to <em>get there</em>.', 'Plan your year, month and week. Break big goals into small steps and keep your priorities clear.'],
  ['living', () => 'Live it<br><em>every day</em>.', 'Set a daily intention, tick your habits, pray, read and speak life over your day.'],
  ['reflection', () => 'See how far<br><em>you’ve come</em>.', 'Journal, review each month and celebrate your wins. Your whole year, in one place.'],
];
const ART = {
  hello: () => '<div class="art art-hello"><i class="orb"></i><i class="orb"></i><i class="orb"></i><img src="icons/splash.webp" alt="" width="148" height="148"></div>',
  vision: () => `<div class="art art-vision">${['Peace', 'Health', 'Family', 'Faith', 'Growth', 'Joy'].map((w, i) => `<span style="--i:${i}">${w}</span>`).join('')}</div>`,
  planning: () => `<div class="art art-plan"><div class="mini-cal">${'MTWTFSS'.split('').map(d => `<b>${d}</b>`).join('')}${Array.from({ length: 28 }, (_, i) => `<i class="${[3, 8, 12, 19, 24].includes(i) ? 'mc-ev' : ''}${i === 16 ? ' mc-now' : ''}" style="--i:${i}"></i>`).join('')}</div>
    <div class="mini-ring"><svg viewBox="0 0 80 80" aria-hidden="true"><circle class="a" cx="40" cy="40" r="32" pathLength="100"/><circle class="z" cx="40" cy="40" r="32" pathLength="100"/></svg><b>72%</b><small>Read 20 books</small></div></div>`,
  living: () => `<div class="art art-live">${['Prayer and Bible time', 'Exercise', 'Read for 20 minutes', 'Plan tomorrow'].map((h, i) => `<p style="--i:${i}"><span class="tick"></span>${h}</p>`).join('')}<em class="streak">12-day streak</em></div>`,
  reflection: () => `<div class="art art-reflect"><div class="hm">${Array.from({ length: 84 }, (_, i) => `<i style="--p:${[8, 30, 55, 80, 100][(i * 37 + (i >> 2) * 11) % 5]}%;--i:${i}"></i>`).join('')}</div>
    <div class="wins-row"><span><b>86%</b>habits kept</span><span><b>12</b>wins logged</span><span><b>52</b>weeks planned</span></div></div>`,
};
let introAt = -1;
function drawIntro(back) {
  const y = draft.year, offer = Sync.me.ready && !Sync.me.user, n = SLIDES.length;
  paint(draft.theme, draft.look);
  $('#setup').innerHTML = `<form class="setup intro" data-form="setup" aria-roledescription="carousel" aria-label="Welcome to Intentional ME">
    <div class="intro-top"><span class="brandline"><img src="icons/icon-192.png" alt="" width="34" height="34"><span><b>INTENTIONAL ME</b><small>${EDITION} Edition</small></span></span>${link('intro-skip', 'Skip')}</div>
    <div class="slides" id="slides">${SLIDES.map(([k, t, sub], i) => `<section class="slide x-${k}" aria-roledescription="slide" aria-label="${i + 1} of ${n}">${ART[k]()}<div class="slide-copy"><h1>${t(y)}</h1><p class="lead">${sub}</p></div></section>`).join('')}</div>
    <div class="intro-foot">
      <div class="dots">${SLIDES.map((_, i) => `<button type="button" class="dot" data-act="intro-go" data-n="${i}" aria-label="Go to screen ${i + 1}"></button>`).join('')}</div>
      <div class="intro-next">${btn('intro-next', 'Next', 'arrow', 'main')}</div>
      <div class="intro-go"><button class="btn main">Let’s make ${y} count!</button>${btn('sample', 'Just look around first', '', 'ghost')}<p class="sm">Have an access code? ${link('code-signin', 'Sign in with my access code')}${offer ? ` · ${link('signin', 'Sign in with Google')}` : ''}</p></div>
    </div></form>`;
  const el = $('#slides');
  if (back) el.scrollLeft = el.scrollWidth;
  introAt = -1;
  introSync();
}
// Marks the screen in view, so its picture plays and the dots and buttons follow.
function introSync() {
  const el = $('#slides');
  if (!el) return;
  const i = Math.max(0, Math.min(SLIDES.length - 1, Math.round(el.scrollLeft / Math.max(1, el.clientWidth))));
  if (i === introAt) return;
  introAt = i;
  const ready = !document.body.classList.contains('launching');
  el.querySelectorAll('.slide').forEach((x, n) => { x.classList.toggle('on', ready && n === i); x.setAttribute('aria-hidden', n !== i); });
  $('#setup .intro').classList.toggle('at-last', i === SLIDES.length - 1);
  document.querySelectorAll('#setup .dot').forEach((d, n) => d.setAttribute('aria-current', n === i));
}
const introTo = n => { const el = $('#slides'); el?.scrollTo({ left: n * el.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
document.addEventListener('scroll', e => { if (e.target.id === 'slides') introSync(); }, true);
document.addEventListener('launched', () => { introAt = -1; introSync(); installFab(); setTimeout(() => { offerColours(); setTimeout(offerInstall, 900); }, 400); });
addEventListener('resize', () => { if (introAt >= 0 && $('#slides')) { const n = introAt; $('#slides').scrollLeft = n * $('#slides').clientWidth; } });

function finishSetup() {
  const { goalText, ...s } = draft, old = [mode, S];
  s.habits = s.habits.map(name => ({ id: uid(), name }));
  s.colours = true;
  s.paid = [...new Set([...s.paid, ...paidYears()])];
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
// Android and desktop Chrome offer an install prompt; keep it for our own Install button.
addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); installPrompt = e; installFab();
  if (dlg.open && dlg.classList.contains('install')) dlg.querySelector('[data-act="install-now"]')?.removeAttribute('hidden');
  if (!dlg.open && route()[0] === 'settings') render();
});
addEventListener('appinstalled', () => {
  installPrompt = null; installFab(false);
  if (dlg.open && dlg.classList.contains('install')) dlg.close();
  toast('Intentional ME is installed. Open it from your home screen.');
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!e.target.closest('#mega, #megabtn')) { $('#mega').hidden = true; $('#megabtn').setAttribute('aria-expanded', 'false'); }
  if (b && !b.disabled) return ACT[b.dataset.act](b.dataset);
});
// Clicking the dark area around a sheet closes it.
dlg.addEventListener('click', e => { if (e.target === dlg && dlg.className) dlg.close(); });
// Widgets can be dragged into a new order while customising.
document.addEventListener('dragstart', e => {
  const w = e.target.closest?.('.widget[draggable=true]');
  if (!w) return;
  dragId = w.dataset.wid;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', dragId);
  w.classList.add('dragging');
});
document.addEventListener('dragover', e => {
  const w = dragId && e.target.closest?.('.widget[data-wid]');
  if (!w) return;
  e.preventDefault();
  document.querySelectorAll('.widget.over').forEach(x => x !== w && x.classList.remove('over'));
  if (w.dataset.wid !== dragId) w.classList.add('over');
});
document.addEventListener('drop', e => {
  const w = dragId && e.target.closest?.('.widget[data-wid]');
  if (!w) return;
  e.preventDefault();
  const to = w.dataset.wid, from = dragId;
  dragId = null;
  if (to === from) return render();
  commit(() => {
    const i = S.widgets.findIndex(x => x.id === from), j = S.widgets.findIndex(x => x.id === to), [x] = S.widgets.splice(i, 1);
    S.widgets.splice(S.widgets.findIndex(y => y.id === to) + (i < j ? 1 : 0), 0, x);
  });
});
document.addEventListener('dragend', () => { dragId = null; document.querySelectorAll('.widget.dragging, .widget.over').forEach(x => x.classList.remove('dragging', 'over')); });
// The focus timer ticks without redrawing the page.
setInterval(() => {
  if (!timer.running) return;
  timer.left = Math.max(0, Math.round((timer.end - Date.now()) / 1000));
  const el = $('[data-timer]');
  if (el) { el.textContent = mmss(timer.left); $('[data-timer-ring] .z')?.setAttribute('stroke-dasharray', `${100 - pct(timer.left, FOCUS[timer.mode])} 100`); }
  if (timer.left) return;
  const was = timer.mode;
  Object.assign(timer, { running: false, mode: was === 'focus' ? 'break' : 'focus' });
  timer.left = FOCUS[timer.mode];
  if (was === 'focus') commit(() => { S.sessions[today()] = (S.sessions[today()] || 0) + 1; }); else render();
  navigator.vibrate?.([200, 100, 200]);
  toast(was === 'focus' ? 'Focus session done. Take a five-minute break.' : 'Break over. Ready for another session?');
}, 1000);
document.addEventListener('submit', e => {
  const f = e.target, { form: k, q, k: list, kind } = f.dataset;
  if (!k) return;
  e.preventDefault();
  if (k === 'setup' && !draft) return; // a second tap after setup finished
  if (k === 'setup') return $('#own')?.value.trim() ? ACT['set-own']({ k: $('#setup [data-act="set-own"]').dataset.k }) : ACT['set-next']();
  if (k === 'redeem') return redeem(f);
  if (k === 'gate') return codeSignIn(f);
  if (k === 'lost') return lostCode(f);
  if (k === 'close') return toast('Day closed. Rest well.');
  const v = f.elements.v.value.trim();
  if (!v) return;
  const p = k === 'quick' && parseTask(v);
  if (p && p.due && p.due !== today()) toast(`Added for ${fdate(p.due, LONG)}.`);
  commit(() => {
    if (k === 'quick') S.tasks.push(newTask(p));
    else if (k === 'mile') editRoad()[q].items.push({ id: uid(), text: v, done: false });
    else if (k === 'prayer') S.prayers.unshift({ id: uid(), date: today(), kind, text: v, answered: '' });
    else if (k === 'growth') S.growth.push({ id: uid(), date: today(), kind, title: v, note: '', done: false });
    else if (k === 'affirm') S.affirm.push({ id: uid(), text: v });
    else if (list === 'habits' || list === 'selfcare') S[list].push({ id: uid(), name: v });
    else if (!S.areas.includes(v)) S.areas.push(v);
  });
  $(`[data-form=${k}]${q ? `[data-q="${q}"]` : ''}${list ? `[data-k="${list}"]` : ''}${kind ? `[data-kind="${kind}"]` : ''} [name=v]`)?.focus();
});
// Text fields store as you type and don't redraw, so the cursor and the next click are never lost.
document.addEventListener('input', e => {
  const el = e.target, d = el.dataset;
  if (draft && el.closest('#setup')) { grab(); return keepDraft(); }
  if (el.id === 'pq') { palItems = palList(el.value); palSel = 0; return drawPal(); }
  if (d.filter) { filter[d.filter] = el.value; return drawTasks(); }
  if (d.top) { const t = S.top3[d.top] = top3(d.top); t[d.i].text = el.value.replace(/\n/g, ' '); if (el.tagName === 'TEXTAREA') fit(el); return save(); }
  if (d.day) { (S.days[today()] ||= {})[d.day] = el.value; document.querySelectorAll(`[data-day="${d.day}"]`).forEach(x => { if (x !== el) x.value = el.value; }); return save(); }
  if (d.jr) { (S.journal[d.d] ||= {})[d.jr] = el.value; return save(); }
  if (d.bound) { S.bounds[d.bound] = el.value; return save(); }
  if (d.reset) { (S.resets[d.m] ||= {})[d.reset] = el.value; return save(); }
  if (d.rhythm) { if (d.rhythm === 'text' || el.value) { S.rhythm[d.i][d.rhythm] = el.value; save(); } return; }
  if (d.remind) { if (el.value) { S.remind[d.remind] = el.value; save(); if (Push.state === 'on') Push.sync(remindTimes()); } return; }
  if (d.set) { S[d.set] = d.set === 'verse' ? !!el.value : el.value; save(); if (d.set === 'bible') render(); }
});
document.addEventListener('keydown', e => {
  if ($('#slides') && !$('#setup').hidden && ['ArrowRight', 'ArrowLeft'].includes(e.key) && !e.target.matches('input, textarea')) { e.preventDefault(); return introTo(introAt + (e.key === 'ArrowRight' ? 1 : -1)); }
  if (e.key === 'Enter' && e.target.matches('.top textarea')) { e.preventDefault(); e.target.blur(); return; }
  if (e.target.id === 'pq') {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); palSel = (palSel + (e.key === 'ArrowDown' ? 1 : -1) + palItems.length) % Math.max(1, palItems.length); drawPal(); $('#pl .sel')?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') { e.preventDefault(); ACT['pal-go']({ i: palSel }); }
    return;
  }
  const typing = e.target.matches('input, textarea, select, [contenteditable]');
  if (!draft && !dlg.open && ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)))) { e.preventDefault(); ACT.palette(); }
  if (e.key === 'Escape') { $('#mega').hidden = true; if (editing && !dlg.open) { editing = false; render(); } }
});
window.addEventListener('hashchange', () => {
  weekOf = monthOf = jrOf = null;
  editing = false;
  $('#mega').hidden = true;
  $('#megabtn').setAttribute('aria-expanded', 'false');
  if (!location.hash.startsWith('#planner')) calOf = null;
  if (!location.hash.startsWith('#reset')) resetOf = null;
  render();
  window.scrollTo(0, 0);
  if (!draft) $('#main').focus({ preventScroll: true });
});
// Keep a second open tab in step, and roll over to the new day when the app is reopened.
window.addEventListener('storage', e => { if (e.key === KEY[mode] && e.newValue && !draft) { if (dlg.open) { stale = true; return; } const s = read(KEY[mode]); if (s) { S = s; render(); } } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && drawnDay !== today() && !draft && !dlg.open) render(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (S) paint(draft ? draft.theme : S.theme, draft ? draft.look : S.look); });

/* ---------- start ---------- */
(() => {
  const own = read(KEY.own), stored = localStorage.getItem(KEY.own);
  if (!own && stored) try { localStorage.setItem(KEY.damaged, stored); } catch { /* no room for a copy */ }
  if (own) localStorage.removeItem(KEY.draft);
  // Arriving from a payment (#welcome) or from the code email (#code=IM27-...).
  const arrival = (() => {
    const h = location.hash, m = h.match(/^#code=([A-Za-z0-9%-]{10,40})$/), p = h.match(/^#paid=([A-Za-z0-9_-]{16,80})$/);
    if (!m && !p && h !== '#welcome') return null;
    history.replaceState(null, '', location.pathname + location.search + '#home');
    return { welcome: h === '#welcome', code: m ? decodeURIComponent(m[1]) : '', paid: p ? p[1] : '' };
  })();
  const toGate = () => { if (arrival.paid) { if (!read(KEY.own)) startSetup(); return claimPaid(arrival.paid); } if (!read(KEY.own)) { startSetup(); drawGate(arrival); } };
  const back = new URLSearchParams(location.search).get('signin');
  if (back) history.replaceState(null, '', location.pathname + location.hash);
  const greet = () => {
    if (back === 'failed') toast('Sign-in didn’t finish. Please try again.');
    else if (back === 'ok' && Sync.me.user && Sync.me.state === 'idle') toast('You’re signed in. Your planner now saves to your account.');
  };
  if (localStorage.getItem(KEY.mode) === 'sample' && !(arrival && !own)) { mode = 'sample'; S = read(KEY.sample) || sample(); render(); Sync.start().then(() => { if (!dlg.open) render(); }); }
  else if (own) { S = own; render(); if (arrival?.paid) Sync.start().then(() => claimPaid(arrival.paid)); else if (arrival) setTimeout(() => { if (access().state !== 'open') { renewSheet(); const i = dlg.querySelector('[name=code]'); if (i) i.value = arrival.code; } else toast('Your planner is already on this device. You’re all set.'); }, 2600); Sync.start().then(() => { if (!dlg.open && !document.activeElement?.matches('main input, main textarea, main select')) render(); greet(); }); }
  else {
    // Nothing on this device: look for a planner in the account before offering setup.
    mode = 'sample'; S = sample(); render();
    $('#setup').hidden = false; $('#app').inert = true;
    Sync.start().then(() => {
      const saved = read(KEY.own);
      if (saved) { localStorage.removeItem(KEY.draft); endSetup(); mode = 'own'; S = saved; localStorage.setItem(KEY.mode, 'own'); render(); } else if (arrival) toGate(); else startSetup();
      greet();
    });
  }
  navigator.storage?.persist?.().catch(() => {}); // ask the browser not to clear this app's data
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  // Reminders: show this device's state, and keep the server's time zone up to date when travelling.
  Push.changed = () => { if (!dlg.open && !document.activeElement?.matches('main input, main textarea, main select')) render(); };
  Push.check().then(() => { if (Push.state === 'on') Push.sync(remindTimes()); });
  launch();
})();

/* ---------- opening animation ---------- */
// Plays in full when the app is opened, briefly on a reload in the same visit. It never holds the app back for long.
function launch() {
  const sp = $('#splash');
  if (!sp) return;
  let again = false;
  try { again = sessionStorage.getItem('intentionalme.opened') === '1'; sessionStorage.setItem('intentionalme.opened', '1'); } catch { /* private mode */ }
  if (again) sp.classList.add('quick');
  document.body.classList.add('launching');
  // On a slow connection the animation starts late, so time it from its own start, not from the page load.
  const run = sp.querySelector('.sp-bar i')?.getAnimations?.()[0], played = run && run.currentTime != null ? +run.currentTime : performance.now();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = again || calm ? 300 : Math.max(300, 2150 - played);
  setTimeout(() => {
    sp.classList.add('out');
    document.body.classList.remove('launching');
    document.dispatchEvent(new Event('launched'));
    setTimeout(() => sp.remove(), 800);
  }, wait);
}
