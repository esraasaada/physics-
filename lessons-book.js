// Interactive Multi-Page Digital Book for Lessons 0, 1, 2 + Custom Teacher Lessons (Bilingual AR/EN)
import { lessons, stages, questions, gameNames, connections } from './content.js';
import { t, EN_CONTENT, getQuestionData } from './i18n.js';

export const BOOK_PAGES = [
  { id: 'cover', title: 'غلاف الدرس والأهداف', stageIdx: 0 },
  { id: 'engage', title: 'التهيئة والتعلم القبلي', stageIdx: 0 },
  { id: 'explore', title: 'الاستكشاف والمختبر', stageIdx: 1 },
  { id: 'explain', title: 'الشرح العلمي والقوانين', stageIdx: 2 },
  { id: 'apply', title: 'الأمثلة والتطبيقات والربط', stageIdx: 3 },
  { id: 'evaluate', title: 'التقويم والملخص والشهادة', stageIdx: 4 }
];

// Unique bespoke scientific SVG diagram per concept (never repeated across concepts)
export function conceptDiagramSvg(lessonIdx, conceptIdx, lang = 'ar', theme = 'light') {
  const key = `${lessonIdx}-${conceptIdx}`;
  const isEn = lang === 'en';
  const isLight = theme !== 'dark';
  const bg = isLight ? '#E0F2FE' : '#092334';
  const box = isLight ? '#0284C7' : '#176A84';
  const accent = isLight ? '#0D9488' : '#53E6D4';
  const gold = isLight ? '#D97706' : '#EFBC65';
  const ink = isLight ? '#0F172A' : '#D8F7FF';

  const diagrams = {
    '0-0': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="${isEn ? 'Force per unit area equals pressure' : 'توضيح القوة العمودية على المساحة'}"><rect width="360" height="170" rx="12" fill="${bg}"/><rect x="95" y="96" width="170" height="36" rx="8" fill="${box}" opacity="0.82" stroke="${accent}" stroke-width="2"/><path d="M135 28 v56 M180 28 v56 M225 28 v56" stroke="${gold}" stroke-width="4" stroke-linecap="round"/><path d="M128 74 l7 12 7-12 M173 74 l7 12 7-12 M218 74 l7 12 7-12" fill="none" stroke="${gold}" stroke-width="3"/><text x="180" y="152" fill="${ink}" font-size="13" text-anchor="middle">${isEn ? 'Normal Force F ÷ Area A = Pressure P' : 'القوة العمودية F ÷ المساحة A = الضغط P'}</text></svg>`,
    '0-1': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="${isEn ? 'Hydrostatic pressure increases with depth' : 'ازدياد الضغط مع العمق'}"><rect width="360" height="170" rx="12" fill="${bg}"/><rect x="70" y="24" width="120" height="124" rx="10" fill="${box}" opacity="0.78" stroke="${accent}" stroke-width="2"/><path d="M190 50 Q220 52 240 66 M190 86 Q238 89 275 112 M190 122 Q265 126 320 148" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/><circle cx="190" cy="50" r="4" fill="${gold}"/><circle cx="190" cy="86" r="4" fill="${gold}"/><circle cx="190" cy="122" r="4" fill="${gold}"/><text x="145" y="160" fill="${ink}" font-size="12" text-anchor="middle">${isEn ? 'h₂ > h₁ ⇒ stronger jet (P = ρgh)' : 'h₂ > h₁ ⇒ اندفاع أكبر (P = ρgh)'}</text></svg>`,
    '0-2': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="${isEn ? 'Absolute pressure equals atmospheric plus liquid pressure' : 'الضغط المطلق مجموع الضغط الجوي وضغط السائل'}"><rect width="360" height="170" rx="12" fill="${bg}"/><rect x="65" y="72" width="230" height="76" rx="8" fill="${box}" opacity="0.78"/><path d="M65 72 H295" stroke="${accent}" stroke-width="3"/><path d="M130 22 v42 M180 22 v42 M230 22 v42" stroke="${gold}" stroke-width="2.5" stroke-dasharray="4 3"/><circle cx="180" cy="112" r="10" fill="${gold}"/><path d="M180 74 v26" stroke="${accent}" stroke-width="3"/><text x="180" y="162" fill="${ink}" font-size="12" text-anchor="middle">${isEn ? 'P_abs = P_atm (air) + ρgh (liquid)' : 'P_abs = P_atm (جوي) + ρgh (سائل)'}</text></svg>`,
    '1-0': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="${isEn ? 'Pressure transmits equally through enclosed fluid' : 'انتقال الضغط بالتساوي في سائل محصور'}"><rect width="360" height="170" rx="12" fill="${bg}"/><circle cx="180" cy="86" r="46" fill="${box}" opacity="0.82" stroke="${accent}" stroke-width="2.5"/><path d="M180 20 v18 M180 86 l-32 -20 M180 86 l32 -20 M180 86 l-32 22 M180 86 l32 22 M180 86 v34" stroke="${gold}" stroke-width="3" stroke-linecap="round"/><text x="180" y="156" fill="${ink}" font-size="12" text-anchor="middle">${isEn ? 'ΔP₁ = ΔP₂ · Equal transmission in confined fluid' : 'ΔP₁ = ΔP₂ · ينتقل الضغط لكل أجزاء السائل'}</text></svg>`,
    '1-1': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="${isEn ? 'Force multiplication via piston area ratio' : 'مضاعفة القوة بزيادة المساحة'}"><rect width="360" height="170" rx="12" fill="${bg}"/><path d="M90 60 v75 h180 v-75" fill="none" stroke="${accent}" stroke-width="18" stroke-linejoin="round"/><rect x="74" y="48" width="32" height="14" rx="4" fill="${gold}"/><rect x="234" y="54" width="72" height="16" rx="4" fill="${gold}"/><path d="M90 22 v22 M270 46 v-28" stroke="${ink}" stroke-width="3"/><text x="180" y="160" fill="${ink}" font-size="12" text-anchor="middle">A₂ &gt; A₁ ⇒ F₂ = F₁ × (A₂ / A₁)</text></svg>`,
    '1-2': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="${isEn ? 'Volume conservation in hydraulic cylinders' : 'حفظ الحجم والشغل في المكبس الهيدروليكي'}"><rect width="360" height="170" rx="12" fill="${bg}"/><rect x="65" y="45" width="44" height="90" rx="5" fill="${box}" opacity="0.72" stroke="${accent}"/><rect x="65" y="45" width="44" height="44" fill="${gold}" opacity="0.72"/><rect x="200" y="70" width="95" height="65" rx="5" fill="${box}" opacity="0.72" stroke="${accent}"/><rect x="200" y="70" width="95" height="20" fill="${accent}" opacity="0.75"/><text x="180" y="156" fill="${ink}" font-size="12" text-anchor="middle">${isEn ? 'Equal displaced volume: A₁d₁ = A₂d₂' : 'الحجم المزاح متساوٍ: A₁d₁ = A₂d₂'}</text></svg>`,
    '2-0': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="${isEn ? 'Buoyant force equals displaced fluid weight' : 'وزن السائل المزاح يساوي قوة الطفو'}"><rect width="360" height="170" rx="12" fill="${bg}"/><rect x="60" y="55" width="130" height="90" rx="8" fill="${box}" opacity="0.75" stroke="${accent}"/><rect x="102" y="45" width="46" height="46" rx="6" fill="#C98B4B" stroke="${gold}"/><path d="M190 78 h35 v45" fill="none" stroke="${accent}" stroke-width="4"/><rect x="205" y="112" width="52" height="33" rx="5" fill="${box}" opacity="0.88" stroke="${accent}"/><text x="180" y="160" fill="${ink}" font-size="12" text-anchor="middle">${isEn ? 'Buoyancy Fᵦ = Displaced Weight = ρgV' : 'قوة الطفو Fᵦ = وزن السائل المزاح = ρgV'}</text></svg>`,
    '2-1': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="${isEn ? 'Floating, neutral equilibrium, and sinking states' : 'مقارنة حالات الطفو والاتزان والغوص'}"><rect width="360" height="170" rx="12" fill="${bg}"/><rect x="45" y="60" width="270" height="86" rx="10" fill="${box}" opacity="0.72"/><rect x="75" y="44" width="38" height="38" rx="6" fill="#D99F59"/><circle cx="180" cy="100" r="19" fill="${accent}"/><circle cx="265" cy="124" r="19" fill="#64748B"/><text x="94" y="162" fill="${ink}" font-size="11" text-anchor="middle">${isEn ? 'Floats' : 'يطفو'}</text><text x="180" y="162" fill="${ink}" font-size="11" text-anchor="middle">${isEn ? 'Neutral' : 'يتزن'}</text><text x="265" y="162" fill="${isEn ? '#BE123C' : '#FFB39B'}" font-size="11" text-anchor="middle">${isEn ? 'Sinks' : 'يغوص'}</text></svg>`,
    '2-2': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="${isEn ? 'Spring scale reading and apparent weight' : 'الميزان الزنبركي والوزن الظاهري'}"><rect width="360" height="170" rx="12" fill="${bg}"/><path d="M180 18 v12 l-9 5 18 7 -18 7 18 7 -9 5 v22" fill="none" stroke="${gold}" stroke-width="2.5"/><rect x="115" y="78" width="130" height="72" rx="8" fill="${box}" opacity="0.72" stroke="${accent}"/><rect x="158" y="92" width="44" height="36" rx="5" fill="#64748B" stroke="#FFFFFF"/><text x="180" y="164" fill="${ink}" font-size="12" text-anchor="middle">${isEn ? 'W_apparent = W_real − Buoyant Force Fᵦ' : 'الوزن الظاهري = الوزن الحقيقي − قوة الطفو'}</text></svg>`
  };
  return diagrams[key] || diagrams['0-0'];
}

export function renderCustomLessonPage(cl, { esc, audioButton, link, lang = 'ar' }) {
  const isEn = lang === 'en';
  return `
    <section class="page-banner">
      <div class="wrap">
        <div class="eyebrow">${isEn ? 'Teacher Custom Lesson' : 'درس مخصّص من المعلمة'}</div>
        <h1>${esc(cl.title)}</h1>
        <p>${esc(cl.summary || '')}</p>
      </div>
    </section>
    <section class="wrap section">
      <article class="panel stack">
        ${cl.image ? `<img src="${esc(cl.image)}" alt="${esc(cl.title)}" style="max-height:340px;object-fit:cover;border-radius:16px">` : ''}
        <p style="white-space:pre-line">${esc(cl.content || '')}</p>
        ${cl.formula ? `<span class="formula">${esc(cl.formula)}</span>` : ''}
        <div class="row">
          ${audioButton(`${cl.title}. ${cl.summary || ''}. ${cl.content || ''}`, t('listen', lang))}
          ${link('journey', t('viewJourney', lang), 'subtle', 'map')}
        </div>
      </article>
    </section>`;
}

export function renderBookLesson(i, activeBookPage, { profile, esc, audioButton, link, action, lessonDone, lang = 'ar', theme = 'light' }) {
  const isEn = lang === 'en';
  const baseL = lessons[i];
  const l = isEn ? { ...baseL, ...EN_CONTENT.lessons[i] } : baseL;
  const p = profile();
  const completed = p.stages[i] || [];
  const notes = p.notes || {};
  const pageTitles = isEn ? EN_CONTENT.bookPages : BOOK_PAGES.map(b => b.title);
  const stageLabels = isEn ? EN_CONTENT.stages : stages;
  const connList = isEn ? EN_CONTENT.connections : connections;
  const gNames = isEn ? [0, 1, 2, 3].map(idx => EN_CONTENT.games[`${i}-${idx}`]?.title || gameNames[i][idx]) : gameNames[i];
  const q0 = getQuestionData(questions[i][0], lang);

  const strategyBox = isEn
    ? [
        `<div class="book-strategy"><strong>Guided Scientific Inquiry:</strong> Predict first → Experiment in the lab → Log readings → Derive the physical law.</div>`,
        `<div class="book-strategy"><strong>Problem-Based Learning:</strong> Tackle lifting a heavy car → Analyze forces & areas → Apply Pascal’s principle → Verify work conservation.</div>`,
        `<div class="book-strategy"><strong>Project-Based Learning:</strong> Plan a boat hull → Test cargo & draft → Refine hull dimensions → Explain with Archimedes’ principle.</div>`
      ][i]
    : [
        `<div class="book-strategy"><strong>منهجية الاستقصاء العلمي الموجّه:</strong> تنبّأ أولًا ← جرّب في المختبر ← سجّل ملاحظاتك ← استنتج القانون الفيزيائي.</div>`,
        `<div class="book-strategy"><strong>منهجية التعلم القائم على حل المشكلات:</strong> واجه مشكلة رفع سيارة ثقيلة ← حلّل القوى والمساحات ← طبّق مبدأ باسكال ← تحقّق من الشغل والحجم.</div>`,
        `<div class="book-strategy"><strong>منهجية التعلم القائم على المشاريع:</strong> خطّط لتصميم قارب ← اختبر الحمولة والغمر ← حسّن أبعاد الهيكل ← فسّر النتيجة بقاعدة أرخميدس.</div>`
      ][i];

  const coverHtml = `
    <div class="book-cover">
      <div class="book-cover-media">
        <img src="./assets/station-${i}.webp" alt="${esc(l.title)}" referrerpolicy="no-referrer">
        <div class="book-cover-badge">${isEn ? `Station ${i + 1}` : `المحطة ${['الأولى', 'الثانية', 'الثالثة'][i]}`} · ${l.strategy}</div>
      </div>
      <div class="book-cover-info stack">
        <h2>${l.title}</h2>
        <p>${l.desc}</p>
        ${strategyBox}
        <h3>${t('bookGoals', lang)}</h3>
        <ul class="goal-list">
          ${l.goals.map((g, idx) => `<li><span class="goal-num">${idx + 1}</span><span>${g}</span></li>`).join('')}
        </ul>
        <div class="row">
          ${audioButton(`${l.title}. ${l.desc}`, t('bookListenIntro', lang), `intro-${i}`)}
          ${action('book-next', t('bookOpenPages', lang), 'primary', 'arrow')}
        </div>
      </div>
    </div>`;

  const engageHtml = `
    <div class="stack">
      <div class="book-chapter-head">
        <span class="eyebrow">${isEn ? 'Page 1 · Engage & Prior Knowledge' : 'الصفحة 1 · التهيئة الحافزة والتعلم القبلي'}</span>
        <h2>${isEn ? 'Predict Before Experimenting' : 'توقّع قبل أن تجرّب'}</h2>
      </div>
      ${strategyBox}
      <div class="panel soft-tint stack">
        <p class="lead-copy">${l.hook}</p>
        <div class="row">${audioButton(l.hook, t('listen', lang), `hook-${i}`)}</div>
      </div>
      <label class="field">${t('bookPredictLabel', lang)}
        <textarea data-note="${i}-prediction" placeholder="${t('bookPredictPh', lang)}">${esc(notes[`${i}-prediction`])}</textarea>
      </label>
      <div class="panel stack">
        <h3>${t('bookPreTest', lang)}</h3>
        <p>${q0.prompt}</p>
        <div class="row">${link(`quiz/pre-${i}`, t('bookOpenPreTest', lang), 'small', 'check')}</div>
      </div>
    </div>`;

  const exploreHtml = `
    <div class="stack">
      <div class="book-chapter-head">
        <span class="eyebrow">${isEn ? 'Page 2 · Explore & Virtual Lab' : 'الصفحة 2 · الاستكشاف والتجريب'}</span>
        <h2>${isEn ? 'Explore the Relationship Hands-On' : 'استكشف العلاقة الفيزيائية عمليًا'}</h2>
      </div>
      <div class="grid two">
        <div class="panel stack">
          <h3>${t('bookExploreSteps', lang)}</h3>
          <p>${l.steps}</p>
          <div class="row">
            ${audioButton(l.steps, t('listen', lang), `lab-${i}`)}
            ${link(`labs/${i}`, l.lab, 'primary', 'flask')}
          </div>
        </div>
        <div class="panel stack">
          <h3>${t('bookExploreObs', lang)}</h3>
          <p class="muted">${t('bookExploreHint', lang)}</p>
          <label class="field">${t('bookWhatObs', lang)}
            <textarea data-note="${i}-observation" placeholder="${t('bookObsPh', lang)}">${esc(notes[`${i}-observation`])}</textarea>
          </label>
        </div>
      </div>
    </div>`;

  const explainHtml = `
    <div class="stack">
      <div class="book-chapter-head">
        <span class="eyebrow">${isEn ? 'Page 3 · Explain Concepts & Laws' : 'الصفحة 3 · الشرح العلمي والقوانين'}</span>
        <h2>${isEn ? 'Explain Phenomena with Concepts & Equations' : 'فسّر الظواهر بالمفاهيم والمعادلات'}</h2>
      </div>
      <div class="concept-grid">
        ${l.theory
          .map(
            ([name, copy, eq], k) => `
          <article class="panel concept-card stack">
            ${conceptDiagramSvg(i, k, lang, theme)}
            <h3>${name}</h3>
            <p>${copy}</p>
            <div class="row between">
              <span class="formula">${eq}</span>
              ${audioButton(`${name}. ${copy}`, t('listen', lang), `concept-${i}-${k}`)}
            </div>
          </article>`
          )
          .join('')}
      </div>
    </div>`;

  const applyHtml = `
    <div class="stack">
      <div class="book-chapter-head">
        <span class="eyebrow">${isEn ? 'Page 4 · Worked Examples & Real-World Links' : 'الصفحة 4 · الأمثلة المحلولة والتطبيقات والربط'}</span>
        <h2>${isEn ? 'Apply Knowledge in Engineering & Life' : 'طبّق معرفتك في مواقف حياتية وهندسية'}</h2>
      </div>
      <div class="grid two">
        <article class="panel stack">
          <h3>${t('bookWorkedEx', lang)}</h3>
          <p>${l.case}</p>
          <details class="panel inner-detail">
            <summary>${t('bookShowSol', lang)}</summary>
            <p>${l.solution}</p>
          </details>
          ${audioButton(l.case, t('listen', lang), `concept-${i}-0`)}
        </article>
        <article class="panel stack">
          <h3>${t('bookEnrichAct', lang)}</h3>
          <p>${l.enrich}</p>
          <details class="panel inner-detail">
            <summary>${t('bookShowHint', lang)}</summary>
            <p>${l.help}</p>
          </details>
          <div class="row">
            ${link('connections', t('libConnections', lang), 'small', 'leaf')}
            ${link(`library/${i}`, t('bookWorksheetBtn', lang), 'small', 'book')}
          </div>
        </article>
      </div>
      <div class="panel stack">
        <h3>${t('bookConnectionsTitle', lang)}</h3>
        <div class="grid two">
          ${connList
            .slice(i, i + 2)
            .map(
              ([subj, title, ex, sol]) => `
            <div class="panel inner-detail stack">
              <small class="accent">${subj}</small>
              <b>${title}</b>
              <p class="muted">${ex}</p>
              <details><summary>${t('bookAnswer', lang)}</summary><p>${sol}</p></details>
            </div>`
            )
            .join('')}
        </div>
      </div>
    </div>`;

  const evaluateHtml = `
    <div class="stack">
      <div class="book-chapter-head">
        <span class="eyebrow">${isEn ? 'Page 5 · Evaluate, Differentiate & Summarize' : 'الصفحة 5 · التقويم والتمايز والملخص'}</span>
        <h2>${isEn ? 'Assess Mastery & Earn Your Certificate' : 'قوّم فهمك واحصل على الشهادة'}</h2>
      </div>
      <div class="grid two">
        <article class="panel stack">
          <h3>${t('bookGoalEval', lang)}</h3>
          <div class="stack">
            ${l.goals
              .map(
                (goal, j) => `
              <div class="row between goal-check-row">
                <span>${j + 1}. ${goal}</span>
                ${link(`quiz/goal-${i}-${j}`, t('bookEvalGoalBtn', lang), 'small', 'check')}
              </div>`
              )
              .join('')}
          </div>
        </article>
        <article class="panel stack">
          <h3>${t('bookDokTitle', lang)}</h3>
          <p class="muted">${t('bookDokSub', lang)}</p>
          <div class="stack">
            ${[1, 2, 3]
              .map(d =>
                link(
                  `quiz/dok-${i}-${d}`,
                  (isEn
                    ? ['DOK 1 · Core Concepts Recall', 'DOK 2 · Application & Calculations', 'DOK 3 · Strategic Engineering & Design']
                    : ['DOK 1 · تذكر المفاهيم الأساسية', 'DOK 2 · التطبيق والتحليل الحسابي', 'DOK 3 · التفكير الاستراتيجي والتصميم'])[d - 1],
                  'small',
                  'compass'
                )
              )
              .join('')}
          </div>
          <h3>${t('bookGamesTitle', lang)}</h3>
          <div class="row">
            ${gNames.map((n, j) => link(`play/${i}/${j}`, n, 'small', 'game')).join('')}
          </div>
        </article>
      </div>
      <div class="grid two">
        <article class="panel stack">
          <h3>${t('bookSummaryTitle', lang)}</h3>
          <ul>
            ${l.theory.map(([name, , eq]) => `<li><b>${name}:</b> <span class="formula">${eq}</span></li>`).join('')}
          </ul>
          <p><b>${t('bookHomework', lang)}</b> ${l.enrich}</p>
        </article>
        <article class="panel stack">
          <h3>${t('bookExitTitle', lang)}</h3>
          <label class="field">${t('bookExitQ', lang)}
            <textarea data-note="${i}-exit" placeholder="${t('bookExitPh', lang)}">${esc(notes[`${i}-exit`])}</textarea>
          </label>
          <div class="row">
            ${link(`quiz/lesson-${i}`, t('bookFinalBtn', lang), 'primary', 'check')}
            ${lessonDone(p, i) ? link(`certificate/${i}`, t('bookCertBtn', lang), 'small', 'medal') : ''}
          </div>
        </article>
      </div>
    </div>`;

  const body = [coverHtml, engageHtml, exploreHtml, explainHtml, applyHtml, evaluateHtml][activeBookPage] || coverHtml;
  const progressPct = Math.round(((completed.length + (lessonDone(p, i) ? 1 : 0)) / 6) * 100);

  return `
    <section class="page-banner">
      <div class="wrap row between">
        <div>
          <div class="eyebrow">${l.strategy} · ${isEn ? 'Digital Book' : 'كتاب تفاعلي'}</div>
          <h1>${l.title}</h1>
          <p>${l.desc}</p>
        </div>
        <div class="book-page-counter">${t('bookPageOf', lang, { cur: activeBookPage + 1, tot: BOOK_PAGES.length })}</div>
      </div>
    </section>
    <section class="wrap section">
      <div class="lesson-layout">
        <aside class="panel stack book-sidebar">
          <h3>${t('bookIndex', lang)}</h3>
          <div class="steps">
            ${BOOK_PAGES.map(
              (pg, idx) => `
              <button type="button" data-action="book-page-${idx}" class="btn small ${idx === activeBookPage ? 'current' : ''}" ${idx === activeBookPage ? 'aria-current="page"' : ''}>
                <span>${completed.includes(pg.stageIdx) && idx > 0 ? '✓' : idx + 1}</span>
                <span>${pageTitles[idx]}</span>
              </button>`
            ).join('')}
          </div>
          <div class="progress"><span style="width:${progressPct}%"></span></div>
          <small class="muted">${t('bookProgressLabel', lang, { pct: progressPct, done: completed.length })}</small>
          <div class="stack">
            <small class="muted">${t('bookQuick5E', lang)}</small>
            <div class="row">
              ${stageLabels.map((sName, sIdx) => `<button type="button" data-action="stage-${sIdx}" class="btn small ${completed.includes(sIdx) ? 'primary' : 'subtle'}">${completed.includes(sIdx) ? '✓ ' : ''}${sName}</button>`).join('')}
            </div>
          </div>
        </aside>
        <article class="panel lesson-panel book-frame">
          ${body}
          <div class="row between book-nav-foot">
            ${activeBookPage > 0 ? action('book-prev', t('bookPrev', lang), 'subtle') : '<span></span>'}
            <div class="row">
              ${activeBookPage > 0 ? action('stage-complete', activeBookPage < BOOK_PAGES.length - 1 ? t('bookNext', lang) : t('bookFinish', lang), 'primary', 'arrow') : ''}
            </div>
          </div>
        </article>
      </div>
    </section>`;
}
