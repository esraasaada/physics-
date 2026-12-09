// Student Dashboard, 3D-Styled Achievement Badges, Certificates & Genuine Arabic PDF Generator
import { lessons, teacher, supervisor, questions, gameNames } from './content.js';
import { masteryTier } from './quizzes.js';

export const STUDENT_AVATARS = [
  { id: 'diver', label: 'مستكشف الأعماق', color: '#53e6d4' },
  { id: 'engineer', label: 'مهندس باسكال', color: '#efbc65' },
  { id: 'sailor', label: 'ربّان أرخميدس', color: '#86b5ff' },
  { id: 'scientist', label: 'باحثة الفيزياء', color: '#b79eff' }
];

export const ACHIEVEMENT_BADGES = [
  { id: 'density', title: 'خبير الكثافة', desc: 'إتقان محطة ضغط السوائل والكثافة', color: '#53e6d4' },
  { id: 'buoyancy', title: 'بطل الطفو', desc: 'اجتياز أرخميدس أو بناء القارب الآمن', color: '#86b5ff' },
  { id: 'hydraulic', title: 'مهندس الهيدروليك', desc: 'إتمام محطة مبدأ باسكال وتطبيقاتها', color: '#efbc65' },
  { id: 'fluids', title: 'عالم الموائع', desc: 'إتمام الدروس الثلاثة والاختبار النهائي', color: '#6ef2b8' },
  { id: 'explorer', title: 'مستكشف المختبر', desc: 'تسجيل 3 قياسات في كل مختبر افتراضي', color: '#7be3f5' },
  { id: 'genius', title: 'عبقري الفيزياء', desc: 'تحقيق مستوى «متقدم» أو التفوق في DOK 3', color: '#c49eff' }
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
  const c = unlocked ? badge.color : '#4d6575';
  const op = unlocked ? '1' : '0.35';
  return `<svg width="60" height="60" viewBox="0 0 64 64" aria-hidden="true" style="opacity:${op}">
    <defs><linearGradient id="bg-${badge.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c}" stop-opacity="0.32"/><stop offset="100%" stop-color="#071f30"/></linearGradient></defs>
    <polygon points="32,4 56,18 56,46 32,60 8,46 8,18" fill="url(#bg-${badge.id})" stroke="${c}" stroke-width="2.5"/>
    <circle cx="32" cy="32" r="14" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.6"/>
    <path d="M24 32 l5 5 l11 -11" fill="none" stroke="${unlocked ? '#ffffff' : '#7b93a3'}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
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
      ? `<path d="M26 16 h12 v10 l9 16 a3 3 0 0 1 -3 4 H20 a3 3 0 0 1 -3 -4 l9 -16 Z" fill="${av.color}" opacity="0.88"/>`
      : `<circle cx="32" cy="30" r="13" fill="${av.color}"/><rect x="24" y="25" width="16" height="8" rx="3" fill="#071e2d"/>`;

  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#0c2a3e" stroke="${av.color}" stroke-width="2.5"/>${glyph}</svg>`;
}

export function alAqsaCrestSvg(size = 56) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="شعار جامعة الأقصى - كلية التربية - قسم الفيزياء"><circle cx="32" cy="32" r="29" fill="#082438" stroke="#efbc65" stroke-width="2.2"/><circle cx="32" cy="32" r="24" fill="none" stroke="#53e6d4" stroke-opacity="0.45" stroke-width="1"/><ellipse cx="32" cy="32" rx="18" ry="7" fill="none" stroke="#53e6d4" stroke-width="1.8" transform="rotate(35 32 32)"/><ellipse cx="32" cy="32" rx="18" ry="7" fill="none" stroke="#efbc65" stroke-width="1.8" transform="rotate(-35 32 32)"/><circle cx="32" cy="32" r="4" fill="#efbc65"/></svg>`;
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

export function computeLessonAccuracy(p) {
  const all = Object.values(p.attempts || {}).flat();
  return lessons.map((l, i) => {
    const items = all.flatMap(a => a.items || []).filter(r => r.lesson === i);
    const pct = items.length ? Math.round((items.filter(x => x.ok).length / items.length) * 100) : null;
    return { i, station: l.station, title: l.title, pct, count: items.length };
  });
}

function assignmentTargetRoute(a) {
  if (typeof a === 'string') return 'journey';
  if (a.type === 'lesson') return `lesson/${a.target ?? 0}`;
  if (a.type === 'lab') return `labs/${a.target ?? 0}`;
  if (a.type === 'game') return `play/${String(a.target || '0-0').replace('-', '/')}`;
  if (a.type === 'quiz') return `quiz/${a.target || 'final'}`;
  return 'journey';
}

function isAssignmentDone(p, a) {
  if (typeof a === 'string') return false;
  if (a.type === 'lesson') return (p.stages?.[Number(a.target)]?.length || 0) === 5;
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
    officialAttempts, average, percent, metrics, reportHtml, data, date, passed
  } = helpers;

  const attempts = officialAttempts(p);
  const avgScore = average(attempts);
  const tier = masteryTier(avgScore, data.settings?.mastery);
  const targets = metrics(p);
  const weak = targets.filter(t => t.score !== null && t.score < data.settings.pass).sort((a, b) => a.score - b.score);
  const lessonAcc = computeLessonAccuracy(p);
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
            <div class="eyebrow">لوحة الطالب التفاعلية · ${studentClass ? esc(studentClass.name) : 'الصف العاشر الأساسي'}</div>
            <h1>مرحبًا، ${esc(p.name)}</h1>
            <p>مستوى الإتقان الحالي: <b>${tier.label}</b> · النجوم المكتسبة: <b class="gold-text">★ ${totalStars}</b> · مجموع النقاط: <b>${points(p)}</b></p>
          </div>
        </div>
        <div class="row">
          ${link(nextRoute, 'أكمل رحلتك التعليمية', 'primary', 'arrow')}
          ${signedIn() ? action('logout', 'تسجيل الخروج', 'small') : action('login', 'تسجيل / حفظ ملفي', 'small')}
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
            <input name="code" required maxlength="16" placeholder="رمز الشعبة للانضمام" style="width:170px">
            <button class="btn small primary">انضم للصف</button>
          </form>
        </div>

        <div class="row between">
          <h3>اختر شخصيتك الكرتونية</h3>
          <div class="row">
            ${STUDENT_AVATARS.map(
              a =>
                `<button type="button" data-action="set-avatar-${a.id}" class="btn small ${
                  (p.avatar || 'diver') === a.id ? 'primary' : 'subtle'
                }">${a.label}</button>`
            ).join('')}
          </div>
        </div>

        <div class="stats">
          <div class="stat"><small>إنجاز الوحدة</small><b>${completion(p)}%</b></div>
          <div class="stat"><small>الدروس المكتملة</small><b>${lessons.filter((_, i) => lessonDone(p, i)).length} / 3</b></div>
          <div class="stat"><small>متوسط الاختبارات</small><b>${percent(avgScore)}</b></div>
          <div class="stat"><small>الألعاب المنجزة</small><b>${Object.keys(p.games || {}).length} / 12</b></div>
          <div class="stat"><small>التجارب والقياسات</small><b>${(p.records || []).flat().length}</b></div>
          <div class="stat"><small>الزمن المسجّل</small><b>${studyMins} دقيقة</b></div>
        </div>
        <div class="progress"><span style="width:${completion(p)}%"></span></div>
      </div>

      <!-- Interactive Learning Journey Map -->
      <article class="panel stack">
        <div class="row between">
          <h3>خريطة الرحلة التعليمية</h3>
          ${link(nextRoute, 'انتقل للمحطة الموصى بها', 'small', 'compass')}
        </div>
        <div class="journey-map-track">
          ${lessons
            .map((l, i) => {
              const pct = Math.round((((p.stages?.[i]?.length || 0) + Number(Boolean(passed(p, `lesson-${i}`)))) / 6) * 100);
              const done = lessonDone(p, i);
              return `
              <a class="journey-node ${done ? 'is-done' : pct > 0 ? 'is-active' : ''}" href="#/lesson/${i}">
                <span class="journey-step">${done ? '✓' : i + 1}</span>
                <b>${l.station}</b>
                <small class="muted">${pct}% مكتمل</small>
              </a>`;
            })
            .join('')}
          <a class="journey-node ${passed(p, 'final') ? 'is-done' : ''}" href="#/quiz/final">
            <span class="journey-step">${passed(p, 'final') ? '★' : '4'}</span>
            <b>الاختبار النهائي</b>
            <small class="muted">${passed(p, 'final') ? 'تم الاجتياز' : 'الختام والشهادة'}</small>
          </a>
        </div>
        <div class="feedback">
          ${
            weak.length
              ? `توصية ذكية بناءً على نتائجك: راجع مفهوم «${esc(weak[0].goal)}» في محطة ${weak[0].station} وجرّب مختبرها والألعاب المرتبطة بها.`
              : attempts.length
              ? 'أداؤك متوازن ومتقدم! يمكنك تحدي نفسك في أسئلة DOK 3 أو تحسين رقمك في بناء القارب.'
              : 'ابدأ رحلتك بدخول المحطة الأولى «أعماق الضغط» أو المختبر الافتراضي.'
          }
        </div>
      </article>

      <!-- 3D Achievement Badges & Certificates -->
      <article class="panel stack">
        <div class="row between">
          <h3>شارات الإنجاز ثلاثية الأبعاد والشهادات (${earnedBadges.length} / ${ACHIEVEMENT_BADGES.length})</h3>
          <div class="row">
            ${lessons.map((l, i) => (lessonDone(p, i) ? link(`certificate/${i}`, `شهادة ${l.station}`, 'small', 'medal') : '')).join('')}
            ${earnedBadges.includes('fluids') ? link('certificate/final', 'الشهادة النهائية للوحدة', 'primary', 'medal') : ''}
          </div>
        </div>
        <div class="badges-3d-grid">
          ${ACHIEVEMENT_BADGES.map(b => {
            const unlocked = earnedBadges.includes(b.id);
            return `
            <div class="badge-3d-card ${unlocked ? 'is-unlocked' : 'is-locked'}">
              ${badge3dSvg(b, unlocked)}
              <div>
                <strong>${b.title}</strong>
                <small class="muted" style="display:block">${b.desc}</small>
                <small class="${unlocked ? 'accent' : 'muted'}">${unlocked ? '✓ تم الفتح' : 'قيد التقدم'}</small>
              </div>
            </div>`;
          }).join('')}
        </div>
      </article>

      <div class="grid two">
        <!-- Assignments & Tasks -->
        <article class="panel stack">
          <h3>الواجبات والمهام المطلوبة (${myAssignments.length})</h3>
          ${
            myAssignments.length
              ? myAssignments
                  .map(a => {
                    const obj = typeof a === 'string' ? { title: a, type: 'lesson', target: 0 } : a;
                    const done = isAssignmentDone(p, obj);
                    return `
                    <div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line)">
                      <div>
                        <b>${esc(obj.title)}</b>
                        <small class="muted" style="display:block">${obj.dueDate ? `الموعد: ${esc(obj.dueDate)} · ` : ''}${obj.mode === 'remedial' ? 'نشاط علاجي' : obj.mode === 'enrichment' ? 'نشاط إثرائي' : 'مهمة صفية'} · ${done ? '✓ مكتمل' : 'مطلوب التنفيذ'}</small>
                      </div>
                      ${link(assignmentTargetRoute(obj), done ? 'مراجعة' : 'ابدأ الآن', done ? 'small' : 'primary')}
                    </div>`;
                  })
                  .join('')
              : '<p class="muted">لا توجد واجبات مخصصة لك حاليًا.</p>'
          }
        </article>

        <!-- Teacher Feedback & Messages -->
        <article class="panel stack">
          <h3>توجيهات المعلمة والتنبيهات</h3>
          ${p.teacherNote ? `<div class="feedback">ملاحظة المعلمة: ${esc(p.teacherNote)}</div>` : ''}
          ${(p.messages || []).slice(-5).reverse().map(m => `<p class="feedback">${esc(m)}</p>`).join('') || '<p class="muted">لا توجد رسائل خاصة جديدة من المعلمة.</p>'}
        </article>
      </div>

      <div class="grid two">
        <article class="panel stack">
          <h3>سجل النشاط الأخير</h3>
          ${recentLog.length ? `<ul class="activity-list">${recentLog.map(item => `<li><span>${esc(item.label)}</span><small class="muted">${date(item.at)}</small></li>`).join('')}</ul>` : '<p class="muted">سيُعرض سجل أنشطتك أثناء الدراسة والتجريب.</p>'}
        </article>
        <article class="panel stack">
          <h3>دقة الإجابات حسب المحطة</h3>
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

export function renderCertificatePage(id, { profile, lessons, lessonDone, passed, esc, date, action, link }) {
  const p = profile();
  const isFinal = id === 'final';
  const i = Number(id);
  const earned = isFinal
    ? lessons.every((_, j) => lessonDone(p, j)) && passed(p, 'final')
    : lessons[i] && lessonDone(p, i);

  if (!earned) {
    return `
      <section class="page-banner"><div class="wrap"><div class="eyebrow">الشهادات والشارات</div><h1>شهادة الإنجاز</h1><p>أكمل مراحل الدرس واجتز الاختبار الختامي للحصول على الشهادة الرسمية.</p></div></section>
      <section class="wrap section">${link('student', 'العودة إلى لوحة الطالب', 'primary')}</section>`;
  }

  const result = passed(p, isFinal ? 'final' : `lesson-${i}`);
  const earnedDate = Math.max(
    result.date,
    ...(isFinal ? lessons.map((_, j) => p.completionDates?.[j] || 0) : [p.completionDates?.[i] || 0])
  );
  const certTitle = isFinal ? 'وحدة الموائع السكونية كاملة' : lessons[i].title;
  const formattedDate = date(earnedDate);

  return `
    <section class="wrap section">
      <article class="certificate royal-cert stack" data-cert-name="${esc(p.name)}" data-cert-title="${esc(certTitle)}" data-cert-score="${result.score}" data-cert-date="${esc(formattedDate)}">
        <div class="row between cert-top">
          ${alAqsaCrestSvg(66)}
          <div class="cert-uni">
            <strong>جامعة الأقصى</strong>
            <small>كلية التربية · قسم الفيزياء</small>
          </div>
          <div class="cert-seal">شارة التفوق</div>
        </div>
        <div class="cert-eyebrow">شهادة إتمام ${isFinal ? 'الوحدة الدراسية' : 'المحطة التعليمية'}</div>
        <h1>عالم الموائع السكونية</h1>
        <p class="cert-sub">تُمنح هذه الشهادة بكل فخر وتقدير إلى الطالب / الطالبة</p>
        <h2 class="cert-student">${esc(p.name)}</h2>
        <p class="cert-body">لإتمام متطلبات <strong>${esc(certTitle)}</strong> بنجاح وتفوّق وبدرجة <strong>${result.score}%</strong></p>
        <p class="muted">تاريخ الإصدار: ${formattedDate}</p>
        <div class="row between cert-sigs">
          <div><b>${teacher}</b></div>
          <div><b>${supervisor}</b></div>
        </div>
      </article>
      <div class="row no-print" style="margin-top:20px;justify-content:center">
        ${action('download-pdf', 'تنزيل الشهادة PDF', 'primary', 'medal')}
        ${action('print', 'طباعة الشهادة', 'small')}
        ${link('student', 'لوحة الطالب', 'subtle')}
      </div>
    </section>`;
}

export function downloadCertificatePdf({ studentName, certTitle, score, dateStr }) {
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

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';

  ctx.fillStyle = '#f3cd7a';
  ctx.font = 'bold 34px Cairo, Arial, sans-serif';
  ctx.fillText('جامعة الأقصى · كلية التربية · قسم الفيزياء', W / 2, 152);
  ctx.fillStyle = '#bcecf5';
  ctx.font = '24px Cairo, Arial, sans-serif';
  ctx.fillText('عالم الموائع السكونية – الفيزياء للصف العاشر الأساسي', W / 2, 198);

  ctx.fillStyle = '#0b3554';
  ctx.font = 'bold 54px Cairo, Arial, sans-serif';
  ctx.fillText('شهادة تقدير وإتمام', W / 2, 325);

  ctx.strokeStyle = '#c8963e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 220, 355);
  ctx.lineTo(W / 2 + 220, 355);
  ctx.stroke();

  ctx.fillStyle = '#344f61';
  ctx.font = '30px Cairo, Arial, sans-serif';
  ctx.fillText('تشهد منصة عالم الموائع السكونية بأن الطالب / الطالبة:', W / 2, 435);

  ctx.fillStyle = '#006e67';
  ctx.font = 'bold 64px Cairo, Arial, sans-serif';
  ctx.fillText(studentName, W / 2, 535);

  ctx.fillStyle = '#18364a';
  ctx.font = '32px Cairo, Arial, sans-serif';
  ctx.fillText(`قد أتمّ بنجاح متطلبات: ${certTitle}`, W / 2, 635);

  ctx.fillStyle = '#b47c22';
  ctx.font = 'bold 36px Cairo, Arial, sans-serif';
  ctx.fillText(`النتيجة المحققة: ${score}%   ·   التاريخ: ${dateStr}`, W / 2, 715);

  ctx.beginPath();
  ctx.arc(W / 2, 825, 52, 0, Math.PI * 2);
  ctx.fillStyle = '#09273f';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#d4a145';
  ctx.stroke();
  ctx.fillStyle = '#f3cd7a';
  ctx.font = 'bold 24px Cairo, Arial, sans-serif';
  ctx.fillText('ممتاز', W / 2, 834);

  ctx.fillStyle = '#0b3554';
  ctx.font = 'bold 28px Cairo, Arial, sans-serif';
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
  a.download = `شهادة-${studentName.replace(/\s+/g, '-')}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
