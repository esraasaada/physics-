import { lessons, stages, teacher, supervisor, greeting, questions, finalQuestions, responseTasks, checkResponse, gameNames, connections, videoScripts } from './content.js';
import { mountOceanScene, destroyOceanScene } from './ocean3d.js';
import { configureAudio, onAudioState, getAudioState, playSound, stopSound, togglePauseSound, replaySound, setVolume, playSfx, audioCategories } from './audio-engine.js';
import { teacherSvg, getContextualTeacherData } from './teacher-avatar.js';
import { renderBookLesson, BOOK_PAGES } from './lessons-book.js';
import { renderLabShell, mountLabSimulation, destroyLab, recordColumns } from './labs.js';
import { renderGamesHub, renderGamePage, mountActiveGame, evaluateGameSubmit, updateBoatSimulation, renderBoatHistoryHtml, destroyGames, gameMeta } from './games.js';
import { renderStudentDashboard, renderTeacherDashboard, renderCertificatePage, downloadCertificatePdf, alAqsaCrestSvg } from './certificates.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const main = $('#content');
const dialog = $('#dialog');
const key = 'static-fluids-v1';
const defaults = () => ({
  active: '',
  theme: 'dark',
  reduce: false,
  liteMode: false,
  hideGuide: false,
  volume: 0.8,
  profiles: {},
  settings: { pass: 70, attempts: 3, open: true, hidden: [] },
  assignments: []
});

let data;
try { data = { ...defaults(), ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch { data = defaults(); }
try { Object.assign(data, JSON.parse(localStorage.getItem('fluids-display') || '{}')); } catch {}

const newProfile = name => ({
  name,
  avatar: 'diver',
  notes: {},
  stages: {},
  records: [[], [], []],
  attempts: {},
  games: {},
  boatAttempts: [],
  project: {},
  messages: [],
  activityLog: []
});

let guest = newProfile('مستكشف الموائع');
let bookPage = 0, activePage = '', quizResult = null, gameSession = null, liveTimer, boatBlocks = 0;
let teacherExpanded = false, teacherHintShown = false;
let serverMode = false, serverRole = null, serverProfile = null, serverId = null, serverProfiles = {}, syncQueue = Promise.resolve();
let teacherSession = false, selectedStudent = '';
let currentRecord = [];
let boatResult = { draft: 0, mass: 0.4, sunk: false, freeboard: 0.04 };
let quizStarted = 0;

const profile = () => (serverMode ? serverProfile || guest : data.profiles[data.active] || guest);
const signedIn = () => (serverMode ? serverRole === 'student' : Boolean(data.active));

function logActivity(label) {
  const p = profile();
  p.activityLog ||= [];
  p.activityLog.push({ label, at: Date.now() });
  if (p.activityLog.length > 30) p.activityLog = p.activityLog.slice(-30);
}

configureAudio({
  getVolume: () => Number(data.volume ?? 0.8),
  onNotify: msg => notify(msg)
});

async function request(endpoint, payload) {
  const options = payload === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) };
  const response = await fetch('/api/' + endpoint, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'تعذّر إكمال الطلب.');
  return result;
}

function storePreferences() {
  const { theme, reduce, liteMode, hideGuide, volume } = data;
  localStorage.setItem('fluids-display', JSON.stringify({ theme, reduce, liteMode, hideGuide, volume }));
}

function pushClass() {
  if (serverMode && serverRole === 'teacher') {
    request('class-config', { settings: data.settings, assignments: data.assignments }).catch(e => notify(e.message));
  }
}

async function loadClass() {
  const result = await request('class', {});
  serverProfiles = result.profiles;
  data.settings = result.settings;
  data.assignments = result.assignments;
  teacherSession = true;
}

async function connectServer() {
  try {
    const session = await request('session');
    if (!session.enabled) return;
    serverMode = true;
    serverRole = session.role;
    serverProfile = session.profile;
    serverId = session.id;
    data.settings = session.settings;
    data.assignments = session.assignments;
    if (serverRole === 'teacher' && current() === 'teacher') await loadClass();
    render();
  } catch {}
}

function save() {
  try {
    storePreferences();
    if (serverMode) {
      if (serverRole === 'student' && serverProfile) {
        const snapshot = structuredClone(serverProfile);
        syncQueue = syncQueue.catch(() => {}).then(() => request('profile', snapshot)).catch(e => notify(e.message));
      }
      return;
    }
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    notify('تعذّر حفظ البيانات على هذا الجهاز.');
  }
}

function notify(message) {
  const live = $('#live');
  if (!live) return;
  live.textContent = message;
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => { live.textContent = ''; }, 3400);
}

function celebrate(message) {
  notify(message);
  playSfx('win');
  if (data.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#53e6d4', '#efbc65', '#96a9ff'];
  for (let i = 0; i < 24; i++) {
    const piece = document.createElement('i');
    piece.className = 'confetti';
    piece.style.cssText = `--x:${i * 4.1}%;--color:${colors[i % 3]};animation-delay:${(i % 7) * 0.035}s`;
    document.body.append(piece);
    setTimeout(() => piece.remove(), 1350);
  }
}

const esc = (value = '') => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const num = n => new Intl.NumberFormat('en', { maximumFractionDigits: 3 }).format(n);
const date = s => new Intl.DateTimeFormat('ar-PS', { dateStyle: 'medium', timeZone: 'Asia/Dubai' }).format(new Date(s));

const icons = {
  home: '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
  flask: '<path d="M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8"/>',
  game: '<rect x="3" y="6" width="18" height="12" rx="4"/><path d="M7 12h6m-3-3v6m6-4h1m1 3h1"/>',
  check: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2m-6 9 2 2 4-4"/>',
  chart: '<path d="M4 3v17h17M8 16v-4m5 4V7m5 9v-6"/>',
  book: '<path d="M12 6a8 8 0 0 0-9-2v15a8 8 0 0 1 9 2 8 8 0 0 1 9-2V4a8 8 0 0 0-9 2Zm0 0v15"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  moon: '<path d="M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 7 0 0 1 16 0v2"/>',
  arrow: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  play: '<path d="m8 5 12 7-12 7z"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
  medal: '<circle cx="12" cy="9" r="6"/><path d="m8 14-1 8 5-3 5 3-1-8"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4z"/>',
  leaf: '<path d="M4 20C4 9 10 4 21 3c-1 11-6 17-17 17Zm0 0 9-9"/>'
};

const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.compass}</svg>`;
const link = (url, label, variant = '', symbol = '') => `<a class="btn ${variant}" href="#/${url}">${symbol ? icon(symbol) : ''}${label}</a>`;
const action = (id, label, variant = '', symbol = '') => `<button class="btn ${variant}" type="button" data-action="${id}">${symbol ? icon(symbol) : ''}${label}</button>`;
const audioButton = (text, label = 'استمع للشرح', id = '') => `<button class="btn small" type="button" data-action="audio" data-audio="${esc(text)}" data-clip="${esc(id)}">${icon('sound')}${label}</button>`;
const path = () => location.hash.slice(2).split('/').filter(Boolean);
const current = () => path()[0] || '';

const brand = () => `<a class="brand" href="#/"><img src="./assets/mark.svg" alt=""><span><strong>عالم الموائع السكونية</strong><small lang="en" dir="ltr">STATIC FLUIDS UNIVERSE</small></span></a>`;
const nav = [
  ['', 'الرئيسية', 'home'],
  ['journey', 'الدروس', 'map'],
  ['labs', 'المختبر', 'flask'],
  ['games', 'الألعاب', 'game'],
  ['tests', 'الاختبارات', 'check'],
  ['library', 'المكتبة', 'book']
];

const passed = (p, id) => (p.attempts[id] || []).find(a => a.passed);
const lessonDone = (p, i) => (p.stages[i]?.length || 0) === 5 && Boolean(passed(p, `lesson-${i}`));
const progress = (p, i) => Math.round((((p.stages[i]?.length || 0) + Number(Boolean(passed(p, `lesson-${i}`)))) / 6) * 100);
const completion = p => Math.round(lessons.reduce((sum, _, i) => sum + progress(p, i), 0) / 3);
const points = p =>
  lessons.filter((_, i) => lessonDone(p, i)).length * 100 +
  p.records.filter(r => r.length >= 3).length * 35 +
  Object.values(p.games || {}).reduce((a, b) => a + b, 0) +
  (passed(p, 'final') ? 150 : 0);

const banner = (tag, title, copy = '') => `<section class="page-banner"><div class="wrap"><div class="eyebrow">${tag}</div><h1>${title}</h1><p>${copy}</p></div></section>`;
const section = body => `<section class="wrap section">${body}</section>`;
const localNotice = () =>
  serverMode
    ? '<p class="muted">تُحفظ بيانات الحساب على خادم المنصة بعد تسجيل الدخول.</p>'
    : '<p class="muted">وضع العرض المحلي · تحفظ النتائج في متصفح هذا الجهاز. استخدم اسم عرض تجريبي.</p>';

function shell() {
  document.body.classList.toggle('light', data.theme === 'light');
  document.body.classList.toggle('reduce', data.reduce);
  const route = current();
  $('#header').innerHTML = `
    <div class="wrap head">
      <div class="brand-group">${brand()}</div>
      <nav class="nav" aria-label="التنقل الرئيسي">
        ${nav.map(([url, label, symbol]) => `<a class="${route === url || (url === 'journey' && route === 'lesson') ? 'active' : ''}" href="#/${url}">${icon(symbol)}${label}</a>`).join('')}
      </nav>
      <div class="header-actions">
        <button type="button" class="btn icon-only subtle" data-action="theme" aria-label="تغيير المظهر">${icon(data.theme === 'light' ? 'moon' : 'sun')}</button>
        <button type="button" class="btn icon-only subtle" data-action="preferences" aria-label="إعدادات الصوت والوضع الخفيف">${icon('compass')}</button>
        ${signedIn() ? link('student', 'إنجازاتي', 'small', 'user') : action('login', 'تسجيل الدخول', 'small', 'user')}
      </div>
    </div>`;

  $('#footer').innerHTML = `
    <div class="wrap row between">
      <div class="row">
        ${alAqsaCrestSvg(44)}
        <div>
          <div><strong>عالم الموائع السكونية</strong> · جامعة الأقصى – كلية التربية – قسم الفيزياء</div>
          <div class="muted">${teacher} · ${supervisor}</div>
        </div>
      </div>
      <div class="row">
        <a href="#/about">عن المشروع</a>
        <a href="#/thanks">الشكر والتقدير</a>
        <a href="#/student">لوحة الطالب</a>
        <a href="#/teacher">لوحة تحكم المعلمة</a>
      </div>
    </div>`;
}

function stationCards(type = 'lesson') {
  const animTags = [
    'مؤشر ضغط الأعماق المتحرك',
    'مكبس ورافعة سيارات متحركة',
    'سفينة وغواصة وأجسام طافية'
  ];
  const titles = [
    'الدرس الأول: أعماق الضغط',
    'الدرس الثاني: القوة الهيدروليكية',
    'الدرس الثالث: أسرار الطفو'
  ];
  return `
    <div class="grid voyage-track">
      ${lessons
        .map((l, i) => {
          const pct = progress(profile(), i);
          const done = lessonDone(profile(), i);
          return `
          <a href="#/${type}/${i}" class="card station">
            <div class="station-picture">
              <img src="./assets/station-${i}.webp" alt="${l.title}" referrerpolicy="no-referrer">
              <div class="station-overlay-meta">
                <span class="station-anim-pill">${animTags[i]}</span>
                ${done ? '<span class="station-badge">✓ شارة مكتملة</span>' : ''}
              </div>
            </div>
            <div class="station-body">
              <div>
                <h3>${type === 'labs' ? l.lab : titles[i]}</h3>
                <p>${l.desc}</p>
              </div>
              <div class="stack" style="gap:8px">
                <div class="progress" role="progressbar" aria-label="نسبة إنجاز الدرس" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>
                <div class="row between station-foot">
                  <span>${type === 'labs' ? 'افتح المختبر' : 'دخول المحطة'} ${icon('arrow')}</span>
                  <span>${pct}%</span>
                </div>
              </div>
            </div>
          </a>`;
        })
        .join('')}
    </div>`;
}

function home() {
  return `
    <section class="hero-ocean">
      <div id="ocean-stage" class="ocean-stage"></div>
      <div class="hero-scrim"></div>
      <div class="wrap hero-ocean-inner">
        <div class="hero-copy">
          <div class="hero-kicker">الفيزياء · الصف العاشر الأساسي · المنهاج الفلسطيني</div>
          <h1>مرحبًا بك في عالم<span>الموائع السكونية!</span></h1>
          <p class="hero-sub">رحلتك لاكتشاف أسرار الضغط والطفو تبدأ من هنا!</p>
          <div class="hero-cta-grid">
            ${link('lesson/0', 'ابدأ التعلم', 'primary', 'play')}
            ${link('journey', 'استكشف الدروس', 'subtle', 'map')}
            ${link('labs', 'ادخل المختبر', 'subtle', 'flask')}
            ${link('games', 'العب وتعلم', 'subtle', 'game')}
            ${link('tests', 'اختبر معلوماتك', 'subtle', 'check')}
            ${link('student', 'إنجازاتي', 'subtle', 'medal')}
          </div>
          <div class="hero-attribution">
            <div><strong>جامعة الأقصى · كلية التربية · قسم الفيزياء</strong></div>
            <div>${teacher} &nbsp;|&nbsp; ${supervisor}</div>
          </div>
        </div>
      </div>
      <div class="ocean-dock" role="toolbar" aria-label="التحكم بالمشهد البحري">
        <button type="button" class="btn small current" data-ocean-cam="overview">نظرة شاملة</button>
        <button type="button" class="btn small" data-ocean-cam="ship">السفينة والطفو</button>
        <button type="button" class="btn small" data-ocean-cam="depths">الأعماق والغواص</button>
        <button type="button" class="btn small" data-ocean-cam="hydraulic">المكبس الهيدروليكي</button>
        <button type="button" class="btn small" data-action="toggle-lite">${data.liteMode ? 'تفعيل مشهد 3D' : 'الوضع الخفيف (2D)'}</button>
      </div>
    </section>

    <section class="facts">
      <div class="wrap">
        ${[
          ['map', '٣ دروس تفاعلية', 'كتب رقمية متعددة الصفحات', 'journey'],
          ['flask', '٣ مختبرات حقيقية', 'محاكاة حية بقياس وتسجيل', 'labs'],
          ['game', '١٢ لعبة وتحدّيًا', 'بناء القارب والغواصة والسدود', 'games'],
          ['medal', 'شارات وشهادات PDF', 'تحليلات وتوصيات ذكية', 'student']
        ]
          .map(([symbol, title, copy, url]) => `<a class="fact" href="#/${url}">${icon(symbol)}<span><b>${title}</b><small>${copy}</small></span></a>`)
          .join('')}
      </div>
    </section>

    ${section(`
      <div class="row between section-title">
        <div>
          <div class="eyebrow">رحلة بحرية تعليمية</div>
          <h2>محطات وحدة الموائع السكونية</h2>
          <p class="muted">تنقّل بين المحطات الثلاث في رحلة بحرية من أعماق الضغط إلى ورشة باسكال وسطح أرخميدس.</p>
        </div>
        ${link('journey', 'عرض خريطة الرحلة', 'subtle', 'map')}
      </div>
      ${stationCards()}
      <div class="row between panel" style="margin-top:22px">
        <div>
          <h3>التحدي الهندسي الكبير: تحدي المهندس البحري</h3>
          <p class="muted">صمّم قارب المستقبل واختبر أقصى حمولة قبل تسرّب الماء، ثم وثّق نتائجك.</p>
        </div>
        <div class="row">
          ${link('play/2/1', 'العب تحدي القارب', 'primary', 'game')}
          ${link('project', 'دفتر المشروع', 'subtle')}
          ${link('teacher', 'لوحة المعلمة', 'subtle')}
        </div>
      </div>
    `)}`;
}

// Quiz & Assessment Rendering
function quizConfig(id) {
  if (id === 'final') return ['الاختبار النهائي للوحدة', finalQuestions, true];
  const [mode, s, j] = id.split('-'), group = questions[Number(s)];
  if (!group) return null;
  if (mode === 'pre') return ['التعلّم القبلي', group.slice(0, 2), false];
  if (mode === 'goal') return ['تقويم بنائي · ' + lessons[s].goals[j], group.filter(q => q.goal === Number(j)).slice(0, 2), false];
  if (mode === 'dok') return ['التعلّم المتمايز · DOK ' + j, group.filter(q => q.dok === Number(j)), false];
  if (mode === 'lesson') return ['اختبار نهاية الدرس · ' + lessons[s].station, group.slice(1, 8), true];
  return null;
}

function bankItems(id, config) {
  return config[1]
    .filter(q => id === 'final' || !data.settings.hidden.includes(q.id))
    .map(q => ({ ...q, ...(data.settings.custom?.[q.id] || {}) }));
}

function questionControls(q, i) {
  const task = responseTasks[q.id];
  if (task) {
    return `<div class="options">${task.labels
      .map((label, j) =>
        task.choices.length
          ? `<label class="field">${label}<select required name="q${i}-${j}"><option value="">اختر المطابقة</option>${task.choices.map((choice, k) => `<option value="${k}">${choice}</option>`).join('')}</select></label>`
          : `<label class="field">${label}<input required name="q${i}-${j}" autocomplete="off"></label>`
      )
      .join('')}</div>`;
  }
  return q.options
    ? `<div class="options">${q.options.map((o, j) => `<label class="option"><input required type="radio" name="q${i}" value="${j}"> ${esc(o)}</label>`).join('')}</div>`
    : `<label class="field">القيمة العددية (تُقبل ضمن هامش الدقة العلمي)<input required name="q${i}" inputmode="decimal" autocomplete="off"></label>`;
}

const questionIllustration = q =>
  q.id === '0-7'
    ? `<svg class="viz" viewBox="0 0 560 190" role="img" aria-label="نقطتان عند عمق واحد في بحيرة متجانسة"><rect width="560" height="190" rx="12" fill="#092739"/><rect x="40" y="50" width="480" height="115" rx="10" fill="#106986"/><path d="M70 112H491" stroke="#b2f0f1" stroke-dasharray="6 6"/><circle cx="160" cy="112" r="8" fill="#ffcc71"/><circle cx="406" cy="112" r="8" fill="#ffcc71"/><text x="160" y="144" fill="#edfaff" text-anchor="middle">أ</text><text x="406" y="144" fill="#edfaff" text-anchor="middle">ب</text></svg>`
    : '';

function quiz(id) {
  const config = quizConfig(id);
  if (!config) return unavailable();
  const [title, , official] = config;
  const items = bankItems(id, config);
  const attempts = profile().attempts[id] || [];
  const result = quizResult?.id === id ? quizResult : null;
  const locked = official && (!data.settings.open || attempts.length >= data.settings.attempts);

  const missedLessons = result ? [...new Set(result.items.filter(it => !it.ok).map(it => it.lesson))] : [];

  const content = result
    ? `<div class="panel stack">
        <h2>نتيجتك ${result.score}%</h2>
        <p>${result.passed ? 'أحسنت! حققت درجة النجاح.' : 'راجع التغذية الراجعة ثم أعد المحاولة بعد تثبيت المفاهيم في المختبر.'}</p>
        <div class="progress"><span style="width:${result.score}%"></span></div>
        <div class="row">
          ${locked ? '' : action('retake', 'إعادة المحاولة', 'primary')}
          ${missedLessons.map(li => link(`labs/${li}`, `راجع مختبر ${lessons[li].station}`, 'small', 'flask')).join('')}
          ${link('student', 'لوحة الطالب', 'small')}
          ${audioButton(result.passed ? 'أحسنت! حققت درجة النجاح.' : 'راجع التغذية الراجعة وجرّب المختبر ثم أعد المحاولة.', 'استمع للتغذية الراجعة', result.passed ? 'correct' : 'wrong')}
        </div>
      </div>
      ${section(
        items
          .map(
            (q, i) => `
          <article class="panel" style="margin-bottom:10px">
            <b>${i + 1}. ${esc(q.prompt)}</b>
            <div class="feedback ${result.items[i].ok ? '' : 'incorrect'}">${result.items[i].ok ? '✓ إجابة صحيحة' : 'راجع هذه الإجابة'} · ${esc(q.explain)}</div>
            <small class="muted">${lessons[q.lesson].goals[q.goal]} · ${q.difficulty} · DOK ${q.dok}</small>
          </article>`
          )
          .join('')
      )}`
    : locked
    ? `<div class="panel stack"><p>${data.settings.open ? 'استُخدمت كل المحاولات المتاحة لهذا الاختبار.' : 'الاختبارات الرسمية مغلقة حاليًا من لوحة المعلمة.'}</p>${link('student', 'عرض سجل النتائج', 'small')}</div>`
    : items.length
    ? `<form class="panel" data-form="quiz">
        ${items
          .map(
            (q, i) => `
          <fieldset class="question">
            <legend>${i + 1}. ${esc(q.prompt)}</legend>
            <div class="row" style="margin-bottom:7px">
              <small class="muted">${q.difficulty} · DOK ${q.dok}</small>
              ${audioButton(q.prompt, 'استمع للسؤال', `question-${q.id}`)}
            </div>
            ${questionIllustration(q)}
            ${questionControls(q, i)}
          </fieldset>`
          )
          .join('')}
        <button class="btn primary">أرسل إجاباتي للتصحيح</button>
      </form>`
    : '<p class="panel">لا توجد أسئلة مفعّلة لهذا التقويم.</p>';

  return (
    banner(
      'القياس والتقويم',
      title,
      official ? `المحاولات ${attempts.length} من ${data.settings.attempts} · درجة النجاح ${data.settings.pass}%` : 'تدريب بنائي مفتوح الوقت مع تغذية راجعة علمية بعد الإرسال.'
    ) + section(content)
  );
}

function tests() {
  return (
    banner('القياس والتقويم', 'الاختبارات والتقويم الشامل', 'تُصحّح الأسئلة تلقائيًا دون كشف الإجابة مسبقًا، مع اقتراح مراجعة مخصصة عند الحاجة.') +
    section(`
      <div class="grid">
        ${lessons
          .map(
            (l, i) => `
          <article class="panel stack">
            <h3>${l.title}</h3>
            <p class="muted">${(profile().attempts[`lesson-${i}`] || []).length} محاولات مسجّلة</p>
            <div class="row">
              ${link(`quiz/lesson-${i}`, 'اختبار الدرس', 'primary', 'check')}
              ${link(`quiz/dok-${i}-3`, 'تحدّي DOK 3', 'small', 'compass')}
            </div>
          </article>`
          )
          .join('')}
      </div>
      <article class="panel row between" style="margin-top:18px">
        <div>
          <h3>الاختبار النهائي الشامل للوحدة</h3>
          <p class="muted">٢٠ سؤالًا تغطي المحطات الثلاث بمستويات DOK 1–3</p>
        </div>
        ${link('quiz/final', 'افتح الاختبار النهائي', 'primary', 'check')}
      </article>
    `)
  );
}

const numeric = input =>
  String(input)
    .trim()
    .replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) - (c.charCodeAt(0) >= 1776 ? 1776 : 1632)))
    .replace(/[٬,]/g, '')
    .replace('٫', '.');

async function submitQuiz(form, id) {
  const config = quizConfig(id), items = bankItems(id, config), official = config[2];
  const p = profile();
  const prior = p.attempts[id] || [];
  if (!items.length || (official && (!data.settings.open || prior.length >= data.settings.attempts))) return;

  const values = new FormData(form);
  const answers = items.map((q, i) => {
    const task = responseTasks[q.id];
    return task ? task.labels.map((_, j) => String(values.get(`q${i}-${j}`) || '').trim()).join('|') : numeric(values.get('q' + i) || '');
  });

  if (serverMode && serverRole === 'student' && serverId) {
    const button = $('button:not([type])', form);
    button.disabled = true;
    try {
      await syncQueue;
      const { attempt } = await request('grade', { id, answers, elapsed: Math.round((Date.now() - quizStarted) / 1000) });
      p.attempts[id] = [...prior, attempt].slice(0, 100);
      quizResult = attempt;
      render();
      window.scrollTo(0, 0);
      if (attempt.passed) celebrate('أحسنت، حققت درجة النجاح!');
    } catch (e) {
      notify(e.message);
    } finally {
      button.disabled = false;
    }
    return;
  }

  const outcomes = items.map((q, i) => ({ id: q.id, lesson: q.lesson, goal: q.goal, ok: checkResponse(q, answers[i]) }));
  const score = Math.round((outcomes.filter(r => r.ok).length / outcomes.length) * 100);
  const result = {
    id,
    date: Date.now(),
    score,
    passed: score >= data.settings.pass,
    elapsed: Math.max(1, Math.round((Date.now() - quizStarted) / 1000)),
    items: outcomes
  };
  p.attempts[id] = [...prior, result].slice(0, 100);
  quizResult = result;
  logActivity(`اختبار (${config[0]}): ${score}%`);
  save();
  render();
  window.scrollTo(0, 0);
  if (result.passed) celebrate('أحسنت، حققت درجة النجاح!');
  else playSfx('wrong');
}

const allAttempts = p => Object.values(p.attempts || {}).flat().sort((a, b) => a.date - b.date);
const officialAttempts = p => allAttempts(p).filter(a => a.id === 'final' || a.id.startsWith('lesson-'));
const average = attempts => (attempts.length ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length) : null);
const percent = value => (value === null ? '—' : value + '%');

function metrics(p) {
  return lessons.flatMap((l, i) =>
    l.goals.map((goal, j) => {
      const events = allAttempts(p).flatMap(a => a.items || []).filter(r => r.lesson === i && r.goal === j);
      return { goal, station: l.station, i, score: events.length ? Math.round((100 * events.filter(e => e.ok).length) / events.length) : null };
    })
  );
}

function reportHtml(p) {
  const attempts = officialAttempts(p), targets = metrics(p);
  return `
    <article class="panel stack" style="margin-top:18px">
      <div class="row between">
        <h3>سجل الأداء والمحاولات</h3>
        <div class="row">${action('csv', 'تصدير CSV', 'small')}${action('print', 'طباعة / حفظ PDF', 'small')}</div>
      </div>
      ${
        attempts.length
          ? `<div class="chart" role="img" aria-label="درجات المحاولات بالترتيب الزمني">${attempts.slice(-20).map(a => `<div class="bar" style="height:${Math.max(4, a.score)}%" title="${a.score}%"></div>`).join('')}</div>
             <div class="scroller"><table><thead><tr><th>الاختبار</th><th>النتيجة</th><th>الوقت</th><th>التاريخ</th></tr></thead><tbody>${attempts
               .map(a => `<tr><td>${quizConfig(a.id)[0]}</td><td>${a.score}%</td><td>${a.elapsed} s</td><td>${date(a.date)}</td></tr>`)
               .join('')}</tbody></table></div>`
          : '<p class="muted">يظهر الرسم البياني بعد إتمام أول اختبار رسمي.</p>'
      }
      <details>
        <summary>تحقيق الأهداف السلوكية</summary>
        <div class="scroller"><table><thead><tr><th>المحطة</th><th>الهدف</th><th>الدقة</th></tr></thead><tbody>${targets
          .map(t => `<tr><td>${t.station}</td><td>${t.goal}</td><td>${percent(t.score)}</td></tr>`)
          .join('')}</tbody></table></div>
      </details>
    </article>`;
}

function recordTable(i) {
  const rows = profile().records[i] || [];
  return rows.length
    ? `<div class="scroller"><table><thead><tr>${recordColumns[i].map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows
        .map(r => `<tr>${r.map(v => `<td>${typeof v === 'number' ? num(v) : esc(v)}</td>`).join('')}</tr>`)
        .join('')}</tbody></table></div>`
    : '<p class="muted">اضبط المتغيرات ثم اضغط «سجّل القياس» لبناء جدولك التجريبي.</p>';
}

function library() {
  const raw = path()[1], filter = raw === undefined ? null : Number(raw);
  const indices = filter === null ? [0, 1, 2] : [filter].filter(i => lessons[i]);
  const homeExperiments = [
    'تجربة منزلية آمنة (ضغط السائل): اثقب زجاجة ماء بلاستيكية بثلاث فتحات على ارتفاعات مختلفة وراقب مسافة اندفاع الماء.',
    'تجربة منزلية آمنة (باسكال): اضغط برفق على زجاجة ماء مملوءة ومغلقة وراقب تساوي الضغط على الجدران.',
    'تجربة منزلية آمنة (أرخميدس): شكّل كرة معجون ثم حوّلها إلى شكل قارب مجوّف في وعاء ماء وقارن الطفو.'
  ];
  return (
    banner('المكتبة التعليمية', 'مكتبة الوسائط والأوراق التعليمية', 'فيديوهات مراجعة، ملخصات، خرائط مفاهيم، أوراق عمل، وتجارب منزلية آمنة.') +
    section(`
      <div class="row no-print" style="margin-bottom:17px">
        ${link('library', 'كل الدروس', filter === null ? 'primary' : 'small')}
        ${lessons.map((l, i) => link(`library/${i}`, l.station, filter === i ? 'primary' : 'small')).join('')}
        ${action('print', 'اطبع الأوراق / PDF', 'small')}
        ${link('connections', 'الربط بالمواد والحياة', 'small', 'leaf')}
      </div>
      <div class="grid ${indices.length === 1 ? 'two' : ''}">
        ${indices
          .map(i => {
            const l = lessons[i];
            return `
            <article class="panel stack">
              <h2>${l.station}</h2>
              <h3>فيديو مراجعة علمي قصير</h3>
              <video class="library-video" controls playsinline preload="none" poster="./assets/station-${i}.webp" aria-label="فيديو مراجعة ${l.station}">
                <source src="./assets/video/review-${i}.mp4" type="video/mp4">
              </video>
              <details><summary>النص المكتوب للفيديو</summary><ol>${videoScripts[i].map(line => `<li>${line}</li>`).join('')}</ol></details>
              <h3>بطاقات المراجعة والقوانين</h3>
              ${l.theory.map(([label, summary, eq]) => `<details><summary>${label}</summary><p>${summary}</p><span class="formula">${eq}</span></details>`).join('')}
              <h3>خريطة المفاهيم</h3>
              <p>${l.goals.join(' ← ')}</p>
              <h3>ورقة عمل وتطبيق</h3>
              <p>${l.case}</p>
              <details><summary>مفتاح الحل</summary><p>${l.solution}</p></details>
              <h3>تجربة منزلية آمنة وإثراء</h3>
              <p>${homeExperiments[i]}</p>
              <p class="muted">${l.enrich}</p>
              ${link(`labs/${i}`, 'افتح المختبر الافتراضي', 'small', 'flask')}
            </article>`;
          })
          .join('')}
      </div>
      <div class="grid two" style="margin-top:19px">
        <div class="panel stack">
          <h3>محاكاة علمية موثوقة (PhET)</h3>
          <div class="row">
            <a class="btn small" href="https://phet.colorado.edu/ar/simulations/under-pressure" target="_blank" rel="noopener noreferrer">محاكاة الضغط PhET</a>
            <a class="btn small" href="https://phet.colorado.edu/ar/simulations/buoyancy" target="_blank" rel="noopener noreferrer">محاكاة الطفو PhET</a>
          </div>
          <p class="muted">روابط خارجية موثوقة تحتاج إلى اتصال بالإنترنت.</p>
        </div>
        <div class="panel stack">
          <h3>نظام التسجيلات الصوتية (MP3)</h3>
          <p class="muted">يدعم النظام تشغيل ملفات MP3 المسجّلة عبر <span class="ltr">./assets/audio/clips.json</span> عند إضافتها، ويستخدم القراءة الصوتية العربية + النصوص المكتوبة كبديل تلقائي حاليًا.</p>
          <details><summary>عرض تصنيفات التسجيلات العشرة الجاهزة للربط</summary><ul>${audioCategories.map(c => `<li><b>${c.label}</b> (<span class="ltr">${c.id}</span>)</li>`).join('')}</ul></details>
        </div>
      </div>
    `)
  );
}

function connectionsPage() {
  return (
    banner('التطبيقات العابرة للمواد', 'الفيزياء تربط العلوم بالحياة') +
    section(`
      <div class="grid">
        ${connections
          .map(
            ([subject, name, exercise, solution], i) => `
          <article class="panel stack">
            <div class="station-picture"><img src="./assets/station-${[0, 2, 0, 1, 2][i]}.webp" alt="" referrerpolicy="no-referrer"></div>
            <div class="eyebrow">${subject}</div>
            <h3>${name}</h3>
            <p>${exercise}</p>
            <details><summary>تحقّق من فكرتك</summary><p>${solution}</p></details>
          </article>`
          )
          .join('')}
      </div>
    `)
  );
}

function projectPage() {
  const p = profile().project;
  return (
    banner('المشروع العلمي', 'التحدي الكبير: ابتكر قارب المستقبل', 'صمّم قاربًا يحمل أكبر عدد من القطع المتماثلة، ووثّق كل تعديل.') +
    section(`
      <div class="grid two">
        <article class="panel stack">
          <h2>خطة المشروع</h2>
          <ol>${['فهم المشكلة وحدود الأبعاد والحمولة', 'تخطيط التصميم ورسم مقطع القارب', 'بناء النموذج في المختبر', 'اختبار القطع الواحدة تلو الأخرى', 'تحليل الغمر والحمولة', 'تحسين عنصر واحد ثم إعادة القياس', 'عرض المشروع وتفسير القرار'].map(t => `<li>${t}</li>`).join('')}</ol>
          ${link('play/2/1', 'افتح تحدي المهندس البحري', 'primary', 'game')}
          <h3>سلم التقدير · 20 درجة</h3>
          <ul>${['صحة التفسير العلمي', 'جودة التصميم', 'توثيق النتائج', 'تطوير النموذج', 'العرض والتعاون'].map(x => `<li>${x} · 4 درجات</li>`).join('')}</ul>
        </article>
        <form data-form="project" class="panel stack">
          <h2>دفتر المشروع</h2>
          ${localNotice()}
          <label class="field">صورة التصميم (PNG أو JPEG أو WebP، حتى 500 KB)<input type="file" name="image" accept="image/png,image/jpeg,image/webp"></label>
          ${p.image ? `<img src="${esc(p.image)}" alt="صورة تصميم القارب المحفوظة" style="max-height:160px"> ${action('remove-project-image', 'احذف الصورة', 'small')}` : ''}
          ${[['notes', 'ملاحظات'], ['results', 'نتائج التجربة'], ['insights', 'استنتاجات']].map(([name, label]) => `<label class="field">${label}<textarea name="${name}" maxlength="1500">${esc(p[name])}</textarea></label>`).join('')}
          <button class="btn primary">احفظ دفتر المشروع</button>
        </form>
      </div>
    `)
  );
}

function about(thanks = false) {
  return (
    banner('جامعة الأقصى · كلية التربية · قسم الفيزياء', thanks ? 'الشكر والتقدير' : 'عن المشروع') +
    section(`
      <article class="panel stack">
        <div class="row">${alAqsaCrestSvg(64)}<div><h2>${thanks ? 'الشكر والتقدير' : 'عالم الموائع السكونية – رحلة في أعماق الفيزياء'}</h2><p class="muted">جامعة الأقصى · كلية التربية · قسم الفيزياء</p></div></div>
        <p>${
          thanks
            ? 'نتقدم بخالص الشكر والتقدير إلى الدكتور محمد أسامة عبد العزيز عامر، تقديرًا لإشرافه الأكاديمي وتوجيهاته العلمية والتربوية التي أسهمت في تطوير هذه البيئة التعليمية.'
            : 'بيئة تعليمية تفاعلية لفيزياء الصف العاشر الأساسي وفق المنهاج الفلسطيني، تضم عالمًا بحريًا ثلاثي الأبعاد، وكتبًا تفاعلية، وثلاثة مختبرات افتراضية، واثنتي عشرة لعبة تعليمية، ومعلمة افتراضية ذكية.'
        }</p>
        <div class="panel inner-detail">
          <p><strong>${teacher}</strong></p>
          <p><strong>${supervisor}</strong></p>
        </div>
        ${thanks ? '' : localNotice()}
      </article>
    `)
  );
}

function unavailable() {
  return banner('عالم الموائع السكونية', 'الصفحة غير متاحة') + section(link('', 'العودة إلى الرئيسية', 'primary'));
}

// Render Virtual Teacher Dock without covering main forms/buttons
function renderTeacherDock() {
  const dock = $('#teacher-dock');
  if (!dock) return;
  if (data.hideGuide) {
    dock.innerHTML = `<button type="button" class="btn small" data-action="show-guide" title="إظهار المعلمة الافتراضية">${icon('user')} إظهار المعلمة</button>`;
    return;
  }

  const [route, id, idx] = path();
  const ctx = getContextualTeacherData({
    route,
    id,
    gameIdx: idx,
    lessonDoneFn: lessonDone,
    profileObj: profile(),
    quizResultObj: quizResult
  });
  const audioState = getAudioState();
  const mood = teacherHintShown ? 'hint' : ctx.mood;
  const textToShow = teacherHintShown ? ctx.hint : ctx.message;

  if (!teacherExpanded) {
    dock.innerHTML = `
      <button type="button" class="vt-fab" data-action="toggle-vt" aria-expanded="false">
        ${teacherSvg(mood, audioState.isPlaying && !audioState.isPaused, 52)}
        <span class="vt-fab-text">
          <b>${ctx.title}</b>
          <small>${audioState.isPlaying ? 'يتحدث الآن…' : 'اضغط للإرشاد والصوت'}</small>
        </span>
      </button>`;
    return;
  }

  dock.innerHTML = `
    <div class="vt-card" role="region" aria-label="المعلمة الافتراضية">
      <div class="row between">
        <div class="vt-card-head">
          ${teacherSvg(mood, audioState.isPlaying && !audioState.isPaused, 74)}
          <div>
            <strong>${ctx.title}</strong>
            <div class="muted" style="font-size:.76rem">مرشدتك في الصف العاشر</div>
          </div>
        </div>
        <button type="button" class="btn small subtle" data-action="toggle-vt" aria-label="تصغير المعلمة">تصغير</button>
      </div>
      <div class="vt-bubble">${esc(textToShow)}</div>
      <div class="vt-controls">
        <button type="button" class="btn small primary" data-action="vt-speak" data-audio="${esc(textToShow)}" data-clip="${esc(teacherHintShown ? 'hint' : ctx.clip)}">${icon('sound')} استمع للشرح</button>
        <button type="button" class="btn small" data-action="vt-replay">أعد</button>
        <button type="button" class="btn small" data-action="vt-hint">${teacherHintShown ? 'الترحيب' : 'أعطني تلميحًا'}</button>
        <button type="button" class="btn small" data-action="stop-audio">إيقاف</button>
        <button type="button" class="btn small subtle" data-action="hide-guide">إخفاء المعلمة</button>
      </div>
    </div>`;
}

onAudioState(() => renderTeacherDock());

function render() {
  destroyOceanScene();
  destroyLab();
  destroyGames();

  shell();
  const [route, id, index] = path();
  const i = Number(id), j = Number(index);

  if (route === 'lesson' && lessons[i]) {
    profile().lastLesson = i;
  }

  const routes = {
    journey: () => banner('خريطة رحلة التعلم', 'محطات عالم الموائع السكونية', 'اختر محطتك وابدأ القراءة والتجريب والتحدي.') + section(stationCards()),
    lesson: () => (lessons[i] ? renderBookLesson(i, bookPage, { profile, esc, audioButton, link, action, lessonDone }) : unavailable()),
    labs: () =>
      id === undefined
        ? banner('المختبرات الافتراضية', 'اختر مختبرًا للتجريب المباشر', 'توقّع، غيّر المتغيرات، اسحب الأجسام، وسجّل قراءاتك.') + section(stationCards('labs'))
        : lessons[i]
        ? renderLabShell(i, { profile, esc, audioButton, action, recordTableHtml: recordTable(i), dataHideGuide: data.hideGuide })
        : unavailable(),
    games: () => renderGamesHub({ profile, link }),
    play: () => (gameNames[i]?.[j] ? renderGamePage(i, j, { gameSession, profile, audioButton, action, link }) : unavailable()),
    tests,
    quiz: () => quiz(id || ''),
    student: () =>
      renderStudentDashboard(profile(), {
        esc, link, action, signedIn, localNotice, completion, lessonDone, points,
        officialAttempts, average, percent, metrics, reportHtml: reportHtml(profile()), data, date
      }),
    teacher: () =>
      renderTeacherDashboard({
        teacherSession, selectedStudent, serverMode, serverProfiles, data, esc, action,
        completion, officialAttempts, average, percent, metrics,
        reportHtml: selectedStudent && (serverMode ? serverProfiles : data.profiles)[selectedStudent] ? reportHtml((serverMode ? serverProfiles : data.profiles)[selectedStudent]) : '',
        passed
      }),
    certificate: () => renderCertificatePage(id, { profile, lessons, lessonDone, passed, esc, date, action, link }),
    library,
    connections: connectionsPage,
    project: projectPage,
    about: () => about(false),
    thanks: () => about(true)
  };

  main.innerHTML = route ? (Object.hasOwn(routes, route) ? routes[route]() : unavailable()) : home();

  if (!route) {
    mountOceanScene($('#ocean-stage'), { lite: data.liteMode, reduce: data.reduce });
  }
  if (route === 'labs' && lessons[i]) {
    mountLabSimulation(i, { $, $$, num, profile, setCurrentRecord: r => { currentRecord = r; } });
  }
  if (route === 'play' && i === 2 && j === 1) {
    updateBoatSimulation({ $, $$, num, boatBlocks, setBoatResult: r => { boatResult = r; } });
  } else if (route === 'play' && gameNames[i]?.[j]) {
    mountActiveGame(i, j, {
      $,
      gameSession,
      onMatchUpdate: () => render(),
      onTimeUp: () => {
        if (gameSession && !gameSession.correct) {
          gameSession.errors++;
          gameSession.feedback = 'انتهى الوقت! أعد المحاولة أو اضغط تحقّق.';
          gameSession.timeLeft = 45;
          playSfx('wrong');
          render();
        }
      }
    });
  }

  renderTeacherDock();
  document.title = (main.querySelector('h1')?.textContent || 'عالم الموائع السكونية') + ' | عالم الموائع السكونية';
}

function onRoute() {
  const route = location.hash;
  if (route !== activePage) {
    activePage = route;
    bookPage = 0;
    quizResult = null;
    quizStarted = Date.now();
    gameSession = null;
    boatBlocks = 0;
    teacherHintShown = false;
    stopSound();
    if (dialog.open) dialog.close();
    if (current() !== 'teacher') teacherSession = false;
    else if (serverRole === 'teacher') loadClass().then(render).catch(e => notify(e.message));
  }
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

function showDialog(title, body) {
  if (dialog.open) dialog.close();
  dialog.innerHTML = `<div class="row between" style="margin-bottom:14px"><h2>${title}</h2>${action('close', 'إغلاق', 'small')}</div><div class="stack">${body}</div>`;
  dialog.showModal();
}

function preferences() {
  showDialog(
    'إعدادات العرض والصوت والأداء',
    `<label class="inline-check"><input id="reduce" type="checkbox" ${data.reduce ? 'checked' : ''}> تقليل الحركة والاحتفالات</label>
     <label class="inline-check"><input id="liteMode" type="checkbox" ${data.liteMode ? 'checked' : ''}> الوضع الخفيف للأجهزة الضعيفة (2D بدل 3D)</label>
     <label class="inline-check"><input id="hideGuide" type="checkbox" ${data.hideGuide ? 'checked' : ''}> إخفاء المعلمة الافتراضية</label>
     <div class="control"><label for="volumePreference">مستوى الصوت <small class="muted ltr">%</small></label><output for="volumePreference">${Math.round(data.volume * 100)}</output><input id="volumePreference" type="range" min="0" max="100" step="5" value="${Math.round(data.volume * 100)}"></div>
     <div class="row">${action('stop-audio', 'إيقاف الصوت', 'small')}${action('pause-audio', 'إيقاف مؤقت / استئناف', 'small')}</div>
     <p class="muted">يعتمد الصوت على ملفات MP3 في <span class="ltr">clips.json</span> عند توفرها، أو على الصوت العربي بالمتصفح مع إظهار النص المكتوب دائمًا.</p>`
  );
}

function localLogin() {
  if (serverMode) {
    showDialog(
      'حساب الطالب',
      `<form class="stack" data-form="student-login"><label class="field">اسم العرض<input name="name" required maxlength="48" autocomplete="username"></label><label class="field">كلمة المرور<input name="pin" type="password" required minlength="8" maxlength="80" autocomplete="current-password"></label><label class="inline-check"><input type="checkbox" name="register"> أنشئ حسابًا جديدًا بهذا الاسم</label><button class="btn primary">تابع</button></form>`
    );
    return;
  }
  showDialog(
    'ملف الطالب المحلي',
    `${localNotice()}<form class="stack" data-form="student-login"><label class="field">اسم الطالب / اسم العرض<input name="name" required maxlength="48" autocomplete="username"></label><label class="field">رمز الملف (4 محارف على الأقل)<input name="pin" type="password" required minlength="4" maxlength="80" autocomplete="current-password"></label><button class="btn primary">افتح ملفي</button><p class="muted">يُنشأ ملف جديد عند إدخال اسم جديد.</p></form>`
  );
}

async function hashPin(pin, salt) {
  const encoder = new TextEncoder();
  const material = await crypto.subtle.importKey('raw', encoder.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: 120000, hash: 'SHA-256' }, material, 256);
  return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
}

async function openLocalProfile(values, isTeacher) {
  if (serverMode) {
    if (serverRole) {
      await syncQueue;
      await request('logout', {});
      serverRole = null; serverId = null; serverProfile = null; serverProfiles = {}; teacherSession = false;
    }
    const result = await request('login', { name: values.get('name'), pin: values.get('pin'), register: values.has('register'), role: isTeacher ? 'teacher' : 'student' });
    serverRole = result.role; serverId = result.id; serverProfile = result.profile;
    if (isTeacher) await loadClass();
    dialog.close();
    if (isTeacher || current() === 'student') render();
    else location.hash = '#/student';
    return;
  }
  if (!crypto.subtle) {
    notify('افتح الموقع عبر HTTPS أو localhost لاستخدام الملفات المحلية.');
    return;
  }
  const pin = String(values.get('pin'));
  const name = String(values.get('name') || '').trim();
  const existing = Object.entries(data.profiles).find(([, p]) => p.name === name);
  if (!isTeacher && !name) return;
  const id = existing?.[0] || crypto.randomUUID();
  const credential = isTeacher ? data.teacherPin : existing?.[1].pin;
  const salt = credential?.salt || crypto.randomUUID();
  const hash = await hashPin(pin, salt);
  if (credential && credential.hash !== hash) {
    notify('رمز الملف غير صحيح.');
    return;
  }
  if (isTeacher) {
    data.teacherPin ||= { salt, hash };
    teacherSession = true;
  } else {
    if (!existing) {
      data.profiles[id] = guest;
      data.profiles[id].name = name;
      data.profiles[id].pin = { salt, hash };
      guest = newProfile('مستكشف الموائع');
    }
    data.active = id;
  }
  save();
  dialog.close();
  if (isTeacher || current() === 'student') render();
  else location.hash = '#/student';
}

function csv(profiles) {
  const rows = [['الطالب', 'الاختبار', 'الدرجة', 'الوقت (ثانية)', 'التاريخ', 'إكمال الوحدة']];
  for (const p of profiles) {
    const attempts = officialAttempts(p);
    if (!attempts.length) rows.push([p.name, '', '', '', '', completion(p) + '%']);
    for (const a of attempts) rows.push([p.name, quizConfig(a.id)[0], a.score, a.elapsed, date(a.date), completion(p) + '%']);
  }
  const encode = v => '"' + (/^[=+@\-\t\r]/.test(String(v)) ? "'" : '') + String(v).replaceAll('"', '""') + '"';
  const blob = new Blob(['\uFEFF', rows.map(row => row.map(encode).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob), anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = 'نتائج-الموائع.csv';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function printPage() {
  const closed = $$('main details:not([open])');
  closed.forEach(d => { d.open = true; });
  window.print();
  closed.forEach(d => { d.open = false; });
}

document.addEventListener('click', event => {
  // Hero camera preset buttons
  const camBtn = event.target.closest('[data-ocean-cam]');
  if (camBtn) {
    $$('[data-ocean-cam]').forEach(b => b.classList.remove('current'));
    camBtn.classList.add('current');
    $('#ocean-stage')?._setOceanCamera?.(camBtn.dataset.oceanCam);
    playSfx('click');
    return;
  }

  const button = event.target.closest('[data-action]');
  if (!button) return;
  const id = button.dataset.action;
  const [route, index, gameIndex] = path(), i = Number(index), j = Number(gameIndex);

  if (id === 'toggle-lite') {
    data.liteMode = !data.liteMode;
    save();
    render();
    notify(data.liteMode ? 'تم تفعيل الوضع الخفيف (2D).' : 'تم تفعيل العرض ثلاثي الأبعاد.');
    return;
  }

  if (route === 'lesson') {
    if (id.startsWith('book-page-')) {
      bookPage = Number(id.slice(10));
      render();
      return;
    }
    if (id === 'book-next') {
      bookPage = Math.min(BOOK_PAGES.length - 1, bookPage + 1);
      render();
      return;
    }
    if (id === 'book-prev') {
      bookPage = Math.max(0, bookPage - 1);
      render();
      return;
    }
    if (id === 'stage-complete' || id.startsWith('stage-')) {
      const p = profile();
      const completed = (p.stages[i] ||= []);
      const stageIdx = id === 'stage-complete' ? BOOK_PAGES[bookPage]?.stageIdx ?? 0 : Number(id.slice(6));
      if (!completed.includes(stageIdx)) {
        completed.push(stageIdx);
        if (completed.length === 5) (p.completionDates ||= {})[i] = Date.now();
        logActivity(`إتمام مرحلة في ${lessons[i].station}`);
        save();
        if (lessonDone(p, i)) celebrate('أكملت المحطة وحصلت على شهادة الإتمام!');
        else { notify('حُفظ التقدّم.'); playSfx('correct'); }
      }
      if (id === 'stage-complete') bookPage = Math.min(BOOK_PAGES.length - 1, bookPage + 1);
      render();
      return;
    }
  }

  // Audio & Virtual Teacher Controls
  if (id === 'audio' || id === 'vt-speak') { playSound(button.dataset.audio, button.dataset.clip); return; }
  if (id === 'vt-replay' || id === 'replay') { replaySound(); return; }
  if (id === 'stop-audio') { stopSound(); return; }
  if (id === 'pause-audio') { togglePauseSound(); return; }
  if (id === 'toggle-vt') { teacherExpanded = !teacherExpanded; teacherHintShown = false; renderTeacherDock(); return; }
  if (id === 'vt-hint') { teacherHintShown = !teacherHintShown; renderTeacherDock(); return; }
  if (id === 'guide' || id === 'hint') { teacherExpanded = true; teacherHintShown = id === 'hint'; renderTeacherDock(); return; }
  if (id === 'hide-guide') { data.hideGuide = true; teacherExpanded = false; save(); renderTeacherDock(); notify('يمكنك إظهار المعلمة في أي وقت من الزر أسفل اليسار أو من الإعدادات.'); return; }
  if (id === 'show-guide') { data.hideGuide = false; teacherExpanded = true; save(); renderTeacherDock(); return; }

  if (id === 'preferences') { preferences(); return; }
  if (id === 'login') { localLogin(); return; }
  if (id === 'close') { dialog.close(); return; }
  if (id === 'theme') { data.theme = data.theme === 'dark' ? 'light' : 'dark'; save(); shell(); $('[data-action=theme]')?.focus(); return; }

  if (id.startsWith('set-avatar-')) {
    profile().avatar = id.slice(11);
    save();
    render();
    return;
  }

  if (id === 'logout') {
    if (serverMode) syncQueue.then(() => request('logout', {})).then(() => { serverRole = null; serverProfile = null; serverId = null; render(); }).catch(e => notify(e.message));
    else { data.active = ''; save(); render(); }
    return;
  }

  if (id === 'teacher-login') {
    if (serverMode) {
      showDialog('حساب المعلمة', `<form data-form="teacher-login" class="stack"><label class="field">اسم الحساب<input name="name" required maxlength="48" autocomplete="username"></label><label class="field">كلمة المرور<input type="password" required minlength="12" maxlength="80" name="pin" autocomplete="current-password"></label><button class="btn primary">افتح اللوحة</button></form>`);
      return;
    }
    showDialog(data.teacherPin ? 'رمز لوحة المعلمة' : 'أنشئ رمز حماية للوحة المعلمة', `${localNotice()}<form data-form="teacher-login" class="stack"><label class="field">الرمز (4 محارف على الأقل)<input type="password" required name="pin" minlength="4" maxlength="80"></label><button class="btn primary">افتح اللوحة</button></form>`);
    return;
  }

  if (id === 'teacher-logout') {
    teacherSession = false; selectedStudent = '';
    if (serverMode) request('logout', {}).then(() => { serverRole = null; serverId = null; serverProfiles = {}; render(); }).catch(e => notify(e.message));
    else render();
    return;
  }

  if (id === 'record') {
    const rows = profile().records[i];
    if (rows.length >= 60) { notify('بلغت الحد الأقصى للقياسات.'); return; }
    if (rows.some(row => JSON.stringify(row) === JSON.stringify(currentRecord))) { notify('هذه القراءة مسجلة. غيّر أحد المتغيرات أولًا.'); return; }
    rows.push(currentRecord);
    logActivity(`تسجيل قياس في ${lessons[i].lab}`);
    save();
    $('#records').innerHTML = recordTable(i);
    if (rows.length === 3) celebrate('رائع، سجّلت ثلاث قراءات في المختبر!');
    else { notify('حُفظ القياس في الجدول.'); playSfx('bubble'); }
    return;
  }

  if (id === 'retake') { quizResult = null; quizStarted = Date.now(); render(); return; }
  if (id === 'start-game' || id === 'reset-game') { gameSession = { level: 0, errors: 0, timeLeft: 45 }; playSfx('click'); render(); return; }
  if (id === 'game-hint' && gameSession) { gameSession.showHint = !gameSession.showHint; render(); return; }
  if (id === 'next-level' && gameSession?.correct) {
    const s = gameSession;
    s.level++;
    s.correct = false;
    s.feedback = '';
    s.showHint = false;
    s.matched = [];
    s.pickLeft = undefined;
    s.value = undefined;
    s.timeLeft = 45;
    if (s.level === 3) {
      const k = `${i}-${j}`, games = profile().games;
      const earned = Math.max(5, 30 - s.errors * 3);
      games[k] = Math.max(games[k] || 0, earned);
      logActivity(`إتمام لعبة ${gameMeta[k]?.title || gameNames[i][j]} (${earned} نقطة)`);
      save();
      celebrate('أكملت التحدي بنجاح!');
    }
    render();
    return;
  }

  if (['add-block', 'remove-block', 'reset-boat', 'score-boat'].includes(id)) {
    if (id === 'add-block' && !boatResult.sunk) { boatBlocks++; playSfx('splash'); }
    if (id === 'remove-block') { boatBlocks = Math.max(0, boatBlocks - 1); playSfx('click'); }
    if (id === 'reset-boat') { boatBlocks = 0; playSfx('click'); }
    if (id === 'score-boat' && !boatResult.sunk && boatBlocks >= 6) {
      const p = profile();
      const score = Math.min(boatBlocks * 3, 60);
      p.games['2-1'] = Math.max(p.games['2-1'] || 0, score);
      const shapeSel = $('#boat-shape');
      p.boatAttempts ||= [];
      p.boatAttempts.push({
        dims: `${$('#boat-length').value}×${$('#boat-width').value}×${$('#boat-depth').value}`,
        shape: shapeSel?.options[shapeSel.selectedIndex]?.text || '',
        blocks: boatBlocks,
        draft: num(boatResult.draft * 100),
        score
      });
      logActivity(`تصميم قارب (${boatBlocks} قطعة، ${score} نقطة)`);
      save();
      const histEl = $('#boat-history');
      if (histEl) histEl.innerHTML = renderBoatHistoryHtml(p.boatAttempts);
      celebrate('مذهل! لقد أصبحت مهندسًا بحريًا محترفًا!');
    }
    updateBoatSimulation({ $, $$, num, boatBlocks, setBoatResult: r => { boatResult = r; } });
    return;
  }

  if (id === 'download-pdf') {
    const certEl = $('.royal-cert');
    if (certEl) {
      downloadCertificatePdf({
        studentName: certEl.dataset.certName,
        certTitle: certEl.dataset.certTitle,
        score: certEl.dataset.certScore,
        dateStr: certEl.dataset.certDate
      });
      notify('تم تنزيل الشهادة بصيغة PDF!');
    }
    return;
  }

  if (id === 'print') { printPage(); return; }
  if (id === 'csv') { csv([route === 'teacher' && teacherSession ? (serverMode ? serverProfiles : data.profiles)[selectedStudent] : profile()].filter(Boolean)); return; }
  if (id === 'remove-project-image') { delete profile().project.image; save(); render(); return; }

  if (!teacherSession || route !== 'teacher') return;
  if (id === 'class-csv') csv(Object.values(serverMode ? serverProfiles : data.profiles));
  if (id.startsWith('show-student-')) { selectedStudent = id.slice(13); render(); }
  if (id.startsWith('remove-assignment-')) { data.assignments.splice(Number(id.slice(18)), 1); pushClass(); save(); render(); }
  if (id.startsWith('toggle-question-')) {
    const qid = id.slice(16);
    if (data.settings.hidden.includes(qid)) data.settings.hidden = data.settings.hidden.filter(k => k !== qid);
    else data.settings.hidden.push(qid);
    pushClass(); save(); render();
  }
  if (id.startsWith('edit-question-')) {
    const qid = id.slice(14);
    const question = questions.flat().find(q => q.id === qid);
    if (!question) return;
    const original = { ...question, ...data.settings.custom?.[qid] };
    showDialog('تحرير السؤال', `<form class="stack" data-form="question-edit"><input type="hidden" name="id" value="${qid}"><label class="field">نص السؤال<textarea name="prompt" required maxlength="400">${esc(original.prompt)}</textarea></label><label class="field">تفسير الإجابة<textarea name="explain" required maxlength="400">${esc(original.explain)}</textarea></label><button class="btn primary">حفظ السؤال</button></form>`);
  }
});

document.addEventListener('input', event => {
  const el = event.target;
  if (el.dataset.note) {
    profile().notes[el.dataset.note] = el.value.slice(0, 1800);
    save();
    return;
  }
  if (el.id === 'volumePreference') {
    data.volume = Number(el.value) / 100;
    el.previousElementSibling.value = el.value;
    setVolume(data.volume);
    save();
    return;
  }
  if (el.id === 'reduce' || el.id === 'hideGuide' || el.id === 'liteMode') {
    data[el.id] = el.checked;
    save();
    render();
    return;
  }
  if (el.id === 'game-value' && gameSession) {
    el.previousElementSibling.value = el.value;
    gameSession.value = Number(el.value);
    const [, gi, gj] = path();
    const canvas = $('#game-canvas');
    if (canvas) import('./games.js').then(m => m.drawGameCanvas(canvas, `${gi}-${gj}`, gameSession));
    const readingEl = $('#game-reading');
    if (readingEl) {
      const id = `${gi}-${gj}`;
      if (id === '0-0') readingEl.textContent = `الضغط عند العمق ${el.value} m = ${el.value * 10} kPa`;
      if (id === '1-0') readingEl.textContent = `قوة الخرج الحالية = ${el.value * 10} N`;
      if (id === '1-2') readingEl.textContent = `قوة الخرج الحالية = ${(50 * Number(el.value)) / 20} N`;
      if (id === '2-2') readingEl.textContent = `كثافة الغواصة المضبوطة = ${el.value} kg/m³`;
    }
    return;
  }
  if (el.id.startsWith('boat-') && el.matches('input,select')) {
    updateBoatSimulation({ $, $$, num, boatBlocks, setBoatResult: r => { boatResult = r; } });
  }
});

document.addEventListener('submit', async event => {
  const form = event.target, type = form.dataset.form;
  if (!type) return;
  event.preventDefault();
  const values = new FormData(form);
  const [, id, j] = path();
  if (type === 'quiz') { submitQuiz(form, id); return; }
  if (type === 'game') {
    if (evaluateGameSubmit(form, Number(id), Number(j), gameSession, { numeric })) render();
    return;
  }
  if (type === 'student-login' || type === 'teacher-login') {
    const submit = $('button[type=submit],button:not([type])', form);
    submit.disabled = true;
    try { await openLocalProfile(values, type === 'teacher-login'); }
    catch (e) { notify(serverMode ? e.message : 'تعذّر فتح الملف المحلي.'); }
    finally { submit.disabled = false; }
    return;
  }
  if (type === 'project') {
    const p = profile(), file = values.get('image');
    if (file.size) {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 512000) { notify('اختر صورة مدعومة ضمن الحد المحدد.'); return; }
      try {
        const bitmap = await createImageBitmap(file);
        bitmap.close();
        p.project.image = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      } catch { notify('تعذّر قراءة الصورة.'); return; }
    }
    for (const k of ['notes', 'results', 'insights']) p.project[k] = String(values.get(k)).trim();
    logActivity('تحديث دفتر المشروع');
    save(); render(); notify('حُفظ دفتر المشروع.');
    return;
  }
  if (!teacherSession || current() !== 'teacher') return;
  if (type === 'settings') {
    data.settings.pass = Number(values.get('pass'));
    data.settings.attempts = Number(values.get('attempts'));
    data.settings.open = values.has('open');
  }
  if (type === 'assignment') {
    const title = values.get('title').trim();
    if (title) data.assignments.push(title);
  }
  if (type === 'teacher-message' && serverMode) {
    try {
      const out = await request('message', { id: selectedStudent, note: values.get('note'), message: values.get('message') });
      serverProfiles[selectedStudent] = out.profile;
      render(); notify('حُفظت التغييرات.');
    } catch (e) { notify(e.message); }
    return;
  }
  if (type === 'teacher-message' && data.profiles[selectedStudent]) {
    const p = data.profiles[selectedStudent], message = values.get('message').trim();
    p.teacherNote = values.get('note').trim();
    if (message) (p.messages ||= []).push(message);
  }
  if (type === 'question-edit') {
    const prompt = values.get('prompt').trim(), explain = values.get('explain').trim(), qid = values.get('id');
    if (prompt && explain && questions.flat().some(q => q.id === qid)) (data.settings.custom ||= {})[qid] = { prompt, explain };
    dialog.close();
  }
  pushClass(); save(); render(); notify('حُفظت التغييرات.');
});

window.addEventListener('hashchange', onRoute);
onRoute();
connectServer();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
