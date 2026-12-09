// Upgraded Electronic Tests Engine (Bilingual AR/EN, Theme-aware 3D Visuals, Training vs Official Mode)
import { lessons, questions, finalQuestions, responseTasks, checkResponse, gameNames } from './content.js';
import { render3DVisualBox } from './visuals3d.js';
import { playSfx } from './audio-engine.js';
import { t, EN_CONTENT, getQuestionData } from './i18n.js';

let quizTimerId = null;

export function destroyQuizRunner() {
  if (quizTimerId) {
    clearInterval(quizTimerId);
    quizTimerId = null;
  }
}

export function masteryTier(pct, thresholds = { developing: 55, proficient: 75, extending: 90 }, lang = 'ar') {
  const en = lang === 'en';
  if (pct === null || pct === undefined) return { id: 'none', label: en ? 'Not Assessed' : 'غير مقاس بعد', en: 'Not Assessed', cls: 'muted' };
  if (pct >= (thresholds.extending ?? 90)) return { id: 'extending', label: en ? 'Extending' : 'متقدم', en: 'Extending', cls: 'tier-extending' };
  if (pct >= (thresholds.proficient ?? 75)) return { id: 'proficient', label: en ? 'Proficient' : 'متمكن', en: 'Proficient', cls: 'tier-proficient' };
  if (pct >= (thresholds.developing ?? 55)) return { id: 'developing', label: en ? 'Developing' : 'نامٍ', en: 'Developing', cls: 'tier-developing' };
  return { id: 'emerging', label: en ? 'Emerging' : 'ناشئ', en: 'Emerging', cls: 'tier-emerging' };
}

export function getAllQuestions(data) {
  const base = questions.flat().map(q => ({ ...q, ...(data.settings?.custom?.[q.id] || {}) }));
  const customAdded = (data.customQuestions || []).map(q => ({ ...q }));
  return [...base, ...customAdded];
}

export function quizConfig(id, data, lang = 'ar') {
  const en = lang === 'en';
  if (id === 'final') {
    const customFinal = (data.customQuestions || []).filter(q => q.includeFinal);
    return [en ? 'Comprehensive Final Unit Exam' : 'الاختبار النهائي الشامل للوحدة', [...finalQuestions, ...customFinal], true];
  }
  if (id.startsWith('custom-')) {
    const cq = (data.customQuizzes || []).find(c => c.id === id);
    if (!cq) return null;
    const all = getAllQuestions(data);
    const items = cq.questionIds.map(qid => all.find(q => q.id === qid)).filter(Boolean);
    return [cq.title, items, Boolean(cq.official)];
  }
  const [mode, s, j] = id.split('-');
  const all = getAllQuestions(data);
  const group = all.filter(q => q.lesson === Number(s));
  if (!group.length && !questions[Number(s)]) return null;
  const stName = en ? EN_CONTENT.lessons[s]?.station || lessons[s].station : lessons[s].station;
  const goalName = en ? EN_CONTENT.lessons[s]?.goals?.[j] || lessons[s].goals[j] : lessons[s].goals[j];
  if (mode === 'pre') return [(en ? 'Prior Knowledge · ' : 'التعلّم القبلي · ') + stName, group.slice(0, 3), false];
  if (mode === 'goal') return [(en ? 'Formative Check · ' : 'تقويم بنائي · ') + goalName, group.filter(q => q.goal === Number(j)).slice(0, 3), false];
  if (mode === 'dok') return [(en ? 'Differentiated · DOK ' : 'التعلّم المتمايز · DOK ') + j, group.filter(q => q.dok === Number(j)), false];
  if (mode === 'lesson') return [(en ? 'End-of-Lesson Exam · ' : 'اختبار نهاية الدرس · ') + stName, group, true];
  return null;
}

export function bankItems(id, config, data) {
  return config[1]
    .filter(q => id === 'final' || !(data.settings?.hidden || []).includes(q.id))
    .map(q => ({ ...q, ...(data.settings?.custom?.[q.id] || {}) }));
}

export function renderTestsHub({ profile, data, quizMode, link, lang = 'ar' }) {
  const en = lang === 'en';
  const p = profile();
  const customQuizzes = data.customQuizzes || [];
  const totalQ = getAllQuestions(data).length;

  return `
    <section class="page-banner">
      <div class="wrap row between">
        <div>
          <div class="eyebrow">${t('testsEyebrow', lang)}</div>
          <h1>${t('testsTitle', lang, { n: totalQ })}</h1>
          <p>${t('testsDesc', lang)}</p>
        </div>
        <div class="panel inner-detail stack" style="min-width:250px;gap:8px">
          <small style="font-weight:800">${t('testsDefaultMode', lang)}</small>
          <div class="row">
            <button type="button" class="btn small ${quizMode === 'training' ? 'primary' : 'subtle'}" data-set-quiz-mode="training">${t('testsModeTrain', lang)}</button>
            <button type="button" class="btn small ${quizMode === 'official' ? 'primary' : 'subtle'}" data-set-quiz-mode="official">${t('testsModeOfficial', lang)}</button>
          </div>
        </div>
      </div>
    </section>

    <section class="wrap section">
      <div class="grid">
        ${lessons
          .map((baseL, i) => {
            const l = en ? { ...baseL, ...EN_CONTENT.lessons[i] } : baseL;
            const attempts = p.attempts[`lesson-${i}`] || [];
            const best = attempts.length ? Math.max(...attempts.map(a => a.score)) : null;
            return `
            <article class="panel stack">
              <div class="eyebrow">${l.station}</div>
              <h3>${l.title}</h3>
              <p class="muted">${en ? 'Recorded attempts:' : 'محاولات مسجّلة:'} ${attempts.length} ${best !== null ? `· ${en ? 'Best:' : 'أعلى علامة:'} ${best}%` : ''}</p>
              <div class="row">
                ${link(`quiz/lesson-${i}`, t('testsLessonBtn', lang), 'primary', 'check')}
                ${link(`quiz/pre-${i}`, t('testsPreBtn', lang), 'small')}
                ${link(`quiz/dok-${i}-3`, t('testsDok3Btn', lang), 'small', 'compass')}
              </div>
            </article>`;
          })
          .join('')}
      </div>

      <article class="panel row between" style="margin-top:20px">
        <div class="stack" style="gap:6px">
          <div class="eyebrow">${t('testsFinalEyebrow', lang)}</div>
          <h3>${t('testsFinalTitle', lang)}</h3>
          <p class="muted">${t('testsFinalDesc', lang)}</p>
        </div>
        <div class="row">
          ${link('quiz/final', t('testsFinalStart', lang), 'primary', 'check')}
        </div>
      </article>

      ${
        customQuizzes.length
          ? `<div class="stack" style="margin-top:22px">
              <h3>${t('testsCustomTitle', lang)}</h3>
              <div class="grid">
                ${customQuizzes
                  .map(
                    cq => `
                  <article class="panel stack">
                    <h4>${cq.title}</h4>
                    <p class="muted">${cq.questionIds.length} ${en ? 'questions' : 'أسئلة'} · ${cq.official ? (en ? 'Official Exam' : 'اختبار رسمي') : en ? 'Custom Practice' : 'تدريب مخصّص'}</p>
                    ${link(`quiz/${cq.id}`, t('testsOpenCustom', lang), 'primary', 'check')}
                  </article>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }
    </section>`;
}

function questionTypeLabel(type, lang = 'ar') {
  const mapAr = {
    mcq: 'اختيار من متعدد',
    tf: 'صواب / خطأ',
    match: 'مطابقة ومفاهيم',
    order: 'ترتيب خطوات',
    hotspot: 'تحديد داخل الشكل 3D',
    diagram: 'تحليل رسم ومخطط',
    numeric: 'مسألة حسابية',
    critical: 'تفكير ناقد',
    scenario: 'تطبيق حياتي'
  };
  const mapEn = {
    mcq: 'Multiple Choice',
    tf: 'True / False',
    match: 'Concept Match',
    order: 'Step Ordering',
    hotspot: '3D Hotspot Pick',
    diagram: 'Graph & Diagram',
    numeric: 'Numerical Problem',
    critical: 'Critical Thinking',
    scenario: 'Real-World Case'
  };
  return (lang === 'en' ? mapEn[type] : mapAr[type]) || (lang === 'en' ? 'Interactive' : 'سؤال تفاعلي');
}

function renderQuestionVisualBlock(q, esc, liteMode, theme = 'light', lang = 'ar') {
  if (q.customImage) {
    return `
      <figure class="vis3d-box is-zoomable">
        <div class="vis3d-stage">
          <img src="${esc(q.customImage)}" alt="${esc(q.alt || q.prompt)}" class="vis3d-img" referrerpolicy="no-referrer">
        </div>
        <button type="button" class="vis3d-zoom-btn" data-zoom-custom="${esc(q.customImage)}" data-zoom-alt="${esc(q.alt || q.prompt)}">${t('zoomVisual', lang)}</button>
      </figure>`;
  }
  const [lessonStr, idxStr] = String(q.id).split('-');
  const variant = (Number(lessonStr) || 0) * 12 + (Number(idxStr) || 0);
  return render3DVisualBox({
    key: `q-${q.id}`,
    alt: q.alt || q.prompt,
    variant,
    zoomable: true,
    hotspot: q.hotspot || null,
    extraClass: liteMode ? 'is-lite' : '',
    theme,
    lang
  });
}

function renderQuestionInput(q, draftVal, esc, lang = 'ar') {
  const en = lang === 'en';
  const task = en ? EN_CONTENT.responseTasks[q.id] || responseTasks[q.id] : responseTasks[q.id];
  if (task) {
    const parts = String(draftVal || '').split('|');
    return `<div class="options">${task.labels
      .map((label, j) => {
        const cur = parts[j] ?? '';
        return task.choices.length
          ? `<label class="field">${esc(label)}<select data-q-sub="${j}"><option value="">${en ? 'Choose correct match' : 'اختر الإجابة الصحيحة'}</option>${task.choices
              .map((choice, k) => `<option value="${k}" ${cur === String(k) ? 'selected' : ''}>${esc(choice)}</option>`)
              .join('')}</select></label>`
          : `<label class="field">${esc(label)}<input data-q-sub="${j}" value="${esc(cur)}" autocomplete="off" placeholder="${en ? 'Type scientific term...' : 'اكتب المصطلح العلمي...'}"></label>`;
      })
      .join('')}</div>`;
  }

  if (q.hotspot) {
    const picked = q.hotspot.zones.find(z => z.value === draftVal);
    return `
      <div class="panel inner-detail stack" style="gap:6px">
        <small>${en ? 'Click directly on the pin inside the 3D scene above (or choose label):' : 'انقر مباشرة على النقطة الصحيحة فوق المجسم ثلاثي الأبعاد أعلاه (أو اختر التسمية الموافقة):'}</small>
        <div class="row">
          ${q.hotspot.zones
            .map(
              z =>
                `<button type="button" class="btn small ${draftVal === z.value ? 'primary' : 'subtle'}" data-hotspot-pick="${z.value}">${esc(z.label)}</button>`
            )
            .join('')}
        </div>
        <small class="accent">${en ? 'Selected:' : 'المحدد حاليًا:'} <b>${picked ? esc(picked.label) : en ? 'Not selected yet' : 'لم يُحدّد بعد'}</b></small>
      </div>`;
  }

  if (q.options) {
    return `<div class="options">${q.options
      .map(
        (o, j) =>
          `<label class="option"><input type="radio" name="q-active" value="${j}" ${String(draftVal) === String(j) ? 'checked' : ''}> ${esc(o)}</label>`
      )
      .join('')}</div>`;
  }

  return `<label class="field">${en ? 'Enter numerical value' : 'أدخل القيمة العددية (تُقبل الأرقام العربية أو الإنجليزية ضمن هامش الدقة العلمي)'}
    <input type="text" name="q-active" value="${esc(draftVal || '')}" inputmode="decimal" autocomplete="off" placeholder="3000">
  </label>`;
}

export function renderQuizPage({ id, state, profile, data, esc, action, link, audioButton, lang = 'ar', theme = 'light' }) {
  const en = lang === 'en';
  const config = quizConfig(id, data, lang);
  if (!config) return null;
  const [title, , official] = config;
  const rawItems = bankItems(id, config, data);
  const items = rawItems.map(q => getQuestionData(q, lang));
  const p = profile();
  const attempts = p.attempts[id] || [];
  const thresholds = data.settings?.mastery || { developing: 55, proficient: 75, extending: 90 };
  const result = state.quizResult?.id === id ? state.quizResult : null;
  const locked = official && state.quizMode === 'official' && (!data.settings.open || attempts.length >= data.settings.attempts);

  if (result) {
    const tier = masteryTier(result.score, thresholds, lang);
    const correctCount = result.items.filter(x => x.ok).length;
    const wrongItems = result.items.filter(x => !x.ok);
    const conceptMap = {};
    result.items.forEach((it, idx) => {
      const q = items[idx];
      const concept = q?.concept || (en ? EN_CONTENT.lessons[it.lesson]?.station : lessons[it.lesson]?.station) || 'Fluids';
      conceptMap[concept] ||= { ok: 0, total: 0, lesson: it.lesson };
      conceptMap[concept].total++;
      if (it.ok) conceptMap[concept].ok++;
    });
    const conceptEntries = Object.entries(conceptMap).map(([name, st]) => ({
      name,
      pct: Math.round((st.ok / st.total) * 100),
      lesson: st.lesson
    }));
    const strengths = conceptEntries.filter(c => c.pct >= data.settings.pass);
    const needsReview = conceptEntries.filter(c => c.pct < data.settings.pass);
    const missedLessons = [...new Set(wrongItems.map(it => it.lesson))];

    return `
      <section class="page-banner">
        <div class="wrap row between">
          <div>
            <div class="eyebrow">${en ? 'Assessment Report' : 'تقرير نتيجة التقييم'} · ${state.quizMode === 'training' ? t('testsModeTrain', lang) : t('testsModeOfficial', lang)}</div>
            <h1>${esc(title)}</h1>
          </div>
          <span class="pill ${tier.cls}">${en ? 'Mastery Tier:' : 'مستوى الإتقان:'} ${tier.label}</span>
        </div>
      </section>

      <section class="wrap section stack">
        <article class="panel stack">
          <div class="row between">
            <h2>${en ? 'Final Score:' : 'النتيجة النهائية:'} ${result.score}%</h2>
            <span class="pill ${result.passed ? 'accent' : 'incorrect'}">${result.passed ? (en ? 'Passed ✓' : 'اجتزت بدرجة النجاح ✓') : en ? 'Needs Review' : 'تحتاج مراجعة إضافية'}</span>
          </div>
          <div class="progress"><span style="width:${result.score}%"></span></div>
          <div class="stats">
            <div class="stat"><small>${en ? 'Correct Answers' : 'الإجابات الصحيحة'}</small><b>${correctCount} / ${result.items.length}</b></div>
            <div class="stat"><small>${en ? 'Incorrect Answers' : 'الإجابات الخاطئة'}</small><b>${wrongItems.length}</b></div>
            <div class="stat"><small>${en ? 'Elapsed Time' : 'الزمن المستغرق'}</small><b>${result.elapsed} ${en ? 's' : 'ثانية'}</b></div>
            <div class="stat"><small>${en ? 'Mastery Level' : 'مستوى الإتقان'}</small><b>${tier.label}</b></div>
          </div>

          <div class="grid two">
            <div class="panel inner-detail stack">
              <b>${en ? 'Mastered Concepts' : 'نقاط القوة والمفاهيم المتقنة'}</b>
              ${strengths.length ? strengths.map(c => `<p class="accent">✓ ${esc(c.name)} (${c.pct}%)</p>`).join('') : `<p class="muted">${en ? 'Keep practicing to unlock mastered concepts here.' : 'واصل التدريب لتظهر المفاهيم المتقنة هنا.'}</p>`}
            </div>
            <div class="panel inner-detail stack">
              <b>${en ? 'Recommended Concepts to Review' : 'مفاهيم يُنصح بمراجعتها'}</b>
              ${
                needsReview.length
                  ? needsReview
                      .map(
                        c =>
                          `<div class="row between"><span class="gold-text">• ${esc(c.name)} (${c.pct}%)</span>${link(`lesson/${c.lesson}`, en ? 'Review Lesson' : 'راجع الدرس', 'small')}</div>`
                      )
                      .join('')
                  : `<p class="accent">${en ? 'Outstanding balanced mastery across all concepts!' : 'أداء شامل متميز في جميع المفاهيم!'}</p>`
              }
            </div>
          </div>

          <div class="row">
            ${locked ? '' : action('retake', en ? 'Retake Quiz' : 'إعادة الاختبار', 'primary')}
            ${missedLessons.map(li => link(`labs/${li}`, `${en ? 'Lab:' : 'مختبر'} ${en ? EN_CONTENT.lessons[li].station : lessons[li].station}`, 'small', 'flask')).join('')}
            ${missedLessons.map(li => link(`play/${li}/0`, `${en ? 'Game:' : 'لعبة'} ${en ? EN_CONTENT.games[`${li}-0`]?.title : gameNames[li]?.[0] || ''}`, 'small', 'game')).join('')}
            ${result.passed && (id === 'final' || id.startsWith('lesson-')) ? link(`certificate/${id === 'final' ? 'final' : id.split('-')[1]}`, en ? 'View Certificate' : 'عرض الشهادة', 'small', 'medal') : ''}
            ${link('student', t('studentDash', lang), 'subtle')}
          </div>
        </article>

        <h3>${en ? 'Answer Review & Explanations' : 'مراجعة الإجابات والتفسير العلمي'}</h3>
        ${items
          .map((q, i) => {
            const ok = result.items[i]?.ok;
            const stTitle = en ? EN_CONTENT.lessons[q.lesson]?.station : lessons[q.lesson]?.station;
            const gTitle = en ? EN_CONTENT.games[`${q.lesson}-0`]?.title : gameNames[q.lesson]?.[0] || '';
            return `
            <article class="panel stack">
              <div class="row between">
                <b>${i + 1}. ${esc(q.prompt)}</b>
                <small class="muted">${questionTypeLabel(q.type, lang)} · DOK ${q.dok}</small>
              </div>
              <div class="quiz-review-grid">
                <div class="quiz-review-vis">${renderQuestionVisualBlock(q, esc, data.liteMode, theme, lang)}</div>
                <div class="stack">
                  <div class="feedback ${ok ? '' : 'incorrect'}">${ok ? (en ? '✓ Correct' : '✓ إجابة صحيحة') : en ? '✕ Incorrect' : '✕ إجابة غير صحيحة'} · ${esc(q.explain)}</div>
                  <div class="row">
                    ${link(`lesson/${q.lesson}`, stTitle || '', 'small', 'book')}
                    ${link(`play/${q.lesson}/0`, gTitle || '', 'small', 'game')}
                  </div>
                </div>
              </div>
            </article>`;
          })
          .join('')}
      </section>`;
  }

  if (locked) {
    return `
      <section class="page-banner"><div class="wrap"><div class="eyebrow">${t('testsEyebrow', lang)}</div><h1>${esc(title)}</h1></div></section>
      <section class="wrap section">
        <div class="panel stack">
          <p>${
            data.settings.open
              ? en
                ? 'All official exam attempts have been used. Switch to Training Mode to practice freely.'
                : 'استُخدمت جميع المحاولات المتاحة لهذا الاختبار الرسمي. يمكنك التبديل إلى «وضع التدريب» للتمرّن بحرية.'
              : en
              ? 'Official exams are currently closed by the teacher.'
              : 'الاختبارات الرسمية مغلقة حاليًا من إعدادات المعلمة.'
          }</p>
          <div class="row">
            <button type="button" class="btn primary" data-set-quiz-mode="training">${t('testsModeTrain', lang)}</button>
            ${link('student', t('studentDash', lang), 'small')}
          </div>
        </div>
      </section>`;
  }

  if (!items.length) {
    return `<section class="page-banner"><div class="wrap"><h1>${esc(title)}</h1></div></section><section class="wrap section"><p class="panel">${en ? 'No questions enabled for this test.' : 'لا توجد أسئلة مفعّلة لهذا الاختبار.'}</p></section>`;
  }

  const draft = state.quizDrafts[id] || {};
  const qIdx = Math.max(0, Math.min(items.length - 1, state.quizIndex || 0));
  const q = items[qIdx];
  const answeredCount = items.filter(it => draft[it.id] !== undefined && String(draft[it.id]).trim() !== '').length;
  const pctDone = Math.round((answeredCount / items.length) * 100);

  if (state.quizReviewScreen) {
    return `
      <section class="page-banner"><div class="wrap"><div class="eyebrow">${en ? 'Pre-Submission Review' : 'مراجعة ما قبل التسليم'}</div><h1>${esc(title)}</h1></div></section>
      <section class="wrap section stack">
        <article class="panel stack">
          <h2>${en ? `Answers Ready (${answeredCount} of ${items.length})` : `ملخص الإجابات قبل التسليم (${answeredCount} من ${items.length})`}</h2>
          <p class="muted">${en ? 'Review answered items or jump back to edit before submitting for grading.' : 'تحقق من الأسئلة المجاب عنها أو عد لتعديل أي سؤال قبل التسليم النهائي للتصحيح.'}</p>
          <div class="quiz-nav-pills">
            ${items
              .map((it, idx) => {
                const filled = draft[it.id] !== undefined && String(draft[it.id]).trim() !== '';
                return `<button type="button" class="btn small ${filled ? 'primary' : 'subtle'}" data-quiz-goto="${idx}">${en ? 'Q' : 'س'} ${idx + 1} ${filled ? '✓' : '?'}</button>`;
              })
              .join('')}
          </div>
          <div class="row" style="margin-top:14px">
            <button type="button" class="btn primary" data-action="quiz-confirm-submit">${en ? 'Submit Quiz Now' : 'تسليم الاختبار نهائيًا'}</button>
            <button type="button" class="btn subtle" data-action="quiz-back-edit">${en ? 'Back to Edit Answers' : 'العودة لمراجعة الأسئلة'}</button>
          </div>
        </article>
      </section>`;
  }

  const instantChecked = state.quizMode === 'training' && state.trainingChecked?.[q.id];

  return `
    <section class="page-banner">
      <div class="wrap row between">
        <div>
          <div class="eyebrow">${esc(title)} · ${state.quizMode === 'training' ? t('testsModeTrain', lang) : t('testsModeOfficial', lang)}</div>
          <h1>${en ? `Question ${qIdx + 1} of ${items.length}` : `السؤال ${qIdx + 1} من ${items.length}`}</h1>
          <p>${
            official
              ? en
                ? `Attempt ${attempts.length} of ${data.settings.attempts} · Passing grade ${data.settings.pass}% · Auto-saved`
                : `المحاولات ${attempts.length} من ${data.settings.attempts} · درجة النجاح ${data.settings.pass}% · حفظ تلقائي مفعّل`
              : en
              ? 'Instant training mode with hints and live feedback.'
              : 'وضع تدريب فوري مع تلميحات وتصحيح مباشر دون احتساب محاولة.'
          }</p>
        </div>
        <div class="row">
          <button type="button" class="btn small" data-set-quiz-mode="${state.quizMode === 'training' ? 'official' : 'training'}">${en ? 'Switch to:' : 'تبديل إلى:'} ${state.quizMode === 'training' ? t('testsModeOfficial', lang) : t('testsModeTrain', lang)}</button>
          ${state.quizTimerEnabled ? `<span class="pill" id="quiz-timer">${en ? `Timer: ${state.quizTimeLeft} s` : `المؤقت: ${state.quizTimeLeft} ث`}</span>` : ''}
          <button type="button" class="btn small subtle" data-action="quiz-toggle-timer">${state.quizTimerEnabled ? (en ? 'Hide Timer' : 'إخفاء المؤقت') : en ? 'Optional Timer' : 'مؤقت اختياري'}</button>
        </div>
      </div>
    </section>

    <section class="wrap section stack">
      <div class="panel stack">
        <div class="row between">
          <small class="muted">${en ? 'Answered:' : 'نسبة الإجابة:'} ${answeredCount} / ${items.length} (${pctDone}%)</small>
          <small class="accent">${questionTypeLabel(q.type, lang)} · ${q.difficulty} · DOK ${q.dok} · ${esc(q.concept)}</small>
        </div>
        <div class="progress"><span style="width:${Math.max(5, pctDone)}%"></span></div>

        <div class="quiz-nav-pills" role="navigation" aria-label="Questions">
          ${items
            .map((it, idx) => {
              const filled = draft[it.id] !== undefined && String(draft[it.id]).trim() !== '';
              const active = idx === qIdx;
              return `<button type="button" class="btn small ${active ? 'current' : filled ? 'primary' : 'subtle'}" data-quiz-goto="${idx}">${idx + 1}</button>`;
            })
            .join('')}
        </div>

        <div class="quiz-stage-grid">
          <div class="quiz-visual-col">
            ${renderQuestionVisualBlock(q, esc, data.liteMode, theme, lang)}
          </div>
          <div class="quiz-prompt-col stack">
            <h2 style="font-size:1.3rem">${qIdx + 1}. ${esc(q.prompt)}</h2>
            <div class="row">
              ${audioButton(q.prompt, t('listen', lang), `question-${q.id}`)}
              ${state.quizMode === 'training' ? `<button type="button" class="btn small" data-action="quiz-show-hint">${t('gamesHint', lang)}</button>` : ''}
            </div>
            ${state.quizShowHint ? `<div class="feedback">${en ? 'Hint:' : 'تلميح:'} ${esc(q.hint || lessons[q.lesson]?.help)}</div>` : ''}
            <div data-quiz-input-wrap="${esc(q.id)}">
              ${renderQuestionInput(q, draft[q.id], esc, lang)}
            </div>
            ${
              instantChecked
                ? `<div class="feedback ${instantChecked.ok ? '' : 'incorrect'}">${instantChecked.ok ? (en ? '✓ Correct!' : '✓ إجابة صحيحة!') : en ? '✕ Review concept:' : '✕ راجع الفكرة:'} ${esc(q.explain)}</div>`
                : ''
            }
          </div>
        </div>

        <div class="row between" style="border-top:1px solid var(--line);padding-top:14px">
          <div class="row">
            <button type="button" class="btn small" data-quiz-goto="${Math.max(0, qIdx - 1)}" ${qIdx === 0 ? 'disabled' : ''}>${en ? 'Previous' : 'السابق'}</button>
            <button type="button" class="btn small" data-quiz-goto="${Math.min(items.length - 1, qIdx + 1)}" ${qIdx === items.length - 1 ? 'disabled' : ''}>${en ? 'Next' : 'التالي'}</button>
          </div>
          <div class="row">
            ${state.quizMode === 'training' ? `<button type="button" class="btn small" data-action="quiz-check-one">${en ? 'Instant Check' : 'تحقق فوري من هذا السؤال'}</button>` : ''}
            <button type="button" class="btn primary" data-action="quiz-open-review">${en ? 'Review & Submit' : 'مراجعة وتسليم الاختبار'}</button>
          </div>
        </div>
      </div>
    </section>`;
}

export function mountQuizRunner({ state, $, onTimeTick, onTimeOut, lang = 'ar' }) {
  destroyQuizRunner();
  if (!state.quizTimerEnabled || state.quizResult || state.quizReviewScreen) return;
  const en = lang === 'en';
  quizTimerId = setInterval(() => {
    if (!state.quizTimerEnabled || state.quizResult || state.quizReviewScreen) return;
    state.quizTimeLeft = Math.max(0, (state.quizTimeLeft ?? 300) - 1);
    const el = $('#quiz-timer');
    if (el) el.textContent = en ? `Timer: ${state.quizTimeLeft} s` : `المؤقت: ${state.quizTimeLeft} ث`;
    if (onTimeTick) onTimeTick(state.quizTimeLeft);
    if (state.quizTimeLeft === 0) {
      destroyQuizRunner();
      if (onTimeOut) onTimeOut();
    }
  }, 1000);
}

export function gradeQuizAttempt({ id, items, draft, settings, quizStarted }) {
  const outcomes = items.map(q => {
    const val = draft[q.id] ?? '';
    return {
      id: q.id,
      lesson: q.lesson,
      goal: q.goal,
      dok: q.dok,
      concept: q.concept,
      ok: checkResponse(q, String(val))
    };
  });
  const score = items.length ? Math.round((outcomes.filter(r => r.ok).length / items.length) * 100) : 0;
  return {
    id,
    date: Date.now(),
    score,
    passed: score >= (settings.pass ?? 70),
    elapsed: Math.max(1, Math.round((Date.now() - quizStarted) / 1000)),
    items: outcomes
  };
}
