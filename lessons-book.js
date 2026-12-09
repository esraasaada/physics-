// Interactive Multi-Page Digital Book for Lessons 0, 1, 2
import { lessons, stages, questions, gameNames, connections } from './content.js';

export const BOOK_PAGES = [
  { id: 'cover', title: 'غلاف الدرس والأهداف', stageIdx: 0 },
  { id: 'engage', title: 'التهيئة والتعلم القبلي', stageIdx: 0 },
  { id: 'explore', title: 'الاستكشاف والمختبر', stageIdx: 1 },
  { id: 'explain', title: 'الشرح العلمي والقوانين', stageIdx: 2 },
  { id: 'apply', title: 'الأمثلة والتطبيقات والربط', stageIdx: 3 },
  { id: 'evaluate', title: 'التقويم والملخص والشهادة', stageIdx: 4 }
];

// Unique bespoke scientific SVG diagram per concept (never repeated across concepts)
export function conceptDiagramSvg(lessonIdx, conceptIdx) {
  const key = `${lessonIdx}-${conceptIdx}`;
  const diagrams = {
    '0-0': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="توضيح القوة العمودية على المساحة"><rect width="360" height="170" rx="12" fill="#092334"/><rect x="95" y="96" width="170" height="36" rx="8" fill="#176a84" stroke="#53e6d4" stroke-width="2"/><path d="M135 28 v56 M180 28 v56 M225 28 v56" stroke="#efbc65" stroke-width="4" stroke-linecap="round"/><path d="M128 74 l7 12 7-12 M173 74 l7 12 7-12 M218 74 l7 12 7-12" fill="none" stroke="#efbc65" stroke-width="3"/><text x="180" y="152" fill="#d8f7ff" font-size="13" text-anchor="middle">القوة العمودية F ÷ المساحة A = الضغط P</text></svg>`,
    '0-1': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="ازدياد الضغط مع العمق"><rect width="360" height="170" rx="12" fill="#092334"/><rect x="70" y="24" width="120" height="124" rx="10" fill="#0f5a75" stroke="#60ebd7" stroke-width="2"/><path d="M190 50 Q220 52 240 66 M190 86 Q238 89 275 112 M190 122 Q265 126 320 148" fill="none" stroke="#60ebd7" stroke-width="4" stroke-linecap="round"/><circle cx="190" cy="50" r="4" fill="#efbc65"/><circle cx="190" cy="86" r="4" fill="#efbc65"/><circle cx="190" cy="122" r="4" fill="#efbc65"/><text x="130" y="160" fill="#d8f7ff" font-size="12" text-anchor="middle">h₂ &gt; h₁ ⇒ اندفاع أكبر (P = ρgh)</text></svg>`,
    '0-2': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="الضغط المطلق مجموع الضغط الجوي وضغط السائل"><rect width="360" height="170" rx="12" fill="#092334"/><rect x="65" y="72" width="230" height="76" rx="8" fill="#106684"/><path d="M65 72 H295" stroke="#53e6d4" stroke-width="3"/><path d="M130 22 v42 M180 22 v42 M230 22 v42" stroke="#b9d7ff" stroke-width="2.5" stroke-dasharray="4 3"/><circle cx="180" cy="112" r="10" fill="#efbc65"/><path d="M180 74 v26" stroke="#53e6d4" stroke-width="3"/><text x="180" y="162" fill="#d8f7ff" font-size="12" text-anchor="middle">P_abs = P_atm (جوي) + ρgh (سائل)</text></svg>`,
    '1-0': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="انتقال الضغط بالتساوي في سائل محصور"><rect width="360" height="170" rx="12" fill="#092334"/><circle cx="180" cy="86" r="46" fill="#136a84" stroke="#53e6d4" stroke-width="2.5"/><path d="M180 20 v18 M180 86 l-32 -20 M180 86 l32 -20 M180 86 l-32 22 M180 86 l32 22 M180 86 v34" stroke="#efbc65" stroke-width="3" stroke-linecap="round"/><text x="180" y="156" fill="#d8f7ff" font-size="12" text-anchor="middle">ΔP₁ = ΔP₂ · ينتقل الضغط لكل أجزاء السائل</text></svg>`,
    '1-1': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="مضاعفة القوة بزيادة المساحة"><rect width="360" height="170" rx="12" fill="#092334"/><path d="M90 60 v75 h180 v-75" fill="none" stroke="#53e6d4" stroke-width="18" stroke-linejoin="round"/><rect x="74" y="48" width="32" height="14" rx="4" fill="#efbc65"/><rect x="234" y="54" width="72" height="16" rx="4" fill="#efbc65"/><path d="M90 22 v22 M270 46 v-28" stroke="#ffffff" stroke-width="3"/><text x="180" y="160" fill="#d8f7ff" font-size="12" text-anchor="middle">A₂ &gt; A₁ ⇒ F₂ = F₁ × (A₂ / A₁)</text></svg>`,
    '1-2': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="حفظ الحجم والشغل في المكبس الهيدروليكي"><rect width="360" height="170" rx="12" fill="#092334"/><rect x="65" y="45" width="44" height="90" rx="5" fill="#135d78" stroke="#53e6d4"/><rect x="65" y="45" width="44" height="44" fill="#efbc65" opacity="0.6"/><rect x="200" y="70" width="95" height="65" rx="5" fill="#135d78" stroke="#53e6d4"/><rect x="200" y="70" width="95" height="20" fill="#53e6d4" opacity="0.6"/><text x="180" y="156" fill="#d8f7ff" font-size="12" text-anchor="middle">الحجم المزاح متساوٍ: A₁d₁ = A₂d₂</text></svg>`,
    '2-0': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="وزن السائل المزاح يساوي قوة الطفو"><rect width="360" height="170" rx="12" fill="#092334"/><rect x="60" y="55" width="130" height="90" rx="8" fill="#116785" stroke="#53e6d4"/><rect x="102" y="45" width="46" height="46" rx="6" fill="#c98b4b" stroke="#ffe5a3"/><path d="M190 78 h35 v45" fill="none" stroke="#53e6d4" stroke-width="4"/><rect x="205" y="112" width="52" height="33" rx="5" fill="#148aa8" stroke="#60ebd7"/><text x="180" y="160" fill="#d8f7ff" font-size="12" text-anchor="middle">قوة الطفو Fᵦ = وزن السائل المزاح = ρgV</text></svg>`,
    '2-1': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="مقارنة حالات الطفو والاتزان والغوص"><rect width="360" height="170" rx="12" fill="#092334"/><rect x="45" y="60" width="270" height="86" rx="10" fill="#0f5d78"/><rect x="75" y="44" width="38" height="38" rx="6" fill="#d99f59"/><circle cx="180" cy="100" r="19" fill="#53e6d4"/><circle cx="265" cy="124" r="19" fill="#637887"/><text x="94" y="162" fill="#aef8ed" font-size="11" text-anchor="middle">يطفو</text><text x="180" y="162" fill="#aef8ed" font-size="11" text-anchor="middle">يتزن</text><text x="265" y="162" fill="#ffb39b" font-size="11" text-anchor="middle">يغوص</text></svg>`,
    '2-2': `<svg class="concept-art" viewBox="0 0 360 170" role="img" aria-label="الميزان الزنبركي والوزن الظاهري"><rect width="360" height="170" rx="12" fill="#092334"/><path d="M180 18 v12 l-9 5 18 7 -18 7 18 7 -9 5 v22" fill="none" stroke="#efbc65" stroke-width="2.5"/><rect x="115" y="78" width="130" height="72" rx="8" fill="#106280" stroke="#53e6d4"/><rect x="158" y="92" width="44" height="36" rx="5" fill="#708798" stroke="#d5eef7"/><text x="180" y="164" fill="#d8f7ff" font-size="12" text-anchor="middle">الوزن الظاهري = الوزن الحقيقي − قوة الطفو</text></svg>`
  };
  return diagrams[key] || diagrams['0-0'];
}

export function renderBookLesson(i, activeBookPage, { profile, esc, audioButton, link, action, lessonDone }) {
  const l = lessons[i];
  const p = profile();
  const completed = p.stages[i] || [];
  const notes = p.notes || {};
  const pageDef = BOOK_PAGES[activeBookPage] || BOOK_PAGES[0];

  const strategyBox = [
    `<div class="book-strategy"><strong>منهجية الاستقصاء العلمي الموجّه:</strong> تنبّأ أولًا ← جرّب في المختبر ← سجّل ملاحظاتك ← استنتج القانون الفيزيائي.</div>`,
    `<div class="book-strategy"><strong>منهجية التعلم القائم على حل المشكلات:</strong> واجه مشكلة رفع سيارة ثقيلة ← حلّل القوى والمساحات ← طبّق مبدأ باسكال ← تحقّق من الشغل والحجم.</div>`,
    `<div class="book-strategy"><strong>منهجية التعلم القائم على المشاريع:</strong> خطّط لتصميم قارب ← اختبر الحمولة والغمر ← حسّن أبعاد الهيكل ← فسّر النتيجة بقاعدة أرخميدس.</div>`
  ][i];

  const coverHtml = `
    <div class="book-cover">
      <div class="book-cover-media">
        <img src="./assets/station-${i}.webp" alt="غلاف ${l.title}" referrerpolicy="no-referrer">
        <div class="book-cover-badge">المحطة ${['الأولى', 'الثانية', 'الثالثة'][i]} · ${l.strategy}</div>
      </div>
      <div class="book-cover-info stack">
        <h2>${l.title}</h2>
        <p>${l.desc}</p>
        ${strategyBox}
        <h3>الأهداف السلوكية للدرس</h3>
        <ul class="goal-list">
          ${l.goals.map((g, idx) => `<li><span class="goal-num">${idx + 1}</span><span>${g}</span></li>`).join('')}
        </ul>
        <div class="row">
          ${audioButton(`${l.title}. ${l.desc}`, 'استمع لمقدمة الدرس', `intro-${i}`)}
          ${action('book-next', 'افتح صفحات الدرس', 'primary', 'arrow')}
        </div>
      </div>
    </div>`;

  const engageHtml = `
    <div class="stack">
      <div class="book-chapter-head">
        <span class="eyebrow">الصفحة 1 · التهيئة الحافزة والتعلم القبلي</span>
        <h2>توقّع قبل أن تجرّب</h2>
      </div>
      ${strategyBox}
      <div class="panel soft-tint stack">
        <p class="lead-copy">${l.hook}</p>
        <div class="row">${audioButton(l.hook, 'استمع لسؤال التهيئة', `hook-${i}`)}</div>
      </div>
      <label class="field">توقّعي العلمي قبل التجربة
        <textarea data-note="${i}-prediction" placeholder="اكتب توقعك الفيزيائي هنا...">${esc(notes[`${i}-prediction`])}</textarea>
      </label>
      <div class="panel stack">
        <h3>نشاط التعلّم القبلي</h3>
        <p>${questions[i][0].prompt}</p>
        <div class="row">${link(`quiz/pre-${i}`, 'افتح اختبار التعلّم القبلي', 'small', 'check')}</div>
      </div>
    </div>`;

  const exploreHtml = `
    <div class="stack">
      <div class="book-chapter-head">
        <span class="eyebrow">الصفحة 2 · الاستكشاف والتجريب</span>
        <h2>استكشف العلاقة الفيزيائية عمليًا</h2>
      </div>
      <div class="grid two">
        <div class="panel stack">
          <h3>خطوات النشاط الاستقصائي</h3>
          <p>${l.steps}</p>
          <div class="row">
            ${audioButton(l.steps, 'استمع لتعليمات التجربة', `lab-${i}`)}
            ${link(`labs/${i}`, l.lab, 'primary', 'flask')}
          </div>
        </div>
        <div class="panel stack">
          <h3>سجل الملاحظة</h3>
          <p class="muted">ثبّت عاملًا واحدًا في كل مرة، وسجّل ثلاث قراءات في المختبر ثم دوّن استنتاجك.</p>
          <label class="field">ماذا لاحظت أثناء التجربة؟
            <textarea data-note="${i}-observation" placeholder="سجّل تغيّر القيم والنتائج التي لاحظتها...">${esc(notes[`${i}-observation`])}</textarea>
          </label>
        </div>
      </div>
    </div>`;

  const explainHtml = `
    <div class="stack">
      <div class="book-chapter-head">
        <span class="eyebrow">الصفحة 3 · الشرح العلمي والقوانين</span>
        <h2>فسّر الظواهر بالمفاهيم والمعادلات</h2>
      </div>
      <div class="concept-grid">
        ${l.theory
          .map(
            ([name, copy, eq], k) => `
          <article class="panel concept-card stack">
            ${conceptDiagramSvg(i, k)}
            <h3>${name}</h3>
            <p>${copy}</p>
            <div class="row between">
              <span class="formula">${eq}</span>
              ${audioButton(`${name}. ${copy}`, 'استمع للشرح', `concept-${i}-${k}`)}
            </div>
          </article>`
          )
          .join('')}
      </div>
    </div>`;

  const applyHtml = `
    <div class="stack">
      <div class="book-chapter-head">
        <span class="eyebrow">الصفحة 4 · الأمثلة المحلولة والتطبيقات والربط</span>
        <h2>طبّق معرفتك في مواقف حياتية وهندسية</h2>
      </div>
      <div class="grid two">
        <article class="panel stack">
          <h3>مثال محلول وتطبيق حياتي</h3>
          <p>${l.case}</p>
          <details class="panel inner-detail">
            <summary>اعرض خطوات الحل النموذجي</summary>
            <p>${l.solution}</p>
          </details>
          ${audioButton(l.case, 'استمع للمثال', `concept-${i}-0`)}
        </article>
        <article class="panel stack">
          <h3>نشاط إثرائي وتلميح تدريجي</h3>
          <p>${l.enrich}</p>
          <details class="panel inner-detail">
            <summary>تلميح المعلمة الافتراضية</summary>
            <p>${l.help}</p>
          </details>
          <div class="row">
            ${link(`connections`, 'الربط بالمواد الأخرى', 'small', 'leaf')}
            ${link(`library/${i}`, 'ورقة العمل والملخص', 'small', 'book')}
          </div>
        </article>
      </div>
      <div class="panel stack">
        <h3>الربط بالمواد والواقع</h3>
        <div class="grid two">
          ${connections
            .slice(i, i + 2)
            .map(
              ([subj, title, ex, sol]) => `
            <div class="panel inner-detail stack">
              <small class="accent">${subj}</small>
              <b>${title}</b>
              <p class="muted">${ex}</p>
              <details><summary>الإجابة</summary><p>${sol}</p></details>
            </div>`
            )
            .join('')}
        </div>
      </div>
    </div>`;

  const evaluateHtml = `
    <div class="stack">
      <div class="book-chapter-head">
        <span class="eyebrow">الصفحة 5 · التقويم والتمايز والملخص</span>
        <h2>قوّم فهمك واحصل على الشهادة</h2>
      </div>
      <div class="grid two">
        <article class="panel stack">
          <h3>التقويم البنائي وفق الأهداف</h3>
          <div class="stack">
            ${l.goals
              .map(
                (goal, j) => `
              <div class="row between goal-check-row">
                <span>${j + 1}. ${goal}</span>
                ${link(`quiz/goal-${i}-${j}`, 'تقويم الهدف', 'small', 'check')}
              </div>`
              )
              .join('')}
          </div>
        </article>
        <article class="panel stack">
          <h3>التعلم المتمايز (مستويات DOK)</h3>
          <p class="muted">اختر مسار التدرّب المناسب لمستواك:</p>
          <div class="stack">
            ${[1, 2, 3]
              .map(d =>
                link(
                  `quiz/dok-${i}-${d}`,
                  ['DOK 1 · تذكر المفاهيم الأساسية', 'DOK 2 · التطبيق والتحليل الحسابي', 'DOK 3 · التفكير الاستراتيجي والتصميم'][d - 1],
                  'small',
                  'compass'
                )
              )
              .join('')}
          </div>
          <h3>ألعاب المحطة التفاعلية</h3>
          <div class="row">
            ${gameNames[i].map((n, j) => link(`play/${i}/${j}`, n, 'small', 'game')).join('')}
          </div>
        </article>
      </div>
      <div class="grid two">
        <article class="panel stack">
          <h3>ملخص القوانين والواجب البيتي</h3>
          <ul>
            ${l.theory.map(([name, , eq]) => `<li><b>${name}:</b> <span class="formula">${eq}</span></li>`).join('')}
          </ul>
          <p><b>الواجب المنزلي:</b> ${l.enrich}</p>
        </article>
        <article class="panel stack">
          <h3>تذكرة الخروج والاختبار الختامي</h3>
          <label class="field">ما أهم فكرة فيزيائية تستطيع تفسيرها الآن؟
            <textarea data-note="${i}-exit" placeholder="لخّص ما تعلّمته بجملة علمية دقيقة...">${esc(notes[`${i}-exit`])}</textarea>
          </label>
          <div class="row">
            ${link(`quiz/lesson-${i}`, 'اختبار نهاية الدرس', 'primary', 'check')}
            ${lessonDone(p, i) ? link(`certificate/${i}`, 'شهادة إتمام الدرس', 'small', 'medal') : ''}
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
          <div class="eyebrow">${l.strategy} · كتاب تفاعلي</div>
          <h1>${l.title}</h1>
          <p>${l.desc}</p>
        </div>
        <div class="book-page-counter">صفحة ${activeBookPage + 1} من ${BOOK_PAGES.length}</div>
      </div>
    </section>
    <section class="wrap section">
      <div class="lesson-layout">
        <aside class="panel stack book-sidebar">
          <h3>فهرس الكتاب الرقمي</h3>
          <div class="steps">
            ${BOOK_PAGES.map(
              (pg, idx) => `
              <button type="button" data-action="book-page-${idx}" class="btn small ${idx === activeBookPage ? 'current' : ''}" ${idx === activeBookPage ? 'aria-current="page"' : ''}>
                <span>${completed.includes(pg.stageIdx) && idx > 0 ? '✓' : idx + 1}</span>
                <span>${pg.title}</span>
              </button>`
            ).join('')}
          </div>
          <div class="progress"><span style="width:${progressPct}%"></span></div>
          <small class="muted">إنجاز المحطة: ${progressPct}% · المراحل المكتملة ${completed.length}/5</small>
          <div class="stack">
            <small class="muted">مراحل 5E السريعة:</small>
            <div class="row">
              ${stages.map((sName, sIdx) => `<button type="button" data-action="stage-${sIdx}" class="btn small ${completed.includes(sIdx) ? 'primary' : 'subtle'}">${completed.includes(sIdx) ? '✓ ' : ''}${sName}</button>`).join('')}
            </div>
          </div>
        </aside>
        <article class="panel lesson-panel book-frame">
          ${body}
          <div class="row between book-nav-foot">
            ${activeBookPage > 0 ? action('book-prev', 'الصفحة السابقة', 'subtle') : '<span></span>'}
            <div class="row">
              ${activeBookPage > 0 ? action('stage-complete', activeBookPage < BOOK_PAGES.length - 1 ? 'سجّل الإنجاز وانتقل' : 'سجّل إكمال الدرس', 'primary', 'arrow') : ''}
            </div>
          </div>
        </article>
      </div>
    </section>`;
}
