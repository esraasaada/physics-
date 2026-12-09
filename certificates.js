// Dashboards, Smart Recommendations, Certificates & Genuine Arabic PDF Generator
import { lessons, teacher, supervisor, questions, finalQuestions, gameNames } from './content.js';

export const STUDENT_AVATARS = [
  { id: 'diver', label: 'مستكشف الأعماق', color: '#53e6d4' },
  { id: 'engineer', label: 'مهندس باسكال', color: '#efbc65' },
  { id: 'sailor', label: 'ربّان أرخميدس', color: '#86b5ff' },
  { id: 'scientist', label: 'باحثة الفيزياء', color: '#b79eff' }
];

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
      const dok = q?.dok || 1;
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

export function renderStudentDashboard(p, helpers) {
  const {
    esc, link, action, signedIn, localNotice, completion, lessonDone, points,
    officialAttempts, average, percent, metrics, reportHtml, data, date
  } = helpers;

  const attempts = officialAttempts(p);
  const targets = metrics(p);
  const weak = targets.filter(t => t.score !== null && t.score < data.settings.pass).sort((a, b) => a.score - b.score);
  const lessonAcc = computeLessonAccuracy(p);
  const weakLesson = lessonAcc.find(x => x.pct !== null && x.pct < data.settings.pass);
  const recommendedIdx = weakLesson?.i ?? weak[0]?.i ?? lessons.findIndex((_, i) => !lessonDone(p, i));

  const badges = lessons.flatMap((_, i) => (lessonDone(p, i) ? [['مستكشف الضغط', 'عبقري باسكال', 'مهندس الطفو'][i]] : []));
  if (p.records.every(r => r.length >= 3)) badges.push('خبير المختبر');
  if (Object.keys(p.games || {}).length >= 6) badges.push('بطل التحديات');
  if (lessons.every((_, i) => lessonDone(p, i)) && (p.attempts.final || []).some(a => a.passed)) {
    badges.push('عالم الموائع السكونية');
  }

  const labRecLink =
    weakLesson?.i === 0
      ? link('labs/0', 'توصية: راجع مختبر ضغط السوائل', 'small', 'flask')
      : weakLesson?.i === 1
      ? link('labs/1', 'توصية: راجع مختبر المكبس الهيدروليكي', 'small', 'flask')
      : weakLesson?.i === 2
      ? link('labs/2', 'توصية: راجع مختبر أرخميدس والطفو', 'small', 'flask')
      : '';

  const lastVisited = p.lastLesson !== undefined && lessons[p.lastLesson] ? lessons[p.lastLesson] : null;
  const recentLog = (p.activityLog || []).slice(-6).reverse();

  return `
    <section class="page-banner">
      <div class="wrap row between">
        <div class="row">
          ${avatarSvg(p.avatar || 'diver', 68)}
          <div>
            <div class="eyebrow">لوحة الطالب الذكية</div>
            <h1>مرحبًا، ${esc(p.name)}</h1>
            <p>الصف العاشر الأساسي · المنهاج الفلسطيني · جامعة الأقصى</p>
          </div>
        </div>
        <div class="row">
          ${lastVisited ? link(`lesson/${p.lastLesson}`, `استأنف: ${lastVisited.station}`, 'primary', 'arrow') : link(recommendedIdx < 0 ? 'tests' : `lesson/${recommendedIdx}`, 'تابع رحلتك', 'primary', 'arrow')}
          ${signedIn() ? action('logout', 'تسجيل الخروج', 'small') : action('login', 'احفظ ملفك محليًا', 'small')}
        </div>
      </div>
    </section>

    <section class="wrap section">
      <div class="panel stack">
        ${localNotice()}
        <div class="row between">
          <h3>الصورة الرمزية</h3>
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
          <div class="stat"><small>متوسط الاختبارات</small><b>${percent(average(attempts))}</b></div>
          <div class="stat"><small>الألعاب المنجزة</small><b>${Object.keys(p.games || {}).length} / 12</b></div>
          <div class="stat"><small>التجارب والقياسات</small><b>${p.records.flat().length}</b></div>
          <div class="stat"><small>مجموع النقاط</small><b>${points(p)}</b></div>
        </div>
        <div class="progress"><span style="width:${completion(p)}%"></span></div>
        <div class="row between">
          <p>${
            weak.length
              ? `توصية ذكية بناءً على إجاباتك: راجع «${weak[0].goal}» في محطة ${weak[0].station}.`
              : attempts.length
              ? 'أداؤك متوازن وممتاز! واصل إكمال المحطات والتحديات.'
              : 'ابدأ باختبار التعلم القبلي أو المختبر الافتراضي لتتبع تقدمك تلقائيًا.'
          }</p>
          ${labRecLink}
        </div>
      </div>

      <div class="grid two" style="margin-top:18px">
        <article class="panel stack">
          <h3>الشارات والشهادات</h3>
          <div class="row">
            ${badges.map(b => `<span class="pill gold-text">${b}</span>`).join('') || '<p class="muted">أكمل الدروس والتجارب لفتح شارات الإنجاز.</p>'}
          </div>
          <div class="row">
            ${lessons.map((l, i) => (lessonDone(p, i) ? link(`certificate/${i}`, `شهادة ${l.station}`, 'small', 'medal') : '')).join('')}
            ${badges.includes('عالم الموائع السكونية') ? link('certificate/final', 'الشهادة النهائية للوحدة', 'primary', 'medal') : ''}
          </div>
        </article>
        <article class="panel stack">
          <h3>رسائل المعلمة والواجبات</h3>
          ${(p.messages || []).map(m => `<p class="feedback">${esc(m)}</p>`).join('') || '<p class="muted">لا توجد رسائل خاصة حتى الآن.</p>'}
          ${data.assignments.map(a => `<p>• واجب: ${esc(a)}</p>`).join('') || '<p class="muted">لا توجد واجبات إضافية حاليًا.</p>'}
        </article>
      </div>

      <div class="grid two" style="margin-top:18px">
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

export function renderTeacherDashboard({
  teacherSession, selectedStudent, serverMode, serverProfiles, data,
  esc, action, completion, officialAttempts, average, percent, metrics, reportHtml, passed
}) {
  const storageBanner = serverMode
    ? `<div class="feedback">متصل بخادم المنصة: البيانات محفوظة على الخادم ويمكن متابعة ملفات الطلاب المسجّلة.</div>`
    : `<div class="feedback">وضع العرض المحلي (Local Browser Storage): تحفظ بيانات الحسابات والدرجات في متصفح هذا الجهاز فقط، وليست قاعدة بيانات سحابية مشتركة عبر الإنترنت. يمكن ربط قاعدة بيانات سحابية أو خادم API لجمع بيانات الصف مركزيًا.</div>`;

  if (!teacherSession) {
    return `
      <section class="page-banner">
        <div class="wrap">
          <div class="eyebrow">الإدارة الأكاديمية · جامعة الأقصى</div>
          <h1>لوحة تحكم المعلمة علا مجدي أبو سعادة</h1>
          <p>${supervisor}</p>
        </div>
      </section>
      <section class="wrap section">
        <div class="panel stack">
          ${storageBanner}
          <p>تتطلب لوحة المعلمة رمز دخول لحماية بيانات الطلاب وإعدادات الاختبارات.</p>
          ${action('teacher-login', serverMode || data.teacherPin ? 'تسجيل دخول المعلمة' : 'إنشاء رمز حماية للوحة المعلمة', 'primary', 'user')}
        </div>
      </section>`;
  }

  const group = serverMode ? serverProfiles : data.profiles;
  const profiles = Object.entries(group);
  const p = group[selectedStudent];
  const aggregate = profiles.flatMap(([, st]) => officialAttempts(st));
  const dokStats = p ? computeDokStats(p) : [];
  const pMetrics = p ? metrics(p) : [];
  const strengths = pMetrics.filter(m => m.score !== null && m.score >= data.settings.pass);
  const weaknesses = pMetrics.filter(m => m.score !== null && m.score < data.settings.pass);

  return `
    <section class="page-banner">
      <div class="wrap row between">
        <div>
          <div class="eyebrow">الإدارة التعليمية</div>
          <h1>لوحة تحكم المعلمة علا مجدي أبو سعادة</h1>
          <p>متابعة تقدم الطلاب، تقارير DOK، إدارة الواجبات، وبنك الأسئلة.</p>
        </div>
        <div class="row">
          ${action('class-csv', 'تصدير نتائج الصف CSV', 'small')}
          ${action('print', 'طباعة التقرير', 'small')}
          ${action('teacher-logout', 'قفل اللوحة', 'small')}
        </div>
      </div>
    </section>

    <section class="wrap section">
      <div class="panel stack">
        ${storageBanner}
        <div class="stats">
          <div class="stat"><small>عدد الطلاب</small><b>${profiles.length}</b></div>
          <div class="stat"><small>متوسط الاختبارات</small><b>${percent(average(aggregate))}</b></div>
          <div class="stat"><small>إجمالي القياسات</small><b>${profiles.reduce((n, [, s]) => n + s.records.flat().length, 0)}</b></div>
          <div class="stat"><small>الألعاب المنجزة</small><b>${profiles.reduce((n, [, s]) => n + Object.keys(s.games || {}).length, 0)}</b></div>
        </div>
        ${
          profiles.length
            ? `<div class="scroller"><table><thead><tr><th>اسم الطالب</th><th>الدروس المكتملة</th><th>إكمال الوحدة</th><th>متوسط العلامات</th><th>الألعاب</th><th>عرض التقرير</th></tr></thead><tbody>${profiles
                .map(
                  ([id, st]) => `
                <tr>
                  <td>${esc(st.name)}</td>
                  <td>${lessons.filter((_, idx) => (st.stages?.[idx]?.length || 0) === 5 && passed(st, `lesson-${idx}`)).length} / 3</td>
                  <td>${completion(st)}%</td>
                  <td>${percent(average(officialAttempts(st)))}</td>
                  <td>${Object.keys(st.games || {}).length} / 12</td>
                  <td>${action('show-student-' + id, 'التقرير التفصيلي', 'small')}</td>
                </tr>`
                )
                .join('')}</tbody></table></div>`
            : '<p class="muted">لا توجد ملفات طلاب مسجلة بعد على هذا الجهاز.</p>'
        }
      </div>

      ${
        p
          ? `<div class="panel stack" style="margin-top:18px">
              <div class="row between">
                <h2>تقرير الطالب: ${esc(p.name)}</h2>
                <span class="pill">إكمال الوحدة: ${completion(p)}%</span>
              </div>
              <div class="stats">
                ${lessons.map((l, idx) => `<div class="stat"><small>${l.station}</small><b>${Math.round((((p.stages?.[idx]?.length || 0) + Number(Boolean(passed(p, `lesson-${idx}`)))) / 6) * 100)}%</b></div>`).join('')}
                ${dokStats.map(d => `<div class="stat"><small>مستوى DOK ${d.dok}</small><b>${d.pct === null ? '—' : d.pct + '%'}</b></div>`).join('')}
              </div>
              <div class="grid two">
                <div class="panel inner-detail stack">
                  <b>نقاط القوة</b>
                  ${strengths.length ? strengths.map(s => `<p class="accent">✓ ${s.station}: ${s.goal} (${s.score}%)</p>`).join('') : '<p class="muted">تظهر بعد اجتياز الأهداف.</p>'}
                </div>
                <div class="panel inner-detail stack">
                  <b>جوانب تحتاج دعمًا وتوصيات</b>
                  ${weaknesses.length ? weaknesses.map(w => `<p class="gold-text">• ${w.station}: ${w.goal} (${w.score}%)</p>`).join('') : '<p class="muted">لا توجد نقاط ضعف مسجّلة حاليًا.</p>'}
                </div>
              </div>
              <form data-form="teacher-message" class="stack">
                <label class="field">توصيات المعلمة (خاصة بالملف)<textarea name="note" maxlength="800">${esc(p.teacherNote)}</textarea></label>
                <label class="field">رسالة تشجيع تظهر للطالب<input name="message" maxlength="250" placeholder="أحسنت! واصل التقدم في مختبر أرخميدس..."></label>
                <button class="btn primary">حفظ الملاحظة وإرسال التشجيع</button>
              </form>
              <details>
                <summary>تفاصيل الألعاب والمختبرات</summary>
                ${p.records.map((r, i) => `<p>${lessons[i].station}: ${r.length} قياسًا مخبريًا</p>`).join('')}
                ${Object.entries(p.games || {}).map(([gid, score]) => {
                  const [gi, gj] = gid.split('-');
                  return `<p>${gameNames[gi]?.[gj] || gid}: ${score} نقطة</p>`;
                }).join('') || '<p class="muted">لم يكمل ألعابًا بعد.</p>'}
              </details>
            </div>${reportHtml}`
          : ''
      }

      <div class="grid two" style="margin-top:18px">
        <form class="panel stack" data-form="settings">
          <h3>إعدادات الاختبارات والنجاح</h3>
          <label><input type="checkbox" name="open" ${data.settings.open ? 'checked' : ''}> الاختبارات الرسمية مفتوحة</label>
          <label class="field">عدد المحاولات المسموحة<input type="number" name="attempts" required min="1" max="20" value="${data.settings.attempts}"></label>
          <label class="field">درجة النجاح (%)<input type="number" name="pass" required min="1" max="100" value="${data.settings.pass}"></label>
          <button class="btn primary">حفظ الإعدادات</button>
        </form>
        <form class="panel stack" data-form="assignment">
          <h3>إدارة الواجبات</h3>
          ${data.assignments.map((a, i) => `<div class="row between"><span>${esc(a)}</span>${action('remove-assignment-' + i, 'حذف', 'small')}</div>`).join('')}
          <label class="field">أضف واجبًا جديدًا<input required name="title" maxlength="150" placeholder="حل ورقة عمل مبدأ باسكال..."></label>
          <button class="btn primary">أضف الواجب</button>
        </form>
      </div>

      <details class="panel" style="margin-top:18px">
        <summary>إدارة بنك الأسئلة (${questions.flat().length} سؤالًا)</summary>
        ${questions
          .flat()
          .map(
            q => `
          <div class="row between" style="padding-block:7px;border-bottom:1px solid var(--line)">
            <span>${esc(data.settings.custom?.[q.id]?.prompt || q.prompt)}</span>
            <div class="row">
              ${action('edit-question-' + q.id, 'تحرير', 'small')}
              ${finalQuestions.includes(q) ? '<small class="muted">ضمن النهائي</small>' : action('toggle-question-' + q.id, data.settings.hidden.includes(q.id) ? 'تفعيل' : 'تعطيل', 'small')}
            </div>
          </div>`
          )
          .join('')}
      </details>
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

// Genuine high-DPI Arabic PDF generator (renders shaped RTL Arabic on Canvas -> valid PDF 1.4 binary)
export function downloadCertificatePdf({ studentName, certTitle, score, dateStr }) {
  const W = 1600, H = 1130;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Royal Navy & White & Gold certificate background
  ctx.fillStyle = '#071b2d';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#fbfaf5';
  ctx.fillRect(54, 54, W - 108, H - 108);

  // Double gold & navy borders
  ctx.strokeStyle = '#c8963e';
  ctx.lineWidth = 8;
  ctx.strokeRect(72, 72, W - 144, H - 144);
  ctx.strokeStyle = '#0c3554';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(92, 92, W - 184, H - 184);

  // Header band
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

  // Certificate Title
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

  // Student Name
  ctx.fillStyle = '#006e67';
  ctx.font = 'bold 64px Cairo, Arial, sans-serif';
  ctx.fillText(studentName, W / 2, 535);

  ctx.fillStyle = '#18364a';
  ctx.font = '32px Cairo, Arial, sans-serif';
  ctx.fillText(`قد أتمّ بنجاح متطلبات: ${certTitle}`, W / 2, 635);

  ctx.fillStyle = '#b47c22';
  ctx.font = 'bold 36px Cairo, Arial, sans-serif';
  ctx.fillText(`النتيجة المحققة: ${score}%   ·   التاريخ: ${dateStr}`, W / 2, 715);

  // Gold Emblem Seal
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

  // Signatures at bottom
  ctx.fillStyle = '#0b3554';
  ctx.font = 'bold 28px Cairo, Arial, sans-serif';
  ctx.fillText(teacher, W * 0.72, 955);
  ctx.fillText(supervisor, W * 0.28, 955);

  // Encode JPEG into minimal valid PDF 1.4
  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const b64 = dataUrl.split(',')[1];
  const bin = atob(b64);
  const imgBytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) imgBytes[i] = bin.charCodeAt(i);

  const pageW = 841.89; // A4 landscape points
  const pageH = 595.28;
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;

  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let len = 0;
  const pushStr = s => {
    const u = enc.encode(s);
    chunks.push(u);
    len += u.length;
  };
  const pushBytes = u => {
    chunks.push(u);
    len += u.length;
  };
  const startObj = n => {
    offsets[n] = len;
    pushStr(`${n} 0 obj\n`);
  };

  pushStr('%PDF-1.4\n');
  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  startObj(2);
  pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  startObj(3);
  pushStr(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);

  startObj(4);
  pushStr(`<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`);
  pushBytes(imgBytes);
  pushStr('\nendstream\nendobj\n');

  startObj(5);
  pushStr(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  const xrefPos = len;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let n = 1; n <= 5; n++) {
    pushStr(String(offsets[n]).padStart(10, '0') + ' 00000 n \n');
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  const blob = new Blob(chunks, { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `شهادة-${studentName.replace(/\s+/g, '-')}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
