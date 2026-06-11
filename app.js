/* ============================================================
   Mairi Kopi — Command Center
   Legal practice dashboard. All data lives in localStorage.
   ============================================================ */
'use strict';

const STORE_KEY = 'mairi_kopi_v1';
const UNLOCK_KEY = 'mk_unlocked';

/* ---------------- date helpers ---------------- */
const DAY = 86400000;
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const todayStr = () => iso(today());
const addDays = (d, n) => new Date(d.getTime() + n * DAY);
const mondayOf = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); const dow = (x.getDay() + 6) % 7; return addDays(x, -dow); };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fmt = s => { if (!s) return '—'; const d = parseD(s); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const FULL_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const fmtLong = s => { const d = parseD(s); return `${FULL_DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
const daysAway = s => Math.round((parseD(s) - today()) / DAY);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now() + Math.random().toString(16).slice(2));

function duePill(dateStr) {
  if (!dateStr) return '';
  const n = daysAway(dateStr);
  if (n < 0) return `<span class="due-pill due-overdue">${-n}d overdue</span>`;
  if (n === 0) return `<span class="due-pill due-today">Today</span>`;
  if (n <= 7) return `<span class="due-pill due-soon">In ${n}d</span>`;
  return `<span class="due-pill due-later">In ${n}d</span>`;
}

/* ---------------- state ---------------- */
let state = null;
let charts = {};
let ui = { view: 'dashboard', caseDue: 'all', caseView: 'cards', meetingFilter: 'upcoming', taskFilter: 'open', openHistory: new Set() };

function save() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
function load() {
  try { const raw = localStorage.getItem(STORE_KEY); if (raw) { state = JSON.parse(raw); return; } } catch (e) { /* corrupted → reseed */ }
  state = seed(); save();
}

/* ---------------- seed data ---------------- */
function seed() {
  const t = today();
  const d = n => iso(addDays(t, n));
  const lastMon = mondayOf(addDays(t, -7));
  return {
    pin: '0000',
    rate: 450,
    cases: [
      {
        id: uid(), caseNo: 'NC 142/2026', title: 'Kila v Pacific Holdings Ltd', client: 'Joe Kila',
        area: 'Civil Litigation', court: 'National Court, Waigani', judge: 'Justice Kandakasi', opposing: 'Pacific Legal Group',
        status: 'Open', priority: 'High', nextDate: d(2), nextAction: 'File affidavit in support of notice of motion',
        notes: 'Claim for breach of commercial lease. Damages sought K480,000.',
        history: [
          { id: uid(), date: d(-9), type: 'Directions Hearing', result: 'Directions issued — affidavit material to be filed within 14 days.', nextAction: 'File affidavit in support of notice of motion', nextDate: d(2) },
          { id: uid(), date: d(-23), type: 'Mention', result: 'Matter returnable for directions. Appearance entered for defendant.', nextAction: 'Prepare for directions hearing', nextDate: d(-9) }
        ], createdAt: d(-40)
      },
      {
        id: uid(), caseNo: 'CR (Comm) 88/2026', title: 'State v Tamate', client: 'Peter Tamate',
        area: 'Criminal', court: 'Committal Court, Port Moresby', judge: 'Magistrate Sasa', opposing: 'Office of the Public Prosecutor',
        status: 'Open', priority: 'High', nextDate: d(6), nextAction: 'Prepare submissions on sufficiency of evidence',
        notes: 'Committal proceedings — client on K2,000 bail, reporting conditions apply.',
        history: [
          { id: uid(), date: d(-13), type: 'Mention', result: 'Police hand-up brief served. Adjourned for submissions.', nextAction: 'Review hand-up brief with client', nextDate: d(-6) }
        ], createdAt: d(-30)
      },
      {
        id: uid(), caseNo: 'WS 217/2025', title: 'Vagi Clan v Morea Estate (Land Dispute)', client: 'Vagi Incorporated Land Group',
        area: 'Land', court: 'National Court, Waigani', judge: 'Justice Gavara-Nanu', opposing: 'Morea & Co Lawyers',
        status: 'Awaiting Judgment', priority: 'Normal', nextDate: d(20), nextAction: 'Await ruling — prepare client briefing on possible outcomes',
        notes: 'Customary land boundary dispute, Portion 2156. Trial concluded, decision reserved.',
        history: [
          { id: uid(), date: d(-18), type: 'Trial / Hearing', result: 'Trial concluded. Closing submissions filed. Decision reserved to a date to be advised.', nextAction: 'Await ruling — prepare client briefing on possible outcomes', nextDate: d(20) }
        ], createdAt: d(-160)
      },
      {
        id: uid(), caseNo: 'FC 34/2026', title: 'Auka — Dissolution & Property Settlement', client: 'Grace Auka',
        area: 'Family', court: 'Family Court, Boroko', judge: '—', opposing: 'Self-represented respondent',
        status: 'Open', priority: 'Normal', nextDate: d(12), nextAction: 'Exchange financial disclosure statements',
        notes: 'Two dependants. Client seeks orders for matrimonial home.',
        history: [], createdAt: d(-21)
      },
      {
        id: uid(), caseNo: 'COM 9/2026', title: 'Niu Energy Ltd v Coral Sea Logistics', client: 'Niu Energy Ltd',
        area: 'Commercial', court: 'National Court (Commercial Track)', judge: 'Justice Anis', opposing: 'Coral Sea in-house counsel',
        status: 'Open', priority: 'Normal', nextDate: d(33), nextAction: 'Draft amended statement of claim',
        notes: 'Disputed fuel supply agreement — quantum approx. K1.2m.',
        history: [], createdAt: d(-14)
      },
      {
        id: uid(), caseNo: 'EMP 51/2025', title: 'Bani v Highlands Mart (Unfair Dismissal)', client: 'David Bani',
        area: 'Employment', court: 'National Court', judge: '—', opposing: 'Highlands Mart HR/Legal',
        status: 'Settled', priority: 'Low', nextDate: d(8), nextAction: 'Finalise and execute deed of settlement',
        notes: 'Settled at mediation for K38,000 + statement of service.',
        history: [
          { id: uid(), date: d(-4), type: 'Settlement Conference', result: 'Matter settled at mediation — K38,000 plus agreed statement of service.', nextAction: 'Finalise and execute deed of settlement', nextDate: d(8) }
        ], createdAt: d(-90)
      },
      {
        id: uid(), caseNo: 'WS 305/2025', title: 'Temu v Garden City Developments', client: 'Sarah Temu',
        area: 'Civil Litigation', court: 'National Court, Waigani', judge: 'Justice Makail', opposing: 'GCD Lawyers',
        status: 'Won', priority: 'Low', nextDate: '', nextAction: '',
        notes: 'Judgment for the plaintiff — K150,000 plus costs. File closed pending taxation of costs.',
        history: [
          { id: uid(), date: d(-26), type: 'Ruling Delivered', result: 'Judgment entered for the plaintiff: K150,000 damages plus costs.', nextAction: '', nextDate: '' }
        ], createdAt: d(-200)
      }
    ],
    meetings: [
      { id: uid(), title: 'Client conference — affidavit sign-off', withWho: 'Joe Kila', date: d(0), time: '14:00', location: 'Office, Level 3', notes: 'Bring draft affidavit + annexures', done: false },
      { id: uid(), title: 'New client intake', withWho: 'Mary Toua', date: d(1), time: '10:00', location: 'Office, Level 3', notes: 'Possible probate matter', done: false },
      { id: uid(), title: 'Briefing with counsel', withWho: 'B. Lomai of counsel', date: iso(addDays(mondayOf(addDays(t, 7)), 0)), time: '09:30', location: 'Chambers, Down Town', notes: 'Niu Energy strategy', done: false },
      { id: uid(), title: 'Settlement mediation', withWho: 'Highlands Mart + mediator', date: d(-4), time: '09:00', location: 'ADR Centre', notes: 'Concluded — settled', done: true }
    ],
    tasks: [
      { id: uid(), title: 'File Kila affidavit at registry by 4pm', due: d(0), priority: 'Urgent', caseRef: 'NC 142/2026', done: false, createdAt: d(-2), completedAt: '' },
      { id: uid(), title: 'Call registry — chase WS 217 ruling date', due: d(1), priority: 'Urgent', caseRef: 'WS 217/2025', done: false, createdAt: d(-1), completedAt: '' },
      { id: uid(), title: 'Draft sufficiency submissions — State v Tamate', due: d(3), priority: 'High', caseRef: 'CR (Comm) 88/2026', done: false, createdAt: d(-5), completedAt: '' },
      { id: uid(), title: 'Prepare financial disclosure bundle — Auka', due: d(9), priority: 'Normal', caseRef: 'FC 34/2026', done: false, createdAt: d(-3), completedAt: '' },
      { id: uid(), title: 'Send settlement deed to Highlands Mart lawyers', due: d(2), priority: 'High', caseRef: 'EMP 51/2025', done: false, createdAt: d(-1), completedAt: '' },
      { id: uid(), title: 'Lodge taxation of costs — Temu', due: d(-7), priority: 'Normal', caseRef: 'WS 305/2025', done: true, createdAt: d(-12), completedAt: d(-7) },
      { id: uid(), title: 'Review hand-up brief with client', due: d(-6), priority: 'High', caseRef: 'CR (Comm) 88/2026', done: true, createdAt: d(-12), completedAt: d(-6) },
      { id: uid(), title: 'File closing submissions — Vagi', due: d(-18), priority: 'High', caseRef: 'WS 217/2025', done: true, createdAt: d(-25), completedAt: d(-18) }
    ],
    timeEntries: [
      { id: uid(), caseRef: 'NC 142/2026', date: d(0), hours: 1.5, desc: 'Finalise affidavit and annexure index', billable: true },
      { id: uid(), caseRef: 'CR (Comm) 88/2026', date: d(-1), hours: 2.0, desc: 'Review hand-up brief — witness statements', billable: true },
      { id: uid(), caseRef: 'EMP 51/2025', date: d(-4), hours: 4.0, desc: 'Mediation attendance', billable: true },
      { id: uid(), caseRef: 'WS 217/2025', date: d(-6), hours: 1.0, desc: 'Client update letter re reserved decision', billable: true },
      { id: uid(), caseRef: 'FC 34/2026', date: d(-8), hours: 1.5, desc: 'Draft disclosure request', billable: true },
      { id: uid(), caseRef: 'NC 142/2026', date: d(-9), hours: 2.5, desc: 'Directions hearing + travel', billable: true },
      { id: uid(), caseRef: 'COM 9/2026', date: d(-13), hours: 3.0, desc: 'Review fuel supply agreement', billable: true },
      { id: uid(), caseRef: 'WS 217/2025', date: d(-18), hours: 6.0, desc: 'Trial — closing submissions', billable: true },
      { id: uid(), caseRef: 'NC 142/2026', date: d(-23), hours: 1.0, desc: 'Mention appearance', billable: true },
      { id: uid(), caseRef: 'WS 305/2025', date: d(-26), hours: 2.0, desc: 'Judgment delivery + client call', billable: true }
    ],
    reports: [
      {
        id: uid(), weekStart: iso(lastMon), createdAt: iso(addDays(lastMon, 4)),
        title: `Weekly Report — w/c ${fmt(iso(lastMon))}`,
        stats: '3 court events recorded · 3 tasks completed · 11.0 hours logged',
        highlights: 'Bani unfair dismissal matter SETTLED at mediation for K38,000 plus statement of service. Vagi land trial concluded — decision reserved. Kila directions obtained on our terms.',
        challenges: 'Registry slow to allocate ruling dates; following up WS 217. Tamate hand-up brief arrived late from prosecution.',
        nextWeek: 'File Kila affidavit. Begin sufficiency submissions for Tamate. Execute Bani settlement deed.'
      }
    ]
  };
}

/* ============================================================
   PIN LOCK
   ============================================================ */
let pinBuffer = '';
function renderPinDots() {
  document.querySelectorAll('#pinDots span').forEach((el, i) => el.classList.toggle('filled', i < pinBuffer.length));
}
function initLock() {
  const lock = document.getElementById('lockScreen');
  const err = document.getElementById('pinError');
  document.querySelectorAll('.pin-key').forEach(btn => btn.addEventListener('click', () => {
    const k = btn.dataset.key;
    err.textContent = '';
    if (k === 'clear') pinBuffer = '';
    else if (k === 'back') pinBuffer = pinBuffer.slice(0, -1);
    else if (pinBuffer.length < 4) pinBuffer += k;
    renderPinDots();
    if (pinBuffer.length === 4) {
      if (pinBuffer === state.pin) { unlock(); }
      else {
        err.textContent = 'Incorrect PIN — try again';
        document.querySelector('.lock-card').classList.add('shake');
        setTimeout(() => { document.querySelector('.lock-card').classList.remove('shake'); pinBuffer = ''; renderPinDots(); }, 380);
      }
    }
  }));
  document.addEventListener('keydown', e => {
    if (lock.classList.contains('hidden')) return;
    if (/^[0-9]$/.test(e.key)) document.querySelector(`.pin-key[data-key="${e.key}"]`)?.click();
    if (e.key === 'Backspace') document.querySelector('.pin-key[data-key="back"]').click();
  });
}
function unlock() {
  sessionStorage.setItem(UNLOCK_KEY, '1');
  pinBuffer = ''; renderPinDots();
  document.getElementById('pinError').textContent = '';
  document.getElementById('lockScreen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  renderAll();
}
function lockApp() {
  sessionStorage.removeItem(UNLOCK_KEY);
  document.getElementById('app').classList.add('hidden');
  document.getElementById('lockScreen').classList.remove('hidden');
}

/* ============================================================
   NAVIGATION
   ============================================================ */
const VIEW_TITLES = { dashboard: 'Dashboard', cases: 'Cases', diary: 'Court Diary', meetings: 'Meetings & Tasks', time: 'Time & Billing', reports: 'Weekly Reports', settings: 'Settings' };
function go(view) {
  ui.view = view;
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
  document.getElementById('view-' + view).classList.remove('hidden');
  document.getElementById('viewTitle').textContent = VIEW_TITLES[view];
  renderView(view);
}
function renderView(view) {
  if (view === 'dashboard') renderDashboard();
  if (view === 'cases') renderCases();
  if (view === 'diary') renderDiary();
  if (view === 'meetings') { renderMeetings(); renderTasks(); }
  if (view === 'time') renderTime();
  if (view === 'reports') renderReports();
  if (view === 'settings') renderSettings();
}
function renderAll() {
  document.getElementById('todayLine').textContent = fmtLong(todayStr());
  updateReminders();
  renderView(ui.view);
}

/* ============================================================
   WEEKLY REPORT REMINDER
   ============================================================ */
function currentWeekStart() { return iso(mondayOf(today())); }
function reportDue() { return !state.reports.some(r => r.weekStart === currentWeekStart()); }
function updateReminders() {
  const due = reportDue();
  document.getElementById('navReportDot').classList.toggle('hidden', !due);
  document.getElementById('reportBell').classList.toggle('hidden', !due);
  const banner = document.getElementById('reportBanner');
  banner.classList.toggle('hidden', !due);
  if (due) {
    const ws = currentWeekStart();
    document.getElementById('reportBannerText').textContent =
      ` — the report for the week commencing ${fmt(ws)} hasn't been created yet.`;
  }
  const urgentOpen = state.tasks.some(t => !t.done && t.priority === 'Urgent');
  document.getElementById('navUrgentDot').classList.toggle('hidden', !urgentOpen);
}

/* ============================================================
   DASHBOARD
   ============================================================ */
const ACTIVE_STATUSES = ['Open', 'Awaiting Judgment'];
function renderDashboard() {
  const t = today();
  const sunday = addDays(mondayOf(t), 6);
  const active = state.cases.filter(c => ACTIVE_STATUSES.includes(c.status));
  const courtThisWeek = state.cases.filter(c => c.nextDate && parseD(c.nextDate) >= t && parseD(c.nextDate) <= sunday);
  const urgent = state.tasks.filter(x => !x.done && x.priority === 'Urgent');
  const overdueTasks = state.tasks.filter(x => !x.done && x.due && daysAway(x.due) < 0);
  const weekHours = state.timeEntries.filter(e => parseD(e.date) >= mondayOf(t)).reduce((s, e) => s + e.hours, 0);

  document.getElementById('statGrid').innerHTML = `
    <div class="stat stat-accent"><div class="stat-label">Active Cases</div><div class="stat-value">${active.length}</div><div class="stat-sub">${state.cases.length} total on file</div></div>
    <div class="stat ${courtThisWeek.length ? 'stat-warn' : ''}"><div class="stat-label">Court Dates This Week</div><div class="stat-value">${courtThisWeek.length}</div><div class="stat-sub">to ${fmt(iso(sunday))}</div></div>
    <div class="stat ${urgent.length ? 'stat-bad' : 'stat-good'}"><div class="stat-label">Urgent Tasks</div><div class="stat-value">${urgent.length}</div><div class="stat-sub">${overdueTasks.length} overdue</div></div>
    <div class="stat stat-good"><div class="stat-label">Hours This Week</div><div class="stat-value">${weekHours.toFixed(1)}</div><div class="stat-sub">≈ K${(weekHours * state.rate).toLocaleString()}</div></div>`;

  drawCharts();

  // upcoming court dates
  const upcoming = state.cases.filter(c => c.nextDate).sort((a, b) => a.nextDate.localeCompare(b.nextDate)).slice(0, 5);
  document.getElementById('dashCourtDates').innerHTML = upcoming.length ? upcoming.map(c => `
    <div class="item">
      <div class="item-main">
        <div class="item-title">${esc(c.title)}</div>
        <div class="item-sub">${esc(c.caseNo)} · ${esc(c.court)} · ${esc(c.nextAction || '')}</div>
      </div>
      <div>${duePill(c.nextDate)}<div class="muted" style="text-align:right;margin-top:4px">${fmt(c.nextDate)}</div></div>
    </div>`).join('') : emptyMsg('No upcoming court dates');

  // today & urgent
  const meetsToday = state.meetings.filter(m => !m.done && m.date === todayStr());
  const urgentList = [...urgent, ...overdueTasks.filter(x => x.priority !== 'Urgent')].slice(0, 6);
  let html = '';
  meetsToday.forEach(m => {
    html += `<div class="item"><div class="item-main"><div class="item-title">🕐 ${esc(m.time)} — ${esc(m.title)}</div><div class="item-sub">with ${esc(m.withWho)} · ${esc(m.location)}</div></div><span class="badge badge-blue">Meeting</span></div>`;
  });
  urgentList.forEach(x => {
    html += `<div class="item"><div class="item-main"><div class="item-title">${esc(x.title)}</div><div class="item-sub">${esc(x.caseRef || 'General')} · due ${fmt(x.due)}</div></div>${duePill(x.due)}</div>`;
  });
  document.getElementById('dashToday').innerHTML = html || emptyMsg('Nothing urgent today — clear runway ✨');
}

function chartTheme() {
  Chart.defaults.color = '#8da2c0';
  Chart.defaults.font.family = "'Inter', sans-serif";
  Chart.defaults.borderColor = 'rgba(148,178,224,.08)';
}
function killChart(id) { if (charts[id]) { charts[id].destroy(); delete charts[id]; } }
function drawCharts() {
  chartTheme();
  // 1. status doughnut
  const statuses = ['Open', 'Awaiting Judgment', 'Settled', 'Won', 'Lost', 'Closed'];
  const counts = statuses.map(s => state.cases.filter(c => c.status === s).length);
  killChart('status');
  charts.status = new Chart(document.getElementById('chartStatus'), {
    type: 'doughnut',
    data: { labels: statuses, datasets: [{ data: counts, backgroundColor: ['#1b88ff', '#f3b13d', '#2ecc8f', '#19b27d', '#f25c5c', '#5a6b85'], borderWidth: 2, borderColor: '#121a28' }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'right', labels: { boxWidth: 10, padding: 10 } } } }
  });
  // 2. practice area bar
  const areaMap = {};
  state.cases.filter(c => ACTIVE_STATUSES.includes(c.status)).forEach(c => { areaMap[c.area] = (areaMap[c.area] || 0) + 1; });
  killChart('area');
  charts.area = new Chart(document.getElementById('chartArea'), {
    type: 'bar',
    data: { labels: Object.keys(areaMap), datasets: [{ data: Object.values(areaMap), backgroundColor: 'rgba(27,136,255,.65)', borderColor: '#1b88ff', borderWidth: 1.5, borderRadius: 7 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
  });
  // 3. weekly activity line (last 6 weeks)
  const weeks = []; const mon0 = mondayOf(today());
  for (let i = 5; i >= 0; i--) weeks.push(addDays(mon0, -7 * i));
  const labels = weeks.map(w => `w/c ${w.getDate()} ${MONTHS[w.getMonth()]}`);
  const tasksDone = weeks.map(w => state.tasks.filter(x => x.done && x.completedAt && parseD(x.completedAt) >= w && parseD(x.completedAt) < addDays(w, 7)).length);
  const hours = weeks.map(w => state.timeEntries.filter(e => parseD(e.date) >= w && parseD(e.date) < addDays(w, 7)).reduce((s, e) => s + e.hours, 0));
  killChart('activity');
  charts.activity = new Chart(document.getElementById('chartActivity'), {
    type: 'line',
    data: {
      labels, datasets: [
        { label: 'Hours logged', data: hours, borderColor: '#1b88ff', backgroundColor: 'rgba(27,136,255,.15)', fill: true, tension: .35, pointRadius: 3 },
        { label: 'Tasks completed', data: tasksDone, borderColor: '#2ecc8f', backgroundColor: 'transparent', tension: .35, pointRadius: 3 }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { boxWidth: 10 } } }, scales: { y: { beginAtZero: true } } }
  });
}

/* ============================================================
   CASES
   ============================================================ */
const STATUS_BADGE = { 'Open': 'badge-blue', 'Awaiting Judgment': 'badge-amber', 'Settled': 'badge-green', 'Won': 'badge-green', 'Lost': 'badge-red', 'Closed': 'badge-grey' };
const PRIORITY_BADGE = { 'High': 'badge-red', 'Normal': 'badge-blue', 'Low': 'badge-grey' };

function caseMatchesDue(c, mode) {
  if (mode === 'all') return true;
  if (!c.nextDate) return false;
  const n = daysAway(c.nextDate);
  const t = today(); const nd = parseD(c.nextDate);
  const mon = mondayOf(t); const sun = addDays(mon, 6);
  if (mode === 'overdue') return n < 0;
  if (mode === 'week') return nd >= t && nd <= sun;
  if (mode === 'nextweek') { const m2 = addDays(mon, 7); return nd >= m2 && nd <= addDays(m2, 6); }
  if (mode === 'month') return nd >= t && nd.getMonth() === t.getMonth() && nd.getFullYear() === t.getFullYear();
  if (mode === 'nextmonth') { const nm = new Date(t.getFullYear(), t.getMonth() + 1, 1); return nd >= nm && nd < new Date(t.getFullYear(), t.getMonth() + 2, 1); }
  return true;
}

function filteredCases() {
  const q = (document.getElementById('caseSearch').value || '').toLowerCase();
  const st = document.getElementById('caseStatusFilter').value;
  return state.cases
    .filter(c => !st || c.status === st)
    .filter(c => caseMatchesDue(c, ui.caseDue))
    .filter(c => !q || [c.title, c.client, c.caseNo, c.area, c.court, c.opposing, c.nextAction].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (a.nextDate || '9999').localeCompare(b.nextDate || '9999'));
}

function renderCases() {
  const list = document.getElementById('caseList');
  const cases = filteredCases();
  if (ui.caseView === 'actions') { renderActionQueue(cases); return; }
  if (!cases.length) { list.innerHTML = emptyMsg('No cases match these filters'); return; }
  list.innerHTML = cases.map(c => {
    const histOpen = ui.openHistory.has(c.id);
    return `
    <div class="case-card" data-id="${c.id}">
      <div class="case-top">
        <div>
          <div class="case-no">${esc(c.caseNo)}</div>
          <div class="case-title">${esc(c.title)}</div>
          <div class="case-client">Client: ${esc(c.client)} · ${esc(c.court)}${c.judge && c.judge !== '—' ? ' · ' + esc(c.judge) : ''}</div>
        </div>
        <div class="case-badges">
          <span class="badge ${STATUS_BADGE[c.status] || 'badge-grey'}">${esc(c.status)}</span>
          <span class="badge ${PRIORITY_BADGE[c.priority] || 'badge-grey'}">${esc(c.priority)}</span>
          <span class="badge badge-grey">${esc(c.area)}</span>
        </div>
      </div>
      <div class="case-next">
        <div><div class="k">Next court date</div><div class="v">${fmt(c.nextDate)} ${duePill(c.nextDate)}</div></div>
        <div style="flex:1"><div class="k">Next action step</div><div class="v">${esc(c.nextAction) || '<span class="muted">—</span>'}</div></div>
      </div>
      ${histOpen ? renderHistory(c) : ''}
      <div class="case-foot">
        <button class="btn btn-ghost btn-sm" data-act="history">${histOpen ? 'Hide' : 'History'} (${c.history.length})</button>
        <button class="btn btn-ghost btn-sm" data-act="edit">Edit</button>
        <button class="btn btn-primary btn-sm" data-act="outcome">⚖ Record Outcome</button>
        <button class="icon-btn danger" data-act="del" title="Delete case">🗑</button>
      </div>
    </div>`;
  }).join('');
  list.querySelectorAll('[data-act]').forEach(btn => btn.addEventListener('click', () => {
    const id = btn.closest('.case-card').dataset.id;
    const c = state.cases.find(x => x.id === id);
    const act = btn.dataset.act;
    if (act === 'edit') caseForm(c);
    if (act === 'outcome') outcomeForm(c);
    if (act === 'history') { ui.openHistory.has(id) ? ui.openHistory.delete(id) : ui.openHistory.add(id); renderCases(); }
    if (act === 'del') {
      if (confirm(`Delete case ${c.caseNo} — ${c.title}? This cannot be undone.`)) {
        state.cases = state.cases.filter(x => x.id !== id); save(); renderCases(); updateReminders(); toast('Case deleted');
      }
    }
  }));
}

function renderHistory(c) {
  if (!c.history.length) return `<div class="case-history"><span class="muted">No outcomes recorded yet.</span></div>`;
  return `<div class="case-history">` + c.history.map(h => `
    <div class="hist-item">
      <div class="hist-date">${fmt(h.date)}</div>
      <div class="hist-body"><strong>${esc(h.type)}</strong> — ${esc(h.result)}
        ${h.nextAction ? `<span class="muted">→ Next: ${esc(h.nextAction)}${h.nextDate ? ' (' + fmt(h.nextDate) + ')' : ''}</span>` : ''}
      </div>
    </div>`).join('') + `</div>`;
}

function renderActionQueue(cases) {
  const list = document.getElementById('caseList');
  const rows = cases.filter(c => c.nextAction);
  if (!rows.length) { list.innerHTML = emptyMsg('No pending next actions — queue is clear'); return; }
  list.innerHTML = rows.map(c => {
    const d = c.nextDate ? parseD(c.nextDate) : null;
    return `
    <div class="action-row" data-id="${c.id}">
      <div class="action-date">
        ${d ? `<div class="d">${d.getDate()}</div><div class="m">${MONTHS[d.getMonth()]}</div>` : `<div class="m">No date</div>`}
      </div>
      <div class="action-main">
        <div class="item-title">${esc(c.nextAction)}</div>
        <div class="item-sub">${esc(c.caseNo)} · ${esc(c.title)} · ${esc(c.client)}</div>
      </div>
      ${duePill(c.nextDate)}
      <button class="btn btn-primary btn-sm" data-act="outcome">Record Outcome</button>
    </div>`;
  }).join('');
  list.querySelectorAll('[data-act="outcome"]').forEach(btn => btn.addEventListener('click', () => {
    const c = state.cases.find(x => x.id === btn.closest('.action-row').dataset.id);
    outcomeForm(c);
  }));
}

/* ---------- case form ---------- */
const AREAS = ['Civil Litigation', 'Criminal', 'Commercial', 'Land', 'Family', 'Employment', 'Probate & Estates', 'Constitutional / Judicial Review', 'Other'];
const STATUSES = ['Open', 'Awaiting Judgment', 'Settled', 'Won', 'Lost', 'Closed'];
function caseForm(c) {
  const isNew = !c;
  c = c || { caseNo: '', title: '', client: '', area: AREAS[0], court: '', judge: '', opposing: '', status: 'Open', priority: 'Normal', nextDate: '', nextAction: '', notes: '' };
  openModal(isNew ? 'New Case' : `Edit — ${c.caseNo}`, `
    <form id="fCase" class="form">
      <div class="form-row">
        <label>Case number <input class="input" id="fNo" value="${esc(c.caseNo)}" placeholder="WS 100/2026" required></label>
        <label>Practice area <select class="input" id="fArea">${AREAS.map(a => `<option ${a === c.area ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
      </div>
      <label>Matter title <input class="input" id="fTitle" value="${esc(c.title)}" placeholder="Smith v Jones" required></label>
      <label>Client <input class="input" id="fClient" value="${esc(c.client)}" required></label>
      <div class="form-row">
        <label>Court <input class="input" id="fCourt" value="${esc(c.court)}" placeholder="National Court, Waigani"></label>
        <label>Judge / Magistrate <input class="input" id="fJudge" value="${esc(c.judge)}"></label>
      </div>
      <label>Opposing party / counsel <input class="input" id="fOpp" value="${esc(c.opposing)}"></label>
      <div class="form-row">
        <label>Status <select class="input" id="fStatus">${STATUSES.map(s => `<option ${s === c.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
        <label>Priority <select class="input" id="fPriority">${['High', 'Normal', 'Low'].map(p => `<option ${p === c.priority ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
      </div>
      <div class="form-row">
        <label>Next court date <input type="date" class="input" id="fDate" value="${esc(c.nextDate)}"></label>
        <label>Next action step <input class="input" id="fAction" value="${esc(c.nextAction)}" placeholder="File defence, prepare submissions…"></label>
      </div>
      <label>Notes <textarea class="input" id="fNotes">${esc(c.notes)}</textarea></label>
      <button class="btn btn-primary" type="submit">${isNew ? 'Create case' : 'Save changes'}</button>
    </form>`);
  document.getElementById('fCase').addEventListener('submit', e => {
    e.preventDefault();
    const v = id => document.getElementById(id).value.trim();
    const data = { caseNo: v('fNo'), area: v('fArea'), title: v('fTitle'), client: v('fClient'), court: v('fCourt'), judge: v('fJudge'), opposing: v('fOpp'), status: v('fStatus'), priority: v('fPriority'), nextDate: v('fDate'), nextAction: v('fAction'), notes: v('fNotes') };
    if (isNew) { state.cases.push({ id: uid(), history: [], createdAt: todayStr(), ...data }); toast('Case created'); }
    else { Object.assign(c, data); toast('Case updated'); }
    save(); closeModal(); renderView(ui.view); updateReminders();
  });
}

/* ---------- record outcome / case result flow ---------- */
const OUTCOME_TYPES = ['Mention', 'Directions Hearing', 'Trial / Hearing', 'Ruling Delivered', 'Settlement Conference / Mediation', 'Filing / Service', 'Client Conference', 'Other'];
function outcomeForm(c) {
  openModal(`Record Outcome — ${c.caseNo}`, `
    <p class="muted" style="margin-bottom:14px">${esc(c.title)} · ${esc(c.client)}</p>
    <form id="fOutcome" class="form">
      <div class="form-row">
        <label>Date <input type="date" class="input" id="oDate" value="${todayStr()}" required></label>
        <label>Event type <select class="input" id="oType">${OUTCOME_TYPES.map(t => `<option>${t}</option>`).join('')}</select></label>
      </div>
      <label>Result / what happened <textarea class="input" id="oResult" placeholder="Orders made, matter adjourned, ruling summary…" required></textarea></label>
      <label>Case status after this event <select class="input" id="oStatus">${STATUSES.map(s => `<option ${s === c.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <div class="form-row">
        <label>Next action step <input class="input" id="oAction" placeholder="What needs to happen next?"></label>
        <label>Next date <input type="date" class="input" id="oDateNext"></label>
      </div>
      <button class="btn btn-primary" type="submit">Save outcome</button>
    </form>`);
  document.getElementById('fOutcome').addEventListener('submit', e => {
    e.preventDefault();
    const v = id => document.getElementById(id).value.trim();
    c.history.unshift({ id: uid(), date: v('oDate'), type: v('oType'), result: v('oResult'), nextAction: v('oAction'), nextDate: v('oDateNext') });
    c.status = v('oStatus');
    c.nextAction = v('oAction');
    c.nextDate = v('oDateNext');
    save(); closeModal(); renderView(ui.view); updateReminders();
    toast('Outcome recorded ⚖');
  });
}

/* ============================================================
   COURT DIARY
   ============================================================ */
function renderDiary() {
  const t = today();
  const entries = [];
  state.cases.filter(c => c.nextDate).forEach(c => entries.push({ date: c.nextDate, ico: '⚖', title: `${c.caseNo} — ${c.title}`, sub: `${c.nextAction || 'Court appearance'} · ${c.court}`, kind: 'Court' }));
  state.tasks.filter(x => !x.done && x.due).forEach(x => entries.push({ date: x.due, ico: '✓', title: x.title, sub: `${x.caseRef || 'General'} · ${x.priority} priority`, kind: 'Task' }));
  state.meetings.filter(m => !m.done).forEach(m => entries.push({ date: m.date, ico: '🕐', title: `${m.time} — ${m.title}`, sub: `with ${m.withWho} · ${m.location}`, kind: 'Meeting' }));
  entries.sort((a, b) => a.date.localeCompare(b.date));

  const groups = { overdue: [], today: [], week: [], nextweek: [], later: [] };
  const mon = mondayOf(t), sun = addDays(mon, 6), mon2 = addDays(mon, 7), sun2 = addDays(mon, 13);
  entries.forEach(e => {
    const d = parseD(e.date);
    if (d < t) groups.overdue.push(e);
    else if (e.date === todayStr()) groups.today.push(e);
    else if (d <= sun) groups.week.push(e);
    else if (d >= mon2 && d <= sun2) groups.nextweek.push(e);
    else groups.later.push(e);
  });
  const block = (title, arr, danger) => !arr.length ? '' : `
    <div class="diary-group ${danger ? 'danger' : ''}"><h3>${title} · ${arr.length}</h3>
      ${arr.map(e => `<div class="diary-row"><div class="diary-ico">${e.ico}</div>
        <div class="item-main"><div class="item-title">${esc(e.title)}</div><div class="item-sub">${esc(e.sub)}</div></div>
        <span class="badge badge-grey">${e.kind}</span>
        <div style="text-align:right"><div style="font-weight:600;font-size:.86rem">${fmt(e.date)}</div>${duePill(e.date)}</div>
      </div>`).join('')}
    </div>`;
  document.getElementById('diaryList').innerHTML =
    block('⚠ Overdue', groups.overdue, true) + block('Today', groups.today) +
    block('This Week', groups.week) + block('Next Week', groups.nextweek) +
    block('Later', groups.later) || emptyMsg('Diary is empty');
}

/* ============================================================
   MEETINGS
   ============================================================ */
function renderMeetings() {
  const f = ui.meetingFilter;
  const ts = todayStr();
  let rows = state.meetings.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  if (f === 'upcoming') rows = rows.filter(m => !m.done && m.date >= ts);
  if (f === 'today') rows = rows.filter(m => m.date === ts);
  if (f === 'past') rows = rows.filter(m => m.done || m.date < ts).reverse();
  const el = document.getElementById('meetingList');
  if (!rows.length) { el.innerHTML = emptyMsg('No meetings here'); return; }
  el.innerHTML = rows.map(m => `
    <div class="item ${m.done ? 'done' : ''}" data-id="${m.id}">
      <button class="task-check ${m.done ? 'done' : ''}" data-act="toggle" title="Mark held">✓</button>
      <div class="item-main">
        <div class="item-title">${esc(m.title)}</div>
        <div class="item-sub">${fmt(m.date)} ${esc(m.time)} · with ${esc(m.withWho)} · ${esc(m.location)}${m.notes ? '<br>' + esc(m.notes) : ''}</div>
      </div>
      <div class="item-actions">
        ${duePill(m.done ? '' : m.date)}
        <button class="icon-btn" data-act="edit" title="Edit">✎</button>
        <button class="icon-btn danger" data-act="del" title="Delete">🗑</button>
      </div>
    </div>`).join('');
  el.querySelectorAll('[data-act]').forEach(btn => btn.addEventListener('click', () => {
    const m = state.meetings.find(x => x.id === btn.closest('.item').dataset.id);
    const act = btn.dataset.act;
    if (act === 'toggle') { m.done = !m.done; save(); renderMeetings(); }
    if (act === 'edit') meetingForm(m);
    if (act === 'del') { if (confirm(`Delete meeting "${m.title}"?`)) { state.meetings = state.meetings.filter(x => x.id !== m.id); save(); renderMeetings(); toast('Meeting deleted'); } }
  }));
}
function meetingForm(m) {
  const isNew = !m;
  m = m || { title: '', withWho: '', date: todayStr(), time: '09:00', location: '', notes: '', done: false };
  openModal(isNew ? 'New Meeting' : 'Edit Meeting', `
    <form id="fMeet" class="form">
      <label>Title <input class="input" id="mTitle" value="${esc(m.title)}" required></label>
      <label>With <input class="input" id="mWith" value="${esc(m.withWho)}" placeholder="Client, counsel, witness…" required></label>
      <div class="form-row">
        <label>Date <input type="date" class="input" id="mDate" value="${esc(m.date)}" required></label>
        <label>Time <input type="time" class="input" id="mTime" value="${esc(m.time)}" required></label>
      </div>
      <label>Location <input class="input" id="mLoc" value="${esc(m.location)}"></label>
      <label>Notes / agenda <textarea class="input" id="mNotes">${esc(m.notes)}</textarea></label>
      <button class="btn btn-primary" type="submit">${isNew ? 'Add meeting' : 'Save changes'}</button>
    </form>`);
  document.getElementById('fMeet').addEventListener('submit', e => {
    e.preventDefault();
    const v = id => document.getElementById(id).value.trim();
    const data = { title: v('mTitle'), withWho: v('mWith'), date: v('mDate'), time: v('mTime'), location: v('mLoc'), notes: v('mNotes') };
    if (isNew) { state.meetings.push({ id: uid(), done: false, ...data }); toast('Meeting added'); }
    else { Object.assign(m, data); toast('Meeting updated'); }
    save(); closeModal(); renderMeetings(); renderView(ui.view);
  });
}

/* ============================================================
   TASKS
   ============================================================ */
function renderTasks() {
  const f = ui.taskFilter;
  let rows = state.tasks.slice().sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  if (f === 'open') rows = rows.filter(x => !x.done);
  if (f === 'urgent') rows = rows.filter(x => !x.done && x.priority === 'Urgent');
  if (f === 'today') rows = rows.filter(x => !x.done && x.due === todayStr());
  if (f === 'done') rows = rows.filter(x => x.done).reverse();
  const el = document.getElementById('taskList');
  if (!rows.length) { el.innerHTML = emptyMsg('No tasks here 🎉'); return; }
  const pb = { Urgent: 'badge-red', High: 'badge-amber', Normal: 'badge-blue' };
  el.innerHTML = rows.map(x => `
    <div class="item ${x.done ? 'done' : ''}" data-id="${x.id}">
      <button class="task-check ${x.done ? 'done' : ''}" data-act="toggle">✓</button>
      <div class="item-main">
        <div class="item-title">${esc(x.title)}</div>
        <div class="item-sub">${esc(x.caseRef || 'General')} · due ${fmt(x.due)}</div>
      </div>
      <div class="item-actions">
        <span class="badge ${pb[x.priority] || 'badge-grey'}">${esc(x.priority)}</span>
        ${x.done ? '' : duePill(x.due)}
        <button class="icon-btn" data-act="edit" title="Edit">✎</button>
        <button class="icon-btn danger" data-act="del" title="Delete">🗑</button>
      </div>
    </div>`).join('');
  el.querySelectorAll('[data-act]').forEach(btn => btn.addEventListener('click', () => {
    const x = state.tasks.find(t => t.id === btn.closest('.item').dataset.id);
    const act = btn.dataset.act;
    if (act === 'toggle') { x.done = !x.done; x.completedAt = x.done ? todayStr() : ''; save(); renderTasks(); updateReminders(); if (x.done) toast('Task completed ✔'); }
    if (act === 'edit') taskForm(x);
    if (act === 'del') { if (confirm(`Delete task "${x.title}"?`)) { state.tasks = state.tasks.filter(t => t.id !== x.id); save(); renderTasks(); updateReminders(); toast('Task deleted'); } }
  }));
}
function taskForm(x) {
  const isNew = !x;
  x = x || { title: '', due: todayStr(), priority: 'Normal', caseRef: '' };
  const caseOpts = ['<option value="">General (no case)</option>'].concat(state.cases.map(c => `<option ${c.caseNo === x.caseRef ? 'selected' : ''}>${esc(c.caseNo)}</option>`)).join('');
  openModal(isNew ? 'New Task' : 'Edit Task', `
    <form id="fTask" class="form">
      <label>Task <input class="input" id="tTitle" value="${esc(x.title)}" required></label>
      <div class="form-row">
        <label>Due date <input type="date" class="input" id="tDue" value="${esc(x.due)}" required></label>
        <label>Priority <select class="input" id="tPriority">${['Urgent', 'High', 'Normal'].map(p => `<option ${p === x.priority ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
      </div>
      <label>Linked case <select class="input" id="tCase">${caseOpts}</select></label>
      <button class="btn btn-primary" type="submit">${isNew ? 'Add task' : 'Save changes'}</button>
    </form>`);
  document.getElementById('fTask').addEventListener('submit', e => {
    e.preventDefault();
    const v = id => document.getElementById(id).value.trim();
    const data = { title: v('tTitle'), due: v('tDue'), priority: v('tPriority'), caseRef: v('tCase') };
    if (isNew) { state.tasks.push({ id: uid(), done: false, createdAt: todayStr(), completedAt: '', ...data }); toast('Task added'); }
    else { Object.assign(x, data); toast('Task updated'); }
    save(); closeModal(); renderTasks(); updateReminders();
  });
}

/* ============================================================
   TIME & BILLING
   ============================================================ */
function renderTime() {
  const t = today(); const mon = mondayOf(t);
  const monthStart = new Date(t.getFullYear(), t.getMonth(), 1);
  const wk = state.timeEntries.filter(e => parseD(e.date) >= mon).reduce((s, e) => s + e.hours, 0);
  const mo = state.timeEntries.filter(e => parseD(e.date) >= monthStart);
  const moHours = mo.reduce((s, e) => s + e.hours, 0);
  const moBillable = mo.filter(e => e.billable).reduce((s, e) => s + e.hours, 0);
  document.getElementById('timeStats').innerHTML = `
    <div class="stat stat-accent"><div class="stat-label">Hours This Week</div><div class="stat-value">${wk.toFixed(1)}</div></div>
    <div class="stat"><div class="stat-label">Hours This Month</div><div class="stat-value">${moHours.toFixed(1)}</div></div>
    <div class="stat stat-good"><div class="stat-label">Billable Value (month)</div><div class="stat-value">K${(moBillable * state.rate).toLocaleString()}</div><div class="stat-sub">@ K${state.rate}/hr</div></div>
    <div class="stat"><div class="stat-label">Entries</div><div class="stat-value">${state.timeEntries.length}</div></div>`;

  const sel = document.getElementById('timeCase');
  sel.innerHTML = state.cases.map(c => `<option>${esc(c.caseNo)}</option>`).join('') || '<option value="">No cases yet</option>';
  if (!document.getElementById('timeDate').value) document.getElementById('timeDate').value = todayStr();

  const rows = state.timeEntries.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 25);
  document.getElementById('timeList').innerHTML = rows.length ? rows.map(e => `
    <div class="time-row" data-id="${e.id}">
      <div class="time-hours">${e.hours.toFixed(1)}h</div>
      <div class="item-main">
        <div class="item-title">${esc(e.desc)}</div>
        <div class="item-sub">${esc(e.caseRef)} · ${fmt(e.date)} · ${e.billable ? '<span style="color:var(--good)">Billable</span>' : 'Non-billable'}</div>
      </div>
      <button class="icon-btn danger" data-act="del" title="Delete">🗑</button>
    </div>`).join('') : emptyMsg('No time logged yet');
  document.querySelectorAll('#timeList [data-act="del"]').forEach(btn => btn.addEventListener('click', () => {
    const id = btn.closest('.time-row').dataset.id;
    state.timeEntries = state.timeEntries.filter(e => e.id !== id); save(); renderTime(); toast('Entry deleted');
  }));
}

/* ============================================================
   WEEKLY REPORTS
   ============================================================ */
function weekStats(weekStartIso) {
  const ws = parseD(weekStartIso); const we = addDays(ws, 7);
  const inWeek = s => s && parseD(s) >= ws && parseD(s) < we;
  const outcomes = state.cases.flatMap(c => c.history.filter(h => inWeek(h.date)).map(h => ({ c, h })));
  const tasksDone = state.tasks.filter(x => x.done && inWeek(x.completedAt));
  const hours = state.timeEntries.filter(e => inWeek(e.date)).reduce((s, e) => s + e.hours, 0);
  const meetingsHeld = state.meetings.filter(m => m.done && inWeek(m.date));
  const newCases = state.cases.filter(c => inWeek(c.createdAt));
  return { outcomes, tasksDone, hours, meetingsHeld, newCases };
}

function renderReports() {
  const due = reportDue();
  const ws = currentWeekStart();
  const card = document.getElementById('reportStatusCard');
  card.className = 'card report-status ' + (due ? 'due' : 'done-state');
  card.innerHTML = due ? `
    <div><h3>🔔 Weekly report due</h3><p class="muted">Week commencing ${fmt(ws)} — not yet written. Keep the streak going.</p></div>
    <button class="btn btn-primary" id="createReportBtn">Create this week's report</button>` : `
    <div><h3>✅ This week's report is done</h3><p class="muted">Week commencing ${fmt(ws)} has been filed. Next report due Monday.</p></div>
    <button class="btn btn-ghost" id="createReportBtn">+ New report anyway</button>`;
  document.getElementById('createReportBtn').addEventListener('click', () => reportComposer());

  const rows = state.reports.slice().sort((a, b) => b.weekStart.localeCompare(a.weekStart));
  document.getElementById('reportList').innerHTML = rows.length ? rows.map(r => `
    <div class="item" data-id="${r.id}">
      <div class="item-main">
        <div class="item-title">${esc(r.title)}</div>
        <div class="item-sub">${esc(r.stats)} · written ${fmt(r.createdAt)}</div>
      </div>
      <div class="item-actions">
        <button class="btn btn-ghost btn-sm" data-act="view">Open</button>
        <button class="icon-btn danger" data-act="del" title="Delete">🗑</button>
      </div>
    </div>`).join('') : emptyMsg('No reports yet — create your first one above');
  document.querySelectorAll('#reportList [data-act]').forEach(btn => btn.addEventListener('click', () => {
    const r = state.reports.find(x => x.id === btn.closest('.item').dataset.id);
    if (btn.dataset.act === 'view') viewReport(r);
    if (btn.dataset.act === 'del') { if (confirm(`Delete "${r.title}"?`)) { state.reports = state.reports.filter(x => x.id !== r.id); save(); renderReports(); updateReminders(); toast('Report deleted'); } }
  }));
}

function reportComposer() {
  const ws = currentWeekStart();
  const s = weekStats(ws);
  const statsLine = `${s.outcomes.length} court events recorded · ${s.tasksDone.length} tasks completed · ${s.hours.toFixed(1)} hours logged · ${s.meetingsHeld.length} meetings held · ${s.newCases.length} new cases`;
  const autoOutcomes = s.outcomes.map(({ c, h }) => `• ${c.caseNo} (${fmt(h.date)}): ${h.type} — ${h.result}`).join('\n') || '• No court outcomes recorded this week.';
  openModal('Create Weekly Report', `
    <form id="fReport" class="form">
      <label>Title <input class="input" id="rTitle" value="Weekly Report — w/c ${fmt(ws)}" required></label>
      <div class="card" style="padding:12px 14px">
        <div class="k muted" style="font-size:.74rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px">Auto-generated week summary</div>
        <div style="font-size:.85rem;line-height:1.6">${esc(statsLine)}</div>
      </div>
      <label>Court outcomes this week <textarea class="input" id="rOutcomes" rows="5">${esc(autoOutcomes)}</textarea></label>
      <label>Highlights / wins <textarea class="input" id="rHigh" placeholder="What went well this week?"></textarea></label>
      <label>Challenges / blockers <textarea class="input" id="rChal" placeholder="What got in the way?"></textarea></label>
      <label>Next week priorities <textarea class="input" id="rNext" placeholder="Top priorities for next week"></textarea></label>
      <button class="btn btn-primary" type="submit">Save report</button>
    </form>`);
  document.getElementById('fReport').addEventListener('submit', e => {
    e.preventDefault();
    const v = id => document.getElementById(id).value.trim();
    state.reports.push({
      id: uid(), weekStart: ws, createdAt: todayStr(), title: v('rTitle'),
      stats: statsLine, outcomes: v('rOutcomes'), highlights: v('rHigh'), challenges: v('rChal'), nextWeek: v('rNext')
    });
    save(); closeModal(); renderReports(); updateReminders();
    toast('Weekly report saved 📄');
  });
}

function viewReport(r) {
  openModal(r.title, `
    <div class="report-view">
      <h4>Week summary</h4>${esc(r.stats)}
      ${r.outcomes ? `<h4>Court outcomes</h4>${esc(r.outcomes)}` : ''}
      ${r.highlights ? `<h4>Highlights / wins</h4>${esc(r.highlights)}` : ''}
      ${r.challenges ? `<h4>Challenges</h4>${esc(r.challenges)}` : ''}
      ${r.nextWeek ? `<h4>Next week priorities</h4>${esc(r.nextWeek)}` : ''}
      <h4>Filed</h4>${fmt(r.createdAt)}
    </div>`);
}

/* ============================================================
   SETTINGS
   ============================================================ */
function renderSettings() {
  document.getElementById('rateInput').value = state.rate;
}
function initSettings() {
  document.getElementById('pinForm').addEventListener('submit', e => {
    e.preventDefault();
    const cur = document.getElementById('pinCurrent').value;
    const nw = document.getElementById('pinNew').value;
    const cf = document.getElementById('pinConfirm').value;
    if (cur !== state.pin) return toast('Current PIN is incorrect', 'bad');
    if (!/^\d{4}$/.test(nw)) return toast('New PIN must be 4 digits', 'bad');
    if (nw !== cf) return toast('New PINs do not match', 'bad');
    state.pin = nw; save();
    e.target.reset();
    toast('PIN updated 🔒', 'good');
  });
  document.getElementById('rateForm').addEventListener('submit', e => {
    e.preventDefault();
    const r = parseFloat(document.getElementById('rateInput').value);
    if (!(r >= 0)) return toast('Enter a valid rate', 'bad');
    state.rate = r; save(); toast('Rate saved', 'good');
  });
  document.getElementById('exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mairi-kopi-backup-${todayStr()}.json`;
    a.click(); URL.revokeObjectURL(a.href);
    toast('Backup downloaded');
  });
  document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFile').click());
  document.getElementById('importFile').addEventListener('change', e => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!Array.isArray(data.cases)) throw new Error('bad file');
        state = data; save(); renderAll(); toast('Backup restored ✔', 'good');
      } catch { toast('Invalid backup file', 'bad'); }
      e.target.value = '';
    };
    reader.readAsText(file);
  });
  document.getElementById('resetBtn').addEventListener('click', () => {
    if (confirm('Reset ALL data? Cases, tasks, meetings, time and reports will be replaced with fresh sample data. This cannot be undone.')) {
      state = seed(); save(); renderAll(); toast('Data reset');
    }
  });
}

/* ============================================================
   MODAL + TOAST
   ============================================================ */
function openModal(title, bodyHtml) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = bodyHtml;
  document.getElementById('modalOverlay').classList.remove('hidden');
}
function closeModal() { document.getElementById('modalOverlay').classList.add('hidden'); }
let toastTimer = null;
function toast(msg, kind) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast' + (kind === 'good' ? ' toast-good' : kind === 'bad' ? ' toast-bad' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}
function emptyMsg(text) { return `<div class="empty"><span class="big">◎</span>${esc(text)}</div>`; }

/* ============================================================
   INIT
   ============================================================ */
function init() {
  load();
  initLock();
  initSettings();

  // nav
  document.querySelectorAll('.nav-item').forEach(b => b.addEventListener('click', () => go(b.dataset.view)));
  document.getElementById('brandHome').addEventListener('click', () => go('dashboard'));
  document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => go(b.dataset.goto)));
  document.getElementById('lockBtn').addEventListener('click', lockApp);
  document.getElementById('reportBell').addEventListener('click', () => go('reports'));
  document.getElementById('bannerCreateReport').addEventListener('click', () => { go('reports'); reportComposer(); });

  // cases
  document.getElementById('addCaseBtn').addEventListener('click', () => caseForm());
  document.getElementById('quickAddCase').addEventListener('click', () => caseForm());
  document.getElementById('caseSearch').addEventListener('input', renderCases);
  document.getElementById('caseStatusFilter').addEventListener('change', renderCases);
  document.querySelectorAll('#caseDueChips .chip').forEach(ch => ch.addEventListener('click', () => {
    document.querySelectorAll('#caseDueChips .chip').forEach(c => c.classList.remove('active'));
    ch.classList.add('active'); ui.caseDue = ch.dataset.due; renderCases();
  }));
  document.querySelectorAll('#caseViewSeg .seg-btn').forEach(sb => sb.addEventListener('click', () => {
    document.querySelectorAll('#caseViewSeg .seg-btn').forEach(b => b.classList.remove('active'));
    sb.classList.add('active'); ui.caseView = sb.dataset.cview; renderCases();
  }));

  // meetings & tasks
  document.getElementById('addMeetingBtn').addEventListener('click', () => meetingForm());
  document.getElementById('addTaskBtn').addEventListener('click', () => taskForm());
  document.querySelectorAll('#meetingChips .chip').forEach(ch => ch.addEventListener('click', () => {
    document.querySelectorAll('#meetingChips .chip').forEach(c => c.classList.remove('active'));
    ch.classList.add('active'); ui.meetingFilter = ch.dataset.mf; renderMeetings();
  }));
  document.querySelectorAll('#taskChips .chip').forEach(ch => ch.addEventListener('click', () => {
    document.querySelectorAll('#taskChips .chip').forEach(c => c.classList.remove('active'));
    ch.classList.add('active'); ui.taskFilter = ch.dataset.tf; renderTasks();
  }));

  // time
  document.getElementById('timeForm').addEventListener('submit', e => {
    e.preventDefault();
    const hours = parseFloat(document.getElementById('timeHours').value);
    if (!(hours > 0)) return toast('Enter valid hours', 'bad');
    state.timeEntries.push({
      id: uid(),
      caseRef: document.getElementById('timeCase').value,
      date: document.getElementById('timeDate').value,
      hours,
      desc: document.getElementById('timeDesc').value.trim(),
      billable: document.getElementById('timeBillable').checked
    });
    save();
    document.getElementById('timeHours').value = '';
    document.getElementById('timeDesc').value = '';
    renderTime(); toast('Time logged ⏱');
  });

  // modal
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', e => { if (e.target.id === 'modalOverlay') closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  // unlock state
  if (sessionStorage.getItem(UNLOCK_KEY) === '1') unlock();
}

document.addEventListener('DOMContentLoaded', init);
