// Comprehensive Teacher Dashboard: Overview KPIs, Classes & Join Codes, Student Profiles,
// 4-Tier Mastery Analytics, Concept Heatmap, Assignments, Question Bank + Custom Quiz Builder,
// Reports (PDF/CSV/JSON Backup), and Notification Center.
import { lessons, supervisor, questions, finalQuestions, gameNames } from './content.js';
import { masteryTier, getAllQuestions } from './quizzes.js';
import { computeDokStats, computeStudentBadges, ACHIEVEMENT_BADGES } from './certificates.js';

export function renderTeacherDashboard(ctx) {
  const {
    teacherSession, selectedStudent, serverMode, serverProfiles, data,
    teacherTab = 'overview', teacherSearch = '', teacherClassFilter = 'all', teacherTierFilter = 'all',
    esc, action, completion, officialAttempts, average, percent, metrics, reportHtml, passed, date, points
  } = ctx;

  const storageBanner = serverMode
    ? `<div class="feedback">متصل بخادم المنصة: يتم حفظ وتزامن حسابات الطلبة ونتائجهم مركزيًا.</div>`
    : `<div class="feedback">وضع التدريب المحلي على هذا المتصفح (Local Storage): تعمل المنصة بالكامل دون خادم ومتوافقة مع GitHub Pages. لحفظ بيانات الصف ونقلها بين الأجهزة يمكنك تصدير واستيراد نسخة صفية بصيغة JSON أو CSV من تبويب «الصفوف والطلبة».</div>`;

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
          <p>تتطلب لوحة المعلمة رمز دخول لحماية بيانات الطلبة، وإدارة الصفوف، وبنك الأسئلة، والاختبارات.</p>
          ${action('teacher-login', serverMode || data.teacherPin ? 'تسجيل دخول المعلمة' : 'إنشاء رمز حماية للوحة المعلمة', 'primary', 'user')}
        </div>
      </section>`;
  }

  const group = serverMode ? serverProfiles : (data.profiles || {});
  const allEntries = Object.entries(group);
  const thresholds = data.settings?.mastery || { developing: 55, proficient: 75, extending: 90 };
  const classes = data.classes || [];
  const notifications = data.notifications || [];
  const unreadCount = notifications.filter(n => !n.read).length;

  const tabs = [
    ['overview', 'نظرة عامة'],
    ['classes', 'الصفوف والطلبة'],
    ['analytics', 'تحليلات الإتقان'],
    ['assignments', 'الواجبات والأنشطة'],
    ['bank', 'بنك الأسئلة والاختبارات'],
    ['reports', `التقارير والإشعارات${unreadCount ? ` (${unreadCount})` : ''}`]
  ];

  // Common aggregate metrics
  const now = Date.now();
  const active7d = allEntries.filter(([, s]) => {
    const last = (s.activityLog || []).slice(-1)[0]?.at || 0;
    return now - last < 7 * 86400 * 1000;
  }).length;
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

  let tabBody = '';

  // =========================================================================
  // TAB 1: OVERVIEW
  // =========================================================================
  if (teacherTab === 'overview') {
    const tierCounts = { extending: 0, proficient: 0, developing: 0, emerging: 0, none: 0 };
    allEntries.forEach(([, st]) => {
      const t = masteryTier(average(officialAttempts(st)), thresholds);
      tierCounts[t.id]++;
    });
    const maxTier = Math.max(1, ...Object.values(tierCounts));

    const latestEvents = allEntries
      .flatMap(([id, st]) => (st.activityLog || []).map(ev => ({ id, name: st.name, ...ev })))
      .sort((a, b) => b.at - a.at)
      .slice(0, 8);

    tabBody = `
      <div class="stats">
        <div class="stat"><small>إجمالي الطلبة</small><b>${allEntries.length}</b></div>
        <div class="stat"><small>الطلبة النشطون (٧ أيام)</small><b>${active7d}</b></div>
        <div class="stat"><small>الصفوف والشعب</small><b>${classes.length}</b></div>
        <div class="stat"><small>متوسط درجات الاختبارات</small><b>${percent(avgClassScore)}</b></div>
        <div class="stat"><small>متوسط إكمال الوحدة</small><b>${avgLessonCompletion}%</b></div>
        <div class="stat"><small>الألعاب المكتملة</small><b>${totalGamesPlayed}</b></div>
        <div class="stat"><small>التجارب المخبرية</small><b>${totalLabReadings}</b></div>
        <div class="stat"><small>بحاجة لدعم عاجل</small><b class="gold-text">${needSupport.length}</b></div>
      </div>

      <div class="grid two" style="margin-top:18px">
        <article class="panel stack">
          <h3>توزيع مستويات الإتقان (4 مستويات)</h3>
          <div class="stack" style="gap:10px">
            ${[
              ['متقدم (Extending)', tierCounts.extending, '#6ef2b8'],
              ['متمكن (Proficient)', tierCounts.proficient, '#53e6d4'],
              ['نامٍ (Developing)', tierCounts.developing, '#efbc65'],
              ['ناشئ (Emerging)', tierCounts.emerging, '#ff9a8b'],
              ['لم يتقدم للاختبار بعد', tierCounts.none, '#7c96a8']
            ]
              .map(
                ([lbl, cnt, col]) => `
              <div class="stack" style="gap:4px">
                <div class="row between"><small>${lbl}</small><b>${cnt} طالب</b></div>
                <div class="progress"><span style="width:${Math.round((cnt / maxTier) * 100)}%;background:${col}"></span></div>
              </div>`
              )
              .join('')}
          </div>
        </article>

        <article class="panel stack">
          <h3>أحدث أنشطة الطلبة</h3>
          ${
            latestEvents.length
              ? `<ul class="activity-list">${latestEvents
                  .map(ev => `<li><span><b>${esc(ev.name)}:</b> ${esc(ev.label)}</span><small class="muted">${date(ev.at)}</small></li>`)
                  .join('')}</ul>`
              : '<p class="muted">ستظهر هنا تحركات الطلبة في الدروس والمختبرات والألعاب فور بدئهم.</p>'
          }
        </article>
      </div>`;
  }

  // =========================================================================
  // TAB 2: CLASSES & STUDENTS
  // =========================================================================
  if (teacherTab === 'classes') {
    const filtered = allEntries.filter(([, st]) => {
      if (teacherClassFilter !== 'all' && (st.classId || 'none') !== teacherClassFilter) return false;
      const tier = masteryTier(average(officialAttempts(st)), thresholds).id;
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
    const prevDelta =
      pAtts.length >= 2 ? pAtts[pAtts.length - 1].score - pAtts[pAtts.length - 2].score : null;
    const pBadges = p ? computeStudentBadges(p, {
      lessonDone: (pr, i) => (pr.stages?.[i]?.length || 0) === 5 && Boolean(passed(pr, `lesson-${i}`)),
      passed,
      average,
      officialAttempts
    }) : [];

    tabBody = `
      <div class="grid two">
        <form class="panel stack" data-form="create-class">
          <h3>إنشاء صف / شعبة جديدة</h3>
          <div class="row">
            <input name="name" required maxlength="60" placeholder="مثال: الصف العاشر - شعبة أ" style="flex:1">
            <button class="btn primary">إنشاء + توليد رمز</button>
          </div>
          ${
            classes.length
              ? `<div class="stack" style="gap:8px">${classes
                  .map(
                    c => `
                  <div class="row between" style="padding:7px 10px;background:var(--surface);border-radius:9px">
                    <span><b>${esc(c.name)}</b> · رمز الانضمام: <code class="ltr accent">${esc(c.code)}</code></span>
                    ${action('remove-class-' + c.id, 'حذف', 'small')}
                  </div>`
                  )
                  .join('')}</div>`
              : '<p class="muted">أنشئي صفًا أو شعبة ليتمكن الطلبة من الانضمام برمز الشعبة.</p>'
          }
        </form>

        <div class="panel stack">
          <h3>إضافة طالب واستيراد / نسخ احتياطي</h3>
          <form class="row" data-form="add-student">
            <input name="name" required maxlength="48" placeholder="اسم الطالب الثلاثي" style="flex:1">
            <select name="classId">
              <option value="">بدون شعبة</option>
              ${classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
            </select>
            <button class="btn primary">إضافة</button>
          </form>
          <div class="row">
            <label class="btn small">استيراد طلبة CSV<input type="file" accept=".csv,text/csv" data-import-csv class="hidden"></label>
            ${action('export-backup-json', 'تصدير نسخة الصف JSON', 'small')}
            <label class="btn small">استيراد نسخة JSON<input type="file" accept=".json,application/json" data-import-json class="hidden"></label>
          </div>
        </div>
      </div>

      <article class="panel stack" style="margin-top:18px">
        <div class="row between">
          <h3>سجل الطلبة (${filtered.length} من ${allEntries.length})</h3>
          <div class="row">
            <input type="search" id="teacher-student-search" value="${esc(teacherSearch)}" placeholder="ابحث باسم الطالب...">
            <select id="teacher-class-filter">
              <option value="all" ${teacherClassFilter === 'all' ? 'selected' : ''}>كل الشعب</option>
              <option value="none" ${teacherClassFilter === 'none' ? 'selected' : ''}>غير مصنف</option>
              ${classes.map(c => `<option value="${esc(c.id)}" ${teacherClassFilter === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
            <select id="teacher-tier-filter">
              <option value="all">كل المستويات</option>
              <option value="extending" ${teacherTierFilter === 'extending' ? 'selected' : ''}>متقدم</option>
              <option value="proficient" ${teacherTierFilter === 'proficient' ? 'selected' : ''}>متمكن</option>
              <option value="developing" ${teacherTierFilter === 'developing' ? 'selected' : ''}>نامٍ</option>
              <option value="emerging" ${teacherTierFilter === 'emerging' ? 'selected' : ''}>ناشئ</option>
            </select>
          </div>
        </div>

        ${
          filtered.length
            ? `<div class="scroller"><table><thead><tr><th>الطالب</th><th>الشعبة</th><th>إكمال الوحدة</th><th>متوسط العلامات</th><th>مستوى الإتقان</th><th>الألعاب</th><th>الزمن</th><th>الملف</th></tr></thead><tbody>${filtered
                .map(([id, st]) => {
                  const avg = average(officialAttempts(st));
                  const tier = masteryTier(avg, thresholds);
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
                    <td>${mins} د</td>
                    <td>${action('show-student-' + id, 'فتح الملف', 'small')}</td>
                  </tr>`;
                })
                .join('')}</tbody></table></div>`
            : '<p class="muted">لا يوجد طلبة مطابقون للبحث أو لم يُسجل طلبة على هذا الجهاز بعد.</p>'
        }
      </article>

      ${
        p
          ? `<article class="panel stack" style="margin-top:18px">
              <div class="row between">
                <div>
                  <div class="eyebrow">الملف الفردي الشامل</div>
                  <h2>${esc(p.name)}</h2>
                </div>
                <div class="row">
                  <span class="pill">إكمال الوحدة: ${completion(p)}%</span>
                  <span class="pill">النقاط: ${points(p)}</span>
                  <span class="pill">الزمن: ${Math.round((p.studySeconds || 0) / 60)} دقيقة</span>
                  ${prevDelta !== null ? `<span class="pill">${prevDelta >= 0 ? `تحسّن +${prevDelta}%` : `تراجع ${prevDelta}%`}</span>` : ''}
                </div>
              </div>

              <div class="stats">
                ${lessons.map((l, idx) => `<div class="stat"><small>${l.station}</small><b>${Math.round((((p.stages?.[idx]?.length || 0) + Number(Boolean(passed(p, `lesson-${idx}`)))) / 6) * 100)}%</b></div>`).join('')}
                ${dokStats.map(d => `<div class="stat"><small>DOK ${d.dok}</small><b>${d.pct === null ? '—' : d.pct + '%'}</b></div>`).join('')}
                <div class="stat"><small>الشارات المفتوحة</small><b>${pBadges.length} / ${ACHIEVEMENT_BADGES.length}</b></div>
              </div>

              <div class="grid two">
                <div class="panel inner-detail stack">
                  <b>المفاهيم المتقنة</b>
                  ${strengths.length ? strengths.map(s => `<p class="accent">✓ ${s.station}: ${s.goal} (${s.score}%)</p>`).join('') : '<p class="muted">لا توجد مفاهيم مجتازة بعد.</p>'}
                </div>
                <div class="panel inner-detail stack">
                  <b>مفاهيم متعثرة وتوصية مبنية على الأدلة</b>
                  ${
                    weaknesses.length
                      ? weaknesses.map(w => `<p class="gold-text">• ${w.station}: ${w.goal} (${w.score}%) ← يوصى بنشاط علاجي في المختبر</p>`).join('')
                      : '<p class="accent">الأداء سليم، يوصى بأنشطة إثرائية DOK 3.</p>'
                  }
                </div>
              </div>

              <form class="row" data-form="edit-student-meta">
                <label class="field" style="flex:1">تعديل الاسم<input name="name" required value="${esc(p.name)}"></label>
                <label class="field">تعيين الشعبة<select name="classId"><option value="">بدون شعبة</option>${classes.map(c => `<option value="${esc(c.id)}" ${p.classId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
                <button class="btn small primary" style="align-self:end">تحديث البيانات</button>
              </form>

              <form data-form="teacher-message" class="stack">
                <label class="field">ملاحظة وتوجيه المعلمة (تظهر في لوحة الطالب)<textarea name="note" maxlength="800">${esc(p.teacherNote || '')}</textarea></label>
                <label class="field">إرسال رسالة تشجيع جديدة<input name="message" maxlength="250" placeholder="أحسنت! واصل التجريب في مختبر باسكال..."></label>
                <button class="btn primary">حفظ الملاحظة وإرسال الرسالة</button>
              </form>
            </article>${reportHtml}`
          : ''
      }`;
  }

  // =========================================================================
  // TAB 3: MASTERY ANALYTICS & HEATMAP
  // =========================================================================
  if (teacherTab === 'analytics') {
    const flatItems = allEntries.flatMap(([, st]) =>
      Object.values(st.attempts || {}).flat().flatMap(a => a.items || [])
    );

    // Concept × Difficulty heatmap
    const conceptStats = {};
    flatItems.forEach(it => {
      const q = allQuestions.find(x => x.id === it.id);
      const concept = it.concept || q?.concept || lessons[it.lesson]?.station || 'الموائع';
      const dok = it.dok || q?.dok || 1;
      conceptStats[concept] ||= { 1: { ok: 0, total: 0 }, 2: { ok: 0, total: 0 }, 3: { ok: 0, total: 0 }, allOk: 0, allTotal: 0 };
      conceptStats[concept][dok].total++;
      if (it.ok) conceptStats[concept][dok].ok++;
      conceptStats[concept].allTotal++;
      if (it.ok) conceptStats[concept].allOk++;
    });

    // Hardest questions
    const qStats = {};
    flatItems.forEach(it => {
      qStats[it.id] ||= { ok: 0, total: 0 };
      qStats[it.id].total++;
      if (it.ok) qStats[it.id].ok++;
    });
    const hardestQuestions = Object.entries(qStats)
      .map(([qid, s]) => ({
        q: allQuestions.find(x => x.id === qid),
        pct: Math.round((s.ok / s.total) * 100),
        total: s.total
      }))
      .filter(x => x.q)
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 6);

    // Class comparison
    const classCompare = classes.map(c => {
      const members = allEntries.filter(([, s]) => s.classId === c.id);
      const avg = average(members.flatMap(([, s]) => officialAttempts(s)));
      return { name: c.name, count: members.length, avg };
    });

    const remedialStudents = allEntries.filter(([, s]) => {
      const avg = average(officialAttempts(s));
      return avg !== null && avg < thresholds.proficient;
    });
    const enrichmentStudents = allEntries.filter(([, s]) => {
      const avg = average(officialAttempts(s));
      return avg !== null && avg >= thresholds.extending;
    });

    tabBody = `
      <form class="panel stack" data-form="mastery-thresholds">
        <h3>إعداد حدود مستويات الإتقان الأربعة (%)</h3>
        <div class="grid">
          <label class="field">حد «نامٍ» (أدنى من هذا = ناشئ)<input type="number" name="developing" min="20" max="80" value="${thresholds.developing}"></label>
          <label class="field">حد «متمكن»<input type="number" name="proficient" min="40" max="90" value="${thresholds.proficient}"></label>
          <label class="field">حد «متقدم»<input type="number" name="extending" min="60" max="99" value="${thresholds.extending}"></label>
        </div>
        <button class="btn small primary" style="width:fit-content">تحديث حدود الإتقان</button>
      </form>

      <div class="grid two" style="margin-top:18px">
        <article class="panel stack">
          <h3>مقارنة أداء الشعب</h3>
          ${
            classCompare.length
              ? classCompare
                  .map(
                    c => `
                  <div class="stack" style="gap:4px">
                    <div class="row between"><span>${esc(c.name)} (${c.count} طالب)</span><b>${percent(c.avg)}</b></div>
                    <div class="progress"><span style="width:${c.avg || 0}%"></span></div>
                  </div>`
                  )
                  .join('')
              : '<p class="muted">أنشئي شعبًا لمتابعة المقارنة المباشرة بين الصفوف.</p>'
          }
        </article>

        <article class="panel stack">
          <h3>الأسئلة الأصعب وتحليل الأخطاء الشائعة</h3>
          ${
            hardestQuestions.length
              ? hardestQuestions
                  .map(
                    h => `
                  <div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line)">
                    <span style="max-width:75%">${esc(h.q.prompt.slice(0, 75))}…</span>
                    <b class="${h.pct < 60 ? 'gold-text' : 'accent'}">${h.pct}% (${h.total} إجابة)</b>
                  </div>`
                  )
                  .join('')
              : '<p class="muted">يظهر تحليل الأسئلة الأصعب بعد تقدم الطلبة للاختبارات.</p>'
          }
        </article>
      </div>

      <article class="panel stack" style="margin-top:18px">
        <h3>خريطة المفاهيم × مستوى الصعوبة (Heatmap)</h3>
        ${
          Object.keys(conceptStats).length
            ? `<div class="scroller"><table><thead><tr><th>المفهوم العلمي</th><th>DOK 1 (تمهيدي)</th><th>DOK 2 (متوسط)</th><th>DOK 3 (متقدم)</th><th>الإتقان الكلي</th></tr></thead><tbody>${Object.entries(conceptStats)
                .map(([name, st]) => {
                  const cell = obj => {
                    if (!obj.total) return '<td class="muted">—</td>';
                    const pct = Math.round((obj.ok / obj.total) * 100);
                    const cls = pct >= 80 ? 'heat-high' : pct >= 55 ? 'heat-mid' : 'heat-low';
                    return `<td class="${cls}">${pct}% (${obj.total})</td>`;
                  };
                  const totPct = Math.round((st.allOk / st.allTotal) * 100);
                  return `<tr><td><b>${esc(name)}</b></td>${cell(st[1])}${cell(st[2])}${cell(st[3])}<td><b>${totPct}%</b></td></tr>`;
                })
                .join('')}</tbody></table></div>`
            : '<p class="muted">لم تُسجّل إجابات اختبارية بعد لبناء الخريطة الحرارية للمفاهيم.</p>'
        }
      </article>

      <div class="grid two" style="margin-top:18px">
        <article class="panel stack">
          <h3>الطلبة الموصى لهم بخطة علاجية (بناءً على الاختبارات)</h3>
          ${
            remedialStudents.length
              ? remedialStudents.map(([id, s]) => `<div class="row between"><span>${esc(s.name)} (${percent(average(officialAttempts(s)))})</span>${action('show-student-' + id, 'متابعة', 'small')}</div>`).join('')
              : '<p class="muted">لا يوجد طلبة دون حد الإتقان حاليًا.</p>'
          }
        </article>
        <article class="panel stack">
          <h3>الطلبة المؤهلون لأنشطة إثرائية (متقدمون)</h3>
          ${
            enrichmentStudents.length
              ? enrichmentStudents.map(([id, s]) => `<div class="row between"><span>${esc(s.name)} (${percent(average(officialAttempts(s)))})</span>${action('show-student-' + id, 'تعيين إثراء', 'small')}</div>`).join('')
              : '<p class="muted">تظهر هذه القائمة لمن يحقق متوسطًا ≥ ${thresholds.extending}%.</p>'
          }
        </article>
      </div>`;
  }

  // =========================================================================
  // TAB 4: ASSIGNMENTS & ACTIVITIES
  // =========================================================================
  if (teacherTab === 'assignments') {
    const assignments = data.assignments || [];
    tabBody = `
      <div class="grid two">
        <form class="panel stack" data-form="assignment-rich">
          <h3>تعيين واجب أو نشاط تعليمي جديد</h3>
          <label class="field">عنوان الواجب<input required name="title" maxlength="140" placeholder="تطبيق حساب ضغط السائل والمكبس"></label>
          <div class="grid two">
            <label class="field">نوع النشاط
              <select name="type">
                <option value="quiz">اختبار إلكتروني</option>
                <option value="lesson">درس تفاعلي</option>
                <option value="lab">مختبر افتراضي</option>
                <option value="game">لعبة تعليمية</option>
              </select>
            </label>
            <label class="field">النشاط المستهدف
              <select name="target">
                <option value="final">الاختبار النهائي</option>
                <option value="lesson-0">اختبار الدرس ١: ضغط السائل</option>
                <option value="lesson-1">اختبار الدرس ٢: باسكال</option>
                <option value="lesson-2">اختبار الدرس ٣: أرخميدس</option>
                <option value="0">المحطة / المختبر ١</option>
                <option value="1">المحطة / المختبر ٢</option>
                <option value="2">المحطة / المختبر ٣</option>
                <option value="2-1">لعبة بناء القارب</option>
              </select>
            </label>
          </div>
          <div class="grid two">
            <label class="field">المستهدفون
              <select name="scope">
                <option value="all">جميع الطلبة</option>
                ${classes.map(c => `<option value="class:${esc(c.id)}">شعبة: ${esc(c.name)}</option>`).join('')}
                ${allEntries.map(([id, st]) => `<option value="student:${esc(id)}">طالب: ${esc(st.name)}</option>`).join('')}
              </select>
            </label>
            <label class="field">تصنيف المهمة
              <select name="mode">
                <option value="standard">مهمة صفية</option>
                <option value="remedial">نشاط علاجي</option>
                <option value="enrichment">نشاط إثرائي</option>
              </select>
            </label>
          </div>
          <div class="grid two">
            <label class="field">تاريخ التسليم<input type="date" name="dueDate"></label>
            <label class="field">درجة الاجتياز (%)<input type="number" name="passScore" min="1" max="100" value="70"></label>
          </div>
          <button class="btn primary">نشر الواجب للطلبة</button>
        </form>

        <article class="panel stack">
          <h3>الواجبات المنشورة وحالة التسليم (${assignments.length})</h3>
          ${
            assignments.length
              ? assignments
                  .map((a, idx) => {
                    const obj = typeof a === 'string' ? { title: a, type: 'lesson', target: 0 } : a;
                    const doneCount = allEntries.filter(([, st]) => {
                      if (obj.type === 'quiz') return (st.attempts?.[obj.target] || []).some(x => x.score >= (obj.passScore || 70));
                      if (obj.type === 'lab') return (st.records?.[Number(obj.target)]?.length || 0) >= 3;
                      if (obj.type === 'game') return (st.games?.[obj.target] || 0) > 0;
                      return (st.stages?.[Number(obj.target)]?.length || 0) === 5;
                    }).length;
                    return `
                    <div class="panel inner-detail row between">
                      <div>
                        <b>${esc(obj.title)}</b>
                        <small class="muted" style="display:block">${obj.dueDate ? `الموعد: ${esc(obj.dueDate)} · ` : ''}أتمه ${doneCount} من ${allEntries.length} طلبة</small>
                      </div>
                      ${action('remove-assignment-' + idx, 'حذف', 'small')}
                    </div>`;
                  })
                  .join('')
              : '<p class="muted">لا توجد واجبات منشورة حاليًا.</p>'
          }
        </article>
      </div>`;
  }

  // =========================================================================
  // TAB 5: QUESTION BANK & CUSTOM QUIZ BUILDER
  // =========================================================================
  if (teacherTab === 'bank') {
    const customQuizzes = data.customQuizzes || [];
    tabBody = `
      <div class="grid two">
        <form class="panel stack" data-form="add-question">
          <h3>إضافة سؤال جديد إلى البنك</h3>
          <label class="field">نص السؤال<textarea name="prompt" required maxlength="400" placeholder="اكتب نص السؤال العلمي بوضوح..."></textarea></label>
          <div class="grid two">
            <label class="field">الدرس المرتبط
              <select name="lesson">${lessons.map((l, idx) => `<option value="${idx}">${l.station}</option>`).join('')}</select>
            </label>
            <label class="field">مستوى DOK
              <select name="dok"><option value="1">DOK 1 · تمهيدي</option><option value="2" selected>DOK 2 · متوسط</option><option value="3">DOK 3 · متقدم</option></select>
            </label>
          </div>
          <div class="grid two">
            <label class="field">نوع السؤال
              <select name="type"><option value="mcq">اختيار من متعدد</option><option value="tf">صواب / خطأ</option><option value="numeric">سؤال حسابي عددي</option></select>
            </label>
            <label class="field">المفهوم العلمي<input name="concept" required maxlength="80" placeholder="مثال: ضغط عمود السائل"></label>
          </div>
          <label class="field">الخيارات مفصولة بـ (|) أو اتركه فارغًا للأسئلة العددية<input name="optionsText" placeholder="الخيار الأول | الخيار الثاني | الخيار الثالث"></label>
          <label class="field">الإجابة الصحيحة (رقم الخيار بدءًا من 0 للمتعدد، أو القيمة العددية)<input name="answer" required placeholder="0 أو 3000"></label>
          <label class="field">التفسير العلمي<textarea name="explain" required maxlength="400" placeholder="شرح سبب صحة الإجابة..."></textarea></label>
          <label class="field">إرفاق صورة مخصّصة اختيارية (PNG/WebP/JPG ≤ 300KB)<input type="file" name="image" accept="image/png,image/jpeg,image/webp"></label>
          <button class="btn primary">إضافة السؤال للبنك</button>
        </form>

        <form class="panel stack" data-form="create-custom-quiz">
          <h3>إنشاء اختبار مخصّص</h3>
          <label class="field">اسم الاختبار<input name="title" required maxlength="100" placeholder="اختبار قصير في قاعدة أرخميدس"></label>
          <label class="inline-check"><input type="checkbox" name="official"> اختبار رسمي (يخضع لعدد المحاولات)</label>
          <label class="field">عدد الأسئلة للاختيار العشوائي السريع<input type="number" name="randomCount" min="2" max="20" value="5"></label>
          <label class="field">تصفية عشوائية حسب الدرس
            <select name="lessonFilter"><option value="all">جميع الدروس</option>${lessons.map((l, idx) => `<option value="${idx}">${l.station}</option>`).join('')}</select>
          </label>
          <button class="btn primary">إنشاء ونشر الاختبار المخصّص</button>

          ${
            customQuizzes.length
              ? `<div class="stack" style="margin-top:12px"><h4>الاختبارات المخصّصة المنشورة</h4>${customQuizzes
                  .map(
                    cq => `
                  <div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line)">
                    <span><b>${esc(cq.title)}</b> (${cq.questionIds.length} أسئلة)</span>
                    <div class="row">
                      <a class="btn small" href="#/quiz/${esc(cq.id)}">معاينة</a>
                      ${action('remove-custom-quiz-' + cq.id, 'حذف', 'small')}
                    </div>
                  </div>`
                  )
                  .join('')}</div>`
              : ''
          }
        </form>
      </div>

      <article class="panel stack" style="margin-top:18px">
        <div class="row between">
          <h3>جميع أسئلة البنك (${allQuestions.length} سؤالًا)</h3>
          <form class="row" data-form="settings">
            <label class="inline-check"><input type="checkbox" name="open" ${data.settings.open ? 'checked' : ''}> الاختبارات الرسمية مفتوحة</label>
            <label>المحاولات: <input type="number" name="attempts" min="1" max="20" value="${data.settings.attempts}" style="width:68px"></label>
            <label>النجاح %: <input type="number" name="pass" min="1" max="100" value="${data.settings.pass}" style="width:68px"></label>
            <button class="btn small primary">حفظ الإعدادات</button>
          </form>
        </div>
        ${allQuestions
          .map(q => {
            const isCustom = q.id.startsWith('cq-');
            return `
            <div class="row between" style="padding:9px 0;border-bottom:1px solid var(--line)">
              <div style="max-width:72%">
                <b>${esc(q.prompt)}</b>
                <small class="muted" style="display:block">${lessons[q.lesson]?.station || ''} · ${esc(q.concept)} · DOK ${q.dok} · ${q.type}</small>
              </div>
              <div class="row">
                ${action('edit-question-' + q.id, 'تحرير', 'small')}
                ${isCustom ? action('delete-question-' + q.id, 'حذف', 'small') : finalQuestions.some(fq => fq.id === q.id) ? '<small class="muted">أساسي بالنهائي</small>' : action('toggle-question-' + q.id, data.settings.hidden.includes(q.id) ? 'تفعيل' : 'تعطيل', 'small')}
              </div>
            </div>`;
          })
          .join('')}
      </article>`;
  }

  // =========================================================================
  // TAB 6: REPORTS & NOTIFICATIONS CENTER
  // =========================================================================
  if (teacherTab === 'reports') {
    tabBody = `
      <div class="grid two">
        <article class="panel stack">
          <h3>مركز التقارير والتصدير</h3>
          <p class="muted">استخرجي تقارير تفصيلية بصيغة CSV أو PDF للطباعة والمتابعة الأكاديمية.</p>
          <div class="row">
            ${action('class-csv', 'تصدير سجل الصف الكامل CSV', 'primary')}
            ${action('print', 'طباعة تقرير شامل / PDF', 'small')}
            ${action('export-backup-json', 'نسخة احتياطية JSON', 'small')}
          </div>
        </article>

        <article class="panel stack">
          <div class="row between">
            <h3>مركز الإشعارات (${unreadCount} غير مقروء)</h3>
            ${notifications.length ? action('mark-notifs-read', 'تحديد الكل كمقروء', 'small') : ''}
          </div>
          ${
            notifications.length
              ? notifications
                  .slice()
                  .reverse()
                  .slice(0, 15)
                  .map(
                    n => `
                  <div class="feedback ${n.kind === 'alert' ? 'incorrect' : ''}" style="${n.read ? 'opacity:0.65' : ''}">
                    <div class="row between"><b>${esc(n.title)}</b><small class="muted">${date(n.at)}</small></div>
                    <p style="font-size:.86rem">${esc(n.body)}</p>
                  </div>`
                  )
                  .join('')
              : '<p class="muted">لا توجد إشعارات جديدة حاليًا. ستصل التنبيهات تلقائيًا عند تسليم الاختبارات أو الحاجة لدعم.</p>'
          }
        </article>
      </div>`;
  }

  return `
    <section class="page-banner">
      <div class="wrap row between">
        <div>
          <div class="eyebrow">الإدارة التعليمية المتقدمة</div>
          <h1>لوحة تحكم المعلمة علا مجدي أبو سعادة</h1>
          <p>متابعة الطلبة، مستويات الإتقان الأربعة، الخريطة الحرارية للمفاهيم، الواجبات، وبنك الأسئلة.</p>
        </div>
        <div class="row">
          ${action('class-csv', 'تصدير CSV', 'small')}
          ${action('print', 'طباعة PDF', 'small')}
          ${action('teacher-logout', 'قفل اللوحة', 'small')}
        </div>
      </div>
    </section>

    <section class="wrap section stack">
      ${storageBanner}
      <div class="teacher-tabs" role="tablist" aria-label="أقسام لوحة المعلمة">
        ${tabs
          .map(
            ([tid, label]) =>
              `<button type="button" role="tab" aria-selected="${teacherTab === tid}" class="btn small ${teacherTab === tid ? 'primary' : 'subtle'}" data-teacher-tab="${tid}">${label}</button>`
          )
          .join('')}
      </div>
      ${tabBody}
    </section>`;
}
