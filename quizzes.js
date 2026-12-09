// Upgraded Electronic Tests Engine: Unique 3D visuals per question, diverse question types,
// Training vs Official mode, auto-save drafts, review screen, mastery report & remediation links.
import { lessons, questions, finalQuestions, responseTasks, checkResponse, gameNames } from './content.js';
import { render3DVisualBox } from './visuals3d.js';
import { playSfx } from './audio-engine.js';

let quizTimerId = null;

export function destroyQuizRunner() {
  if (quizTimerId) {
    clearInterval(quizTimerId);
    quizTimerId = null;
  }
}

export function masteryTier(pct, thresholds = { developing: 55, proficient: 75, extending: 90 }) {
  if (pct === null || pct === undefined) return { id: 'none', label: 'غير مقاس بعد', en: 'Not Assessed', cls: 'muted' };
  if (pct >= (thresholds.extending ?? 90)) return { id: 'extending', label: 'متقدم', en: 'Extending', cls: 'tier-extending' };
  if (pct >= (thresholds.proficient ?? 75)) return { id: 'proficient', label: 'متمكن', en: 'Proficient', cls: 'tier-proficient' };
  if (pct >= (thresholds.developing ?? 55)) return { id: 'developing', label: 'نامٍ', en: 'Developing', cls: 'tier-developing' };
  return { id: 'emerging', label: 'ناشئ', en: 'Emerging', cls: 'tier-emerging' };
}

export function getAllQuestions(data) {
  const base = questions.flat().map(q => ({ ...q, ...(data.settings?.custom?.[q.id] || {}) }));
  const customAdded = (data.customQuestions || []).map(q => ({ ...q }));
  return [...base, ...customAdded];
}

export function quizConfig(id, data) {
  if (id === 'final') {
    const customFinal = (data.customQuestions || []).filter(q => q.includeFinal);
    return ['الاختبار النهائي الشامل للوحدة', [...finalQuestions, ...customFinal], true];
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
  if (mode === 'pre') return ['التعلّم القبلي · ' + lessons[s].station, group.slice(0, 3), false];
  if (mode === 'goal') return ['تقويم بنائي · ' + lessons[s].goals[j], group.filter(q => q.goal === Number(j)).slice(0, 3), false];
  if (mode === 'dok') return ['التعلّم المتمايز · DOK ' + j, group.filter(q => q.dok === Number(j)), false];
  if (mode === 'lesson') return ['اختبار نهاية الدرس · ' + lessons[s].station, group, true];
  return null;
}

export function bankItems(id, config, data) {
  return config[1]
    .filter(q => id === 'final' || !(data.settings?.hidden || []).includes(q.id))
    .map(q => ({ ...q, ...(data.settings?.custom?.[q.id] || {}) }));
}

export function renderTestsHub({ profile, data, quizMode, link }) {
  const p = profile();
  const customQuizzes = data.customQuizzes || [];
  const totalQ = getAllQuestions(data).length;

  return `
    <section class="page-banner">
      <div class="wrap row between">
        <div>
          <div class="eyebrow">القياس والتقويم الإلكتروني الذكي</div>
          <h1>الاختبارات التفاعلية وبنك الأسئلة (${totalQ} سؤالًا)</h1>
          <p>كل سؤال مزوّد بشكل ثلاثي الأبعاد فريد ودقيق دون كشف الإجابة، مع نمطي التدريب الفوري والاختبار الرسمي.</p>
        </div>
        <div class="panel inner-detail stack" style="min-width:250px;gap:8px">
          <small style="font-weight:800">نمط التقديم الافتراضي:</small>
          <div class="row">
            <button type="button" class="btn small ${quizMode === 'training' ? 'primary' : 'subtle'}" data-set-quiz-mode="training">وضع التدريب الفوري</button>
            <button type="button" class="btn small ${quizMode === 'official' ? 'primary' : 'subtle'}" data-set-quiz-mode="official">وضع الاختبار الرسمي</button>
          </div>
        </div>
      </div>
    </section>

    <section class="wrap section">
      <div class="grid">
        ${lessons
          .map((l, i) => {
            const attempts = p.attempts[`lesson-${i}`] || [];
            const best = attempts.length ? Math.max(...attempts.map(a => a.score)) : null;
            return `
            <article class="panel stack">
              <div class="eyebrow">${l.station}</div>
              <h3>${l.title}</h3>
              <p class="muted">محاولات مسجّلة: ${attempts.length} ${best !== null ? `· أعلى علامة: ${best}%` : ''}</p>
              <div class="row">
                ${link(`quiz/lesson-${i}`, 'اختبار الدرس الشامل', 'primary', 'check')}
                ${link(`quiz/pre-${i}`, 'تمهيدي', 'small')}
                ${link(`quiz/dok-${i}-3`, 'تحدّي DOK 3', 'small', 'compass')}
              </div>
            </article>`;
          })
          .join('')}
      </div>

      <article class="panel row between" style="margin-top:20px">
        <div class="stack" style="gap:6px">
          <div class="eyebrow">التقويم الختامي للوحدة</div>
          <h3>الاختبار النهائي الشامل لوحدة الموائع السكونية</h3>
          <p class="muted">يغطي المحطات الثلاث بمستويات التفكير DOK 1–3 وتنوع الأسئلة التفاعلية، ويؤهل للحصول على شهادة التفوق PDF.</p>
        </div>
        <div class="row">
          ${link('quiz/final', 'ابدأ الاختبار النهائي', 'primary', 'check')}
        </div>
      </article>

      ${
        customQuizzes.length
          ? `<div class="stack" style="margin-top:22px">
              <h3>اختبارات مخصّصة من المعلمة</h3>
              <div class="grid">
                ${customQuizzes
                  .map(
                    cq => `
                  <article class="panel stack">
                    <h4>${cq.title}</h4>
                    <p class="muted">${cq.questionIds.length} أسئلة · ${cq.official ? 'اختبار رسمي' : 'تدريب مخصّص'}</p>
                    ${link(`quiz/${cq.id}`, 'افتح الاختبار', 'primary', 'check')}
                  </article>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }
    </section>`;
}

function questionTypeArabic(type) {
  const map = {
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
  return map[type] || 'سؤال تفاعلي';
}

function renderQuestionVisualBlock(q, esc, liteMode) {
  if (q.customImage) {
    return `
      <figure class="vis3d-box is-zoomable">
        <div class="vis3d-stage">
          <img src="${esc(q.customImage)}" alt="${esc(q.alt || q.prompt)}" class="vis3d-img">
        </div>
        <button type="button" class="vis3d-zoom-btn" data-zoom-custom="${esc(q.customImage)}" data-zoom-alt="${esc(q.alt || q.prompt)}">تكبير الشكل</button>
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
    extraClass: liteMode ? 'is-lite' : ''
  });
}

function renderQuestionInput(q, draftVal, esc) {
  const task = responseTasks[q.id];
  if (task) {
    const parts = String(draftVal || '').split('|');
    return `<div class="options">${task.labels
      .map((label, j) => {
        const cur = parts[j] ?? '';
        return task.choices.length
          ? `<label class="field">${esc(label)}<select data-q-sub="${j}"><option value="">اختر الإجابة الصحيحة</option>${task.choices
              .map((choice, k) => `<option value="${k}" ${cur === String(k) ? 'selected' : ''}>${esc(choice)}</option>`)
              .join('')}</select></label>`
          : `<label class="field">${esc(label)}<input data-q-sub="${j}" value="${esc(cur)}" autocomplete="off" placeholder="اكتب المصطلح العلمي..."></label>`;
      })
      .join('')}</div>`;
  }

  if (q.hotspot) {
    const picked = q.hotspot.zones.find(z => z.value === draftVal);
    return `
      <div class="panel inner-detail stack" style="gap:6px">
        <small>انقر مباشرة على النقطة الصحيحة فوق المجسم ثلاثي الأبعاد أعلاه (أو اختر التسمية الموافقة):</small>
        <div class="row">
          ${q.hotspot.zones
            .map(
              z =>
                `<button type="button" class="btn small ${draftVal === z.value ? 'primary' : 'subtle'}" data-hotspot-pick="${z.value}">${esc(z.label)}</button>`
            )
            .join('')}
        </div>
        <small class="accent">المحدد حاليًا: <b>${picked ? esc(picked.label) : 'لم يُحدّد بعد'}</b></small>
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

  return `<label class="field">أدخل القيمة العددية (تُقبل الأرقام العربية أو الإنجليزية ضمن هامش الدقة العلمي)
    <input type="text" name="q-active" value="${esc(draftVal || '')}" inputmode="decimal" autocomplete="off" placeholder="مثال: 3000">
  </label>`;
}

export function renderQuizPage({ id, state, profile, data, esc, action, link, audioButton }) {
  const config = quizConfig(id, data);
  if (!config) return null;
  const [title, , official] = config;
  const items = bankItems(id, config, data);
  const p = profile();
  const attempts = p.attempts[id] || [];
  const thresholds = data.settings?.mastery || { developing: 55, proficient: 75, extending: 90 };
  const result = state.quizResult?.id === id ? state.quizResult : null;
  const locked = official && state.quizMode === 'official' && (!data.settings.open || attempts.length >= data.settings.attempts);

  if (result) {
    const tier = masteryTier(result.score, thresholds);
    const correctCount = result.items.filter(x => x.ok).length;
    const wrongItems = result.items.filter(x => !x.ok);
    const conceptMap = {};
    result.items.forEach((it, idx) => {
      const q = items[idx];
      const concept = q?.concept || lessons[it.lesson]?.station || 'الموائع';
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
            <div class="eyebrow">تقرير نتيجة التقييم · ${state.quizMode === 'training' ? 'وضع التدريب' : 'وضع الاختبار الرسمي'}</div>
            <h1>${title}</h1>
          </div>
          <span class="pill ${tier.cls}">مستوى الإتقان: ${tier.label}</span>
        </div>
      </section>

      <section class="wrap section stack">
        <article class="panel stack">
          <div class="row between">
            <h2>النتيجة النهائية: ${result.score}%</h2>
            <span class="pill ${result.passed ? 'accent' : 'incorrect'}">${result.passed ? 'اجتزت بدرجة النجاح ✓' : 'تحتاج مراجعة إضافية'}</span>
          </div>
          <div class="progress"><span style="width:${result.score}%"></span></div>
          <div class="stats">
            <div class="stat"><small>الإجابات الصحيحة</small><b>${correctCount} / ${result.items.length}</b></div>
            <div class="stat"><small>الإجابات الخاطئة</small><b>${wrongItems.length}</b></div>
            <div class="stat"><small>الزمن المستغرق</small><b>${result.elapsed} ثانية</b></div>
            <div class="stat"><small>مستوى الإتقان</small><b>${tier.label}</b></div>
          </div>

          <div class="grid two">
            <div class="panel inner-detail stack">
              <b>نقاط القوة والمفاهيم المتقنة</b>
              ${strengths.length ? strengths.map(c => `<p class="accent">✓ ${esc(c.name)} (${c.pct}%)</p>`).join('') : '<p class="muted">واصل التدريب لتظهر المفاهيم المتقنة هنا.</p>'}
            </div>
            <div class="panel inner-detail stack">
              <b>مفاهيم يُنصح بمراجعتها</b>
              ${
                needsReview.length
                  ? needsReview
                      .map(
                        c =>
                          `<div class="row between"><span class="gold-text">• ${esc(c.name)} (${c.pct}%)</span>${link(`lesson/${c.lesson}`, 'راجع الدرس', 'small')}</div>`
                      )
                      .join('')
                  : '<p class="accent">أداء شامل متميز في جميع المفاهيم!</p>'
              }
            </div>
          </div>

          <div class="row">
            ${locked ? '' : action('retake', 'إعادة الاختبار', 'primary')}
            ${missedLessons.map(li => link(`labs/${li}`, `مختبر ${lessons[li].station}`, 'small', 'flask')).join('')}
            ${missedLessons.map(li => link(`play/${li}/0`, `لعبة ${gameNames[li]?.[0] || ''}`, 'small', 'game')).join('')}
            ${result.passed && (id === 'final' || id.startsWith('lesson-')) ? link(`certificate/${id === 'final' ? 'final' : id.split('-')[1]}`, 'عرض الشهادة', 'small', 'medal') : ''}
            ${link('student', 'لوحة الطالب', 'subtle')}
          </div>
        </article>

        <h3>مراجعة الإجابات والتفسير العلمي</h3>
        ${items
          .map((q, i) => {
            const ok = result.items[i]?.ok;
            return `
            <article class="panel stack">
              <div class="row between">
                <b>${i + 1}. ${esc(q.prompt)}</b>
                <small class="muted">${questionTypeArabic(q.type)} · DOK ${q.dok}</small>
              </div>
              <div class="quiz-review-grid">
                <div class="quiz-review-vis">${renderQuestionVisualBlock(q, esc, data.liteMode)}</div>
                <div class="stack">
                  <div class="feedback ${ok ? '' : 'incorrect'}">${ok ? '✓ إجابة صحيحة' : '✕ إجابة غير صحيحة'} · ${esc(q.explain)}</div>
                  <div class="row">
                    ${link(`lesson/${q.lesson}`, `درس ${lessons[q.lesson].station}`, 'small', 'book')}
                    ${link(`play/${q.lesson}/0`, `تدرب بلعبة ${gameNames[q.lesson]?.[0] || ''}`, 'small', 'game')}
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
      <section class="page-banner"><div class="wrap"><div class="eyebrow">القياس والتقويم</div><h1>${title}</h1></div></section>
      <section class="wrap section">
        <div class="panel stack">
          <p>${data.settings.open ? 'استُخدمت جميع المحاولات المتاحة لهذا الاختبار الرسمي. يمكنك التبديل إلى «وضع التدريب» للتمرّن بحرية.' : 'الاختبارات الرسمية مغلقة حاليًا من إعدادات المعلمة.'}</p>
          <div class="row">
            <button type="button" class="btn primary" data-set-quiz-mode="training">تدرّب الآن (وضع التدريب)</button>
            ${link('student', 'لوحة الطالب', 'small')}
          </div>
        </div>
      </section>`;
  }

  if (!items.length) {
    return `<section class="page-banner"><div class="wrap"><h1>${title}</h1></div></section><section class="wrap section"><p class="panel">لا توجد أسئلة مفعّلة لهذا الاختبار.</p></section>`;
  }

  const draft = state.quizDrafts[id] || {};
  const qIdx = Math.max(0, Math.min(items.length - 1, state.quizIndex || 0));
  const q = items[qIdx];
  const answeredCount = items.filter(it => draft[it.id] !== undefined && String(draft[it.id]).trim() !== '').length;
  const pctDone = Math.round((answeredCount / items.length) * 100);

  // Pre-submit review screen
  if (state.quizReviewScreen) {
    return `
      <section class="page-banner"><div class="wrap"><div class="eyebrow">مراجعة ما قبل التسليم</div><h1>${title}</h1></div></section>
      <section class="wrap section stack">
        <article class="panel stack">
          <h2>ملخص الإجابات قبل التسليم (${answeredCount} من ${items.length})</h2>
          <p class="muted">تحقق من الأسئلة المجاب عنها أو عد لتعديل أي سؤال قبل التسليم النهائي للتصحيح.</p>
          <div class="quiz-nav-pills">
            ${items
              .map((it, idx) => {
                const filled = draft[it.id] !== undefined && String(draft[it.id]).trim() !== '';
                return `<button type="button" class="btn small ${filled ? 'primary' : 'subtle'}" data-quiz-goto="${idx}">س ${idx + 1} ${filled ? '✓' : '؟'}</button>`;
              })
              .join('')}
          </div>
          <div class="row" style="margin-top:14px">
            <button type="button" class="btn primary" data-action="quiz-confirm-submit">تسليم الاختبار نهائيًا</button>
            <button type="button" class="btn subtle" data-action="quiz-back-edit">العودة لمراجعة الأسئلة</button>
          </div>
        </article>
      </section>`;
  }

  const instantChecked = state.quizMode === 'training' && state.trainingChecked?.[q.id];

  return `
    <section class="page-banner">
      <div class="wrap row between">
        <div>
          <div class="eyebrow">${title} · ${state.quizMode === 'training' ? 'وضع التدريب الفوري' : 'الاختبار الرسمي'}</div>
          <h1>السؤال ${qIdx + 1} من ${items.length}</h1>
          <p>${official ? `المحاولات ${attempts.length} من ${data.settings.attempts} · درجة النجاح ${data.settings.pass}% · حفظ تلقائي مفعّل` : 'وضع تدريب فوري مع تلميحات وتصحيح مباشر دون احتساب محاولة.'}</p>
        </div>
        <div class="row">
          <button type="button" class="btn small" data-set-quiz-mode="${state.quizMode === 'training' ? 'official' : 'training'}">تبديل إلى: ${state.quizMode === 'training' ? 'الاختبار الرسمي' : 'وضع التدريب'}</button>
          ${state.quizTimerEnabled ? `<span class="pill" id="quiz-timer">المؤقت: ${state.quizTimeLeft} ث</span>` : ''}
          <button type="button" class="btn small subtle" data-action="quiz-toggle-timer">${state.quizTimerEnabled ? 'إخفاء المؤقت' : 'مؤقت اختياري'}</button>
        </div>
      </div>
    </section>

    <section class="wrap section stack">
      <div class="panel stack">
        <div class="row between">
          <small class="muted">نسبة الإجابة: ${answeredCount} / ${items.length} (${pctDone}%)</small>
          <small class="accent">${questionTypeArabic(q.type)} · ${q.difficulty} · DOK ${q.dok} · ${esc(q.concept)}</small>
        </div>
        <div class="progress"><span style="width:${Math.max(5, pctDone)}%"></span></div>

        <div class="quiz-nav-pills" role="navigation" aria-label="التنقل بين الأسئلة">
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
            ${renderQuestionVisualBlock(q, esc, data.liteMode)}
          </div>
          <div class="quiz-prompt-col stack">
            <h2 style="font-size:1.3rem">${qIdx + 1}. ${esc(q.prompt)}</h2>
            <div class="row">
              ${audioButton(q.prompt, 'استمع للسؤال', `question-${q.id}`)}
              ${state.quizMode === 'training' ? `<button type="button" class="btn small" data-action="quiz-show-hint">تلميح علمي</button>` : ''}
            </div>
            ${state.quizShowHint ? `<div class="feedback">تلميح: ${esc(q.hint || lessons[q.lesson]?.help)}</div>` : ''}
            <div data-quiz-input-wrap="${esc(q.id)}">
              ${renderQuestionInput(q, draft[q.id], esc)}
            </div>
            ${
              instantChecked
                ? `<div class="feedback ${instantChecked.ok ? '' : 'incorrect'}">${instantChecked.ok ? '✓ إجابة صحيحة!' : '✕ راجع الفكرة:'} ${esc(q.explain)}</div>`
                : ''
            }
          </div>
        </div>

        <div class="row between" style="border-top:1px solid var(--line);padding-top:14px">
          <div class="row">
            <button type="button" class="btn small" data-quiz-goto="${Math.max(0, qIdx - 1)}" ${qIdx === 0 ? 'disabled' : ''}>السابق</button>
            <button type="button" class="btn small" data-quiz-goto="${Math.min(items.length - 1, qIdx + 1)}" ${qIdx === items.length - 1 ? 'disabled' : ''}>التالي</button>
          </div>
          <div class="row">
            ${state.quizMode === 'training' ? `<button type="button" class="btn small" data-action="quiz-check-one">تحقق فوري من هذا السؤال</button>` : ''}
            <button type="button" class="btn primary" data-action="quiz-open-review">مراجعة وتسليم الاختبار</button>
          </div>
        </div>
      </div>
    </section>`;
}

export function mountQuizRunner({ state, $, onTimeTick, onTimeOut }) {
  destroyQuizRunner();
  if (!state.quizTimerEnabled || state.quizResult || state.quizReviewScreen) return;
  quizTimerId = setInterval(() => {
    if (!state.quizTimerEnabled || state.quizResult || state.quizReviewScreen) return;
    state.quizTimeLeft = Math.max(0, (state.quizTimeLeft ?? 300) - 1);
    const el = $('#quiz-timer');
    if (el) el.textContent = `المؤقت: ${state.quizTimeLeft} ث`;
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
