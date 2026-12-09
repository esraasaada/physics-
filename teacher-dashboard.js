// Comprehensive 14-View Collapsible Sidebar LMS Teacher Dashboard
// Full Bilingual (AR RTL / EN LTR), SVG Activity Charts (Daily/Weekly/Monthly),
// Custom Lessons CRUD, Games/Tests/Labs Monitors, Reports, Certificates, Notifications, & Cloud Sync
import { lessons, finalQuestions, gameNames } from './content.js';
import { masteryTier, getAllQuestions } from './quizzes.js';
import { computeDokStats, computeStudentBadges, ACHIEVEMENT_BADGES } from './certificates.js';
import { getCloudStatus, CLOUD_RULES_SNIPPETS } from './cloud-sync.js';
import { t, EN_CONTENT } from './i18n.js';

const SIDEBAR_ICONS = {
  overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  students: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1.5a6.5 6.5 0 0 1 13 0V20"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 6 4.5v1"/>',
  classes: '<path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M6 10.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-5.5"/>',
  lessons: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  games: '<rect x="2" y="6" width="20" height="12" rx="4"/><path d="M7 12h4m-2-2v4m7-3h1m1 3h1"/>',
  tests: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  labs: '<path d="M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8"/>',
  assignments: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/>',
  bank: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .8c0 1.7-2.5 2.1-2.5 3.7M12 17h.01"/>',
  analytics: '<path d="M4 3v17h17M8 16v-5m5 5V6m5 10v-7"/>',
  reports: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  certificates: '<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-2.5 5 2.5-1.5-7"/>',
  notifications: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'
};

function tdIcon(id) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SIDEBAR_ICONS[id] || SIDEBAR_ICONS.overview}</svg>`;
}

function buildActivityBuckets(allEntries, period, lang) {
  const now = Date.now();
  const isEn = lang === 'en';
  const buckets = [];
  const events = allEntries.flatMap(([, st]) => st.activityLog || []);

  if (period === 'daily') {
    for (let d = 6; d >= 0; d--) {
      const dayStart = new Date(now - d * 86400000);
      dayStart.setHours(0, 0, 0, 0);
      const startMs = dayStart.getTime();
      const endMs = startMs + 86400000;
      const count = events.filter(ev => ev.at >= startMs && ev.at < endMs).length;
      const label = new Intl.DateTimeFormat(isEn ? 'en-US' : 'ar-PS', { weekday: 'short' }).format(dayStart);
      buckets.push({ label, count });
    }
  } else if (period === 'weekly') {
    for (let w = 3; w >= 0; w--) {
      const endMs = now - w * 7 * 86400000;
      const startMs = endMs - 7 * 86400000;
      const count = events.filter(ev => ev.at >= startMs && ev.at < endMs).length;
      buckets.push({ label: isEn ? `Wk ${4 - w}` : `أسبوع ${4 - w}`, count });
    }
  } else {
    for (let m = 2; m >= 0; m--) {
      const ref = new Date();
      ref.setDate(1);
      ref.setHours(0, 0, 0, 0);
      ref.setMonth(ref.getMonth() - m);
      const startMs = ref.getTime();
      const next = new Date(ref);
      next.setMonth(next.getMonth() + 1);
      const endMs = next.getTime();
      const count = events.filter(ev => ev.at >= startMs && ev.at < endMs).length;
      const label = new Intl.DateTimeFormat(isEn ? 'en-US' : 'ar-PS', { month: 'short' }).format(ref);
      buckets.push({ label, count });
    }
  }
  return buckets;
}

function renderActivitySvgChart(buckets, isEn) {
  const maxC = Math.max(1, ...buckets.map(b => b.count));
  const w = 520, h = 190, padB = 34, padT = 22, barGap = 18;
  const barW = Math.max(24, Math.floor((w - barGap * (buckets.length + 1)) / buckets.length));
  const plotH = h - padB - padT;

  const bars = buckets.map((b, idx) => {
    const bh = Math.max(6, Math.round((b.count / maxC) * plotH));
    const x = barGap + idx * (barW + barGap);
    const y = h - padB - bh;
    return `
      <g>
        <rect x="${x}" y="${y}" width="${barW}" height="${bh}" rx="7" fill="url(#tdBarGrad)"/>
        <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor">${b.count}</text>
        <text x="${x + barW / 2}" y="${h - 10}" text-anchor="middle" font-size="11" fill="currentColor" opacity="0.75">${b.label}</text>
      </g>`;
  }).join('');

  return `
    <svg class="td-chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${isEn ? 'Student engagement chart' : 'مخطط نشاط الطلبة'}">
      <defs>
        <linearGradient id="tdBarGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38BDF8"/>
          <stop offset="100%" stop-color="#0D9488"/>
        </linearGradient>
      </defs>
      <line x1="10" y1="${h - padB}" x2="${w - 10}" y2="${h - padB}" stroke="currentColor" stroke-opacity="0.2"/>
      ${bars}
    </svg>`;
}

export function renderTeacherDashboard(ctx) {
  const {
    teacherSession, selectedStudent, serverMode, serverProfiles, data,
    teacherTab = 'overview', teacherSidebarCollapsed = false, teacherPeriod = 'daily',
    teacherReportType = 'class', teacherNotifFilter = 'all',
    teacherSearch = '', teacherClassFilter = 'all', teacherTierFilter = 'all',
    esc, action, completion, officialAttempts, average, percent, metrics, reportHtml, passed, date, points,
    lang = 'ar'
  } = ctx;

  const isEn = lang === 'en';
  const cloudStatus = getCloudStatus(data.cloudConfig);
  const storageBanner = serverMode
    ? `<div class="feedback">${t('localNoticeServer', lang)}</div>`
    : cloudStatus.active
    ? `<div class="feedback">${isEn ? cloudStatus.labelEn : cloudStatus.labelAr}</div>`
    : `<div class="feedback">${t('localNoticeBrowser', lang)}</div>`;

  if (!teacherSession) {
    return `
      <section class="page-banner">
        <div class="wrap">
          <div class="eyebrow">${t('uniLine', lang)}</div>
          <h1>${t('tdTitleFull', lang)}</h1>
          <p>${t('teacherRole', lang)} · ${t('supervisorRole', lang)}</p>
        </div>
      </section>
      <section class="wrap section">
        <div class="panel stack">
          ${storageBanner}
          <p>${isEn ? 'The Teacher Dashboard requires a PIN/password to protect student profiles, classes, analytics, and the question bank.' : 'تتطلب لوحة المعلمة رمز دخول لحماية بيانات الطلبة، وإدارة الصفوف، وبنك الأسئلة، والاختبارات.'}</p>
          ${action('teacher-login', serverMode || data.teacherPin ? t('tdLoginBtn', lang) : t('tdCreatePinBtn', lang), 'primary', 'user')}
        </div>
      </section>`;
  }

  const group = serverMode ? serverProfiles : (data.profiles || {});
  const allEntries = Object.entries(group);
  const thresholds = data.settings?.mastery || { developing: 55, proficient: 75, extending: 90 };
  const classes = data.classes || [];
  const notifications = data.notifications || [];
  const unreadCount = notifications.filter(n => !n.read).length;
  const customLessons = data.customLessons || [];
  const menuDict = t('tdMenu', lang);

  const navIds = [
    'overview', 'students', 'classes', 'lessons', 'games', 'tests',
    'labs', 'assignments', 'bank', 'analytics', 'reports', 'certificates',
    'notifications', 'settings'
  ];

  // Aggregate live KPIs
  const now = Date.now();
  const active7d = allEntries.filter(([, s]) => (s.activityLog || []).slice(-1)[0]?.at >= now - 7 * 86400000).length;
  const allOfficial = allEntries.flatMap(([, st]) => officialAttempts(st));
  const avgClassScore = average(allOfficial);
  const avgLessonCompletion = allEntries.length
    ? Math.round(allEntries.reduce((acc, [, s]) => acc + completion(s), 0) / allEntries.length)
    : 0;
  const totalGamesPlayed = allEntries.reduce((acc, [, s]) => acc + Object.keys(s.games || {}).length, 0);
  const totalLabReadings = allEntries.reduce((acc, [, s]) => acc + (s.records || []).flat().length, 0);
  const needSupport = allEntries.filter(([, s]) => {
    const avg = average(officialAttempts(s));
    return avg !== null && avg < thresholds.developing;
  });

  const allQuestions = getAllQuestions(data);
  const getStationLabel = i => (isEn ? EN_CONTENT.lessons[i]?.station || lessons[i]?.station : lessons[i]?.station);

  let viewHtml = '';

  // =========================================================================
  // 1. OVERVIEW
  // =========================================================================
  if (teacherTab === 'overview') {
    const tierCounts = { extending: 0, proficient: 0, developing: 0, emerging: 0, none: 0 };
    allEntries.forEach(([, st]) => {
      tierCounts[masteryTier(average(officialAttempts(st)), thresholds, lang).id]++;
    });
    const maxTier = Math.max(1, ...Object.values(tierCounts));
    const latestEvents = allEntries
      .flatMap(([id, st]) => (st.activityLog || []).map(ev => ({ id, name: st.name, ...ev })))
      .sort((a, b) => b.at - a.at)
      .slice(0, 8);
    const buckets = buildActivityBuckets(allEntries, teacherPeriod, lang);

    viewHtml = `
      <div class="td-kpi-grid">
        <div class="td-kpi-card"><small>${isEn ? 'Total Students' : 'إجمالي الطلبة'}</small><b>${allEntries.length}</b></div>
        <div class="td-kpi-card"><small>${isEn ? 'Active (7d)' : 'النشطون (٧ أيام)'}</small><b>${active7d}</b></div>
        <div class="td-kpi-card"><small>${isEn ? 'Classes & Sections' : 'الصفوف والشعب'}</small><b>${classes.length}</b></div>
        <div class="td-kpi-card"><small>${isEn ? 'Assignments' : 'الواجبات المنشورة'}</small><b>${(data.assignments || []).length}</b></div>
        <div class="td-kpi-card"><small>${isEn ? 'Official Attempts' : 'الاختبارات المقدمة'}</small><b>${allOfficial.length}</b></div>
        <div class="td-kpi-card"><small>${isEn ? 'Class Avg Score' : 'متوسط العلامات'}</small><b>${percent(avgClassScore)}</b></div>
        <div class="td-kpi-card"><small>${isEn ? 'Unit Completion' : 'متوسط إكمال الوحدة'}</small><b>${avgLessonCompletion}%</b></div>
        <div class="td-kpi-card"><small>${isEn ? 'Games Completed' : 'الألعاب المنجزة'}</small><b>${totalGamesPlayed}</b></div>
        <div class="td-kpi-card"><small>${isEn ? 'Lab Readings' : 'قياسات المختبر'}</small><b>${totalLabReadings}</b></div>
        <div class="td-kpi-card"><small>${isEn ? 'Need Support' : 'بحاجة لدعم عاجل'}</small><b class="gold-text">${needSupport.length}</b></div>
      </div>

      <article class="panel stack" style="margin-top:16px">
        <div class="row between">
          <h3>${isEn ? 'Student Activity Trend' : 'تطور نشاط الطلبة الفعلي'}</h3>
          <div class="row">
            ${[
              ['daily', t('tdPeriodDaily', lang)],
              ['weekly', t('tdPeriodWeekly', lang)],
              ['monthly', t('tdPeriodMonthly', lang)]
            ].map(([pKey, lbl]) => `<button type="button" class="btn small ${teacherPeriod === pKey ? 'primary' : 'subtle'}" data-td-period="${pKey}">${lbl}</button>`).join('')}
          </div>
        </div>
        ${renderActivitySvgChart(buckets, isEn)}
      </article>

      <div class="grid two" style="margin-top:16px">
        <article class="panel stack">
          <h3>${isEn ? '4-Tier Mastery Distribution' : 'توزيع مستويات الإتقان الأربعة'}</h3>
          <div class="stack" style="gap:10px">
            ${[
              [isEn ? 'Extending' : 'متقدم (Extending)', tierCounts.extending, '#10B981'],
              [isEn ? 'Proficient' : 'متمكن (Proficient)', tierCounts.proficient, '#0EA5E9'],
              [isEn ? 'Developing' : 'نامٍ (Developing)', tierCounts.developing, '#F59E0B'],
              [isEn ? 'Emerging' : 'ناشئ (Emerging)', tierCounts.emerging, '#F43F5E'],
              [isEn ? 'No attempts yet' : 'لم يتقدم للاختبار بعد', tierCounts.none, '#94A3B8']
            ].map(([lbl, cnt, col]) => `
              <div class="stack" style="gap:4px">
                <div class="row between"><small>${lbl}</small><b>${cnt} ${isEn ? 'students' : 'طالب'}</b></div>
                <div class="progress"><span style="width:${Math.round((cnt / maxTier) * 100)}%;background:${col}"></span></div>
              </div>`).join('')}
          </div>
        </article>

        <article class="panel stack">
          <h3>${isEn ? 'Latest Student Activity' : 'أحدث أنشطة الطلبة'}</h3>
          ${
            latestEvents.length
              ? `<ul class="activity-list">${latestEvents.map(ev => `<li><span><b>${esc(ev.name)}:</b> ${esc(ev.label)}</span><small class="muted">${date(ev.at)}</small></li>`).join('')}</ul>`
              : `<p class="muted">${isEn ? 'Student lesson, lab, and game activities appear here automatically.' : 'ستظهر هنا تحركات الطلبة في الدروس والمختبرات والألعاب فور بدئهم.'}</p>`
          }
        </article>
      </div>`;
  }

  // =========================================================================
  // 2. STUDENTS MANAGEMENT
  // =========================================================================
  if (teacherTab === 'students') {
    const filtered = allEntries.filter(([, st]) => {
      if (teacherClassFilter !== 'all' && (st.classId || 'none') !== teacherClassFilter) return false;
      const tier = masteryTier(average(officialAttempts(st)), thresholds, lang).id;
      if (teacherTierFilter !== 'all' && tier !== teacherTierFilter) return false;
      if (teacherSearch.trim() && !st.name.toLowerCase().includes(teacherSearch.trim().toLowerCase())) return false;
      return true;
    });

    const p = group[selectedStudent];
    const pMetrics = p ? metrics(p) : [];
    const strengths = pMetrics.filter(m => m.score !== null && m.score >= data.settings.pass);
    const weaknesses = pMetrics.filter(m => m.score !== null && m.score < data.settings.pass);
    const dokStats = p ? computeDokStats(p) : [];
    const pAtts = p ? officialAttempts(p) : [];
    const prevDelta = pAtts.length >= 2 ? pAtts[pAtts.length - 1].score - pAtts[pAtts.length - 2].score : null;
    const pBadges = p ? computeStudentBadges(p, {
      lessonDone: (pr, i) => (pr.stages?.[i]?.length || 0) === 5 && Boolean(passed(pr, `lesson-${i}`)),
      passed, average, officialAttempts
    }) : [];

    viewHtml = `
      <div class="panel stack">
        <h3>${isEn ? 'Add Student or Import Roster CSV' : 'إضافة طالب أو استيراد قائمة CSV'}</h3>
        <div class="row between">
          <form class="row" data-form="add-student" style="flex:1">
            <input name="name" required maxlength="48" placeholder="${isEn ? 'Student Full Name' : 'اسم الطالب الثلاثي'}" style="flex:1;min-width:190px">
            <select name="classId">
              <option value="">${isEn ? 'No Section' : 'بدون شعبة'}</option>
              ${classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
            </select>
            <button class="btn primary">${isEn ? 'Add Student' : 'إضافة طالب'}</button>
          </form>
          <label class="btn small">${isEn ? 'Import CSV' : 'استيراد طلبة CSV'}<input type="file" accept=".csv,text/csv" data-import-csv class="hidden"></label>
        </div>
      </div>

      <article class="panel stack" style="margin-top:16px">
        <div class="row between">
          <h3>${isEn ? `Student Roster (${filtered.length} of ${allEntries.length})` : `سجل الطلبة (${filtered.length} من ${allEntries.length})`}</h3>
          <div class="row">
            <input type="search" id="teacher-student-search" value="${esc(teacherSearch)}" placeholder="${isEn ? 'Search student name...' : 'ابحث باسم الطالب...'}">
            <select id="teacher-class-filter">
              <option value="all" ${teacherClassFilter === 'all' ? 'selected' : ''}>${isEn ? 'All Sections' : 'كل الشعب'}</option>
              <option value="none" ${teacherClassFilter === 'none' ? 'selected' : ''}>${isEn ? 'Unassigned' : 'غير مصنف'}</option>
              ${classes.map(c => `<option value="${esc(c.id)}" ${teacherClassFilter === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
            <select id="teacher-tier-filter">
              <option value="all">${isEn ? 'All Tiers' : 'كل المستويات'}</option>
              <option value="extending" ${teacherTierFilter === 'extending' ? 'selected' : ''}>${isEn ? 'Extending' : 'متقدم'}</option>
              <option value="proficient" ${teacherTierFilter === 'proficient' ? 'selected' : ''}>${isEn ? 'Proficient' : 'متمكن'}</option>
              <option value="developing" ${teacherTierFilter === 'developing' ? 'selected' : ''}>${isEn ? 'Developing' : 'نامٍ'}</option>
              <option value="emerging" ${teacherTierFilter === 'emerging' ? 'selected' : ''}>${isEn ? 'Emerging' : 'ناشئ'}</option>
            </select>
          </div>
        </div>

        ${
          filtered.length
            ? `<div class="scroller"><table><thead><tr><th>${isEn ? 'Student' : 'الطالب'}</th><th>${isEn ? 'Section' : 'الشعبة'}</th><th>${isEn ? 'Unit %' : 'إكمال الوحدة'}</th><th>${isEn ? 'Avg Score' : 'متوسط العلامات'}</th><th>${isEn ? 'Tier' : 'مستوى الإتقان'}</th><th>${isEn ? 'Games' : 'الألعاب'}</th><th>${isEn ? 'Time' : 'الزمن'}</th><th>${isEn ? 'Profile' : 'الملف'}</th></tr></thead><tbody>${filtered
                .map(([id, st]) => {
                  const avg = average(officialAttempts(st));
                  const tier = masteryTier(avg, thresholds, lang);
                  const cls = classes.find(c => c.id === st.classId);
                  const mins = Math.round((st.studySeconds || 0) / 60);
                  return `
                  <tr>
                    <td><b>${esc(st.name)}</b></td>
                    <td>${cls ? esc(cls.name) : '—'}</td>
                    <td>${completion(st)}%</td>
                    <td>${percent(avg)}</td>
                    <td><span class="${tier.cls}">${tier.label}</span></td>
                    <td>${Object.keys(st.games || {}).length} / 12</td>
                    <td>${mins} ${isEn ? 'm' : 'د'}</td>
                    <td>${action('show-student-' + id, isEn ? 'Open Profile' : 'فتح الملف', 'small')}</td>
                  </tr>`;
                }).join('')}</tbody></table></div>`
            : `<p class="muted">${isEn ? 'No students match your current filter or none are registered on this device yet.' : 'لا يوجد طلبة مطابقون للبحث أو لم يُسجل طلبة على هذا الجهاز بعد.'}</p>`
        }
      </article>

      ${
        p
          ? `<article class="panel stack" style="margin-top:16px">
              <div class="row between">
                <div>
                  <div class="eyebrow">${isEn ? 'Individual 360° Student Profile' : 'الملف الفردي الشامل'}</div>
                  <h2>${esc(p.name)}</h2>
                </div>
                <div class="row">
                  <span class="pill">${isEn ? 'Completion' : 'إكمال الوحدة'}: ${completion(p)}%</span>
                  <span class="pill">${isEn ? 'Points' : 'النقاط'}: ${points(p)}</span>
                  <span class="pill">${isEn ? 'Study Time' : 'الزمن'}: ${Math.round((p.studySeconds || 0) / 60)} ${isEn ? 'min' : 'دقيقة'}</span>
                  ${prevDelta !== null ? `<span class="pill">${prevDelta >= 0 ? `+${prevDelta}%` : `${prevDelta}%`}</span>` : ''}
                </div>
              </div>

              <div class="stats">
                ${lessons.map((l, idx) => `<div class="stat"><small>${getStationLabel(idx)}</small><b>${Math.round((((p.stages?.[idx]?.length || 0) + Number(Boolean(passed(p, `lesson-${idx}`)))) / 6) * 100)}%</b></div>`).join('')}
                ${dokStats.map(d => `<div class="stat"><small>DOK ${d.dok}</small><b>${d.pct === null ? '—' : d.pct + '%'}</b></div>`).join('')}
                <div class="stat"><small>${isEn ? 'Badges' : 'الشارات'}</small><b>${pBadges.length} / ${ACHIEVEMENT_BADGES.length}</b></div>
              </div>

              <div class="grid two">
                <div class="panel inner-detail stack">
                  <b>${isEn ? 'Mastered Objectives' : 'المفاهيم المتقنة'}</b>
                  ${strengths.length ? strengths.map(s => `<p class="accent">✓ ${s.station}: ${s.goal} (${s.score}%)</p>`).join('') : `<p class="muted">${isEn ? 'No mastered objectives recorded yet.' : 'لا توجد مفاهيم مجتازة بعد.'}</p>`}
                </div>
                <div class="panel inner-detail stack">
                  <b>${isEn ? 'Needs Support & Recommendation' : 'مفاهيم متعثرة وتوصية ذكية'}</b>
                  ${
                    weaknesses.length
                      ? weaknesses.map(w => `<p class="gold-text">• ${w.station}: ${w.goal} (${w.score}%)</p>`).join('')
                      : `<p class="accent">${isEn ? 'Solid progress! Recommended: DOK 3 enrichment.' : 'الأداء سليم، يوصى بأنشطة إثرائية DOK 3.'}</p>`
                  }
                </div>
              </div>

              <form class="row" data-form="edit-student-meta">
                <label class="field" style="flex:1">${isEn ? 'Student Name' : 'تعديل الاسم'}<input name="name" required value="${esc(p.name)}"></label>
                <label class="field">${isEn ? 'Section' : 'تعيين الشعبة'}<select name="classId"><option value="">${isEn ? 'None' : 'بدون شعبة'}</option>${classes.map(c => `<option value="${esc(c.id)}" ${p.classId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
                <button class="btn small primary" style="align-self:end">${isEn ? 'Update Student' : 'تحديث البيانات'}</button>
              </form>

              <form data-form="teacher-message" class="stack">
                <label class="field">${isEn ? 'Teacher Note (shown on student dashboard)' : 'ملاحظة وتوجيه المعلمة (تظهر في لوحة الطالب)'}<textarea name="note" maxlength="800">${esc(p.teacherNote || '')}</textarea></label>
                <label class="field">${isEn ? 'Send Encouragement Message' : 'إرسال رسالة تشجيع جديدة'}<input name="message" maxlength="250" placeholder="${isEn ? 'Great progress! Keep experimenting in Pascal Lab...' : 'أحسنت! واصل التجريب في مختبر باسكال...'}"></label>
                <button class="btn primary">${isEn ? 'Save Note & Send' : 'حفظ الملاحظة وإرسال الرسالة'}</button>
              </form>
            </article>${reportHtml}`
          : ''
      }`;
  }

  // =========================================================================
  // 3. CLASSES & SECTIONS
  // =========================================================================
  if (teacherTab === 'classes') {
    viewHtml = `
      <form class="panel stack" data-form="create-class">
        <h3>${isEn ? 'Create New Class / Section' : 'إنشاء صف / شعبة جديدة'}</h3>
        <div class="row">
          <input name="name" required maxlength="60" placeholder="${isEn ? 'e.g., Grade 10 - Section A' : 'مثال: الصف العاشر - شعبة أ'}" style="flex:1">
          <button class="btn primary">${isEn ? 'Create + Generate Join Code' : 'إنشاء + توليد رمز'}</button>
        </div>
      </form>

      <article class="panel stack" style="margin-top:16px">
        <h3>${isEn ? `Classes & Join Codes (${classes.length})` : `الشعب الدراسية ورموز الانضمام (${classes.length})`}</h3>
        ${
          classes.length
            ? `<div class="scroller"><table><thead><tr><th>${isEn ? 'Section Name' : 'اسم الشعبة'}</th><th>${isEn ? 'Join Code' : 'رمز الانضمام'}</th><th>${isEn ? 'Students' : 'الطلبة'}</th><th>${isEn ? 'Avg Score' : 'متوسط العلامات'}</th><th>${isEn ? 'Actions' : 'إدارة'}</th></tr></thead><tbody>${classes
                .map(c => {
                  const members = allEntries.filter(([, s]) => s.classId === c.id);
                  const avg = average(members.flatMap(([, s]) => officialAttempts(s)));
                  return `
                  <tr>
                    <td><b>${esc(c.name)}</b></td>
                    <td><code class="ltr accent" style="font-weight:800">${esc(c.code)}</code></td>
                    <td>${members.length}</td>
                    <td>${percent(avg)}</td>
                    <td class="row">
                      <button type="button" class="btn small subtle" data-copy-text="${esc(c.code)}">${isEn ? 'Copy Code' : 'نسخ الرمز'}</button>
                      ${action('remove-class-' + c.id, isEn ? 'Delete' : 'حذف', 'small')}
                    </td>
                  </tr>`;
                }).join('')}</tbody></table></div>`
            : `<p class="muted">${isEn ? 'Create a class section so students can join using its code.' : 'أنشئي صفًا أو شعبة ليتمكن الطلبة من الانضمام برمز الشعبة.'}</p>`
        }
      </article>`;
  }

  // =========================================================================
  // 4. LESSONS MONITOR & CUSTOM TEACHER LESSONS
  // =========================================================================
  if (teacherTab === 'lessons') {
    viewHtml = `
      <article class="panel stack">
        <h3>${isEn ? 'Student Completion Across Unit Lessons' : 'متابعة إنجاز الطلبة في دروس الوحدة'}</h3>
        ${
          allEntries.length
            ? `<div class="scroller"><table><thead><tr><th>${isEn ? 'Student' : 'الطالب'}</th>${lessons.map((_, idx) => `<th>${getStationLabel(idx)}</th>`).join('')}<th>${isEn ? 'Total' : 'الإجمالي'}</th></tr></thead><tbody>${allEntries
                .map(([, st]) => `
                <tr>
                  <td><b>${esc(st.name)}</b></td>
                  ${lessons.map((_, idx) => {
                    const pct = Math.round((((st.stages?.[idx]?.length || 0) + Number(Boolean(passed(st, `lesson-${idx}`)))) / 6) * 100);
                    return `<td>${pct}%</td>`;
                  }).join('')}
                  <td><b>${completion(st)}%</b></td>
                </tr>`).join('')}</tbody></table></div>`
            : `<p class="muted">${isEn ? 'Student lesson completion matrix updates as students study.' : 'يظهر جدول متابعة الدروس فور تسجيل الطلبة وبدء التعلم.'}</p>`
        }
      </article>

      <div class="grid two" style="margin-top:16px">
        <form class="panel stack" data-form="create-custom-lesson">
          <h3>${isEn ? 'Publish Custom Teacher Lesson / Resource' : 'إضافة درس أو نشاط تعليمي إضافي للطلبة'}</h3>
          <label class="field">${isEn ? 'Lesson Title' : 'عنوان الدرس الإضافي'}<input name="title" required maxlength="120" placeholder="${isEn ? 'e.g., Hydrostatic Paradox Deep Dive' : 'مثال: تطبيقات متقدمة على الأواني المستطرقة'}"></label>
          <label class="field">${isEn ? 'Related Station' : 'المحطة المرتبطة'}
            <select name="station">${lessons.map((_, idx) => `<option value="${idx}">${getStationLabel(idx)}</option>`).join('')}</select>
          </label>
          <label class="field">${isEn ? 'Short Summary' : 'ملخص تمهيدي'}<input name="summary" required maxlength="220" placeholder="${isEn ? 'Key idea students will explore...' : 'الفكرة الأساسية للدرس...'}"></label>
          <label class="field">${isEn ? 'Detailed Scientific Explanation' : 'الشرح العلمي المفصل'}<textarea name="body" required maxlength="2400" placeholder="${isEn ? 'Write lesson content, examples, and reflection question...' : 'اكتبي الشرح العلمي والأمثلة وسؤال التفكير...'}"></textarea></label>
          <label class="field">${isEn ? 'Key Equation (optional)' : 'القانون / العلاقة الرياضية (اختياري)'}<input name="formula" maxlength="100" placeholder="P = ρgh"></label>
          <label class="field">${isEn ? 'Attachment Image (PNG/JPEG/WebP ≤ 300KB)' : 'صورة توضيحية اختيارية (≤ 300KB)'}<input type="file" name="image" accept="image/png,image/jpeg,image/webp"></label>
          <button class="btn primary">${isEn ? 'Publish Lesson to Journey' : 'نشر الدرس في خريطة التعلم'}</button>
        </form>

        <article class="panel stack">
          <h3>${isEn ? `Published Custom Lessons (${customLessons.length})` : `الدروس الإضافية المنشورة (${customLessons.length})`}</h3>
          ${
            customLessons.length
              ? customLessons.map(cl => `
                <div class="panel inner-detail row between">
                  <div>
                    <b>${esc(cl.title)}</b>
                    <small class="muted" style="display:block">${getStationLabel(cl.station)} · ${esc(cl.summary)}</small>
                  </div>
                  <div class="row">
                    <a class="btn small" href="#/lesson/${esc(cl.id)}">${isEn ? 'Open' : 'فتح'}</a>
                    ${action('remove-custom-lesson-' + cl.id, isEn ? 'Delete' : 'حذف', 'small')}
                  </div>
                </div>`).join('')
              : `<p class="muted">${isEn ? 'Any lesson you create here appears immediately in the Student Journey Map.' : 'أي درس تضيفينه هنا يظهر فورًا للطلبة في صفحة خريطة الدروس.'}</p>`
          }
        </article>
      </div>`;
  }

  // =========================================================================
  // 5. GAMES MONITOR
  // =========================================================================
  if (teacherTab === 'games') {
    const gameIds = Object.keys(gameNames).flatMap(li => gameNames[li].map((_, gj) => `${li}-${gj}`));
    viewHtml = `
      <article class="panel stack">
        <h3>${isEn ? 'Student Progress Across All 12 Physics Games' : 'متابعة أداء الطلبة في الألعاب العلمية الـ 12'}</h3>
        ${
          allEntries.length
            ? `<div class="scroller"><table><thead><tr><th>${isEn ? 'Student' : 'الطالب'}</th><th>${isEn ? 'Games Done' : 'المكتمل'}</th><th>${isEn ? 'Stars' : 'النجوم'}</th><th>${isEn ? 'Boat Challenge' : 'بناء القارب'}</th><th>${isEn ? 'Total Game Pts' : 'نقاط الألعاب'}</th></tr></thead><tbody>${allEntries
                .map(([, st]) => {
                  const g = st.games || {};
                  const done = Object.keys(g).length;
                  const stars = Object.values(g).reduce((a, sc) => a + (sc >= 26 ? 3 : sc >= 18 ? 2 : sc > 0 ? 1 : 0), 0);
                  const ptsSum = Object.values(g).reduce((a, b) => a + b, 0);
                  return `<tr><td><b>${esc(st.name)}</b></td><td>${done} / 12</td><td class="gold-text">★ ${stars}</td><td>${g['2-1'] || 0} / 60</td><td><b>${ptsSum}</b></td></tr>`;
                }).join('')}</tbody></table></div>`
            : `<p class="muted">${isEn ? 'Game scores and stars appear as students complete physics games.' : 'تظهر نقاط الألعاب والنجوم بمجرد بدء الطلبة باللعب.'}</p>`
        }
      </article>

      <article class="panel stack" style="margin-top:16px">
        <h3>${isEn ? 'Average Scores per Game & Quick Assign' : 'متوسط درجات كل لعبة وتعيين سريع'}</h3>
        <div class="grid">
          ${gameIds.map(gid => {
            const [li, gj] = gid.split('-').map(Number);
            const scores = allEntries.map(([, s]) => s.games?.[gid]).filter(v => typeof v === 'number');
            const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
            const gTitle = isEn ? EN_CONTENT.games[gid]?.title : gameNames[li][gj];
            return `
              <div class="panel inner-detail stack" style="gap:6px">
                <b>${esc(gTitle)}</b>
                <small class="muted">${isEn ? `Played by ${scores.length} students · Avg: ${avg ?? '—'}` : `أنجزها ${scores.length} طالب · المتوسط: ${avg ?? '—'}`}</small>
                <a class="btn small subtle" href="#/play/${li}/${gj}">${isEn ? 'Preview Game' : 'معاينة اللعبة'}</a>
              </div>`;
          }).join('')}
        </div>
      </article>`;
  }

  // =========================================================================
  // 6. TESTS MONITOR
  // =========================================================================
  if (teacherTab === 'tests') {
    const examIds = ['lesson-0', 'lesson-1', 'lesson-2', 'final', ...(data.customQuizzes || []).map(c => c.id)];
    const examTitle = eid => {
      if (eid === 'final') return isEn ? 'Comprehensive Final Exam' : 'الاختبار النهائي الشامل';
      if (eid.startsWith('lesson-')) return `${isEn ? 'Exam:' : 'اختبار:'} ${getStationLabel(Number(eid.slice(7)))}`;
      return (data.customQuizzes || []).find(c => c.id === eid)?.title || eid;
    };
    viewHtml = `
      <article class="panel stack">
        <div class="row between">
          <h3>${isEn ? 'Electronic Exams Completion & Pass Rates' : 'متابعة الاختبارات الإلكترونية ونسب النجاح'}</h3>
          <button type="button" class="btn small primary" data-teacher-tab="bank">${isEn ? 'Open Question Bank & Quiz Builder' : 'إدارة بنك الأسئلة والاختبارات'}</button>
        </div>
        <div class="scroller"><table><thead><tr><th>${isEn ? 'Exam' : 'الاختبار'}</th><th>${isEn ? 'Attempts' : 'المحاولات'}</th><th>${isEn ? 'Avg Score' : 'المتوسط'}</th><th>${isEn ? 'Pass Rate' : 'نسبة النجاح'}</th><th>${isEn ? 'Preview' : 'معاينة'}</th></tr></thead><tbody>${examIds
          .map(eid => {
            const atts = allEntries.flatMap(([, s]) => s.attempts?.[eid] || []);
            const avg = atts.length ? Math.round(atts.reduce((a, x) => a + x.score, 0) / atts.length) : null;
            const passRate = atts.length ? Math.round((atts.filter(x => x.passed).length / atts.length) * 100) : null;
            return `<tr><td><b>${esc(examTitle(eid))}</b></td><td>${atts.length}</td><td>${percent(avg)}</td><td>${percent(passRate)}</td><td><a class="btn small" href="#/quiz/${esc(eid)}">${isEn ? 'Open' : 'معاينة'}</a></td></tr>`;
          }).join('')}</tbody></table></div>
      </article>`;
  }

  // =========================================================================
  // 7. VIRTUAL LABS MONITOR
  // =========================================================================
  if (teacherTab === 'labs') {
    viewHtml = `
      <article class="panel stack">
        <h3>${isEn ? 'Virtual Labs Measurements & Student Completion' : 'متابعة المختبرات الافتراضية والقياسات المسجّلة'}</h3>
        ${
          allEntries.length
            ? `<div class="scroller"><table><thead><tr><th>${isEn ? 'Student' : 'الطالب'}</th>${lessons.map((l, idx) => `<th>${isEn ? EN_CONTENT.lessons[idx].lab : l.lab}</th>`).join('')}<th>${isEn ? 'Total Readings' : 'مجموع القراءات'}</th></tr></thead><tbody>${allEntries
                .map(([, st]) => {
                  const recs = st.records || [[], [], []];
                  return `<tr><td><b>${esc(st.name)}</b></td>${[0, 1, 2].map(idx => `<td>${(recs[idx] || []).length} / 3 ${((recs[idx] || []).length >= 3 ? '✓' : '')}</td>`).join('')}<td><b>${recs.flat().length}</b></td></tr>`;
                }).join('')}</tbody></table></div>`
            : `<p class="muted">${isEn ? 'Lab readings appear here once students record measurements in the virtual lab.' : 'تظهر قراءات المختبرات بمجرد تسجيل الطلبة لتجاربهم.'}</p>`
        }
        <div class="row">
          ${lessons.map((l, idx) => `<a class="btn small subtle" href="#/labs/${idx}">${isEn ? EN_CONTENT.lessons[idx].lab : l.lab}</a>`).join('')}
        </div>
      </article>`;
  }

  // =========================================================================
  // 8. ASSIGNMENTS MANAGEMENT
  // =========================================================================
  if (teacherTab === 'assignments') {
    const assignments = data.assignments || [];
    viewHtml = `
      <div class="grid two">
        <form class="panel stack" data-form="assignment-rich">
          <h3>${isEn ? 'Assign Task or Learning Activity' : 'تعيين واجب أو نشاط تعليمي جديد'}</h3>
          <label class="field">${isEn ? 'Assignment Title' : 'عنوان الواجب'}<input required name="title" maxlength="140" placeholder="${isEn ? 'e.g., Hydrostatic Pressure & Pascal Practice' : 'تطبيق حساب ضغط السائل والمكبس'}"></label>
          <div class="grid two">
            <label class="field">${isEn ? 'Activity Type' : 'نوع النشاط'}
              <select name="type">
                <option value="quiz">${isEn ? 'Electronic Quiz' : 'اختبار إلكتروني'}</option>
                <option value="lesson">${isEn ? 'Interactive Lesson' : 'درس تفاعلي'}</option>
                <option value="lab">${isEn ? 'Virtual Lab' : 'مختبر افتراضي'}</option>
                <option value="game">${isEn ? 'Physics Game' : 'لعبة تعليمية'}</option>
              </select>
            </label>
            <label class="field">${isEn ? 'Target Resource' : 'النشاط المستهدف'}
              <select name="target">
                <option value="final">${isEn ? 'Final Unit Exam' : 'الاختبار النهائي'}</option>
                <option value="lesson-0">${isEn ? 'Lesson 1 Quiz' : 'اختبار الدرس ١: ضغط السائل'}</option>
                <option value="lesson-1">${isEn ? 'Lesson 2 Quiz' : 'اختبار الدرس ٢: باسكال'}</option>
                <option value="lesson-2">${isEn ? 'Lesson 3 Quiz' : 'اختبار الدرس ٣: أرخميدس'}</option>
                <option value="0">${getStationLabel(0)}</option>
                <option value="1">${getStationLabel(1)}</option>
                <option value="2">${getStationLabel(2)}</option>
                ${customLessons.map(cl => `<option value="${esc(cl.id)}">${esc(cl.title)}</option>`).join('')}
                <option value="2-1">${isEn ? 'Boat Builder Challenge' : 'لعبة بناء القارب'}</option>
                <option value="0-0">${isEn ? 'Depth Diver Game' : 'لعبة غواص الأعماق'}</option>
              </select>
            </label>
          </div>
          <div class="grid two">
            <label class="field">${isEn ? 'Assign To' : 'المستهدفون'}
              <select name="scope">
                <option value="all">${isEn ? 'All Students' : 'جميع الطلبة'}</option>
                ${classes.map(c => `<option value="class:${esc(c.id)}">${isEn ? 'Section:' : 'شعبة:'} ${esc(c.name)}</option>`).join('')}
                ${allEntries.map(([id, st]) => `<option value="student:${esc(id)}">${isEn ? 'Student:' : 'طالب:'} ${esc(st.name)}</option>`).join('')}
              </select>
            </label>
            <label class="field">${isEn ? 'Category' : 'تصنيف المهمة'}
              <select name="mode">
                <option value="standard">${isEn ? 'Class Task' : 'مهمة صفية'}</option>
                <option value="remedial">${isEn ? 'Remedial Plan' : 'نشاط علاجي'}</option>
                <option value="enrichment">${isEn ? 'Enrichment Challenge' : 'نشاط إثرائي'}</option>
              </select>
            </label>
          </div>
          <div class="grid two">
            <label class="field">${isEn ? 'Due Date' : 'تاريخ التسليم'}<input type="date" name="dueDate"></label>
            <label class="field">${isEn ? 'Pass Score (%)' : 'درجة الاجتياز (%)'}<input type="number" name="passScore" min="1" max="100" value="70"></label>
          </div>
          <button class="btn primary">${isEn ? 'Publish Assignment' : 'نشر الواجب للطلبة'}</button>
        </form>

        <article class="panel stack">
          <h3>${isEn ? `Published Assignments (${assignments.length})` : `الواجبات المنشورة وحالة التسليم (${assignments.length})`}</h3>
          ${
            assignments.length
              ? assignments.map((a, idx) => {
                  const obj = typeof a === 'string' ? { title: a, type: 'lesson', target: 0 } : a;
                  const doneCount = allEntries.filter(([, st]) => {
                    if (obj.type === 'quiz') return (st.attempts?.[obj.target] || []).some(x => x.score >= (obj.passScore || 70));
                    if (obj.type === 'lab') return (st.records?.[Number(obj.target)]?.length || 0) >= 3;
                    if (obj.type === 'game') return (st.games?.[obj.target] || 0) > 0;
                    if (String(obj.target || '').startsWith('cl-')) return (st.completedCustomLessons || []).includes(obj.target);
                    return (st.stages?.[Number(obj.target)]?.length || 0) === 5;
                  }).length;
                  return `
                  <div class="panel inner-detail row between">
                    <div>
                      <b>${esc(obj.title)}</b>
                      <small class="muted" style="display:block">${obj.dueDate ? `${isEn ? 'Due:' : 'الموعد:'} ${esc(obj.dueDate)} · ` : ''}${isEn ? `${doneCount}/${allEntries.length} completed` : `أتمه ${doneCount} من ${allEntries.length} طلبة`}</small>
                    </div>
                    ${action('remove-assignment-' + idx, isEn ? 'Delete' : 'حذف', 'small')}
                  </div>`;
                }).join('')
              : `<p class="muted">${isEn ? 'No assignments published yet.' : 'لا توجد واجبات منشورة حاليًا.'}</p>`
          }
        </article>
      </div>`;
  }

  // =========================================================================
  // 9. QUESTION BANK & CUSTOM QUIZ BUILDER
  // =========================================================================
  if (teacherTab === 'bank') {
    const customQuizzes = data.customQuizzes || [];
    viewHtml = `
      <div class="grid two">
        <form class="panel stack" data-form="add-question">
          <h3>${isEn ? 'Add New Bank Question' : 'إضافة سؤال جديد إلى البنك'}</h3>
          <label class="field">${isEn ? 'Question Prompt' : 'نص السؤال'}<textarea name="prompt" required maxlength="400" placeholder="${isEn ? 'Write question clearly...' : 'اكتب نص السؤال العلمي بوضوح...'}"></textarea></label>
          <div class="grid two">
            <label class="field">${isEn ? 'Lesson' : 'الدرس المرتبط'}<select name="lesson">${lessons.map((_, idx) => `<option value="${idx}">${getStationLabel(idx)}</option>`).join('')}</select></label>
            <label class="field">${isEn ? 'DOK Level' : 'مستوى DOK'}<select name="dok"><option value="1">DOK 1 · ${isEn ? 'Starter' : 'تمهيدي'}</option><option value="2" selected>DOK 2 · ${isEn ? 'Intermediate' : 'متوسط'}</option><option value="3">DOK 3 · ${isEn ? 'Advanced' : 'متقدم'}</option></select></label>
          </div>
          <div class="grid two">
            <label class="field">${isEn ? 'Type' : 'نوع السؤال'}<select name="type"><option value="mcq">${isEn ? 'Multiple Choice' : 'اختيار من متعدد'}</option><option value="tf">${isEn ? 'True / False' : 'صواب / خطأ'}</option><option value="numeric">${isEn ? 'Numeric Calculation' : 'سؤال حسابي عددي'}</option></select></label>
            <label class="field">${isEn ? 'Physics Concept' : 'المفهوم العلمي'}<input name="concept" required maxlength="80" placeholder="${isEn ? 'e.g., Hydrostatic pressure' : 'مثال: ضغط عمود السائل'}"></label>
          </div>
          <label class="field">${isEn ? 'Options separated by (|) or leave blank for numeric' : 'الخيارات مفصولة بـ (|) أو اتركه فارغًا للأسئلة العددية'}<input name="optionsText" placeholder="Option A | Option B | Option C"></label>
          <label class="field">${isEn ? 'Correct Answer (0-based index for MCQ or number)' : 'الإجابة الصحيحة (رقم الخيار بدءًا من 0 للمتعدد، أو القيمة العددية)'}<input name="answer" required placeholder="0 or 3000"></label>
          <label class="field">${isEn ? 'Scientific Explanation' : 'التفسير العلمي'}<textarea name="explain" required maxlength="400" placeholder="${isEn ? 'Explain why this answer is correct...' : 'شرح سبب صحة الإجابة...'}"></textarea></label>
          <label class="field">${isEn ? 'Optional Image (PNG/WebP/JPG ≤ 300KB)' : 'إرفاق صورة مخصّصة اختيارية (≤ 300KB)'}<input type="file" name="image" accept="image/png,image/jpeg,image/webp"></label>
          <button class="btn primary">${isEn ? 'Add Question' : 'إضافة السؤال للبنك'}</button>
        </form>

        <form class="panel stack" data-form="create-custom-quiz">
          <h3>${isEn ? 'Create Custom Quiz' : 'إنشاء اختبار مخصّص'}</h3>
          <label class="field">${isEn ? 'Quiz Title' : 'اسم الاختبار'}<input name="title" required maxlength="100" placeholder="${isEn ? 'Short Archimedes Quiz' : 'اختبار قصير في قاعدة أرخميدس'}"></label>
          <label class="inline-check"><input type="checkbox" name="official"> ${isEn ? 'Official Exam (enforces max attempts)' : 'اختبار رسمي (يخضع لعدد المحاولات)'}</label>
          <label class="field">${isEn ? 'Number of Questions' : 'عدد الأسئلة'}<input type="number" name="randomCount" min="2" max="20" value="5"></label>
          <label class="field">${isEn ? 'Filter by Lesson' : 'تصفية حسب الدرس'}
            <select name="lessonFilter"><option value="all">${isEn ? 'All Lessons' : 'جميع الدروس'}</option>${lessons.map((_, idx) => `<option value="${idx}">${getStationLabel(idx)}</option>`).join('')}</select>
          </label>
          <button class="btn primary">${isEn ? 'Create & Publish Quiz' : 'إنشاء ونشر الاختبار المخصّص'}</button>

          ${
            customQuizzes.length
              ? `<div class="stack" style="margin-top:12px"><h4>${isEn ? 'Published Custom Quizzes' : 'الاختبارات المخصّصة المنشورة'}</h4>${customQuizzes.map(cq => `
                <div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line)">
                  <span><b>${esc(cq.title)}</b> (${cq.questionIds.length} ${isEn ? 'items' : 'أسئلة'})</span>
                  <div class="row">
                    <a class="btn small" href="#/quiz/${esc(cq.id)}">${isEn ? 'Preview' : 'معاينة'}</a>
                    ${action('remove-custom-quiz-' + cq.id, isEn ? 'Delete' : 'حذف', 'small')}
                  </div>
                </div>`).join('')}</div>`
              : ''
          }
        </form>
      </div>

      <article class="panel stack" style="margin-top:16px">
        <h3>${isEn ? `Question Bank (${allQuestions.length} Questions)` : `جميع أسئلة البنك (${allQuestions.length} سؤالًا)`}</h3>
        ${allQuestions.map(q => {
          const isCustom = q.id.startsWith('cq-');
          return `
          <div class="row between" style="padding:9px 0;border-bottom:1px solid var(--line)">
            <div style="max-width:72%">
              <b>${esc(q.prompt)}</b>
              <small class="muted" style="display:block">${getStationLabel(q.lesson)} · ${esc(q.concept)} · DOK ${q.dok} · ${q.type}</small>
            </div>
            <div class="row">
              ${action('edit-question-' + q.id, isEn ? 'Edit' : 'تحرير', 'small')}
              ${isCustom ? action('delete-question-' + q.id, isEn ? 'Delete' : 'حذف', 'small') : finalQuestions.some(fq => fq.id === q.id) ? `<small class="muted">${isEn ? 'Core Final' : 'أساسي بالنهائي'}</small>` : action('toggle-question-' + q.id, data.settings.hidden.includes(q.id) ? (isEn ? 'Enable' : 'تفعيل') : (isEn ? 'Disable' : 'تعطيل'), 'small')}
            </div>
          </div>`;
        }).join('')}
      </article>`;
  }

  // =========================================================================
  // 10. PERFORMANCE ANALYTICS & HEATMAP
  // =========================================================================
  if (teacherTab === 'analytics') {
    const flatItems = allEntries.flatMap(([, st]) => Object.values(st.attempts || {}).flat().flatMap(a => a.items || []));
    const conceptStats = {};
    flatItems.forEach(it => {
      const q = allQuestions.find(x => x.id === it.id);
      const concept = it.concept || q?.concept || getStationLabel(it.lesson) || 'Fluids';
      const dok = it.dok || q?.dok || 1;
      conceptStats[concept] ||= { 1: { ok: 0, total: 0 }, 2: { ok: 0, total: 0 }, 3: { ok: 0, total: 0 }, allOk: 0, allTotal: 0 };
      conceptStats[concept][dok].total++;
      if (it.ok) conceptStats[concept][dok].ok++;
      conceptStats[concept].allTotal++;
      if (it.ok) conceptStats[concept].allOk++;
    });

    const qStats = {};
    flatItems.forEach(it => { qStats[it.id] ||= { ok: 0, total: 0 }; qStats[it.id].total++; if (it.ok) qStats[it.id].ok++; });
    const hardestQuestions = Object.entries(qStats)
      .map(([qid, s]) => ({ q: allQuestions.find(x => x.id === qid), pct: Math.round((s.ok / s.total) * 100), total: s.total }))
      .filter(x => x.q)
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 6);

    const classCompare = classes.map(c => {
      const members = allEntries.filter(([, s]) => s.classId === c.id);
      return { name: c.name, count: members.length, avg: average(members.flatMap(([, s]) => officialAttempts(s))) };
    });

    const remedialStudents = allEntries.filter(([, s]) => { const avg = average(officialAttempts(s)); return avg !== null && avg < thresholds.proficient; });
    const enrichmentStudents = allEntries.filter(([, s]) => { const avg = average(officialAttempts(s)); return avg !== null && avg >= thresholds.extending; });

    viewHtml = `
      <div class="grid two">
        <article class="panel stack">
          <h3>${isEn ? 'Section Comparison' : 'مقارنة أداء الشعب'}</h3>
          ${
            classCompare.length
              ? classCompare.map(c => `<div class="stack" style="gap:4px"><div class="row between"><span>${esc(c.name)} (${c.count})</span><b>${percent(c.avg)}</b></div><div class="progress"><span style="width:${c.avg || 0}%"></span></div></div>`).join('')
              : `<p class="muted">${isEn ? 'Create sections to compare performance.' : 'أنشئي شعبًا لمتابعة المقارنة المباشرة بين الصفوف.'}</p>`
          }
        </article>
        <article class="panel stack">
          <h3>${isEn ? 'Most Challenging Questions' : 'الأسئلة الأصعب وتحليل الأخطاء الشائعة'}</h3>
          ${
            hardestQuestions.length
              ? hardestQuestions.map(h => `<div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line)"><span style="max-width:75%">${esc(h.q.prompt.slice(0, 75))}…</span><b class="${h.pct < 60 ? 'gold-text' : 'accent'}">${h.pct}% (${h.total})</b></div>`).join('')
              : `<p class="muted">${isEn ? 'Hardest item breakdown appears once students submit tests.' : 'يظهر تحليل الأسئلة الأصعب بعد تقدم الطلبة للاختبارات.'}</p>`
          }
        </article>
      </div>

      <article class="panel stack" style="margin-top:16px">
        <h3>${isEn ? 'Concept × DOK Mastery Heatmap' : 'خريطة المفاهيم × مستوى الصعوبة (Heatmap)'}</h3>
        ${
          Object.keys(conceptStats).length
            ? `<div class="scroller"><table><thead><tr><th>${isEn ? 'Concept' : 'المفهوم العلمي'}</th><th>DOK 1</th><th>DOK 2</th><th>DOK 3</th><th>${isEn ? 'Overall' : 'الإتقان الكلي'}</th></tr></thead><tbody>${Object.entries(conceptStats)
                .map(([name, st]) => {
                  const cell = obj => !obj.total ? '<td class="muted">—</td>' : (() => { const pct = Math.round((obj.ok / obj.total) * 100); return `<td class="${pct >= 80 ? 'heat-high' : pct >= 55 ? 'heat-mid' : 'heat-low'}">${pct}% (${obj.total})</td>`; })();
                  return `<tr><td><b>${esc(name)}</b></td>${cell(st[1])}${cell(st[2])}${cell(st[3])}<td><b>${Math.round((st.allOk / st.allTotal) * 100)}%</b></td></tr>`;
                }).join('')}</tbody></table></div>`
            : `<p class="muted">${isEn ? 'Submit quiz responses to populate the Concept Heatmap.' : 'لم تُسجّل إجابات اختبارية بعد لبناء الخريطة الحرارية للمفاهيم.'}</p>`
        }
      </article>

      <div class="grid two" style="margin-top:16px">
        <article class="panel stack">
          <h3>${isEn ? 'Students Recommended for Remedial Plan' : 'الطلبة الموصى لهم بخطة علاجية'}</h3>
          ${remedialStudents.length ? remedialStudents.map(([id, s]) => `<div class="row between"><span>${esc(s.name)} (${percent(average(officialAttempts(s)))})</span>${action('show-student-' + id, isEn ? 'Open' : 'متابعة', 'small')}</div>`).join('') : `<p class="muted">${isEn ? 'No students currently below Proficient threshold.' : 'لا يوجد طلبة دون حد الإتقان حاليًا.'}</p>`}
        </article>
        <article class="panel stack">
          <h3>${isEn ? 'Eligible for DOK 3 Enrichment' : 'الطلبة المؤهلون لأنشطة إثرائية'}</h3>
          ${enrichmentStudents.length ? enrichmentStudents.map(([id, s]) => `<div class="row between"><span>${esc(s.name)} (${percent(average(officialAttempts(s)))})</span>${action('show-student-' + id, isEn ? 'Assign' : 'تعيين إثراء', 'small')}</div>`).join('') : `<p class="muted">${isEn ? `Shows students averaging ≥ ${thresholds.extending}%.` : `تظهر هذه القائمة لمن يحقق متوسطًا ≥ ${thresholds.extending}%.`}</p>`}
        </article>
      </div>`;
  }

  // =========================================================================
  // 11. REPORTS CENTER (8 REPORT TYPES + PRINT / PDF / CSV)
  // =========================================================================
  if (teacherTab === 'reports') {
    const rTypes = isEn
      ? [['class', 'Class Summary'], ['student', 'Student Mastery'], ['tests', 'Exam Results'], ['progress', 'Unit Progress'], ['games', 'Games Report'], ['labs', 'Virtual Labs'], ['assignments', 'Assignments'], ['support', 'Need Support']]
      : [['class', 'تقرير الصف'], ['student', 'إتقان الطلبة'], ['tests', 'نتائج الاختبارات'], ['progress', 'تقدم الوحدة'], ['games', 'تقرير الألعاب'], ['labs', 'تقرير المختبر'], ['assignments', 'الواجبات'], ['support', 'طلبة الدعم']];

    let reportRowsHtml = '';
    if (teacherReportType === 'support') {
      reportRowsHtml = needSupport.length
        ? `<table><thead><tr><th>${isEn ? 'Student' : 'الطالب'}</th><th>${isEn ? 'Average' : 'المتوسط'}</th><th>${isEn ? 'Unit %' : 'الإنجاز'}</th></tr></thead><tbody>${needSupport.map(([, s]) => `<tr><td>${esc(s.name)}</td><td class="gold-text">${percent(average(officialAttempts(s)))}</td><td>${completion(s)}%</td></tr>`).join('')}</tbody></table>`
        : `<p class="muted">${isEn ? 'No students flagged for urgent support right now.' : 'لا يوجد طلبة متعثرون حاليًا.'}</p>`;
    } else if (teacherReportType === 'games') {
      reportRowsHtml = `<table><thead><tr><th>${isEn ? 'Student' : 'الطالب'}</th><th>${isEn ? 'Completed Games' : 'الألعاب المكتملة'}</th><th>${isEn ? 'Total Points' : 'مجموع النقاط'}</th></tr></thead><tbody>${allEntries.map(([, s]) => `<tr><td>${esc(s.name)}</td><td>${Object.keys(s.games || {}).length} / 12</td><td>${Object.values(s.games || {}).reduce((a, b) => a + b, 0)}</td></tr>`).join('')}</tbody></table>`;
    } else if (teacherReportType === 'labs') {
      reportRowsHtml = `<table><thead><tr><th>${isEn ? 'Student' : 'الطالب'}</th><th>${isEn ? 'Lab 1' : 'مختبر ١'}</th><th>${isEn ? 'Lab 2' : 'مختبر ٢'}</th><th>${isEn ? 'Lab 3' : 'مختبر ٣'}</th></tr></thead><tbody>${allEntries.map(([, s]) => `<tr><td>${esc(s.name)}</td><td>${(s.records?.[0] || []).length}</td><td>${(s.records?.[1] || []).length}</td><td>${(s.records?.[2] || []).length}</td></tr>`).join('')}</tbody></table>`;
    } else {
      reportRowsHtml = allEntries.length
        ? `<table><thead><tr><th>${isEn ? 'Student' : 'الطالب'}</th><th>${isEn ? 'Section' : 'الشعبة'}</th><th>${isEn ? 'Unit %' : 'الإكمال'}</th><th>${isEn ? 'Avg Score' : 'المتوسط'}</th><th>${isEn ? 'Mastery Tier' : 'المستوى'}</th><th>${isEn ? 'Points' : 'النقاط'}</th></tr></thead><tbody>${allEntries
            .map(([, s]) => {
              const cls = classes.find(c => c.id === s.classId);
              const avg = average(officialAttempts(s));
              const tier = masteryTier(avg, thresholds, lang);
              return `<tr><td><b>${esc(s.name)}</b></td><td>${cls ? esc(cls.name) : '—'}</td><td>${completion(s)}%</td><td>${percent(avg)}</td><td>${tier.label}</td><td>${points(s)}</td></tr>`;
            }).join('')}</tbody></table>`
        : `<p class="muted">${isEn ? 'No student records available yet.' : 'لا توجد سجلات طلبة بعد.'}</p>`;
    }

    viewHtml = `
      <article class="panel stack">
        <div class="row between">
          <h3>${isEn ? 'Academic Reports & Exports Center' : 'مركز التقارير والتصدير الشامل'}</h3>
          <div class="row no-print">
            ${action('class-csv', isEn ? 'Export CSV' : 'تصدير CSV', 'primary')}
            ${action('print', isEn ? 'Print / Save PDF' : 'طباعة / PDF', 'small')}
            ${action('export-backup-json', isEn ? 'JSON Backup' : 'نسخة JSON', 'small')}
          </div>
        </div>
        <div class="row no-print">
          ${rTypes.map(([rk, rlbl]) => `<button type="button" class="btn small ${teacherReportType === rk ? 'primary' : 'subtle'}" data-td-report="${rk}">${rlbl}</button>`).join('')}
        </div>
        <div class="scroller">${reportRowsHtml}</div>
      </article>`;
  }

  // =========================================================================
  // 12. CERTIFICATES MANAGEMENT
  // =========================================================================
  if (teacherTab === 'certificates') {
    viewHtml = `
      <article class="panel stack">
        <h3>${isEn ? 'Student Certificates Eligibility & Issuance' : 'إدارة وإصدار شهادات التفوق للطلبة'}</h3>
        <p class="muted">${isEn ? 'Generate and download official Arabic or English PDF certificates directly for eligible students.' : 'تابعي استحقاق الشهادات وأصدري شهادة إتمام بصيغة PDF لأي طالب مؤهل.'}</p>
        ${
          allEntries.length
            ? `<div class="scroller"><table><thead><tr><th>${isEn ? 'Student' : 'الطالب'}</th><th>${getStationLabel(0)}</th><th>${getStationLabel(1)}</th><th>${getStationLabel(2)}</th><th>${isEn ? 'Final Unit' : 'الشهادة النهائية'}</th></tr></thead><tbody>${allEntries
                .map(([sid, st]) => {
                  const lDone = i => (st.stages?.[i]?.length || 0) === 5 && Boolean(passed(st, `lesson-${i}`));
                  const fDone = [0, 1, 2].every(lDone) && Boolean(passed(st, 'final'));
                  const cell = (ok, cKey) => ok ? `<button type="button" class="btn small primary" data-action="issue-cert-${esc(sid)}::${cKey}">${isEn ? 'PDF' : 'تنزيل PDF'}</button>` : '<span class="muted">—</span>';
                  return `<tr><td><b>${esc(st.name)}</b></td><td>${cell(lDone(0), '0')}</td><td>${cell(lDone(1), '1')}</td><td>${cell(lDone(2), '2')}</td><td>${cell(fDone, 'final')}</td></tr>`;
                }).join('')}</tbody></table></div>`
            : `<p class="muted">${isEn ? 'No student records available yet.' : 'لا توجد سجلات طلبة بعد.'}</p>`
        }
      </article>`;
  }

  // =========================================================================
  // 13. NOTIFICATIONS CENTER
  // =========================================================================
  if (teacherTab === 'notifications') {
    const shownNotifs = notifications
      .slice()
      .reverse()
      .filter(n => teacherNotifFilter !== 'unread' || !n.read);

    viewHtml = `
      <article class="panel stack">
        <div class="row between">
          <h3>${isEn ? `Notifications Center (${unreadCount} unread)` : `مركز الإشعارات والتنبيهات (${unreadCount} غير مقروء)`}</h3>
          <div class="row">
            <button type="button" class="btn small ${teacherNotifFilter === 'all' ? 'primary' : 'subtle'}" data-td-notif-filter="all">${isEn ? 'All' : 'الكل'}</button>
            <button type="button" class="btn small ${teacherNotifFilter === 'unread' ? 'primary' : 'subtle'}" data-td-notif-filter="unread">${isEn ? 'Unread' : 'غير المقروءة'}</button>
            ${notifications.length ? action('mark-notifs-read', isEn ? 'Mark All Read' : 'تحديد الكل كمقروء', 'small') : ''}
          </div>
        </div>
        ${
          shownNotifs.length
            ? shownNotifs.map(n => `
              <div class="feedback ${n.kind === 'alert' ? 'incorrect' : ''}" style="${n.read ? 'opacity:0.65' : ''}">
                <div class="row between"><b>${esc(n.title)}</b><small class="muted">${date(n.at)}</small></div>
                <p style="font-size:.88rem">${esc(n.body)}</p>
              </div>`).join('')
            : `<p class="muted">${isEn ? 'No notifications right now. Alerts fire automatically on signups, quiz submissions, score drops, badges, and deadlines.' : 'لا توجد إشعارات حاليًا. تصل التنبيهات تلقائيًا عند انضمام الطلبة أو تسليم الاختبارات أو انخفاض الدرجات أو فتح الشارات.'}</p>`
        }
      </article>`;
  }

  // =========================================================================
  // 14. SETTINGS, BACKUP & EXTERNAL CLOUD SYNC CONNECTOR
  // =========================================================================
  if (teacherTab === 'settings') {
    const cc = data.cloudConfig || {};
    viewHtml = `
      <div class="grid two">
        <form class="panel stack" data-form="settings">
          <h3>${isEn ? 'Official Exam Defaults' : 'إعدادات الاختبارات الرسمية'}</h3>
          <label class="inline-check"><input type="checkbox" name="open" ${data.settings.open ? 'checked' : ''}> ${isEn ? 'Official exams open for students' : 'الاختبارات الرسمية مفتوحة للطلبة'}</label>
          <div class="grid two">
            <label class="field">${isEn ? 'Max Official Attempts' : 'عدد المحاولات الرسمية'}<input type="number" name="attempts" min="1" max="20" value="${data.settings.attempts}"></label>
            <label class="field">${isEn ? 'Passing Score (%)' : 'درجة النجاح (%)'}<input type="number" name="pass" min="1" max="100" value="${data.settings.pass}"></label>
          </div>
          <button class="btn primary">${isEn ? 'Save Exam Settings' : 'حفظ إعدادات الاختبارات'}</button>
        </form>

        <form class="panel stack" data-form="mastery-thresholds">
          <h3>${isEn ? '4-Tier Mastery Thresholds (%)' : 'حدود مستويات الإتقان الأربعة (%)'}</h3>
          <div class="grid">
            <label class="field">${isEn ? 'Developing' : 'نامٍ'}<input type="number" name="developing" min="20" max="80" value="${thresholds.developing}"></label>
            <label class="field">${isEn ? 'Proficient' : 'متمكن'}<input type="number" name="proficient" min="40" max="90" value="${thresholds.proficient}"></label>
            <label class="field">${isEn ? 'Extending' : 'متقدم'}<input type="number" name="extending" min="60" max="99" value="${thresholds.extending}"></label>
          </div>
          <button class="btn primary">${isEn ? 'Save Mastery Thresholds' : 'تحديث حدود الإتقان'}</button>
        </form>
      </div>

      <article class="panel stack" style="margin-top:16px">
        <h3>${isEn ? 'JSON Classroom Backup & Multi-Device Sync' : 'النسخ الاحتياطي والمزامنة السحابية بين الأجهزة'}</h3>
        <div class="row">
          ${action('export-backup-json', isEn ? 'Export Class Backup JSON' : 'تصدير نسخة الصف JSON', 'primary')}
          <label class="btn small">${isEn ? 'Import Class JSON' : 'استيراد نسخة JSON'}<input type="file" accept=".json,application/json" data-import-json class="hidden"></label>
          <button type="button" class="btn small subtle" data-action="toggle-lang">${isEn ? 'Switch UI to العربية (RTL)' : 'تبديل الواجهة إلى English (LTR)'}</button>
          <button type="button" class="btn small subtle" data-action="theme">${data.theme === 'dark' ? (isEn ? 'Bright Daytime Mode' : 'الوضع النهاري المشرق') : (isEn ? 'Dark Mode' : 'الوضع الليلي')}</button>
        </div>
      </article>

      <form class="panel stack" data-form="cloud-sync-config" style="margin-top:16px">
        <div class="row between">
          <h3>${isEn ? 'Optional External Cloud Connector (Firebase / Supabase)' : 'الربط السحابي الاختياري (Firebase / Supabase) لنقل البيانات عبر الإنترنت'}</h3>
          <span class="pill">${isEn ? cloudStatus.labelEn : cloudStatus.labelAr}</span>
        </div>
        <p class="muted">${isEn ? 'Because static GitHub Pages runs without a private server, you may optionally connect your own Firebase or Supabase classroom database below so multiple devices share results cleanly.' : 'لأن منصة GitHub Pages تعمل بدون خادم خاص، يمكنك اختياريًا ربط مشروع Firebase أو Supabase خاص بك لمزامنة بيانات الطلبة عبر الأجهزة فورًا.'}</p>
        <label class="inline-check"><input type="checkbox" name="enabled" ${cc.enabled ? 'checked' : ''}> ${isEn ? 'Enable External Cloud Sync' : 'تفعيل المزامنة السحابية الخارجية'}</label>
        <div class="grid two">
          <label class="field">${isEn ? 'Provider' : 'مزوّد السحابة'}
            <select name="provider">
              <option value="firebase" ${cc.provider !== 'supabase' ? 'selected' : ''}>Firebase (Firestore / Realtime DB)</option>
              <option value="supabase" ${cc.provider === 'supabase' ? 'selected' : ''}>Supabase REST</option>
            </select>
          </label>
          <label class="field">${isEn ? 'Classroom Room ID' : 'معرّف غرفة الصف (Room ID)'}<input name="roomId" value="${esc(cc.roomId || 'physics-10')}" placeholder="physics-10"></label>
        </div>
        <div class="grid two">
          <label class="field">Firebase Project ID<input name="projectId" value="${esc(cc.projectId || '')}" placeholder="my-physics-class"></label>
          <label class="field">Firebase Web API Key / Realtime DB URL<input name="databaseURL" value="${esc(cc.databaseURL || '')}" placeholder="https://...-default-rtdb.firebaseio.com"></label>
        </div>
        <div class="grid two">
          <label class="field">Supabase Project URL<input name="url" value="${esc(cc.url || '')}" placeholder="https://xyz.supabase.co"></label>
          <label class="field">Supabase Anon Public Key<input name="anonKey" type="password" value="${esc(cc.anonKey || '')}" placeholder="eyJ..."></label>
        </div>
        <div class="row">
          <button class="btn primary">${isEn ? 'Save Cloud Settings' : 'حفظ إعدادات السحابة'}</button>
          ${action('cloud-push-now', isEn ? 'Push Class to Cloud Now' : 'رفع بيانات الصف للسحابة الآن', 'small')}
          ${action('cloud-pull-now', isEn ? 'Pull Class from Cloud' : 'جلب البيانات من السحابة', 'small')}
        </div>
        <details>
          <summary>${isEn ? 'Show Firestore Rules & Supabase SQL Setup Snippets' : 'عرض قواعد الحماية الجاهزة (Firestore Rules & Supabase SQL)'}</summary>
          <pre class="td-code-box">${esc(CLOUD_RULES_SNIPPETS.firestoreRules)}\n\n-- Supabase SQL --\n${esc(CLOUD_RULES_SNIPPETS.supabaseSql)}</pre>
        </details>
      </form>`;
  }

  return `
    <section class="page-banner">
      <div class="wrap row between">
        <div>
          <div class="eyebrow">${t('uniLine', lang)}</div>
          <h1>${t('tdTitleFull', lang)}</h1>
          <p>${t('tdSubtitle', lang)}</p>
        </div>
        <div class="row no-print">
          ${action('class-csv', 'CSV', 'small')}
          ${action('print', isEn ? 'Print / PDF' : 'طباعة PDF', 'small')}
          ${action('teacher-logout', t('tdLock', lang), 'small')}
        </div>
      </div>
    </section>

    <section class="wrap section stack">
      ${storageBanner}
      <div class="td-shell ${teacherSidebarCollapsed ? 'is-collapsed' : ''}">
        <aside class="td-sidebar no-print" aria-label="${t('tdTitle', lang)}">
          <div class="td-side-head">
            <strong class="td-side-title">${t('tdTitle', lang)}</strong>
            <button type="button" class="btn small subtle" data-action="toggle-td-sidebar" aria-label="${teacherSidebarCollapsed ? t('tdExpand', lang) : t('tdCollapse', lang)}">
              ${teacherSidebarCollapsed ? '☰' : '✕'}
            </button>
          </div>
          ${navIds
            .map(tid => {
              const active = teacherTab === tid;
              const badge = tid === 'notifications' && unreadCount > 0 ? `<span class="td-badge-count">${unreadCount}</span>` : '';
              return `
              <button type="button" class="td-nav-btn ${active ? 'is-active' : ''}" data-teacher-tab="${tid}" title="${esc(menuDict[tid])}">
                ${tdIcon(tid)}
                <span class="td-nav-label">${esc(menuDict[tid])}</span>
                ${badge}
              </button>`;
            })
            .join('')}
        </aside>
        <div class="td-main">
          ${viewHtml}
        </div>
      </div>
    </section>`;
}
