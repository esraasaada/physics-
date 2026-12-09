// Student Dashboard, 3D-Styled Achievement Badges, Certificates & Bilingual Arabic/English PDF Generator
import { lessons, teacher, supervisor, questions } from './content.js';
import { masteryTier } from './quizzes.js';
import { t, EN_CONTENT } from './i18n.js';

export const STUDENT_AVATARS = [
  { id: 'diver', label: 'مستكشف الأعماق', labelEn: 'Deep Explorer', color: '#2DD4BF' },
  { id: 'engineer', label: 'مهندس باسكال', labelEn: 'Pascal Engineer', color: '#FBBF24' },
  { id: 'sailor', label: 'ربّان أرخميدس', labelEn: 'Archimedes Captain', color: '#38BDF8' },
  { id: 'scientist', label: 'باحثة الفيزياء', labelEn: 'Physics Researcher', color: '#A78BFA' }
];

export const ACHIEVEMENT_BADGES = [
  { id: 'density', title: 'خبير الكثافة', titleEn: 'Density Expert', desc: 'إتقان محطة ضغط السوائل والكثافة', descEn: 'Master liquid pressure & fluid density', color: '#2DD4BF' },
  { id: 'buoyancy', title: 'بطل الطفو', titleEn: 'Buoyancy Champion', desc: 'اجتياز أرخميدس أو بناء القارب الآمن', descEn: 'Pass Archimedes or build a safe boat', color: '#38BDF8' },
  { id: 'hydraulic', title: 'مهندس الهيدروليك', titleEn: 'Hydraulic Engineer', desc: 'إتمام محطة مبدأ باسكال وتطبيقاتها', descEn: 'Complete Pascal’s Principle station', color: '#FBBF24' },
  { id: 'fluids', title: 'عالم الموائع', titleEn: 'Fluids Scientist', desc: 'إتمام الدروس الثلاثة والاختبار النهائي', descEn: 'Complete all 3 lessons & final exam', color: '#10B981' },
  { id: 'explorer', title: 'مستكشف المختبر', titleEn: 'Lab Explorer', desc: 'تسجيل 3 قياسات في كل مختبر افتراضي', descEn: 'Record 3 readings in every virtual lab', color: '#0EA5E9' },
  { id: 'genius', title: 'عبقري الفيزياء', titleEn: 'Physics Genius', desc: 'تحقيق مستوى «متقدم» أو التفوق في DOK 3', descEn: 'Reach Extending tier or DOK 3 mastery', color: '#A78BFA' }
];

export function computeStudentBadges(p, { lessonDone, passed, average, officialAttempts }) {
  const earned = [];
  const avg = average(officialAttempts(p));
  const dok3 = computeDokStats(p).find(d => d.dok === 3);
  if (lessonDone(p, 0) || (p.games?.['0-2'] || 0) >= 20) earned.push('density');
  if (lessonDone(p, 2) || (p.games?.['2-1'] || 0) >= 18 || (p.games?.['2-0'] || 0) >= 20) earned.push('buoyancy');
  if (lessonDone(p, 1) || (p.games?.['1-0'] || 0) >= 20) earned.push('hydraulic');
  if (lessons.every((_, i) => lessonDone(p, i)) && passed(p, 'final')) earned.push('fluids');
  if ((p.records || []).every(r => r.length >= 3)) earned.push('explorer');
  if ((avg !== null && avg >= 90) || (dok3?.pct !== null && dok3.pct >= 80)) earned.push('genius');
  return earned;
}

function badge3dSvg(badge, unlocked) {
  const c = unlocked ? badge.color : '#64748B';
  const op = unlocked ? '1' : '0.38';
  return `<svg width="60" height="60" viewBox="0 0 64 64" aria-hidden="true" style="opacity:${op}">
    <defs><linearGradient id="bg-${badge.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c}" stop-opacity="0.35"/><stop offset="100%" stop-color="#0C4A6E"/></linearGradient></defs>
    <polygon points="32,4 56,18 56,46 32,60 8,46 8,18" fill="url(#bg-${badge.id})" stroke="${c}" stroke-width="2.5"/>
    <circle cx="32" cy="32" r="14" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.6"/>
    <path d="M24 32 l5 5 l11 -11" fill="none" stroke="${unlocked ? '#ffffff' : '#94A3B8'}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

export function avatarSvg(avatarId = 'diver', size = 56) {
  const av = STUDENT_AVATARS.find(a => a.id === avatarId) || STUDENT_AVATARS[0];
  const glyph =
    avatarId === 'engineer'
      ? `<rect x="20" y="25" width="24" height="16" rx="4" fill="${av.color}"/><path d="M25 25 v-5 h14 v5" stroke="#fff" stroke-width="2.5" fill="none"/>`
      : avatarId === 'sailor'
      ? `<path d="M16 38 L24 46 H40 L48 38 Z" fill="${av.color}"/><path d="M32 16 v20 l12 -10 Z" fill="#fff"/>`
      : avatarId === 'scientist'
      ? `<path d="M26 16 h12 v10 l9 16 a3 3 0 0 1 -3 4 H20 a3 3 0 0 1 -3 -4 l9 -16 Z" fill="${av.color}" opacity="0.9"/>`
      : `<circle cx="32" cy="30" r="13" fill="${av.color}"/><rect x="24" y="25" width="16" height="8" rx="3" fill="#0C4A6E"/>`;

  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#0F172A" stroke="${av.color}" stroke-width="2.5"/>${glyph}</svg>`;
}

export function alAqsaCrestSvg(size = 56) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="شعار جامعة الأقصى - كلية التربية - قسم الفيزياء"><circle cx="32" cy="32" r="29" fill="#0C4A6E" stroke="#FBBF24" stroke-width="2.2"/><circle cx="32" cy="32" r="24" fill="none" stroke="#2DD4BF" stroke-opacity="0.55" stroke-width="1"/><ellipse cx="32" cy="32" rx="18" ry="7" fill="none" stroke="#38BDF8" stroke-width="1.8" transform="rotate(35 32 32)"/><ellipse cx="32" cy="32" rx="18" ry="7" fill="none" stroke="#FBBF24" stroke-width="1.8" transform="rotate(-35 32 32)"/><circle cx="32" cy="32" r="4" fill="#FBBF24"/></svg>`;
}

export function computeDokStats(p) {
  const all = Object.values(p.attempts || {}).flat();
  const byDok = { 1: { ok: 0, total: 0 }, 2: { ok: 0, total: 0 }, 3: { ok: 0, total: 0 } };
  const flatQ = questions.flat();
  for (const att of all) {
    for (const item of att.items || []) {
      const q = flatQ.find(x => x.id === item.id);
      const dok = item.dok || q?.dok || 1;
      byDok[dok].total++;
      if (item.ok) byDok[dok].ok++;
    }
  }
  return [1, 2, 3].map(d => ({
    dok: d,
    total: byDok[d].total,
    pct: byDok[d].total ? Math.round((byDok[d].ok / byDok[d].total) * 100) : null
  }));
}

export function computeLessonAccuracy(p, lang = 'ar') {
  const all = Object.values(p.attempts || {}).flat();
  return lessons.map((l, i) => {
    const items = all.flatMap(a => a.items || []).filter(r => r.lesson === i);
    const pct = items.length ? Math.round((items.filter(x => x.ok).length / items.length) * 100) : null;
    const station = lang === 'en' ? EN_CONTENT.lessons[i]?.station || l.station : l.station;
    const title = lang === 'en' ? EN_CONTENT.lessons[i]?.title || l.title : l.title;
    return { i, station, title, pct, count: items.length };
  });
}

function assignmentTargetRoute(a) {
  if (typeof a === 'string') return 'journey';
  if (a.type === 'lesson') return String(a.target || '0').startsWith('cl-') ? `lesson/${a.target}` : `lesson/${a.target ?? 0}`;
  if (a.type === 'lab') return `labs/${a.target ?? 0}`;
  if (a.type === 'game') return `play/${String(a.target || '0-0').replace('-', '/')}`;
  if (a.type === 'quiz') return `quiz/${a.target || 'final'}`;
  return 'journey';
}

export function isAssignmentDone(p, a) {
  if (typeof a === 'string') return false;
  if (a.type === 'lesson') {
    if (String(a.target || '').startsWith('cl-')) return (p.completedCustomLessons || []).includes(a.target);
    return (p.stages?.[Number(a.target)]?.length || 0) === 5;
  }
  if (a.type === 'lab') return (p.records?.[Number(a.target)]?.length || 0) >= 3;
  if (a.type === 'game') return (p.games?.[a.target] || 0) > 0;
  if (a.type === 'quiz') {
    const atts = p.attempts?.[a.target] || [];
    const reqPass = a.passScore ?? 70;
    return atts.some(x => x.score >= reqPass);
  }
  return false;
}

export function renderStudentDashboard(p, helpers) {
  const {
    esc, link, action, signedIn, localNotice, completion, lessonDone, points,
    officialAttempts, average, percent, metrics, reportHtml, data, date, passed, lang = 'ar'
  } = helpers;
  const isEn = lang === 'en';

  const attempts = officialAttempts(p);
  const avgScore = average(attempts);
  const tier = masteryTier(avgScore, data.settings?.mastery, lang);
  const targets = metrics(p);
  const weak = targets.filter(t => t.score !== null && t.score < data.settings.pass).sort((a, b) => a.score - b.score);
  const lessonAcc = computeLessonAccuracy(p, lang);
  const weakLesson = lessonAcc.find(x => x.pct !== null && x.pct < data.settings.pass);
  const recommendedIdx = weakLesson?.i ?? weak[0]?.i ?? lessons.findIndex((_, i) => !lessonDone(p, i));
  const nextRoute = recommendedIdx >= 0 ? `lesson/${recommendedIdx}` : !passed(p, 'final') ? 'quiz/final' : 'games';

  const earnedBadges = computeStudentBadges(p, { lessonDone, passed, average, officialAttempts });
  const totalStars = Object.values(p.games || {}).reduce((acc, sc) => acc + (sc >= 26 ? 3 : sc >= 18 ? 2 : sc > 0 ? 1 : 0), 0);
  const studentClass = (data.classes || []).find(c => c.id === p.classId);

  const myAssignments = (data.assignments || []).filter(a => {
    if (typeof a === 'string') return true;
    if (a.scope === 'all' || !a.scope) return true;
    if (a.scope === 'class') return a.classId && a.classId === p.classId;
    if (a.scope === 'student') return a.studentId === data.active;
    return true;
  });

  const studyMins = Math.round((p.studySeconds || 0) / 60);
  const recentLog = (p.activityLog || []).slice(-6).reverse();

  return `
    <section class="page-banner">
      <div class="wrap row between">
        <div class="row">
          ${avatarSvg(p.avatar || 'diver', 72)}
          <div>
            <div class="eyebrow">${t('studBanner', lang)} · ${studentClass ? esc(studentClass.name) : (isEn ? 'Grade 10 Physics' : 'الصف العاشر الأساسي')}</div>
            <h1>${t('studWelcome', lang, { name: esc(p.name) })}</h1>
            <p>${isEn ? 'Current Mastery' : 'مستوى الإتقان الحالي'}: <b>${tier.label}</b> · ${isEn ? 'Stars' : 'النجوم المكتسبة'}: <b class="gold-text">★ ${totalStars}</b> · ${isEn ? 'Total Points' : 'مجموع النقاط'}: <b>${points(p)}</b></p>
          </div>
        </div>
        <div class="row">
          ${link(nextRoute, t('studContinue', lang), 'primary', 'arrow')}
          ${signedIn() ? action('logout', t('signOut', lang), 'small') : action('login', t('studSaveProfile', lang), 'small')}
        </div>
      </div>
    </section>

    <section class="wrap section stack">
      <div class="panel stack">
        <div class="row between">
          <div>
            ${localNotice()}
          </div>
          <form class="row" data-form="join-class" style="gap:8px">
            <input name="code" required maxlength="16" placeholder="${t('studJoinPh', lang)}" style="width:170px">
            <button class="btn small primary">${t('studJoinBtn', lang)}</button>
          </form>
        </div>

        <div class="row between">
          <h3>${t('studAvatarTitle', lang)}</h3>
          <div class="row">
            ${STUDENT_AVATARS.map(
              a =>
                `<button type="button" data-action="set-avatar-${a.id}" class="btn small ${
                  (p.avatar || 'diver') === a.id ? 'primary' : 'subtle'
                }">${isEn ? a.labelEn : a.label}</button>`
            ).join('')}
          </div>
        </div>

        <div class="stats">
          <div class="stat"><small>${isEn ? 'Unit Completion' : 'إنجاز الوحدة'}</small><b>${completion(p)}%</b></div>
          <div class="stat"><small>${isEn ? 'Completed Lessons' : 'الدروس المكتملة'}</small><b>${lessons.filter((_, i) => lessonDone(p, i)).length} / 3</b></div>
          <div class="stat"><small>${isEn ? 'Exam Average' : 'متوسط الاختبارات'}</small><b>${percent(avgScore)}</b></div>
          <div class="stat"><small>${isEn ? 'Games Completed' : 'الألعاب المنجزة'}</small><b>${Object.keys(p.games || {}).length} / 12</b></div>
          <div class="stat"><small>${isEn ? 'Lab Measurements' : 'التجارب والقياسات'}</small><b>${(p.records || []).flat().length}</b></div>
          <div class="stat"><small>${isEn ? 'Study Time' : 'الزمن المسجّل'}</small><b>${studyMins} ${isEn ? 'min' : 'دقيقة'}</b></div>
        </div>
        <div class="progress"><span style="width:${completion(p)}%"></span></div>
      </div>

      <!-- Interactive Learning Journey Map -->
      <article class="panel stack">
        <div class="row between">
          <h3>${t('studJourneyTitle', lang)}</h3>
          ${link(nextRoute, isEn ? 'Open Recommended Station' : 'انتقل للمحطة الموصى بها', 'small', 'compass')}
        </div>
        <div class="journey-map-track">
          ${lessons
            .map((l, i) => {
              const pct = Math.round((((p.stages?.[i]?.length || 0) + Number(Boolean(passed(p, `lesson-${i}`)))) / 6) * 100);
              const done = lessonDone(p, i);
              const stationName = isEn ? EN_CONTENT.lessons[i]?.station || l.station : l.station;
              return `
              <a class="journey-node ${done ? 'is-done' : pct > 0 ? 'is-active' : ''}" href="#/lesson/${i}">
                <span class="journey-step">${done ? '✓' : i + 1}</span>
                <b>${stationName}</b>
                <small class="muted">${pct}% ${isEn ? 'complete' : 'مكتمل'}</small>
              </a>`;
            })
            .join('')}
          <a class="journey-node ${passed(p, 'final') ? 'is-done' : ''}" href="#/quiz/final">
            <span class="journey-step">${passed(p, 'final') ? '★' : '4'}</span>
            <b>${isEn ? 'Final Exam' : 'الاختبار النهائي'}</b>
            <small class="muted">${passed(p, 'final') ? (isEn ? 'Passed' : 'تم الاجتياز') : (isEn ? 'Certificate Milestone' : 'الختام والشهادة')}</small>
          </a>
        </div>
        <div class="feedback">
          ${
            weak.length
              ? (isEn
                  ? `Smart guidance: review "${esc(weak[0].goal)}" at ${weak[0].station}, then run its lab simulation and games.`
                  : `توصية ذكية بناءً على نتائجك: راجع مفهوم «${esc(weak[0].goal)}» في محطة ${weak[0].station} وجرّب مختبرها والألعاب المرتبطة بها.`)
              : attempts.length
              ? (isEn
                  ? 'Strong balanced mastery! Challenge yourself with DOK 3 items or improve your boat payload record.'
                  : 'أداؤك متوازن ومتقدم! يمكنك تحدي نفسك في أسئلة DOK 3 أو تحسين رقمك في بناء القارب.')
              : (isEn
                  ? 'Start your journey by entering Station 1 "Pressure Depths" or the Virtual Lab.'
                  : 'ابدأ رحلتك بدخول المحطة الأولى «أعماق الضغط» أو المختبر الافتراضي.')
          }
        </div>
      </article>

      <!-- 3D Achievement Badges & Certificates -->
      <article class="panel stack">
        <div class="row between">
          <h3>${t('studBadgesTitle', lang)} (${earnedBadges.length} / ${ACHIEVEMENT_BADGES.length})</h3>
          <div class="row">
            ${lessons.map((l, i) => (lessonDone(p, i) ? link(`certificate/${i}`, `${isEn ? 'Cert:' : 'شهادة'} ${isEn ? EN_CONTENT.lessons[i].station : l.station}`, 'small', 'medal') : '')).join('')}
            ${earnedBadges.includes('fluids') ? link('certificate/final', isEn ? 'Final Unit Certificate' : 'الشهادة النهائية للوحدة', 'primary', 'medal') : ''}
          </div>
        </div>
        <div class="badges-3d-grid">
          ${ACHIEVEMENT_BADGES.map(b => {
            const unlocked = earnedBadges.includes(b.id);
            return `
            <div class="badge-3d-card ${unlocked ? 'is-unlocked' : 'is-locked'}">
              ${badge3dSvg(b, unlocked)}
              <div>
                <strong>${isEn ? b.titleEn : b.title}</strong>
                <small class="muted" style="display:block">${isEn ? b.descEn : b.desc}</small>
                <small class="${unlocked ? 'accent' : 'muted'}">${unlocked ? (isEn ? '✓ Unlocked' : '✓ تم الفتح') : (isEn ? 'In progress' : 'قيد التقدم')}</small>
              </div>
            </div>`;
          }).join('')}
        </div>
      </article>

      <div class="grid two">
        <article class="panel stack">
          <h3>${t('studTasksTitle', lang)} (${myAssignments.length})</h3>
          ${
            myAssignments.length
              ? myAssignments
                  .map(a => {
                    const obj = typeof a === 'string' ? { title: a, type: 'lesson', target: 0 } : a;
                    const done = isAssignmentDone(p, obj);
                    const modeLbl = obj.mode === 'remedial'
                      ? (isEn ? 'Remedial' : 'نشاط علاجي')
                      : obj.mode === 'enrichment'
                      ? (isEn ? 'Enrichment' : 'نشاط إثرائي')
                      : (isEn ? 'Class Task' : 'مهمة صفية');
                    return `
                    <div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line)">
                      <div>
                        <b>${esc(obj.title)}</b>
                        <small class="muted" style="display:block">${obj.dueDate ? `${isEn ? 'Due' : 'الموعد'}: ${esc(obj.dueDate)} · ` : ''}${modeLbl} · ${done ? (isEn ? '✓ Completed' : '✓ مكتمل') : (isEn ? 'Pending' : 'مطلوب التنفيذ')}</small>
                      </div>
                      ${link(assignmentTargetRoute(obj), done ? (isEn ? 'Review' : 'مراجعة') : (isEn ? 'Start' : 'ابدأ الآن'), done ? 'small' : 'primary')}
                    </div>`;
                  })
                  .join('')
              : `<p class="muted">${isEn ? 'No tasks assigned to you right now.' : 'لا توجد واجبات مخصصة لك حاليًا.'}</p>`
          }
        </article>

        <article class="panel stack">
          <h3>${t('studTeacherNotesTitle', lang)}</h3>
          ${p.teacherNote ? `<div class="feedback">${isEn ? 'Teacher Note' : 'ملاحظة المعلمة'}: ${esc(p.teacherNote)}</div>` : ''}
          ${(p.messages || []).slice(-5).reverse().map(m => `<p class="feedback">${esc(m)}</p>`).join('') || `<p class="muted">${isEn ? 'No new teacher messages yet.' : 'لا توجد رسائل خاصة جديدة من المعلمة.'}</p>`}
        </article>
      </div>

      <div class="grid two">
        <article class="panel stack">
          <h3>${t('studLogTitle', lang)}</h3>
          ${recentLog.length ? `<ul class="activity-list">${recentLog.map(item => `<li><span>${esc(item.label)}</span><small class="muted">${date(item.at)}</small></li>`).join('')}</ul>` : `<p class="muted">${isEn ? 'Your activity history will appear as you study and experiment.' : 'سيُعرض سجل أنشطتك أثناء الدراسة والتجريب.'}</p>`}
        </article>
        <article class="panel stack">
          <h3>${t('studAccTitle', lang)}</h3>
          ${lessonAcc
            .map(
              la => `
            <div class="stack" style="gap:4px">
              <div class="row between"><span>${la.station}</span><b>${la.pct === null ? '—' : la.pct + '%'}</b></div>
              <div class="progress"><span style="width:${la.pct || 0}%"></span></div>
            </div>`
            )
            .join('')}
        </article>
      </div>

      ${reportHtml}
    </section>`;
}

export function renderCertificatePage(id, { profile, lessons: allLessons, lessonDone, passed, esc, date, action, link, lang = 'ar' }) {
  const isEn = lang === 'en';
  const p = profile();
  const isFinal = id === 'final';
  const i = Number(id);
  const earned = isFinal
    ? allLessons.every((_, j) => lessonDone(p, j)) && passed(p, 'final')
    : allLessons[i] && lessonDone(p, i);

  if (!earned) {
    return `
      <section class="page-banner"><div class="wrap"><div class="eyebrow">${isEn ? 'Certificates & Badges' : 'الشهادات والشارات'}</div><h1>${isEn ? 'Certificate of Achievement' : 'شهادة الإنجاز'}</h1><p>${isEn ? 'Complete the lesson stages and pass the end-of-lesson exam to unlock your official certificate.' : 'أكمل مراحل الدرس واجتز الاختبار الختامي للحصول على الشهادة الرسمية.'}</p></div></section>
      <section class="wrap section">${link('student', isEn ? 'Return to Student Dashboard' : 'العودة إلى لوحة الطالب', 'primary')}</section>`;
  }

  const result = passed(p, isFinal ? 'final' : `lesson-${i}`);
  const earnedDate = Math.max(
    result.date,
    ...(isFinal ? allLessons.map((_, j) => p.completionDates?.[j] || 0) : [p.completionDates?.[i] || 0])
  );
  const certTitle = isFinal
    ? (isEn ? 'Complete Static Fluids Unit' : 'وحدة الموائع السكونية كاملة')
    : (isEn ? EN_CONTENT.lessons[i]?.title || allLessons[i].title : allLessons[i].title);
  const formattedDate = date(earnedDate);

  return `
    <section class="wrap section">
      <article class="certificate royal-cert stack" data-cert-name="${esc(p.name)}" data-cert-title="${esc(certTitle)}" data-cert-score="${result.score}" data-cert-date="${esc(formattedDate)}">
        <div class="row between cert-top">
          ${alAqsaCrestSvg(66)}
          <div class="cert-uni">
            <strong>${isEn ? 'Al-Aqsa University' : 'جامعة الأقصى'}</strong>
            <small>${isEn ? 'Faculty of Education · Physics Department' : 'كلية التربية · قسم الفيزياء'}</small>
          </div>
          <div class="cert-seal">${isEn ? 'Seal of Excellence' : 'شارة التفوق'}</div>
        </div>
        <div class="cert-eyebrow">${isEn ? `Certificate of Completion · ${isFinal ? 'Full Unit' : 'Learning Station'}` : `شهادة إتمام ${isFinal ? 'الوحدة الدراسية' : 'المحطة التعليمية'}`}</div>
        <h1>${t('siteName', lang)}</h1>
        <p class="cert-sub">${isEn ? 'This certificate is proudly awarded to' : 'تُمنح هذه الشهادة بكل فخر وتقدير إلى الطالب / الطالبة'}</p>
        <h2 class="cert-student">${esc(p.name)}</h2>
        <p class="cert-body">${isEn ? `For successfully completing <strong>${esc(certTitle)}</strong> with a score of <strong>${result.score}%</strong>` : `لإتمام متطلبات <strong>${esc(certTitle)}</strong> بنجاح وتفوّق وبدرجة <strong>${result.score}%</strong>`}</p>
        <p class="muted">${isEn ? 'Issue Date:' : 'تاريخ الإصدار:'} ${formattedDate}</p>
        <div class="row between cert-sigs">
          <div><b>${t('teacherRole', lang)}</b><div class="muted" style="font-size:.82rem">${teacher}</div></div>
          <div><b>${t('supervisorRole', lang)}</b><div class="muted" style="font-size:.82rem">${supervisor}</div></div>
        </div>
      </article>
      <div class="row no-print" style="margin-top:20px;justify-content:center">
        ${action('download-pdf', isEn ? 'Download PDF Certificate' : 'تنزيل الشهادة PDF', 'primary', 'medal')}
        ${action('print', isEn ? 'Print Certificate' : 'طباعة الشهادة', 'small')}
        ${link('student', t('studentDash', lang), 'subtle')}
      </div>
    </section>`;
}

export function downloadCertificatePdf({ studentName, certTitle, score, dateStr, lang = 'ar' }) {
  const isEn = lang === 'en';
  const W = 1600, H = 1130;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#071b2d';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fbfaf5';
  ctx.fillRect(54, 54, W - 108, H - 108);

  ctx.strokeStyle = '#c8963e';
  ctx.lineWidth = 8;
  ctx.strokeRect(72, 72, W - 144, H - 144);
  ctx.strokeStyle = '#0c3554';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(92, 92, W - 184, H - 184);

  ctx.fillStyle = '#09273f';
  ctx.fillRect(94, 94, W - 188, 130);

  ctx.direction = isEn ? 'ltr' : 'rtl';
  ctx.textAlign = 'center';

  ctx.fillStyle = '#f3cd7a';
  ctx.font = 'bold 34px Cairo, Arial, sans-serif';
  ctx.fillText(isEn ? 'Al-Aqsa University · Faculty of Education · Physics Department' : 'جامعة الأقصى · كلية التربية · قسم الفيزياء', W / 2, 152);
  ctx.fillStyle = '#bcecf5';
  ctx.font = '24px Cairo, Arial, sans-serif';
  ctx.fillText(isEn ? 'Static Fluids Universe — Grade 10 Physics' : 'عالم الموائع السكونية – الفيزياء للصف العاشر الأساسي', W / 2, 198);

  ctx.fillStyle = '#0b3554';
  ctx.font = 'bold 54px Cairo, Arial, sans-serif';
  ctx.fillText(isEn ? 'Certificate of Excellence' : 'شهادة تقدير وإتمام', W / 2, 325);

  ctx.strokeStyle = '#c8963e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 220, 355);
  ctx.lineTo(W / 2 + 220, 355);
  ctx.stroke();

  ctx.fillStyle = '#344f61';
  ctx.font = '30px Cairo, Arial, sans-serif';
  ctx.fillText(isEn ? 'This is to certify that the student:' : 'تشهد منصة عالم الموائع السكونية بأن الطالب / الطالبة:', W / 2, 435);

  ctx.fillStyle = '#006e67';
  ctx.font = 'bold 64px Cairo, Arial, sans-serif';
  ctx.fillText(studentName, W / 2, 535);

  ctx.fillStyle = '#18364a';
  ctx.font = '32px Cairo, Arial, sans-serif';
  ctx.fillText(isEn ? `Has successfully completed: ${certTitle}` : `قد أتمّ بنجاح متطلبات: ${certTitle}`, W / 2, 635);

  ctx.fillStyle = '#b47c22';
  ctx.font = 'bold 36px Cairo, Arial, sans-serif';
  ctx.fillText(isEn ? `Score: ${score}%   ·   Date: ${dateStr}` : `النتيجة المحققة: ${score}%   ·   التاريخ: ${dateStr}`, W / 2, 715);

  ctx.beginPath();
  ctx.arc(W / 2, 825, 52, 0, Math.PI * 2);
  ctx.fillStyle = '#09273f';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#d4a145';
  ctx.stroke();
  ctx.fillStyle = '#f3cd7a';
  ctx.font = 'bold 24px Cairo, Arial, sans-serif';
  ctx.fillText(isEn ? 'HONORS' : 'ممتاز', W / 2, 834);

  ctx.fillStyle = '#0b3554';
  ctx.font = 'bold 26px Cairo, Arial, sans-serif';
  ctx.fillText(teacher, W * 0.72, 955);
  ctx.fillText(supervisor, W * 0.28, 955);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const b64 = dataUrl.split(',')[1];
  const bin = atob(b64);
  const imgBytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) imgBytes[i] = bin.charCodeAt(i);

  const pageW = 841.89;
  const pageH = 595.28;
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;

  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let len = 0;
  const pushStr = s => { const u = enc.encode(s); chunks.push(u); len += u.length; };
  const pushBytes = u => { chunks.push(u); len += u.length; };
  const startObj = n => { offsets[n] = len; pushStr(`${n} 0 obj\n`); };

  pushStr('%PDF-1.4\n');
  startObj(1); pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  startObj(2); pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  startObj(3); pushStr(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);
  startObj(4); pushStr(`<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`);
  pushBytes(imgBytes); pushStr('\nendstream\nendobj\n');
  startObj(5); pushStr(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  const xrefPos = len;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let n = 1; n <= 5; n++) pushStr(String(offsets[n]).padStart(10, '0') + ' 00000 n \n');
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  const blob = new Blob(chunks, { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${isEn ? 'Certificate' : 'شهادة'}-${studentName.replace(/\s+/g, '-')}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
