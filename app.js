import { lessons, teacher, supervisor, questions, finalQuestions, gameNames, connections, videoScripts } from './content.js';
import { t, DEFAULT_LANG, EN_CONTENT, formatStudyDate } from './i18n.js';
import { mountOceanScene, destroyOceanScene } from './ocean3d.js';
import { configureAudio, onAudioState, getAudioState, playSound, stopSound, togglePauseSound, replaySound, setVolume, playSfx, getAudioCategories } from './audio-engine.js';
import { teacherSvg, getContextualTeacherData } from './teacher-avatar.js';
import { renderBookLesson, renderCustomLessonPage, BOOK_PAGES } from './lessons-book.js';
import { renderLabShell, mountLabSimulation, destroyLab, getRecordColumns } from './labs.js';
import { renderGamesHub, renderGamePage, mountActiveGame, evaluateGameSubmit, updateBoatSimulation, renderBoatHistoryHtml, destroyGames, gameMeta, getGameMeta } from './games.js';
import { renderStudentDashboard, renderCertificatePage, downloadCertificatePdf, alAqsaCrestSvg, computeStudentBadges, isAssignmentDone } from './certificates.js';
import { renderVisualToDataUrl, hydrateVisuals3d } from './visuals3d.js';
import { renderTestsHub, renderQuizPage, mountQuizRunner, destroyQuizRunner, gradeQuizAttempt, getAllQuestions, quizConfig as resolveQuizConfig, bankItems as resolveBankItems } from './quizzes.js';
import { renderTeacherDashboard } from './teacher-dashboard.js';
import { pushClassroomToCloud, pullClassroomFromCloud, getCloudStatus } from './cloud-sync.js';

window.__STATIC_FLUIDS_LESSONS__ = lessons;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const main = $('#content');
const dialog = $('#dialog');
const key = 'static-fluids-v1';

const defaults = () => ({
  active: '',
  theme: 'light',
  lang: DEFAULT_LANG,
  themeMigratedV2: true,
  reduce: false,
  liteMode: false,
  hideGuide: false,
  volume: 0.8,
  profiles: {},
  classes: [],
  customQuestions: [],
  customQuizzes: [],
  customLessons: [],
  notifications: [],
  cloudConfig: {
    enabled: false,
    provider: 'firebase',
    projectId: '',
    apiKey: '',
    databaseURL: '',
    url: '',
    anonKey: '',
    roomId: 'physics-10'
  },
  settings: {
    pass: 70,
    attempts: 3,
    open: true,
    hidden: [],
    custom: {},
    mastery: { developing: 55, proficient: 75, extending: 90 }
  },
  assignments: []
});

let data;
try {
  const parsed = JSON.parse(localStorage.getItem(key) || '{}');
  data = {
    ...defaults(),
    ...parsed,
    cloudConfig: { ...defaults().cloudConfig, ...(parsed.cloudConfig || {}) },
    settings: { ...defaults().settings, ...(parsed.settings || {}), mastery: { ...defaults().settings.mastery, ...(parsed.settings?.mastery || {}) } }
  };
} catch {
  data = defaults();
}
try {
  const displayRaw = JSON.parse(localStorage.getItem('fluids-display') || '{}');
  if (!displayRaw.themeMigratedV2) {
    // Upgrade legacy default dark preference once to Bright Daytime Default
    Object.assign(data, displayRaw, { theme: 'light', themeMigratedV2: true });
  } else {
    Object.assign(data, displayRaw);
  }
} catch {}

if (!['light', 'dark'].includes(data.theme)) data.theme = 'light';
if (!['ar', 'en'].includes(data.lang)) data.lang = DEFAULT_LANG;

const newProfile = name => ({
  name,
  avatar: 'diver',
  classId: '',
  notes: {},
  stages: {},
  records: [[], [], []],
  attempts: {},
  games: {},
  boatAttempts: [],
  completedCustomLessons: [],
  notifiedBadges: [],
  project: {},
  messages: [],
  activityLog: [],
  studySeconds: 0
});

let guest = newProfile('مستكشف الموائع');
let bookPage = 0, activePage = '', liveTimer, boatBlocks = 0;
let teacherExpanded = false, teacherHintShown = false;
let serverMode = false, serverRole = null, serverProfile = null, serverId = null, serverProfiles = {}, syncQueue = Promise.resolve();
let teacherSession = false, selectedStudent = '';
let teacherTab = 'overview', teacherSidebarCollapsed = false, teacherPeriod = 'daily', teacherReportType = 'class', teacherNotifFilter = 'all';
let teacherSearch = '', teacherClassFilter = 'all', teacherTierFilter = 'all';
let gameFilterLesson = 'all', gameFilterDiff = 'all';
let gameSession = null;
let currentRecord = [];
let boatResult = { draft: 0, mass: 0.4, sunk: false, freeboard: 0.04 };
let quizStarted = 0;

// Quiz runner state (preserved intact when toggling AR <-> EN)
const quizState = {
  quizMode: 'training',
  quizResult: null,
  quizDrafts: (() => { try { return JSON.parse(sessionStorage.getItem('fluids-quiz-drafts') || '{}'); } catch { return {}; } })(),
  quizIndex: 0,
  quizReviewScreen: false,
  quizTimerEnabled: false,
  quizTimeLeft: 300,
  trainingChecked: {},
  quizShowHint: false
};

const activeLang = () => data.lang || DEFAULT_LANG;
const profile = () => (serverMode ? serverProfile || guest : data.profiles[data.active] || guest);
const signedIn = () => (serverMode ? serverRole === 'student' : Boolean(data.active));

function logActivity(label) {
  const p = profile();
  p.activityLog ||= [];
  p.activityLog.push({ label, at: Date.now() });
  if (p.activityLog.length > 40) p.activityLog = p.activityLog.slice(-40);
}

function pushNotification(title, body, kind = 'info') {
  data.notifications ||= [];
  data.notifications.push({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), title, body, kind, at: Date.now(), read: false });
  if (data.notifications.length > 80) data.notifications = data.notifications.slice(-80);
}

function trackBadgeNotifications(p) {
  const earned = computeStudentBadges(p, { lessonDone, passed, average, officialAttempts });
  p.notifiedBadges ||= [];
  const newlyUnlocked = earned.filter(id => !p.notifiedBadges.includes(id));
  if (newlyUnlocked.length) {
    newlyUnlocked.forEach(bid => {
      p.notifiedBadges.push(bid);
      pushNotification(
        `شارة جديدة: ${p.name}`,
        `حصل الطالب ${p.name} على شارة إنجاز جديدة (${bid})!`,
        'info'
      );
    });
  }
}

function checkApproachingDeadlines() {
  const p = profile();
  const now = Date.now();
  (data.assignments || []).forEach(a => {
    if (!a || typeof a === 'string' || !a.dueDate || isAssignmentDone(p, a)) return;
    const dueMs = new Date(a.dueDate + 'T23:59:59').getTime();
    if (!Number.isFinite(dueMs)) return;
    const diffHours = (dueMs - now) / 3600000;
    const flagId = `due-${a.id}-${p.name}`;
    const already = (data.notifications || []).some(n => n.tag === flagId);
    if (diffHours <= 48 && !already) {
      data.notifications ||= [];
      data.notifications.push({
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        tag: flagId,
        title: diffHours < 0 ? `مهمة متأخرة: ${p.name}` : `اقتراب موعد التسليم: ${p.name}`,
        body: `الواجب «${a.title}» (${a.dueDate}) لم يكتمل بعد.`,
        kind: 'alert',
        at: Date.now(),
        read: false
      });
    }
  });
}

configureAudio({
  getVolume: () => Number(data.volume ?? 0.8),
  getLang: () => activeLang(),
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
  const { theme, lang, reduce, liteMode, hideGuide, volume } = data;
  localStorage.setItem('fluids-display', JSON.stringify({ theme, lang, reduce, liteMode, hideGuide, volume, themeMigratedV2: true }));
}

function pushClass() {
  if (serverMode && serverRole === 'teacher') {
    request('class-config', { settings: data.settings, assignments: data.assignments }).catch(e => notify(e.message));
  }
}

async function loadClass() {
  const result = await request('class', {});
  serverProfiles = result.profiles;
  data.settings = { ...defaults().settings, ...(result.settings || {}) };
  data.assignments = result.assignments || [];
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
    data.settings = { ...defaults().settings, ...(session.settings || {}) };
    data.assignments = session.assignments || [];
    if (serverRole === 'teacher' && current() === 'teacher') await loadClass();
    render();
  } catch {}
}

let cloudSyncTimer = null;
function scheduleCloudSync() {
  const cc = data.cloudConfig;
  if (!cc?.enabled || !getCloudStatus(cc).active) return;
  clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(() => {
    pushClassroomToCloud({
      profiles: data.profiles,
      classes: data.classes,
      assignments: data.assignments,
      customQuestions: data.customQuestions,
      customQuizzes: data.customQuizzes,
      customLessons: data.customLessons,
      settings: data.settings
    }, cc).catch(() => {});
  }, 1500);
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
    scheduleCloudSync();
  } catch {
    notify(activeLang() === 'en' ? 'Unable to save data on this browser.' : 'تعذّر حفظ البيانات على هذا الجهاز.');
  }
}

function saveQuizDrafts() {
  try {
    sessionStorage.setItem('fluids-quiz-drafts', JSON.stringify(quizState.quizDrafts));
  } catch {}
}

// Track genuine study engagement time (every 20s while page visible on learning routes)
setInterval(() => {
  if (document.hidden) return;
  const r = current();
  if (['lesson', 'labs', 'play', 'quiz'].includes(r)) {
    const p = profile();
    p.studySeconds = (p.studySeconds || 0) + 20;
    save();
  }
}, 20000);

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
  const colors = ['#38BDF8', '#2DD4BF', '#FBBF24', '#A78BFA'];
  for (let i = 0; i < 24; i++) {
    const piece = document.createElement('i');
    piece.className = 'confetti';
    piece.style.cssText = `--x:${i * 4.1}%;--color:${colors[i % 4]};animation-delay:${(i % 7) * 0.035}s`;
    document.body.append(piece);
    setTimeout(() => piece.remove(), 1350);
  }
}

const esc = (value = '') => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const num = n => new Intl.NumberFormat('en', { maximumFractionDigits: 3 }).format(n);
const date = s => formatStudyDate(s, activeLang());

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
const audioButton = (text, label, id = '') => `<button class="btn small" type="button" data-action="audio" data-audio="${esc(text)}" data-clip="${esc(id)}">${icon('sound')}${label || t('listen', activeLang())}</button>`;
const path = () => location.hash.slice(2).split('/').filter(Boolean);
const current = () => path()[0] || '';

const brand = () => {
  const lang = activeLang();
  return `<a class="brand" href="#/"><img src="./assets/mark.svg" alt=""><span><strong>${t('siteName', lang)}</strong><small lang="${lang === 'en' ? 'ar' : 'en'}" dir="${lang === 'en' ? 'rtl' : 'ltr'}">${t('siteSub', lang)}</small></span></a>`;
};

const passed = (p, id) => (p.attempts[id] || []).find(a => a.passed);
const lessonDone = (p, i) => (p.stages[i]?.length || 0) === 5 && Boolean(passed(p, `lesson-${i}`));
const progress = (p, i) => Math.round((((p.stages[i]?.length || 0) + Number(Boolean(passed(p, `lesson-${i}`)))) / 6) * 100);
const completion = p => Math.round(lessons.reduce((sum, _, i) => sum + progress(p, i), 0) / 3);
const points = p =>
  lessons.filter((_, i) => lessonDone(p, i)).length * 100 +
  (p.records || []).filter(r => r.length >= 3).length * 35 +
  Object.values(p.games || {}).reduce((a, b) => a + b, 0) +
  (passed(p, 'final') ? 150 : 0);

const banner = (tag, title, copy = '') => `<section class="page-banner"><div class="wrap"><div class="eyebrow">${tag}</div><h1>${title}</h1><p>${copy}</p></div></section>`;
const section = body => `<section class="wrap section">${body}</section>`;
const localNotice = () => {
  const lang = activeLang();
  const cloudStatus = getCloudStatus(data.cloudConfig);
  if (serverMode) return `<p class="muted">${t('localNoticeServer', lang)}</p>`;
  if (cloudStatus.active) return `<p class="muted">${t('localNoticeCloud', lang)}</p>`;
  return `<p class="muted">${t('localNoticeBrowser', lang)}</p>`;
};

function computeWorldClass() {
  const [route, id] = path();
  if (!route) return 'world-home';
  if (route === 'journey' || route === 'lesson') {
    const idx = Number(id);
    return `world-lessons${!Number.isNaN(idx) && lessons[idx] ? ` lesson-tint-${idx}` : ''}`;
  }
  if (route === 'labs') return 'world-labs';
  if (route === 'games' || route === 'play') return 'world-games';
  if (route === 'tests' || route === 'quiz') return 'world-tests';
  if (route === 'student' || route === 'certificate' || route === 'project') return 'world-student';
  if (route === 'teacher') return 'world-teacher';
  return 'world-library';
}

function shell() {
  const lang = activeLang();
  const isEn = lang === 'en';
  document.documentElement.lang = lang;
  document.documentElement.dir = isEn ? 'ltr' : 'rtl';

  const skipEl = $('.skip');
  if (skipEl) skipEl.textContent = t('skip', lang);

  const metaTheme = $('meta[name="theme-color"]');
  if (metaTheme) metaTheme.content = data.theme === 'dark' ? '#071926' : '#38BDF8';

  document.body.className = [
    computeWorldClass(),
    data.theme === 'dark' ? 'dark' : '',
    data.reduce ? 'reduce' : ''
  ].filter(Boolean).join(' ');

  const navItems = [
    ['', t('navHome', lang), 'home'],
    ['journey', t('navLessons', lang), 'map'],
    ['labs', t('navLabs', lang), 'flask'],
    ['games', t('navGames', lang), 'game'],
    ['tests', t('navTests', lang), 'check'],
    ['library', t('navLibrary', lang), 'book']
  ];

  const route = current();
  $('#header').innerHTML = `
    <div class="wrap head">
      <div class="brand-group">${brand()}</div>
      <nav class="nav" aria-label="${isEn ? 'Primary Navigation' : 'التنقل الرئيسي'}">
        ${navItems.map(([url, label, symbol]) => `<a class="${route === url || (url === 'journey' && route === 'lesson') ? 'active' : ''}" href="#/${url}">${icon(symbol)}${label}</a>`).join('')}
      </nav>
      <div class="header-actions">
        <button type="button" class="btn small subtle" data-action="toggle-lang" aria-label="${t('toggleLangTitle', lang)}" title="${t('toggleLangTitle', lang)}">${t('toggleLangLabel', lang)}</button>
        <button type="button" class="btn icon-only subtle" data-action="theme" aria-label="${t('toggleTheme', lang)}" title="${data.theme === 'dark' ? t('toggleThemeLight', lang) : t('toggleThemeDark', lang)}">${icon(data.theme === 'dark' ? 'sun' : 'moon')}</button>
        <button type="button" class="btn icon-only subtle" data-action="preferences" aria-label="${t('prefsAria', lang)}" title="${t('prefsAria', lang)}">${icon('compass')}</button>
        ${signedIn() ? link('student', t('myProgress', lang), 'small', 'user') : action('login', t('signIn', lang), 'small', 'user')}
      </div>
    </div>`;

  $('#footer').innerHTML = `
    <div class="wrap row between">
      <div class="row">
        ${alAqsaCrestSvg(44)}
        <div>
          <div><strong>${t('siteName', lang)}</strong> · ${t('uniLine', lang)}</div>
          <div class="muted">${t('teacherRole', lang)} · ${t('supervisorRole', lang)}</div>
        </div>
      </div>
      <div class="row">
        <a href="#/about">${t('about', lang)}</a>
        <a href="#/thanks">${t('thanks', lang)}</a>
        <a href="#/student">${t('studentDash', lang)}</a>
        <a href="#/teacher">${t('teacherDashFull', lang)}</a>
      </div>
    </div>`;
}

function stationCards(type = 'lesson') {
  const lang = activeLang();
  const isEn = lang === 'en';
  const animTags = isEn
    ? EN_CONTENT.animTags
    : ['مؤشر ضغط الأعماق المتحرك', 'مكبس ورافعة سيارات متحركة', 'سفينة وغواصة وأجسام طافية'];
  const titles = isEn
    ? EN_CONTENT.stationTitles
    : ['الدرس الأول: أعماق الضغط', 'الدرس الثاني: القوة الهيدروليكية', 'الدرس الثالث: أسرار الطفو'];

  const customList = type === 'lesson' && (data.customLessons || []).length
    ? `
      <h3 style="margin-top:26px">${t('customLessonsHeading', lang)}</h3>
      <div class="grid">
        ${data.customLessons.map(cl => {
          const done = (profile().completedCustomLessons || []).includes(cl.id);
          return `
            <a href="#/lesson/${esc(cl.id)}" class="card station">
              <div class="station-body">
                <div>
                  <span class="eyebrow">${isEn ? EN_CONTENT.lessons[cl.station]?.station || lessons[cl.station]?.station : lessons[cl.station]?.station}</span>
                  <h3>${esc(cl.title)}</h3>
                  <p>${esc(cl.summary)}</p>
                </div>
                <div class="row between station-foot">
                  <span>${t('enterStation', lang)} ${icon('arrow')}</span>
                  <span>${done ? '✓ 100%' : '0%'}</span>
                </div>
              </div>
            </a>`;
        }).join('')}
      </div>`
    : '';

  return `
    <div class="grid voyage-track">
      ${lessons
        .map((l, i) => {
          const pct = progress(profile(), i);
          const done = lessonDone(profile(), i);
          const lData = isEn ? EN_CONTENT.lessons[i] : l;
          return `
          <a href="#/${type}/${i}" class="card station">
            <div class="station-picture">
              <img src="./assets/station-${i}.webp" alt="${esc(lData.title)}" referrerpolicy="no-referrer">
              <div class="station-overlay-meta">
                <span class="station-anim-pill">${animTags[i]}</span>
                ${done ? `<span class="station-badge">${t('badgeDone', lang)}</span>` : ''}
              </div>
            </div>
            <div class="station-body">
              <div>
                <h3>${type === 'labs' ? lData.lab : titles[i]}</h3>
                <p>${lData.desc}</p>
              </div>
              <div class="stack" style="gap:8px">
                <div class="progress" role="progressbar" aria-label="${isEn ? 'Lesson completion' : 'نسبة إنجاز الدرس'}" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>
                <div class="row between station-foot">
                  <span>${type === 'labs' ? t('openLab', lang) : t('enterStation', lang)} ${icon('arrow')}</span>
                  <span>${pct}%</span>
                </div>
              </div>
            </div>
          </a>`;
        })
        .join('')}
    </div>
    ${customList}`;
}

function home() {
  const lang = activeLang();
  return `
    <section class="hero-ocean">
      <div id="ocean-stage" class="ocean-stage"></div>
      <div class="hero-scrim"></div>
      <div class="wrap hero-ocean-inner">
        <div class="hero-copy">
          <div class="hero-kicker">${t('heroKicker', lang)}</div>
          <h1>${t('heroH1a', lang)}<span>${t('heroH1b', lang)}</span></h1>
          <p class="hero-sub">${t('heroSub', lang)}</p>
          <div class="hero-cta-grid">
            ${link('lesson/0', t('ctaStart', lang), 'primary', 'play')}
            ${link('journey', t('ctaLessons', lang), 'subtle', 'map')}
            ${link('labs', t('ctaLabs', lang), 'subtle', 'flask')}
            ${link('games', t('ctaGames', lang), 'subtle', 'game')}
            ${link('tests', t('ctaTests', lang), 'subtle', 'check')}
            ${link('student', t('ctaAchievements', lang), 'subtle', 'medal')}
          </div>
          <div class="hero-attribution">
            <div><strong>${t('uniLine', lang)}</strong></div>
            <div>${t('teacherRole', lang)} &nbsp;|&nbsp; ${t('supervisorRole', lang)}</div>
          </div>
        </div>
      </div>
      <div class="ocean-dock" role="toolbar" aria-label="${lang === 'en' ? '3D Ocean Scene Controls' : 'التحكم بالمشهد البحري'}">
        <button type="button" class="btn small current" data-ocean-cam="overview">${t('camOverview', lang)}</button>
        <button type="button" class="btn small" data-ocean-cam="ship">${t('camShip', lang)}</button>
        <button type="button" class="btn small" data-ocean-cam="depths">${t('camDepths', lang)}</button>
        <button type="button" class="btn small" data-ocean-cam="hydraulic">${t('camHydraulic', lang)}</button>
        <button type="button" class="btn small" data-action="toggle-lite">${data.liteMode ? t('liteOn', lang) : t('liteOff', lang)}</button>
      </div>
    </section>

    <section class="facts">
      <div class="wrap">
        ${[
          ['map', t('fact1t', lang), t('fact1d', lang), 'journey'],
          ['flask', t('fact2t', lang), t('fact2d', lang), 'labs'],
          ['game', t('fact3t', lang), t('fact3d', lang), 'games'],
          ['medal', t('fact4t', lang), t('fact4d', lang), 'student']
        ]
          .map(([symbol, title, copy, url]) => `<a class="fact" href="#/${url}">${icon(symbol)}<span><b>${title}</b><small>${copy}</small></span></a>`)
          .join('')}
      </div>
    </section>

    ${section(`
      <div class="row between section-title">
        <div>
          <div class="eyebrow">${t('voyageEyebrow', lang)}</div>
          <h2>${t('voyageTitle', lang)}</h2>
          <p class="muted">${t('voyageDesc', lang)}</p>
        </div>
        ${link('journey', t('viewJourney', lang), 'subtle', 'map')}
      </div>
      ${stationCards()}
      <div class="row between panel" style="margin-top:22px">
        <div>
          <h3>${t('boatPromoTitle', lang)}</h3>
          <p class="muted">${t('boatPromoDesc', lang)}</p>
        </div>
        <div class="row">
          ${link('play/2/1', t('playBoat', lang), 'primary', 'game')}
          ${link('project', t('projectNotebook', lang), 'subtle')}
          ${link('teacher', t('teacherDashShort', lang), 'subtle')}
        </div>
      </div>
    `)}`;
}

const allAttempts = p => Object.values(p.attempts || {}).flat().sort((a, b) => a.date - b.date);
const officialAttempts = p => allAttempts(p).filter(a => a.id === 'final' || a.id.startsWith('lesson-') || a.id.startsWith('custom-'));
const average = attempts => (attempts.length ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length) : null);
const percent = value => (value === null ? '—' : value + '%');

function metrics(p) {
  const lang = activeLang();
  return lessons.flatMap((l, i) => {
    const lObj = lang === 'en' ? EN_CONTENT.lessons[i] : l;
    return lObj.goals.map((goal, j) => {
      const events = allAttempts(p).flatMap(a => a.items || []).filter(r => r.lesson === i && r.goal === j);
      return { goal, station: lObj.station, i, score: events.length ? Math.round((100 * events.filter(e => e.ok).length) / events.length) : null };
    });
  });
}

function reportHtml(p) {
  const lang = activeLang();
  const isEn = lang === 'en';
  const attempts = officialAttempts(p), targets = metrics(p);
  return `
    <article class="panel stack" style="margin-top:18px">
      <div class="row between">
        <h3>${t('studPerfTitle', lang)}</h3>
        <div class="row">${action('csv', isEn ? 'Export CSV' : 'تصدير CSV', 'small')}${action('print', isEn ? 'Print / PDF' : 'طباعة / حفظ PDF', 'small')}</div>
      </div>
      ${
        attempts.length
          ? `<div class="chart" role="img" aria-label="${isEn ? 'Attempt scores timeline' : 'درجات المحاولات بالترتيب الزمني'}">${attempts.slice(-20).map(a => `<div class="bar" style="height:${Math.max(4, a.score)}%" title="${a.score}%"></div>`).join('')}</div>
             <div class="scroller"><table><thead><tr><th>${isEn ? 'Exam' : 'الاختبار'}</th><th>${isEn ? 'Score' : 'النتيجة'}</th><th>${isEn ? 'Time' : 'الوقت'}</th><th>${isEn ? 'Date' : 'التاريخ'}</th></tr></thead><tbody>${attempts
               .map(a => `<tr><td>${esc(resolveQuizConfig(a.id, data, lang)?.[0] || a.id)}</td><td>${a.score}%</td><td>${a.elapsed} s</td><td>${date(a.date)}</td></tr>`)
               .join('')}</tbody></table></div>`
          : `<p class="muted">${isEn ? 'Your score chart appears after completing your first official exam.' : 'يظهر الرسم البياني بعد إتمام أول اختبار رسمي.'}</p>`
      }
      <details>
        <summary>${isEn ? 'Objective-Level Mastery' : 'تحقيق الأهداف السلوكية'}</summary>
        <div class="scroller"><table><thead><tr><th>${isEn ? 'Station' : 'المحطة'}</th><th>${isEn ? 'Objective' : 'الهدف'}</th><th>${isEn ? 'Accuracy' : 'الدقة'}</th></tr></thead><tbody>${targets
          .map(t => `<tr><td>${t.station}</td><td>${t.goal}</td><td>${percent(t.score)}</td></tr>`)
          .join('')}</tbody></table></div>
      </details>
    </article>`;
}

function recordTable(i) {
  const lang = activeLang();
  const cols = getRecordColumns(lang);
  const rows = profile().records[i] || [];
  return rows.length
    ? `<div class="scroller"><table><thead><tr>${cols[i].map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows
        .map(r => `<tr>${r.map(v => `<td>${typeof v === 'number' ? num(v) : esc(v)}</td>`).join('')}</tr>`)
        .join('')}</tbody></table></div>`
    : `<p class="muted">${t('labRecordEmpty', lang)}</p>`;
}

function library() {
  const lang = activeLang();
  const isEn = lang === 'en';
  const raw = path()[1], filter = raw === undefined ? null : Number(raw);
  const indices = filter === null ? [0, 1, 2] : [filter].filter(i => lessons[i]);
  const homeExperiments = isEn
    ? [
        'Safe Home Lab (Liquid Pressure): Pierce a plastic bottle at three heights and compare how far each water jet sprays.',
        'Safe Home Lab (Pascal): Squeeze a sealed filled plastic bottle gently and feel pressure transmitting evenly to the walls.',
        'Safe Home Lab (Archimedes): Roll clay into a solid ball (it sinks), then shape it into a hollow boat and watch it float!'
      ]
    : [
        'تجربة منزلية آمنة (ضغط السائل): اثقب زجاجة ماء بلاستيكية بثلاث فتحات على ارتفاعات مختلفة وراقب مسافة اندفاع الماء.',
        'تجربة منزلية آمنة (باسكال): اضغط برفق على زجاجة ماء مملوءة ومغلقة وراقب تساوي الضغط على الجدران.',
        'تجربة منزلية آمنة (أرخميدس): شكّل كرة معجون ثم حوّلها إلى شكل قارب مجوّف في وعاء ماء وقارن الطفو.'
      ];
  const cats = getAudioCategories(lang);
  return (
    banner(t('libEyebrow', lang), t('libTitle', lang), t('libDesc', lang)) +
    section(`
      <div class="row no-print" style="margin-bottom:17px">
        ${link('library', t('libAll', lang), filter === null ? 'primary' : 'small')}
        ${lessons.map((l, i) => link(`library/${i}`, isEn ? EN_CONTENT.lessons[i].station : l.station, filter === i ? 'primary' : 'small')).join('')}
        ${action('print', t('libPrint', lang), 'small')}
        ${link('connections', t('libConnections', lang), 'small', 'leaf')}
      </div>
      <div class="grid ${indices.length === 1 ? 'two' : ''}">
        ${indices
          .map(i => {
            const l = isEn ? EN_CONTENT.lessons[i] : lessons[i];
            const scripts = isEn ? EN_CONTENT.videoScripts[i] : videoScripts[i];
            return `
            <article class="panel stack">
              <h2>${l.station}</h2>
              <h3>${t('libVideo', lang)}</h3>
              <video class="library-video" controls playsinline preload="none" poster="./assets/station-${i}.webp" aria-label="${esc(l.station)}">
                <source src="./assets/video/review-${i}.mp4" type="video/mp4">
              </video>
              <details><summary>${t('libScript', lang)}</summary><ol>${scripts.map(line => `<li>${line}</li>`).join('')}</ol></details>
              <h3>${t('libCards', lang)}</h3>
              ${l.theory.map(([label, summary, eq]) => `<details><summary>${label}</summary><p>${summary}</p><span class="formula">${eq}</span></details>`).join('')}
              <h3>${t('libConceptMap', lang)}</h3>
              <p>${l.goals.join(' → ')}</p>
              <h3>${t('libWorksheet', lang)}</h3>
              <p>${l.case}</p>
              <details><summary>${t('libKey', lang)}</summary><p>${l.solution}</p></details>
              <h3>${t('libHomeExp', lang)}</h3>
              <p>${homeExperiments[i]}</p>
              <p class="muted">${l.enrich}</p>
              ${link(`labs/${i}`, t('libOpenLab', lang), 'small', 'flask')}
            </article>`;
          })
          .join('')}
      </div>
      <div class="grid two" style="margin-top:19px">
        <div class="panel stack">
          <h3>${isEn ? 'Interactive Science Simulations (PhET)' : 'محاكاة علمية موثوقة (PhET)'}</h3>
          <div class="row">
            <a class="btn small" href="https://phet.colorado.edu/ar/simulations/under-pressure" target="_blank" rel="noopener noreferrer">${isEn ? 'Under Pressure (PhET)' : 'محاكاة الضغط PhET'}</a>
            <a class="btn small" href="https://phet.colorado.edu/ar/simulations/buoyancy" target="_blank" rel="noopener noreferrer">${isEn ? 'Buoyancy (PhET)' : 'محاكاة الطفو PhET'}</a>
          </div>
          <p class="muted">${isEn ? 'Trusted external educational links (internet required).' : 'روابط خارجية موثوقة تحتاج إلى اتصال بالإنترنت.'}</p>
        </div>
        <div class="panel stack">
          <h3>${isEn ? 'Bilingual Audio System (MP3 + Voice)' : 'نظام التسجيلات الصوتية (MP3)'}</h3>
          <p class="muted">${isEn ? 'Supports MP3 files in ./assets/audio/clips.json with automatic Arabic & English speech synthesis fallback.' : 'يدعم النظام تشغيل ملفات MP3 المسجّلة عبر ./assets/audio/clips.json مع قراءة صوتية تلقائية بالعربية والإنجليزية.'}</p>
          <details><summary>${isEn ? 'View audio track categories' : 'عرض تصنيفات التسجيلات الجاهزة للربط'}</summary><ul>${cats.map(c => `<li><b>${c.label}</b> (<span class="ltr">${c.id}</span>)</li>`).join('')}</ul></details>
        </div>
      </div>
    `)
  );
}

function connectionsPage() {
  const lang = activeLang();
  const list = lang === 'en' ? EN_CONTENT.connections : connections;
  return (
    banner(t('connEyebrow', lang), t('connTitle', lang)) +
    section(`
      <div class="grid">
        ${list
          .map(
            ([subject, name, exercise, solution], i) => `
          <article class="panel stack">
            <div class="station-picture"><img src="./assets/station-${[0, 2, 0, 1, 2][i]}.webp" alt="" referrerpolicy="no-referrer"></div>
            <div class="eyebrow">${subject}</div>
            <h3>${name}</h3>
            <p>${exercise}</p>
            <details><summary>${t('connCheck', lang)}</summary><p>${solution}</p></details>
          </article>`
          )
          .join('')}
      </div>
    `)
  );
}

function projectPage() {
  const lang = activeLang();
  const isEn = lang === 'en';
  const p = profile().project;
  const planSteps = isEn
    ? ['Understand constraints & payload targets', 'Plan & sketch hull cross-section', 'Build the model in Naval Lab', 'Test coins one by one carefully', 'Analyze draft & cargo capacity', 'Refine one dimension and retest', 'Present design decisions & findings']
    : ['فهم المشكلة وحدود الأبعاد والحمولة', 'تخطيط التصميم ورسم مقطع القارب', 'بناء النموذج في المختبر', 'اختبار القطع الواحدة تلو الأخرى', 'تحليل الغمر والحمولة', 'تحسين عنصر واحد ثم إعادة القياس', 'عرض المشروع وتفسير القرار'];
  const rubric = isEn
    ? ['Scientific accuracy', 'Hull engineering quality', 'Measurement documentation', 'Iterative refinement', 'Presentation & teamwork']
    : ['صحة التفسير العلمي', 'جودة التصميم', 'توثيق النتائج', 'تطوير النموذج', 'العرض والتعاون'];
  const fieldDefs = isEn
    ? [['notes', 'Notes'], ['results', 'Experiment Results'], ['insights', 'Scientific Conclusions']]
    : [['notes', 'ملاحظات'], ['results', 'نتائج التجربة'], ['insights', 'استنتاجات']];

  return (
    banner(t('projEyebrow', lang), t('projTitle', lang), t('projDesc', lang)) +
    section(`
      <div class="grid two">
        <article class="panel stack">
          <h2>${t('projPlan', lang)}</h2>
          <ol>${planSteps.map(s => `<li>${s}</li>`).join('')}</ol>
          ${link('play/2/1', t('projOpenBoat', lang), 'primary', 'game')}
          <h3>${t('projRubric', lang)}</h3>
          <ul>${rubric.map(x => `<li>${x} · 4 ${isEn ? 'pts' : 'درجات'}</li>`).join('')}</ul>
        </article>
        <form data-form="project" class="panel stack">
          <h2>${t('projectNotebook', lang)}</h2>
          ${localNotice()}
          <label class="field">${t('projImg', lang)}<input type="file" name="image" accept="image/png,image/jpeg,image/webp"></label>
          ${p.image ? `<img src="${esc(p.image)}" alt="Saved boat design" style="max-height:160px"> ${action('remove-project-image', t('projRmImg', lang), 'small')}` : ''}
          ${fieldDefs.map(([name, label]) => `<label class="field">${label}<textarea name="${name}" maxlength="1500">${esc(p[name])}</textarea></label>`).join('')}
          <button class="btn primary">${t('projSave', lang)}</button>
        </form>
      </div>
    `)
  );
}

function about(thanks = false) {
  const lang = activeLang();
  const isEn = lang === 'en';
  return (
    banner(t('uniLine', lang), thanks ? t('thanks', lang) : t('about', lang)) +
    section(`
      <article class="panel stack">
        <div class="row">${alAqsaCrestSvg(64)}<div><h2>${thanks ? t('thanks', lang) : t('siteName', lang)}</h2><p class="muted">${t('uniLine', lang)}</p></div></div>
        <p>${
          thanks
            ? (isEn
                ? 'We extend our sincere gratitude and appreciation to Dr. Mohammad Osama Abdul Aziz Amer (د. محمد أسامة عبد العزيز عامر) for his dedicated academic supervision and pedagogical guidance throughout the development of this interactive platform.'
                : 'نتقدم بخالص الشكر والتقدير إلى الدكتور محمد أسامة عبد العزيز عامر، تقديرًا لإشرافه الأكاديمي وتوجيهاته العلمية والتربوية التي أسهمت في تطوير هذه البيئة التعليمية.')
            : (isEn
                ? 'An interactive Grade 10 Palestinian Curriculum physics environment featuring a sunlit 3D marine ocean, bilingual digital books, 3 live physics labs, 12 educational games, an animated virtual science mentor, and a full 14-view Teacher LMS.'
                : 'بيئة تعليمية تفاعلية لفيزياء الصف العاشر الأساسي وفق المنهاج الفلسطيني، تضم عالمًا بحريًا ثلاثي الأبعاد، وكتبًا تفاعلية، وثلاثة مختبرات افتراضية، واثنتي عشرة لعبة تعليمية، ومعلمة افتراضية ذكية.')
        }</p>
        <div class="panel inner-detail">
          <p><strong>${t('teacherRole', lang)}</strong></p>
          <p><strong>${t('supervisorRole', lang)}</strong></p>
          <p class="muted">${teacher} · ${supervisor}</p>
        </div>
        ${thanks ? '' : localNotice()}
      </article>
    `)
  );
}

function unavailable() {
  const lang = activeLang();
  return banner(t('siteName', lang), t('unavailableTitle', lang)) + section(link('', t('backHome', lang), 'primary'));
}

function renderTeacherDock() {
  const lang = activeLang();
  const dock = $('#teacher-dock');
  if (!dock) return;
  if (data.hideGuide) {
    dock.innerHTML = `<button type="button" class="btn small" data-action="show-guide" title="${t('vtShow', lang)}">${icon('user')} ${t('vtShow', lang)}</button>`;
    return;
  }

  const [route, id, idx] = path();
  const ctx = getContextualTeacherData({
    route, id, gameIdx: idx,
    lessonDoneFn: lessonDone,
    profileObj: profile(),
    quizResultObj: quizState.quizResult,
    lang
  });
  const audioState = getAudioState();
  const mood = teacherHintShown ? 'hint' : ctx.mood;
  const textToShow = teacherHintShown ? ctx.hint : ctx.message;

  if (!teacherExpanded) {
    dock.innerHTML = `
      <button type="button" class="vt-fab" data-action="toggle-vt" aria-expanded="false">
        ${teacherSvg(mood, audioState.isPlaying && !audioState.isPaused, 52, lang)}
        <span class="vt-fab-text">
          <b>${ctx.title}</b>
          <small>${audioState.isPlaying ? t('vtSpeaking', lang) : t('vtTap', lang)}</small>
        </span>
      </button>`;
    return;
  }

  dock.innerHTML = `
    <div class="vt-card" role="region" aria-label="${t('vtTitle', lang)}">
      <div class="row between">
        <div class="vt-card-head">
          ${teacherSvg(mood, audioState.isPlaying && !audioState.isPaused, 74, lang)}
          <div>
            <strong>${ctx.title}</strong>
            <div class="muted" style="font-size:.76rem">${t('vtRole', lang)}</div>
          </div>
        </div>
        <button type="button" class="btn small subtle" data-action="toggle-vt" aria-label="${t('vtMinimize', lang)}">${t('vtMinimize', lang)}</button>
      </div>
      <div class="vt-bubble">${esc(textToShow)}</div>
      <div class="vt-controls">
        <button type="button" class="btn small primary" data-action="vt-speak" data-audio="${esc(textToShow)}" data-clip="${esc(teacherHintShown ? 'hint' : ctx.clip)}">${icon('sound')} ${t('listen', lang)}</button>
        <button type="button" class="btn small" data-action="vt-replay">${t('vtReplay', lang)}</button>
        <button type="button" class="btn small" data-action="vt-hint">${teacherHintShown ? t('vtWelcome', lang) : t('vtHint', lang)}</button>
        <button type="button" class="btn small" data-action="stop-audio">${t('vtStop', lang)}</button>
        <button type="button" class="btn small subtle" data-action="hide-guide">${t('vtHide', lang)}</button>
      </div>
    </div>`;
}

onAudioState(() => renderTeacherDock());

function render() {
  destroyOceanScene();
  destroyLab();
  destroyGames();
  destroyQuizRunner();

  const lang = activeLang();
  const theme = data.theme || 'light';
  shell();
  const [route, id, index] = path();
  const i = Number(id), j = Number(index);

  if (route === 'lesson' && lessons[i]) profile().lastLesson = i;

  const customLessonObj = route === 'lesson' && id?.startsWith('cl-')
    ? (data.customLessons || []).find(c => c.id === id)
    : null;

  const routes = {
    journey: () => banner(t('journeyEyebrow', lang), t('journeyTitle', lang), t('journeyDesc', lang)) + section(stationCards()),
    lesson: () =>
      customLessonObj
        ? renderCustomLessonPage(customLessonObj, { profile, esc, audioButton, link, action, lang })
        : lessons[i]
        ? renderBookLesson(i, bookPage, { profile, esc, audioButton, link, action, lessonDone, lang, theme })
        : unavailable(),
    labs: () =>
      id === undefined
        ? banner(t('labsEyebrow', lang), t('labsTitle', lang), t('labsDesc', lang)) + section(stationCards('labs'))
        : lessons[i]
        ? renderLabShell(i, { profile, esc, audioButton, action, recordTableHtml: recordTable(i), dataHideGuide: data.hideGuide, lang })
        : unavailable(),
    games: () => renderGamesHub({ profile, link, filterLesson: gameFilterLesson, filterDiff: gameFilterDiff, lang, theme }),
    play: () => (gameNames[i]?.[j] ? renderGamePage(i, j, { gameSession, profile, audioButton, action, link, lang, theme }) : unavailable()),
    tests: () => renderTestsHub({ profile, data, quizMode: quizState.quizMode, link, lang, theme }),
    quiz: () => renderQuizPage({ id: id || '', state: quizState, profile, data, esc, action, link, audioButton, lang, theme }) || unavailable(),
    student: () =>
      renderStudentDashboard(profile(), {
        esc, link, action, signedIn, localNotice, completion, lessonDone, points,
        officialAttempts, average, percent, metrics, reportHtml: reportHtml(profile()), data, date, passed, lang
      }),
    teacher: () =>
      renderTeacherDashboard({
        teacherSession, selectedStudent, serverMode, serverProfiles, data,
        teacherTab, teacherSidebarCollapsed, teacherPeriod, teacherReportType, teacherNotifFilter,
        teacherSearch, teacherClassFilter, teacherTierFilter,
        esc, action, completion, officialAttempts, average, percent, metrics, date, points,
        reportHtml: selectedStudent && (serverMode ? serverProfiles : data.profiles)[selectedStudent] ? reportHtml((serverMode ? serverProfiles : data.profiles)[selectedStudent]) : '',
        passed, lang
      }),
    certificate: () => renderCertificatePage(id, { profile, lessons, lessonDone, passed, esc, date, action, link, lang }),
    library,
    connections: connectionsPage,
    project: projectPage,
    about: () => about(false),
    thanks: () => about(true)
  };

  main.innerHTML = route ? (Object.hasOwn(routes, route) ? routes[route]() : unavailable()) : home();

  // Mount live 3D scenes & interactive simulations
  if (!route) {
    mountOceanScene($('#ocean-stage'), { lite: data.liteMode, reduce: data.reduce, theme, lang });
  }
  if (route === 'labs' && lessons[i]) {
    mountLabSimulation(i, { $, $$, num, profile, setCurrentRecord: r => { currentRecord = r; }, lang, theme });
  }
  if (route === 'play' && i === 2 && j === 1) {
    updateBoatSimulation({ $, $$, num, boatBlocks, setBoatResult: r => { boatResult = r; }, lang, theme });
  } else if (route === 'play' && gameNames[i]?.[j]) {
    mountActiveGame(i, j, {
      $,
      gameSession,
      lang,
      theme,
      onMatchUpdate: () => render(),
      onTimeUp: () => {
        if (gameSession && !gameSession.correct) {
          gameSession.errors++;
          gameSession.feedback = lang === 'en' ? 'Time is up! Adjust and click Check Answer.' : 'انتهى الوقت! أعد المحاولة أو اضغط تحقّق.';
          gameSession.timeLeft = 60;
          playSfx('wrong');
          render();
        }
      }
    });
  }
  if (route === 'quiz' && id) {
    mountQuizRunner({
      state: quizState,
      $,
      lang,
      onTimeOut: () => {
        notify(lang === 'en' ? 'Optional timer finished — opening submission review.' : 'انتهى وقت المؤقت الاختياري — تم فتح شاشة مراجعة التسليم.');
        quizState.quizReviewScreen = true;
        render();
      }
    });
  }

  requestAnimationFrame(() => hydrateVisuals3d(main, data.liteMode || data.reduce, { theme, lang }));

  renderTeacherDock();
  document.title = (main.querySelector('h1')?.textContent || t('siteName', lang)) + ' | ' + t('siteName', lang);
}

function finalizeQuizSubmit(id) {
  const lang = activeLang();
  const config = resolveQuizConfig(id, data, lang);
  if (!config) return;
  const items = resolveBankItems(id, config, data, lang);
  const draft = quizState.quizDrafts[id] || {};
  const result = gradeQuizAttempt({ id, items, draft, settings: data.settings, quizStarted });

  const p = profile();
  const prior = p.attempts[id] || [];
  p.attempts[id] = [...prior, result].slice(0, 100);
  quizState.quizResult = result;
  quizState.quizReviewScreen = false;
  delete quizState.quizDrafts[id];
  saveQuizDrafts();

  logActivity(`إتمام ${config[0]}: ${result.score}%`);
  const devLimit = data.settings?.mastery?.developing || 55;
  pushNotification(
    `تسليم اختبار: ${p.name}`,
    `أنهى الطالب ${p.name} «${config[0]}» وحصل على ${result.score}%`,
    result.passed ? 'info' : 'alert'
  );
  if (result.score < devLimit) {
    pushNotification(
      `تنبيه تراجع درجة: ${p.name}`,
      `حصل ${p.name} على ${result.score}% (أقل من الحد الأدنى ${devLimit}%) ويوصى بخطة علاجية.`,
      'alert'
    );
  }
  trackBadgeNotifications(p);
  save();
  render();
  window.scrollTo(0, 0);
  if (result.passed) celebrate(lang === 'en' ? 'Great job, you passed!' : 'أحسنت، حققت درجة النجاح!');
  else playSfx('wrong');
}

function onRoute() {
  const route = location.hash;
  if (route !== activePage) {
    activePage = route;
    bookPage = 0;
    quizState.quizResult = null;
    quizState.quizIndex = 0;
    quizState.quizReviewScreen = false;
    quizState.quizShowHint = false;
    quizState.trainingChecked = {};
    quizStarted = Date.now();
    const [r, qid] = path();
    if (r === 'quiz' && qid) {
      const cfg = resolveQuizConfig(qid, data, activeLang());
      quizState.quizMode = cfg?.[2] ? 'official' : 'training';
    }
    gameSession = null;
    boatBlocks = 0;
    teacherHintShown = false;
    stopSound();
    if (dialog.open) dialog.close();
    if (current() !== 'teacher') teacherSession = false;
    else if (serverRole === 'teacher') loadClass().then(render).catch(e => notify(e.message));
    checkApproachingDeadlines();
  }
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

function showDialog(title, body) {
  const lang = activeLang();
  if (dialog.open) dialog.close();
  dialog.innerHTML = `<div class="row between" style="margin-bottom:14px"><h2>${title}</h2>${action('close', t('close', lang), 'small')}</div><div class="stack">${body}</div>`;
  dialog.showModal();
}

function preferences() {
  const lang = activeLang();
  showDialog(
    t('prefTitle', lang),
    `<label class="inline-check"><input id="reduce" type="checkbox" ${data.reduce ? 'checked' : ''}> ${t('prefReduce', lang)}</label>
     <label class="inline-check"><input id="liteMode" type="checkbox" ${data.liteMode ? 'checked' : ''}> ${t('prefLite', lang)}</label>
     <label class="inline-check"><input id="hideGuide" type="checkbox" ${data.hideGuide ? 'checked' : ''}> ${t('prefHideGuide', lang)}</label>
     <div class="control"><label for="volumePreference">${t('prefVol', lang)} <small class="muted ltr">%</small></label><output for="volumePreference">${Math.round(data.volume * 100)}</output><input id="volumePreference" type="range" min="0" max="100" step="5" value="${Math.round(data.volume * 100)}"></div>
     <div class="row">
       ${action('toggle-lang', lang === 'en' ? 'Switch to العربية (RTL)' : 'Switch to English (LTR)', 'small')}
       ${action('stop-audio', t('prefStop', lang), 'small')}
       ${action('pause-audio', t('prefPause', lang), 'small')}
     </div>
     <p class="muted">${t('prefAudioNote', lang)}</p>`
  );
}

function localLogin() {
  const lang = activeLang();
  if (serverMode) {
    showDialog(
      t('loginTitleServer', lang),
      `<form class="stack" data-form="student-login"><label class="field">${t('displayName', lang)}<input name="name" required maxlength="48" autocomplete="username"></label><label class="field">${t('passwordLabel', lang)}<input name="pin" type="password" required minlength="8" maxlength="80" autocomplete="current-password"></label><label class="inline-check"><input type="checkbox" name="register"> ${t('createAccountCheck', lang)}</label><button class="btn primary">${t('continueBtn', lang)}</button></form>`
    );
    return;
  }
  showDialog(
    t('loginTitleLocal', lang),
    `${localNotice()}<form class="stack" data-form="student-login"><label class="field">${t('displayName', lang)}<input name="name" required maxlength="48" autocomplete="username"></label><label class="field">${t('pinLabel', lang)}<input name="pin" type="password" required minlength="4" maxlength="80" autocomplete="current-password"></label><button class="btn primary">${t('openProfileBtn', lang)}</button><p class="muted">${t('newProfileHint', lang)}</p></form>`
  );
}

async function hashPin(pin, salt) {
  const encoder = new TextEncoder();
  const material = await crypto.subtle.importKey('raw', encoder.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: 120000, hash: 'SHA-256' }, material, 256);
  return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
}

async function openLocalProfile(values, isTeacher) {
  const lang = activeLang();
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
    notify(lang === 'en' ? 'Open over HTTPS or localhost to unlock local profile hashing.' : 'افتح الموقع عبر HTTPS أو localhost لاستخدام الملفات المحلية.');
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
    notify(lang === 'en' ? 'Incorrect PIN.' : 'رمز الملف غير صحيح.');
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
      pushNotification(`طالب جديد: ${name}`, `أنشأ الطالب ${name} ملفًا جديدًا على المنصة.`, 'info');
    }
    data.active = id;
  }
  save();
  dialog.close();
  if (isTeacher || current() === 'student') render();
  else location.hash = '#/student';
}

function csv(profiles) {
  const lang = activeLang();
  const rows = [['الطالب', 'الاختبار', 'الدرجة', 'الوقت (ثانية)', 'التاريخ', 'إكمال الوحدة']];
  for (const p of profiles) {
    const attempts = officialAttempts(p);
    if (!attempts.length) rows.push([p.name, '', '', '', '', completion(p) + '%']);
    for (const a of attempts) rows.push([p.name, resolveQuizConfig(a.id, data, lang)?.[0] || a.id, a.score, a.elapsed, date(a.date), completion(p) + '%']);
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

document.addEventListener('click', async event => {
  const lang = activeLang();
  const theme = data.theme || 'light';

  const camBtn = event.target.closest('[data-ocean-cam]');
  if (camBtn) {
    $$('[data-ocean-cam]').forEach(b => b.classList.remove('current'));
    camBtn.classList.add('current');
    $('#ocean-stage')?._setOceanCamera?.(camBtn.dataset.oceanCam);
    playSfx('click');
    return;
  }

  const zoomBtn = event.target.closest('[data-zoom-vis], [data-zoom-custom]');
  if (zoomBtn) {
    const alt = zoomBtn.dataset.zoomAlt || t('zoomModalTitle', lang);
    let src = zoomBtn.dataset.zoomCustom || '';
    if (!src && zoomBtn.dataset.zoomVis) {
      src = renderVisualToDataUrl(zoomBtn.dataset.zoomVis, Number(zoomBtn.dataset.zoomVariant || 0), theme) || '';
    }
    showDialog(t('zoomModalTitle', lang), `${src ? `<img src="${src}" alt="${esc(alt)}" style="width:100%;border-radius:12px">` : ''}<p class="muted">${esc(alt)}</p>`);
    return;
  }

  const flBtn = event.target.closest('[data-game-filter-lesson]');
  if (flBtn) { gameFilterLesson = flBtn.dataset.gameFilterLesson; render(); return; }
  const fdBtn = event.target.closest('[data-game-filter-diff]');
  if (fdBtn) { gameFilterDiff = fdBtn.dataset.gameFilterDiff; render(); return; }

  const qmBtn = event.target.closest('[data-set-quiz-mode]');
  if (qmBtn) {
    quizState.quizMode = qmBtn.dataset.setQuizMode;
    quizState.quizResult = null;
    quizState.quizReviewScreen = false;
    render();
    return;
  }

  const qGoto = event.target.closest('[data-quiz-goto]');
  if (qGoto) {
    quizState.quizIndex = Number(qGoto.dataset.quizGoto);
    quizState.quizReviewScreen = false;
    quizState.quizShowHint = false;
    playSfx('click');
    render();
    return;
  }

  const hsBtn = event.target.closest('[data-hotspot-pick]');
  if (hsBtn && current() === 'quiz') {
    const [, qid] = path();
    const cfg = resolveQuizConfig(qid, data, lang);
    const items = cfg ? resolveBankItems(qid, cfg, data, lang) : [];
    const activeQ = items[quizState.quizIndex];
    if (activeQ) {
      (quizState.quizDrafts[qid] ||= {})[activeQ.id] = hsBtn.dataset.hotspotPick;
      saveQuizDrafts();
      playSfx('click');
      render();
    }
    return;
  }

  const ttBtn = event.target.closest('[data-teacher-tab]');
  if (ttBtn) { teacherTab = ttBtn.dataset.teacherTab; render(); return; }
  const tpBtn = event.target.closest('[data-td-period]');
  if (tpBtn) { teacherPeriod = tpBtn.dataset.tdPeriod; render(); return; }
  const trBtn = event.target.closest('[data-td-report]');
  if (trBtn) { teacherReportType = trBtn.dataset.tdReport; render(); return; }
  const tnBtn = event.target.closest('[data-td-notif-filter]');
  if (tnBtn) { teacherNotifFilter = tnBtn.dataset.tdNotifFilter; render(); return; }

  const copyBtn = event.target.closest('[data-copy-text]');
  if (copyBtn) {
    navigator.clipboard?.writeText(copyBtn.dataset.copyText).catch(() => {});
    notify(lang === 'en' ? `Copied: ${copyBtn.dataset.copyText}` : `تم النسخ: ${copyBtn.dataset.copyText}`);
    return;
  }

  const button = event.target.closest('[data-action]');
  if (!button) return;
  const id = button.dataset.action;
  const [route, index, gameIndex] = path(), i = Number(index), j = Number(gameIndex);

  if (id === 'toggle-lang') {
    data.lang = data.lang === 'en' ? 'ar' : 'en';
    stopSound();
    save();
    render();
    notify(data.lang === 'en' ? 'Switched to English (LTR).' : 'تم التحويل إلى اللغة العربية.');
    return;
  }

  if (id === 'toggle-lite') {
    data.liteMode = !data.liteMode;
    save();
    render();
    notify(data.liteMode ? (lang === 'en' ? 'Lite 2D mode enabled.' : 'تم تفعيل الوضع الخفيف (2D).') : (lang === 'en' ? '3D scenes enabled.' : 'تم تفعيل العرض ثلاثي الأبعاد.'));
    return;
  }

  if (id === 'toggle-td-sidebar') {
    teacherSidebarCollapsed = !teacherSidebarCollapsed;
    render();
    return;
  }

  if (route === 'lesson') {
    if (id.startsWith('custom-lesson-complete-')) {
      const clId = id.slice(23);
      const p = profile();
      p.completedCustomLessons ||= [];
      if (!p.completedCustomLessons.includes(clId)) p.completedCustomLessons.push(clId);
      logActivity(`إتمام درس إضافي: ${clId}`);
      save();
      celebrate(lang === 'en' ? 'Lesson completed!' : 'أحسنت! تم إتمام الدرس الإضافي.');
      render();
      return;
    }
    if (id.startsWith('book-page-')) { bookPage = Number(id.slice(10)); render(); return; }
    if (id === 'book-next') { bookPage = Math.min(BOOK_PAGES.length - 1, bookPage + 1); render(); return; }
    if (id === 'book-prev') { bookPage = Math.max(0, bookPage - 1); render(); return; }
    if (id === 'stage-complete' || id.startsWith('stage-')) {
      const p = profile();
      const completed = (p.stages[i] ||= []);
      const stageIdx = id === 'stage-complete' ? BOOK_PAGES[bookPage]?.stageIdx ?? 0 : Number(id.slice(6));
      if (!completed.includes(stageIdx)) {
        completed.push(stageIdx);
        if (completed.length === 5) (p.completionDates ||= {})[i] = Date.now();
        logActivity(`إتمام مرحلة في ${lessons[i].station}`);
        trackBadgeNotifications(p);
        save();
        if (lessonDone(p, i)) celebrate(lang === 'en' ? 'Station mastered! Certificate unlocked.' : 'أكملت المحطة وحصلت على شهادة الإتمام!');
        else { notify(lang === 'en' ? 'Progress saved.' : 'حُفظ التقدّم.'); playSfx('correct'); }
      }
      if (id === 'stage-complete') bookPage = Math.min(BOOK_PAGES.length - 1, bookPage + 1);
      render();
      return;
    }
  }

  if (route === 'quiz') {
    const qid = index || '';
    if (id === 'quiz-show-hint') { quizState.quizShowHint = !quizState.quizShowHint; render(); return; }
    if (id === 'quiz-toggle-timer') {
      quizState.quizTimerEnabled = !quizState.quizTimerEnabled;
      if (quizState.quizTimerEnabled) quizState.quizTimeLeft = 300;
      render();
      return;
    }
    if (id === 'quiz-check-one') {
      const cfg = resolveQuizConfig(qid, data, lang);
      const items = cfg ? resolveBankItems(qid, cfg, data, lang) : [];
      const activeQ = items[quizState.quizIndex];
      const val = quizState.quizDrafts[qid]?.[activeQ.id] ?? '';
      const ok = checkResponse(activeQ, String(val));
      quizState.trainingChecked[activeQ.id] = { ok };
      playSfx(ok ? 'correct' : 'wrong');
      render();
      return;
    }
    if (id === 'quiz-open-review') { quizState.quizReviewScreen = true; render(); return; }
    if (id === 'quiz-back-edit') { quizState.quizReviewScreen = false; render(); return; }
    if (id === 'quiz-confirm-submit') {
      showDialog(
        lang === 'en' ? 'Confirm Quiz Submission' : 'تأكيد تسليم الاختبار',
        `<p>${lang === 'en' ? 'Are you sure you want to submit your answers for final grading?' : 'هل أنت متأكد من تسليم إجاباتك النهائية للتصحيح؟'}</p>
         <div class="row">
           <button type="button" class="btn primary" data-action="quiz-do-submit">${lang === 'en' ? 'Yes, Submit Now' : 'نعم، سلّم الاختبار الآن'}</button>
           ${action('close', lang === 'en' ? 'Review Answers' : 'مراجعة الإجابات', 'subtle')}
         </div>`
      );
      return;
    }
    if (id === 'quiz-do-submit') {
      if (dialog.open) dialog.close();
      finalizeQuizSubmit(qid);
      return;
    }
    if (id === 'retake') {
      quizState.quizResult = null;
      quizState.quizIndex = 0;
      quizState.quizReviewScreen = false;
      quizState.trainingChecked = {};
      quizStarted = Date.now();
      render();
      return;
    }
  }

  if (id === 'audio' || id === 'vt-speak') { playSound(button.dataset.audio, button.dataset.clip); return; }
  if (id === 'vt-replay' || id === 'replay') { replaySound(); return; }
  if (id === 'stop-audio') { stopSound(); return; }
  if (id === 'pause-audio') { togglePauseSound(); return; }
  if (id === 'toggle-vt') { teacherExpanded = !teacherExpanded; teacherHintShown = false; renderTeacherDock(); return; }
  if (id === 'vt-hint') { teacherHintShown = !teacherHintShown; renderTeacherDock(); return; }
  if (id === 'guide' || id === 'hint') { teacherExpanded = true; teacherHintShown = id === 'hint'; renderTeacherDock(); return; }
  if (id === 'hide-guide') { data.hideGuide = true; teacherExpanded = false; save(); renderTeacherDock(); return; }
  if (id === 'show-guide') { data.hideGuide = false; teacherExpanded = true; save(); renderTeacherDock(); return; }

  if (id === 'preferences') { preferences(); return; }
  if (id === 'login') { localLogin(); return; }
  if (id === 'close') { dialog.close(); return; }
  if (id === 'theme') {
    data.theme = data.theme === 'dark' ? 'light' : 'dark';
    save();
    render();
    $('[data-action=theme]')?.focus();
    return;
  }

  if (id.startsWith('set-avatar-')) { profile().avatar = id.slice(11); save(); render(); return; }

  if (id === 'logout') {
    if (serverMode) syncQueue.then(() => request('logout', {})).then(() => { serverRole = null; serverProfile = null; serverId = null; render(); }).catch(e => notify(e.message));
    else { data.active = ''; save(); render(); }
    return;
  }

  if (id === 'teacher-login') {
    if (serverMode) {
      showDialog(t('tdLoginTitle', lang), `<form data-form="teacher-login" class="stack"><label class="field">${t('displayName', lang)}<input name="name" required maxlength="48" autocomplete="username"></label><label class="field">${t('passwordLabel', lang)}<input type="password" required minlength="12" maxlength="80" name="pin" autocomplete="current-password"></label><button class="btn primary">${t('continueBtn', lang)}</button></form>`);
      return;
    }
    showDialog(data.teacherPin ? t('tdLoginBtn', lang) : t('tdCreatePinBtn', lang), `${localNotice()}<form data-form="teacher-login" class="stack"><label class="field">${t('pinLabel', lang)}<input type="password" required name="pin" minlength="4" maxlength="80"></label><button class="btn primary">${t('continueBtn', lang)}</button></form>`);
    return;
  }

  if (id === 'teacher-logout') {
    teacherSession = false; selectedStudent = '';
    if (serverMode) request('logout', {}).then(() => { serverRole = null; serverId = null; serverProfiles = {}; render(); }).catch(e => notify(e.message));
    else render();
    return;
  }

  if (id === 'record') {
    const p = profile();
    const rows = p.records[i];
    if (rows.length >= 60) { notify(lang === 'en' ? 'Maximum lab records reached.' : 'بلغت الحد الأقصى للقياسات.'); return; }
    if (rows.some(row => JSON.stringify(row) === JSON.stringify(currentRecord))) { notify(lang === 'en' ? 'Reading already saved — adjust a control first.' : 'هذه القراءة مسجلة. غيّر أحد المتغيرات أولًا.'); return; }
    rows.push(currentRecord);
    logActivity(`تسجيل قياس في ${lessons[i].lab}`);
    trackBadgeNotifications(p);
    save();
    $('#records').innerHTML = recordTable(i);
    if (rows.length === 3) celebrate(lang === 'en' ? 'Awesome! 3 measurements recorded.' : 'رائع، سجّلت ثلاث قراءات في المختبر!');
    else { notify(lang === 'en' ? 'Measurement saved.' : 'حُفظ القياس في الجدول.'); playSfx('bubble'); }
    return;
  }

  if (id === 'start-game' || id === 'reset-game') {
    const k = `${i}-${j}`;
    gameSession = { level: 0, errors: 0, timeLeft: 60, timedEnabled: Boolean(gameMeta[k]?.timed), paused: false };
    playSfx('click');
    render();
    return;
  }
  if (id === 'game-hint' && gameSession) { gameSession.showHint = !gameSession.showHint; render(); return; }
  if (id === 'game-pause' && gameSession) { gameSession.paused = !gameSession.paused; render(); return; }
  if (id === 'game-toggle-timer' && gameSession) { gameSession.timedEnabled = !gameSession.timedEnabled; render(); return; }
  if (id === 'eureka-dip' && gameSession) { gameSession.eurekaDipped = !gameSession.eurekaDipped; playSfx('splash'); render(); return; }
  if (id === 'next-level' && gameSession?.correct) {
    const s = gameSession;
    s.level++;
    s.correct = false;
    s.feedback = '';
    s.showHint = false;
    s.matched = [];
    s.pickLeft = undefined;
    s.value = undefined;
    s.pickedSpot = undefined;
    s.eurekaDipped = false;
    s.timeLeft = 60;
    if (s.level === 3) {
      const k = `${i}-${j}`, p = profile(), games = p.games;
      const earned = Math.max(8, 30 - s.errors * 3 + (s.timedEnabled ? 3 : 0));
      s.earned = earned;
      games[k] = Math.max(games[k] || 0, earned);
      logActivity(`إتمام لعبة ${getGameMeta(k, lang)?.title || gameNames[i][j]} (${earned})`);
      trackBadgeNotifications(p);
      save();
      celebrate(lang === 'en' ? 'Challenge Complete!' : 'أكملت التحدي بنجاح!');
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
      trackBadgeNotifications(p);
      save();
      const histEl = $('#boat-history');
      if (histEl) histEl.innerHTML = renderBoatHistoryHtml(p.boatAttempts, lang);
      celebrate(lang === 'en' ? 'Naval Engineer Record Saved!' : 'مذهل! لقد أصبحت مهندسًا بحريًا محترفًا!');
    }
    updateBoatSimulation({ $, $$, num, boatBlocks, setBoatResult: r => { boatResult = r; }, lang, theme });
    return;
  }

  if (id === 'download-pdf') {
    const certEl = $('.royal-cert');
    if (certEl) {
      downloadCertificatePdf({
        studentName: certEl.dataset.certName,
        certTitle: certEl.dataset.certTitle,
        score: certEl.dataset.certScore,
        dateStr: certEl.dataset.certDate,
        lang
      });
      notify(lang === 'en' ? 'PDF Certificate downloaded!' : 'تم تنزيل الشهادة بصيغة PDF!');
    }
    return;
  }

  if (id === 'print') { printPage(); return; }
  if (id === 'csv') { csv([route === 'teacher' && teacherSession ? (serverMode ? serverProfiles : data.profiles)[selectedStudent] : profile()].filter(Boolean)); return; }
  if (id === 'remove-project-image') { delete profile().project.image; save(); render(); return; }

  // Teacher dashboard actions
  if (!teacherSession || route !== 'teacher') return;
  if (id === 'class-csv') csv(Object.values(serverMode ? serverProfiles : data.profiles));
  if (id === 'mark-notifs-read') { (data.notifications || []).forEach(n => { n.read = true; }); save(); render(); }
  if (id === 'export-backup-json') {
    const payload = JSON.stringify({ profiles: data.profiles, classes: data.classes, assignments: data.assignments, customQuestions: data.customQuestions, customQuizzes: data.customQuizzes, customLessons: data.customLessons, settings: data.settings }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'نسخة-صف-الموائع.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  if (id === 'cloud-push-now') {
    try {
      await pushClassroomToCloud({
        profiles: data.profiles, classes: data.classes, assignments: data.assignments,
        customQuestions: data.customQuestions, customQuizzes: data.customQuizzes, customLessons: data.customLessons, settings: data.settings
      }, data.cloudConfig);
      notify(lang === 'en' ? 'Classroom data synced to cloud!' : 'تم رفع بيانات الصف للسحابة بنجاح!');
    } catch (err) {
      notify(lang === 'en' ? `Cloud push error: ${err.message}` : `تعذر الرفع للسحابة: ${err.message}`);
    }
    return;
  }
  if (id === 'cloud-pull-now') {
    try {
      const pulled = await pullClassroomFromCloud(data.cloudConfig);
      if (!pulled) { notify(lang === 'en' ? 'No cloud snapshot found for this Room ID.' : 'لا توجد بيانات محفوظة بعد لهذا المعرّف.'); return; }
      if (pulled.profiles) Object.assign(data.profiles, pulled.profiles);
      if (Array.isArray(pulled.classes)) data.classes = pulled.classes;
      if (Array.isArray(pulled.assignments)) data.assignments = pulled.assignments;
      if (Array.isArray(pulled.customQuestions)) data.customQuestions = pulled.customQuestions;
      if (Array.isArray(pulled.customQuizzes)) data.customQuizzes = pulled.customQuizzes;
      if (Array.isArray(pulled.customLessons)) data.customLessons = pulled.customLessons;
      save(); render();
      notify(lang === 'en' ? 'Pulled classroom records from cloud!' : 'تم جلب بيانات الصف من السحابة بنجاح!');
    } catch (err) {
      notify(lang === 'en' ? `Cloud pull error: ${err.message}` : `تعذر الجلب من السحابة: ${err.message}`);
    }
    return;
  }
  if (id.startsWith('issue-cert-')) {
    const [sid, cKey] = id.slice(11).split('::');
    const st = (serverMode ? serverProfiles : data.profiles)[sid];
    if (!st) return;
    const isFinal = cKey === 'final';
    const res = passed(st, isFinal ? 'final' : `lesson-${cKey}`);
    if (!res) return;
    const li = Number(cKey);
    const certTitle = isFinal
      ? (lang === 'en' ? 'Complete Static Fluids Unit' : 'وحدة الموائع السكونية كاملة')
      : (lang === 'en' ? EN_CONTENT.lessons[li]?.title : lessons[li]?.title);
    downloadCertificatePdf({ studentName: st.name, certTitle, score: res.score, dateStr: date(res.date), lang });
    notify(lang === 'en' ? `PDF issued for ${st.name}` : `تم إصدار شهادة ${st.name}`);
    return;
  }
  if (id.startsWith('show-student-')) { selectedStudent = id.slice(13); teacherTab = 'students'; render(); }
  if (id.startsWith('remove-class-')) {
    const cid = id.slice(13);
    data.classes = (data.classes || []).filter(c => c.id !== cid);
    save(); render(); notify(lang === 'en' ? 'Section removed.' : 'تم حذف الشعبة.');
  }
  if (id.startsWith('remove-custom-lesson-')) {
    const clId = id.slice(21);
    data.customLessons = (data.customLessons || []).filter(c => c.id !== clId);
    save(); render(); notify(lang === 'en' ? 'Lesson deleted.' : 'تم حذف الدرس الإضافي.');
  }
  if (id.startsWith('remove-assignment-')) { data.assignments.splice(Number(id.slice(18)), 1); pushClass(); save(); render(); }
  if (id.startsWith('remove-custom-quiz-')) {
    const cqid = id.slice(19);
    data.customQuizzes = (data.customQuizzes || []).filter(c => c.id !== cqid);
    save(); render(); notify(lang === 'en' ? 'Custom quiz deleted.' : 'تم حذف الاختبار المخصّص.');
  }
  if (id.startsWith('delete-question-')) {
    const qid = id.slice(16);
    showDialog(lang === 'en' ? 'Confirm Delete' : 'تأكيد حذف السؤال', `<p>${lang === 'en' ? 'Permanently delete this question?' : 'هل تريد حذف هذا السؤال نهائيًا من البنك؟'}</p><div class="row"><button type="button" class="btn primary" data-action="confirm-delete-q-${qid}">${lang === 'en' ? 'Delete' : 'نعم، احذف'}</button>${action('close', t('close', lang), 'subtle')}</div>`);
  }
  if (id.startsWith('confirm-delete-q-')) {
    const qid = id.slice(17);
    data.customQuestions = (data.customQuestions || []).filter(q => q.id !== qid);
    if (dialog.open) dialog.close();
    save(); render(); notify(lang === 'en' ? 'Question deleted.' : 'تم حذف السؤال.');
  }
  if (id.startsWith('toggle-question-')) {
    const qid = id.slice(16);
    if (data.settings.hidden.includes(qid)) data.settings.hidden = data.settings.hidden.filter(k => k !== qid);
    else data.settings.hidden.push(qid);
    pushClass(); save(); render();
  }
  if (id.startsWith('edit-question-')) {
    const qid = id.slice(14);
    const allQ = getAllQuestions(data);
    const original = allQ.find(q => q.id === qid);
    if (!original) return;
    showDialog(lang === 'en' ? 'Edit Question' : 'تحرير السؤال', `<form class="stack" data-form="question-edit"><input type="hidden" name="id" value="${esc(qid)}"><label class="field">${lang === 'en' ? 'Prompt' : 'نص السؤال'}<textarea name="prompt" required maxlength="400">${esc(original.prompt)}</textarea></label><label class="field">${lang === 'en' ? 'Concept' : 'المفهوم العلمي'}<input name="concept" required maxlength="80" value="${esc(original.concept || '')}"></label><label class="field">${lang === 'en' ? 'Explanation' : 'تفسير الإجابة'}<textarea name="explain" required maxlength="400">${esc(original.explain)}</textarea></label><button class="btn primary">${lang === 'en' ? 'Save' : 'حفظ السؤال'}</button></form>`);
  }
});

document.addEventListener('input', async event => {
  const lang = activeLang();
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
  if (el.id === 'teacher-student-search') { teacherSearch = el.value; render(); return; }
  if (el.id === 'teacher-class-filter') { teacherClassFilter = el.value; render(); return; }
  if (el.id === 'teacher-tier-filter') { teacherTierFilter = el.value; render(); return; }

  const qWrap = el.closest('[data-quiz-input-wrap]');
  if (qWrap && current() === 'quiz') {
    const [, qid] = path();
    const qItemId = qWrap.dataset.quizInputWrap;
    const draft = (quizState.quizDrafts[qid] ||= {});
    if (el.name === 'q-active') {
      draft[qItemId] = el.type === 'radio' ? el.value : el.value.trim();
    } else if (el.dataset.qSub !== undefined) {
      const subs = [...qWrap.querySelectorAll('[data-q-sub]')].sort((a, b) => Number(a.dataset.qSub) - Number(b.dataset.qSub));
      draft[qItemId] = subs.map(s => s.value.trim()).join('|');
    }
    saveQuizDrafts();
    return;
  }

  if (el.hasAttribute('data-import-csv') && el.files?.[0]) {
    const text = await el.files[0].text();
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    let added = 0;
    lines.forEach((line, idx) => {
      if (idx === 0 && (line.includes('الطالب') || line.toLowerCase().includes('student'))) return;
      const name = line.split(',')[0].replaceAll('"', '').trim();
      if (name && !Object.values(data.profiles).some(p => p.name === name)) {
        data.profiles[crypto.randomUUID()] = newProfile(name);
        added++;
      }
    });
    save(); render(); notify(lang === 'en' ? `Imported ${added} students.` : `تم استيراد ${added} طالب بنجاح.`);
    return;
  }
  if (el.hasAttribute('data-import-json') && el.files?.[0]) {
    try {
      const imported = JSON.parse(await el.files[0].text());
      if (imported.profiles) Object.assign(data.profiles, imported.profiles);
      if (Array.isArray(imported.classes)) data.classes = imported.classes;
      if (Array.isArray(imported.assignments)) data.assignments = imported.assignments;
      if (Array.isArray(imported.customQuestions)) data.customQuestions = imported.customQuestions;
      if (Array.isArray(imported.customQuizzes)) data.customQuizzes = imported.customQuizzes;
      if (Array.isArray(imported.customLessons)) data.customLessons = imported.customLessons;
      save(); render(); notify(lang === 'en' ? 'Classroom backup imported!' : 'تم استيراد نسخة الصف بنجاح.');
    } catch { notify(lang === 'en' ? 'Invalid JSON file.' : 'ملف JSON غير صالح.'); }
    return;
  }

  if (el.id === 'game-value' && gameSession) {
    el.previousElementSibling.value = el.value;
    gameSession.value = Number(el.value);
    const readingEl = $('#game-reading');
    if (readingEl) {
      const [, gi, gj] = path();
      const id = `${gi}-${gj}`;
      const prefix = lang === 'en' ? 'Live reading:' : 'القراءة الحية:';
      if (id === '0-0') readingEl.textContent = `${prefix} ${el.value * 10} kPa`;
      if (id === '0-3') readingEl.textContent = `${prefix} ${(13.6 * 10 * (Number(el.value) / 100)).toFixed(2)} kPa`;
      if (id === '1-0') readingEl.textContent = `${prefix} ${el.value * 10} N`;
      if (id === '1-2') readingEl.textContent = `${prefix} ${(50 * Number(el.value)) / 20} N`;
      if (id === '1-3') readingEl.textContent = `${lang === 'en' ? 'Output lift:' : 'ارتفاع الخرج:'} ${(Number(el.value) / 10).toFixed(2)} cm`;
      if (id === '2-2') readingEl.textContent = `${lang === 'en' ? 'Sub density:' : 'كثافة الغواصة:'} ${el.value} kg/m³`;
    }
    return;
  }
  if (el.id.startsWith('boat-') && el.matches('input,select')) {
    updateBoatSimulation({ $, $$, num, boatBlocks, setBoatResult: r => { boatResult = r; }, lang, theme: data.theme || 'light' });
  }
});

document.addEventListener('submit', async event => {
  const lang = activeLang();
  const form = event.target, type = form.dataset.form;
  if (!type) return;
  event.preventDefault();
  const values = new FormData(form);
  const [, id, j] = path();

  if (type === 'game') {
    if (evaluateGameSubmit(form, Number(id), Number(j), gameSession, lang)) render();
    return;
  }
  if (type === 'student-login' || type === 'teacher-login') {
    const submit = $('button[type=submit],button:not([type])', form);
    submit.disabled = true;
    try { await openLocalProfile(values, type === 'teacher-login'); }
    catch (e) { notify(serverMode ? e.message : (lang === 'en' ? 'Unable to open local profile.' : 'تعذّر فتح الملف المحلي.')); }
    finally { submit.disabled = false; }
    return;
  }
  if (type === 'join-class') {
    const code = String(values.get('code') || '').trim().toUpperCase();
    const cls = (data.classes || []).find(c => c.code.toUpperCase() === code);
    if (!cls) { notify(lang === 'en' ? 'Class code not found.' : 'رمز الشعبة غير موجود.'); return; }
    const p = profile();
    p.classId = cls.id;
    logActivity(`الانضمام إلى ${cls.name}`);
    pushNotification(`انضمام لشعبة: ${p.name}`, `انضم الطالب ${p.name} إلى ${cls.name}`, 'info');
    save(); render(); celebrate(lang === 'en' ? `Joined ${cls.name}!` : `انضممت بنجاح إلى ${cls.name}!`);
    return;
  }
  if (type === 'project') {
    const p = profile(), file = values.get('image');
    if (file?.size) {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 512000) { notify(lang === 'en' ? 'Image too large or unsupported.' : 'اختر صورة مدعومة ضمن الحد المحدد.'); return; }
      try {
        const bitmap = await createImageBitmap(file);
        bitmap.close();
        p.project.image = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      } catch { notify(lang === 'en' ? 'Could not read image.' : 'تعذّر قراءة الصورة.'); return; }
    }
    for (const k of ['notes', 'results', 'insights']) p.project[k] = String(values.get(k)).trim();
    logActivity('تحديث دفتر المشروع');
    save(); render(); notify(lang === 'en' ? 'Project notebook saved.' : 'حُفظ دفتر المشروع.');
    return;
  }

  if (!teacherSession || current() !== 'teacher') return;

  if (type === 'create-class') {
    const name = String(values.get('name')).trim();
    const code = 'PHY-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    (data.classes ||= []).push({ id: 'cls-' + Date.now(), name, code });
    save(); render(); notify(`${name} (${code})`);
    return;
  }
  if (type === 'add-student') {
    const name = String(values.get('name')).trim();
    const classId = String(values.get('classId') || '');
    const st = newProfile(name);
    st.classId = classId;
    data.profiles[crypto.randomUUID()] = st;
    save(); render(); notify(lang === 'en' ? `Added ${name}.` : `تمت إضافة الطالب ${name}.`);
    return;
  }
  if (type === 'edit-student-meta' && data.profiles[selectedStudent]) {
    data.profiles[selectedStudent].name = String(values.get('name')).trim();
    data.profiles[selectedStudent].classId = String(values.get('classId') || '');
    save(); render(); notify(lang === 'en' ? 'Student updated.' : 'تم تحديث بيانات الطالب.');
    return;
  }
  if (type === 'create-custom-lesson') {
    const file = values.get('image');
    let image = '';
    if (file?.size && file.size <= 310000) {
      image = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
    }
    const title = String(values.get('title')).trim();
    (data.customLessons ||= []).push({
      id: 'cl-' + Date.now(),
      station: Number(values.get('station') || 0),
      title,
      summary: String(values.get('summary')).trim(),
      body: String(values.get('body')).trim(),
      formula: String(values.get('formula') || '').trim(),
      image
    });
    save(); render(); notify(lang === 'en' ? `Published "${title}"` : `تم نشر الدرس «${title}».`);
    return;
  }
  if (type === 'cloud-sync-config') {
    data.cloudConfig = {
      enabled: values.has('enabled'),
      provider: String(values.get('provider') || 'firebase'),
      roomId: String(values.get('roomId') || 'physics-10').trim(),
      projectId: String(values.get('projectId') || '').trim(),
      databaseURL: String(values.get('databaseURL') || '').trim(),
      url: String(values.get('url') || '').trim(),
      anonKey: String(values.get('anonKey') || '').trim()
    };
    save(); render(); notify(lang === 'en' ? 'Cloud configuration saved.' : 'تم حفظ إعدادات المزامنة السحابية.');
    return;
  }
  if (type === 'mastery-thresholds') {
    data.settings.mastery = {
      developing: Number(values.get('developing')),
      proficient: Number(values.get('proficient')),
      extending: Number(values.get('extending'))
    };
    save(); render(); notify(lang === 'en' ? 'Mastery thresholds saved.' : 'تم تحديث حدود مستويات الإتقان.');
    return;
  }
  if (type === 'assignment-rich') {
    const scopeRaw = String(values.get('scope') || 'all');
    const [scopeType, scopeTarget] = scopeRaw.includes(':') ? scopeRaw.split(':') : [scopeRaw, ''];
    const title = String(values.get('title')).trim();
    (data.assignments ||= []).push({
      id: 'asg-' + Date.now(),
      title,
      type: String(values.get('type')),
      target: String(values.get('target')),
      scope: scopeType,
      classId: scopeType === 'class' ? scopeTarget : '',
      studentId: scopeType === 'student' ? scopeTarget : '',
      mode: String(values.get('mode') || 'standard'),
      dueDate: String(values.get('dueDate') || ''),
      passScore: Number(values.get('passScore') || 70)
    });
    pushNotification(`واجب جديد: ${title}`, `تم نشر مهمة جديدة للطلبة بعنوان «${title}».`, 'info');
    pushClass(); save(); render(); notify(lang === 'en' ? 'Assignment published.' : 'تم نشر الواجب.');
    return;
  }
  if (type === 'add-question') {
    const qType = String(values.get('type'));
    const optRaw = String(values.get('optionsText') || '').trim();
    const opts = qType === 'numeric' ? null : qType === 'tf' && !optRaw ? ['صح', 'خطأ'] : optRaw.split('|').map(s => s.trim()).filter(Boolean);
    const ansRaw = String(values.get('answer')).trim();
    const file = values.get('image');
    let customImage = '';
    if (file?.size && file.size <= 310000) {
      customImage = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
    }
    const dok = Number(values.get('dok') || 2);
    const lesson = Number(values.get('lesson') || 0);
    (data.customQuestions ||= []).push({
      id: `cq-${lesson}-${Date.now()}`,
      prompt: String(values.get('prompt')).trim(),
      options: opts,
      answer: Number(ansRaw),
      explain: String(values.get('explain')).trim(),
      lesson,
      goal: 0,
      dok,
      difficulty: ['تمهيدي', 'متوسط', 'متقدم'][dok - 1],
      type: qType,
      concept: String(values.get('concept')).trim(),
      customImage
    });
    save(); render(); notify(lang === 'en' ? 'Question added to bank.' : 'تمت إضافة السؤال الجديد إلى البنك.');
    return;
  }
  if (type === 'create-custom-quiz') {
    const title = String(values.get('title')).trim();
    const count = Number(values.get('randomCount') || 5);
    const lFilter = String(values.get('lessonFilter') || 'all');
    const pool = getAllQuestions(data).filter(q => lFilter === 'all' || q.lesson === Number(lFilter));
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, count);
    (data.customQuizzes ||= []).push({
      id: 'custom-' + Date.now(),
      title,
      official: values.has('official'),
      questionIds: shuffled.map(q => q.id)
    });
    save(); render(); notify(lang === 'en' ? `Quiz "${title}" created.` : `تم إنشاء الاختبار «${title}».`);
    return;
  }
  if (type === 'settings') {
    data.settings.pass = Number(values.get('pass'));
    data.settings.attempts = Number(values.get('attempts'));
    data.settings.open = values.has('open');
  }
  if (type === 'teacher-message' && serverMode) {
    try {
      const out = await request('message', { id: selectedStudent, note: values.get('note'), message: values.get('message') });
      serverProfiles[selectedStudent] = out.profile;
      render(); notify(lang === 'en' ? 'Changes saved.' : 'حُفظت التغييرات.');
    } catch (e) { notify(e.message); }
    return;
  }
  if (type === 'teacher-message' && data.profiles[selectedStudent]) {
    const p = data.profiles[selectedStudent], message = values.get('message').trim();
    p.teacherNote = values.get('note').trim();
    if (message) (p.messages ||= []).push(message);
  }
  if (type === 'question-edit') {
    const prompt = values.get('prompt').trim(), explain = values.get('explain').trim(), concept = String(values.get('concept') || '').trim(), qid = values.get('id');
    const cq = (data.customQuestions || []).find(q => q.id === qid);
    if (cq) { cq.prompt = prompt; cq.explain = explain; cq.concept = concept; }
    else if (prompt && explain && questions.flat().some(q => q.id === qid)) {
      (data.settings.custom ||= {})[qid] = { prompt, explain, concept };
    }
    dialog.close();
  }
  pushClass(); save(); render(); notify(lang === 'en' ? 'Changes saved.' : 'حُفظت التغييرات.');
});

window.addEventListener('hashchange', onRoute);
onRoute();
connectServer();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
