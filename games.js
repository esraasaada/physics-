// 12 Distinct Interactive Physics Games + Flagship Boat Engineering Challenge
// Bilingual (AR RTL / EN LTR) & Theme-Aware (Bright Daytime Default + Dark Mode)
import { lessons, gameNames } from './content.js';
import { pressure, hydraulic, boat } from './physics.js';
import { playSfx } from './audio-engine.js';
import { render3DVisualBox } from './visuals3d.js';
import { t, EN_CONTENT } from './i18n.js';

let gameTimerId = null;
let boatAnimId = null;
let gameAnimId = null;

export function destroyGames() {
  if (gameTimerId) {
    clearInterval(gameTimerId);
    gameTimerId = null;
  }
  if (boatAnimId) {
    cancelAnimationFrame(boatAnimId);
    boatAnimId = null;
  }
  if (gameAnimId) {
    cancelAnimationFrame(gameAnimId);
    gameAnimId = null;
  }
}

export const gameMeta = {
  '0-0': {
    title: 'غواص الأعماق',
    subtitle: 'تحكّم بعمق الغواص للوصول إلى الضغط المطلوب بدقة',
    objective: 'استقصاء العلاقة الطردية بين العمق وضغط السائل P = ρgh',
    difficulty: 'تمهيدي',
    diffKey: 'starter',
    timeEstimate: '3 دقائق',
    themeColor: 'teal',
    mechanic: 'slider-canvas',
    timed: false
  },
  '0-1': {
    title: 'مهندس السدود',
    subtitle: 'ابنِ جدار السد بسماكات مناسبة واختبر تحمله لضغط الماء المتزايد',
    objective: 'تطبيق توزيع الضغط المائي المتزايد نحو القاعدة في تصميم السدود',
    difficulty: 'متوسط',
    diffKey: 'intermediate',
    timeEstimate: '4 دقائق',
    themeColor: 'cyan',
    mechanic: 'dam-builder',
    timed: false
  },
  '0-2': {
    title: 'مطابقة المفاهيم والكثافة',
    subtitle: 'طابق البطاقات العلمية بين المفهوم الفيزيائي ووحدته وقانونه',
    objective: 'التمييز الدقيق بين مفاهيم الضغط والكثافة والطفو ووحداتها الدولية',
    difficulty: 'تمهيدي',
    diffKey: 'starter',
    timeEstimate: '3 دقائق',
    themeColor: 'indigo',
    mechanic: 'matching',
    timed: true
  },
  '0-3': {
    title: 'مختبر الضغط الجوي والبارومتر',
    subtitle: 'اضبط عمود الزئبق والضغط لمطابقة الارتفاعات والقراءات العلمية',
    objective: 'فهم الضغط الجوي والضغط المطلق وعلاقة العمود P = ρgh',
    difficulty: 'متقدم',
    diffKey: 'advanced',
    timeEstimate: '4 دقائق',
    themeColor: 'amber',
    mechanic: 'slider-canvas',
    timed: true
  },
  '1-0': {
    title: 'الرافعة الذكية',
    subtitle: 'اضبط قوة الإدخال الهيدروليكية لرفع سيارات بأوزان متزايدة',
    objective: 'تطبيق تضخيم القوة عبر نسبة المساحتين في مبدأ باسكال',
    difficulty: 'تمهيدي',
    diffKey: 'starter',
    timeEstimate: '3 دقائق',
    themeColor: 'gold',
    mechanic: 'slider-canvas',
    timed: false
  },
  '1-1': {
    title: 'إصلاح النظام الهيدروليكي',
    subtitle: 'انقر على موضع العطل داخل المخطط الهيدروليكي وأصلحه هندسيًا',
    objective: 'تشخيص شروط عمل سائل باسكال (عدم الانضغاط، حفظ الحجم، ترتيب المكابس)',
    difficulty: 'متقدم',
    diffKey: 'advanced',
    timeEstimate: '5 دقائق',
    themeColor: 'coral',
    mechanic: 'diagnostic',
    timed: false
  },
  '1-2': {
    title: 'تحدي القوى والمساحات',
    subtitle: 'صمّم مساحة مكبس الخرج A₂ لتحقيق القوة المطلوبة بدقة وسرعة',
    objective: 'حساب مساحة مكبس الخرج من العلاقة F₁/A₁ = F₂/A₂',
    difficulty: 'متوسط',
    diffKey: 'intermediate',
    timeEstimate: '4 دقائق',
    themeColor: 'blue',
    mechanic: 'slider-canvas',
    timed: true
  },
  '1-3': {
    title: 'مغامرة باسكال الهندسية',
    subtitle: 'حرّك مكبس الإدخال في المكابح والرافعة والمكبس للوصول للشغل المطلوب',
    objective: 'الربط بين حركة المكبس، انتقال الضغط، وحفظ الحجم A₁d₁ = A₂d₂',
    difficulty: 'متوسط',
    diffKey: 'intermediate',
    timeEstimate: '4 دقائق',
    themeColor: 'emerald',
    mechanic: 'slider-canvas',
    timed: false
  },
  '2-0': {
    title: 'مختبر يطفو أم يغوص؟',
    subtitle: 'اختبر الأجسام في سوائل مختلفة وراقب أسهم الطفو والوزن والإزاحة',
    objective: 'تفسير الطفو والغوص والاتزان بمقارنة كثافة الجسم وكثافة السائل',
    difficulty: 'تمهيدي',
    diffKey: 'starter',
    timeEstimate: '3 دقائق',
    themeColor: 'aqua',
    mechanic: 'buoyancy-drop',
    timed: false
  },
  '2-1': {
    title: 'تحدي المهندس البحري (بناء القارب)',
    subtitle: 'صمّم هيكل القارب وحمّله بأكبر عدد من القطع الذهبية دون غرق',
    objective: 'توظيف قاعدة أرخميدس وتوزيع الحمولة لزيادة الإزاحة الآمنة',
    difficulty: 'متقدم',
    diffKey: 'advanced',
    timeEstimate: '5 دقائق',
    themeColor: 'gold',
    mechanic: 'boat',
    timed: false
  },
  '2-2': {
    title: 'رحلة الغواصة الذكية',
    subtitle: 'اضبط خزانات التوازن لضخ أو تفريغ الماء والاستقرار في الطبقة المطلوبة',
    objective: 'التحكم بالكثافة المتوسطة للغواصة لتحقيق الاتزان المعلق',
    difficulty: 'متوسط',
    diffKey: 'intermediate',
    timeEstimate: '4 دقائق',
    themeColor: 'sky',
    mechanic: 'slider-canvas',
    timed: false
  },
  '2-3': {
    title: 'المحقق أرخميدس ومختبر يوريكا',
    subtitle: 'اغمر التاج والأجسام في كأس الإزاحة واقرأ الميزان لكشف الكثافة الحقيقية',
    objective: 'حساب قوة الطفو من الوزن الظاهري وحجم السائل المزاح',
    difficulty: 'متقدم',
    diffKey: 'advanced',
    timeEstimate: '5 دقائق',
    themeColor: 'lavender',
    mechanic: 'detective',
    timed: false
  }
};

export function getGameMeta(id, lang = 'ar') {
  const base = gameMeta[id];
  if (!base) return null;
  if (lang !== 'en') return base;
  const en = EN_CONTENT.games?.[id];
  return en ? { ...base, ...en } : base;
}

function getStationName(i, lang) {
  return lang === 'en' ? EN_CONTENT.lessons[i]?.station || lessons[i]?.station : lessons[i]?.station;
}

function matchesDiff(meta, filterDiff) {
  if (filterDiff === 'all') return true;
  if (meta.diffKey === filterDiff || meta.difficulty === filterDiff) return true;
  const alias = { starter: 'تمهيدي', intermediate: 'متوسط', advanced: 'متقدم', تمهيدي: 'starter', متوسط: 'intermediate', متقدم: 'advanced' };
  return meta.diffKey === alias[filterDiff] || meta.difficulty === alias[filterDiff];
}

export function renderGamesHub({ profile, filterLesson = 'all', filterDiff = 'all', lang = 'ar', theme = 'light' }) {
  const p = profile();
  const isEn = lang === 'en';
  const entries = [];
  for (let i = 0; i < lessons.length; i++) {
    for (let j = 0; j < gameNames[i].length; j++) {
      const id = `${i}-${j}`;
      const baseMeta = gameMeta[id];
      if (filterLesson !== 'all' && Number(filterLesson) !== i) continue;
      if (!matchesDiff(baseMeta, filterDiff)) continue;
      entries.push({ i, j, id, meta: getGameMeta(id, lang) });
    }
  }

  const completedCount = Object.keys(p.games || {}).length;
  const totalStars = Object.values(p.games || {}).reduce((acc, sc) => acc + (sc >= 26 ? 3 : sc >= 18 ? 2 : sc > 0 ? 1 : 0), 0);

  const stationFilters = [
    ['all', t('gamesAllGames', lang)],
    ['0', getStationName(0, lang)],
    ['1', getStationName(1, lang)],
    ['2', getStationName(2, lang)]
  ];
  const diffFilters = isEn
    ? [['all', 'All'], ['starter', 'Starter'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']]
    : [['all', 'الكل'], ['starter', 'تمهيدي'], ['intermediate', 'متوسط'], ['advanced', 'متقدم']];

  const isDiffActive = (val) => {
    if (filterDiff === val) return true;
    const alias = { starter: 'تمهيدي', intermediate: 'متوسط', advanced: 'متقدم', تمهيدي: 'starter', متوسط: 'intermediate', متقدم: 'advanced' };
    return alias[filterDiff] === val;
  };

  return `
    <section class="page-banner">
      <div class="wrap row between">
        <div>
          <div class="eyebrow">${t('gamesEyebrow', lang)}</div>
          <h1>${t('gamesTitle', lang, { n: entries.length })}</h1>
          <p>${t('gamesDesc', lang)}</p>
        </div>
        <div class="stats" style="min-width:260px">
          <div class="stat"><small>${t('gamesDoneCount', lang)}</small><b>${completedCount} / 12</b></div>
          <div class="stat"><small>${t('gamesStars', lang)}</small><b class="gold-text">★ ${totalStars} / 36</b></div>
        </div>
      </div>
    </section>

    <section class="wrap section">
      <div class="panel row between" style="margin-bottom:20px">
        <div class="row">
          <span class="muted">${t('gamesStation', lang)}</span>
          ${stationFilters
            .map(([val, lbl]) => `<button type="button" class="btn small ${String(filterLesson) === val ? 'primary' : 'subtle'}" data-game-filter-lesson="${val}">${lbl}</button>`)
            .join('')}
        </div>
        <div class="row">
          <span class="muted">${t('gamesLevel', lang)}</span>
          ${diffFilters
            .map(([val, lbl]) => `<button type="button" class="btn small ${isDiffActive(val) ? 'primary' : 'subtle'}" data-game-filter-diff="${val}">${lbl}</button>`)
            .join('')}
        </div>
      </div>

      <div class="games-park-grid">
        ${entries
          .map(({ i, j, id, meta }) => {
            const best = p.games?.[id] || 0;
            const maxPts = id === '2-1' ? 60 : 30;
            const pct = Math.min(100, Math.round((best / maxPts) * 100));
            const starsCount = best >= (id === '2-1' ? 42 : 26) ? 3 : best >= (id === '2-1' ? 24 : 18) ? 2 : best > 0 ? 1 : 0;
            const starsHtml = '★'.repeat(starsCount) + '☆'.repeat(3 - starsCount);

            return `
            <article class="card game-park-card game-theme-${meta.themeColor}">
              <div class="game-park-media">
                ${render3DVisualBox({
                  key: `game-${id}`,
                  alt: `${meta.title} — ${meta.subtitle}`,
                  variant: i * 4 + j,
                  theme,
                  lang
                })}
                <span class="game-park-num">0${i * 4 + j + 1}</span>
              </div>
              <div class="game-park-body">
                <div class="row between" style="gap:6px">
                  <small class="accent" style="font-weight:800">${getStationName(i, lang)}</small>
                  <small class="muted">${meta.difficulty} · ${meta.timeEstimate}</small>
                </div>
                <h3>${meta.title}</h3>
                <p class="muted" style="font-size:.87rem">${meta.subtitle}</p>
                <div class="game-objective-box">
                  <small><strong>${t('gamesObjective', lang)}</strong> ${meta.objective}</small>
                </div>
                <div class="stack" style="gap:7px;margin-top:auto">
                  <div class="row between" style="font-size:.85rem">
                    <span class="gold-text" style="font-weight:800">${starsHtml}</span>
                    <span>${t('gamesBest', lang)} <b>${best}</b> / ${maxPts}</span>
                  </div>
                  <div class="progress" role="progressbar" aria-label="${isEn ? 'Game progress' : 'تقدم اللعبة'}" aria-valuenow="${pct}">
                    <span style="width:${pct}%"></span>
                  </div>
                  <a class="btn primary game-adventure-btn" href="#/play/${i}/${j}">
                    ${t('gamesStartBtn', lang)}
                  </a>
                </div>
              </div>
            </article>`;
          })
          .join('')}
      </div>
    </section>`;
}

// =========================================================================
// Slider Physics Games Configuration
// =========================================================================
const SLIDER_GAMES = {
  '0-0': {
    label: 'عمق الغواص', unit: 'm', min: 0, max: 10, step: 0.5, initial: 1,
    targets: [20, 45, 80],
    describe: v => `حرّك الغواص رأسيًا حتى يشير مقياس الضغط إلى ${v} kPa في ماء عذب (ρ = 1000 kg/m³، g = 10 m/s²).`,
    measure: v => pressure(1000, 10, v) / 1000, output: 'kPa',
    hint: 'كل 1 m عمق في الماء يضيف 10 kPa (P = ρgh ÷ 1000).'
  },
  '0-3': {
    label: 'ارتفاع عمود السائل / البارومتر', unit: 'cm', min: 10, max: 100, step: 2, initial: 40,
    targets: [27.2, 68.0, 103.36],
    describe: v => `اضبط ارتفاع عمود الزئبق (ρ = 13600 kg/m³, g = 10 m/s²) لتحقيق ضغط ${v} kPa.`,
    measure: v => Number((pressure(13600, 10, v / 100) / 1000).toFixed(2)), output: 'kPa',
    hint: 'P = ρgh؛ لاحظ أن 76 cm زئبق تقابل تقريبًا 103.36 kPa (عند g=10).'
  },
  '1-0': {
    label: 'قوة الإدخال F₁', unit: 'N', min: 10, max: 150, step: 5, initial: 25,
    targets: [500, 750, 1000],
    describe: v => `ارفع مركبة وزنها ${v} N عبر ضبط قوة الإدخال على مكبس 20 cm² متصل بمكبس خرج 200 cm².`,
    measure: v => hydraulic(v, 20, 200).forceOut, output: 'N',
    hint: 'نسبة التضخيم 200 ÷ 20 = 10، إذن F₁ = F₂ ÷ 10.'
  },
  '1-2': {
    label: 'مساحة مكبس الخرج A₂', unit: 'cm²', min: 20, max: 400, step: 10, initial: 100,
    targets: [300, 600, 900],
    describe: v => `صمّم مساحة مكبس الخرج لتوليد قوة ${v} N عندما F₁ = 50 N وA₁ = 20 cm².`,
    measure: v => hydraulic(50, 20, v).forceOut, output: 'N',
    hint: 'A₂ = A₁ × (F₂ / F₁) = 20 × (F₂ / 50).'
  },
  '1-3': {
    label: 'مسافة هبوط مكبس الإدخال d₁', unit: 'cm', min: 2, max: 40, step: 2, initial: 10,
    targets: [1, 2.5, 4],
    describe: v => `في مكبس مثالي نسبته A₂/A₁ = 10، حرّك مكبس الإدخال ليرتفع مكبس الخرج بمقدار ${v} cm.`,
    measure: v => Number((v / 10).toFixed(2)), output: 'cm',
    hint: 'بما أن A₁d₁ = A₂d₂ ونسبة المساحات 10، فإن d₁ = 10 × d₂.'
  },
  '2-2': {
    label: 'كثافة الغواصة المتوسطة (خزانات التوازن)', unit: 'kg/m³', min: 800, max: 1250, step: 25, initial: 900,
    targets: [1000, 1025, 1125],
    describe: v => `اضبط خزانات المياه والهواء لتصبح كثافة الغواصة المتوسطة مساوية لطبقة بحرية كثافتها ${v} kg/m³.`,
    measure: v => v, output: 'kg/m³',
    hint: 'تستقر الغواصة معلقة في الطبقة عندما تتطابق كثافتها مع كثافة الطبقة المحيطة.'
  }
};

function getSliderConfig(id, lang = 'ar') {
  const base = SLIDER_GAMES[id];
  if (!base || lang !== 'en') return base;
  const en = EN_CONTENT.games?.[id];
  return {
    ...base,
    label: en?.sliderLabel || base.label,
    describe: en?.describe || base.describe,
    hint: en?.hint || base.hint
  };
}

// Interactive Dam Designer Levels (0-1)
const DAM_LEVELS = [
  { waterDepth: 8, goal: 'ثبّت جدار السد ليصمد أمام عمق ماء 8 m (يزداد الضغط نحو الأسفل!)', minWidths: [1, 2, 3], hint: 'الضغط أكبر في القاعدة، لذا اجعل سماكة القاعدة 3 وحدات على الأقل والوسط 2.' },
  { waterDepth: 12, goal: 'فيضان أكبر! عمق الماء 12 m — احمِ الوسط والقاعدة من الانهيار.', minWidths: [1, 3, 4], hint: 'ارفع سماكة الوسط إلى 3 وحدات والقاعدة إلى 4 وحدات.' },
  { waterDepth: 15, goal: 'خزان عملاق بعمق 15 m — صمّم أقصى متانة هندسية متدرجة.', minWidths: [2, 3, 5], hint: 'القمة 2، الوسط 3، القاعدة 5 وحدات تتحمل الضغط الأقصى عند القاع.' }
];

// Interactive Hotspot Diagnostic Levels (1-1)
const DIAGNOSTIC_LEVELS = [
  {
    prompt: 'المكبس ينضغط بلا رفع السيارة! انقر على موضع العطل داخل المخطط ثم اختر الحل الهندسي:',
    promptEn: 'The input piston depresses without lifting the car! Click the fault spot on the diagram and choose the engineering fix:',
    hotspots: [
      { id: 'input', label: 'مكبس الإدخال', labelEn: 'Input Piston', x: 23, y: 28 },
      { id: 'pipe', label: 'فقاعات الهواء في الأنبوب', labelEn: 'Air Bubbles in Pipe', x: 50, y: 76 },
      { id: 'output', label: 'مكبس الخرج', labelEn: 'Output Piston', x: 77, y: 34 }
    ],
    correctSpot: 'pipe',
    fixes: ['تفريغ فقاعات الهواء وملؤه بسائل غير قابل للانضغاط', 'تبديل الزيت بهواء مضغوط', 'تقليص مساحة الخرج'],
    fixesEn: ['Bleed trapped air bubbles and refill with incompressible oil', 'Replace oil with compressed air', 'Shrink the output piston area'],
    correctFix: 0,
    hint: 'وجود هواء محصور يجعل القوة تنضغط في الفقاعات بدل نقل الضغط عبر السائل.',
    hintEn: 'Trapped air compresses inside bubbles instead of transmitting pressure cleanly through the liquid.'
  },
  {
    prompt: 'الفني يبذل قوة هائلة لكنه يرفع وزنًا أقل من قوة يده! حدّد مكان الخطأ ثم أصلحه:',
    promptEn: 'The mechanic pushes hard yet lifts less than his hand force! Locate the design flaw and fix it:',
    hotspots: [
      { id: 'input', label: 'مكبس الإدخال العريض خطأً', labelEn: 'Oversized Input Piston', x: 23, y: 34 },
      { id: 'pipe', label: 'الأنبوب المحصور', labelEn: 'Enclosed Pipe', x: 50, y: 76 },
      { id: 'output', label: 'مكبس الخرج الضيق', labelEn: 'Too-Narrow Output Piston', x: 77, y: 34 }
    ],
    correctSpot: 'output',
    fixes: ['جعل مساحة مكبس الخرج أكبر بكثير من مساحة مكبس الإدخال', 'تثبيت المكبسين بنفس السماكة ومنع الحركة', 'زيادة احتكاك الجدران'],
    fixesEn: ['Make output piston area much larger than input piston area', 'Lock both pistons at the same diameter', 'Increase wall friction'],
    correctFix: 0,
    hint: 'لكسب القوة في باسكال يجب أن يكون مكبس الخرج أوسع من مكبس الإدخال.',
    hintEn: 'To multiply force via Pascal’s principle, the output piston must be wider than the input piston.'
  },
  {
    prompt: 'يتسرب الزيت عند الصمام وينخفض الضغط المفيد! حدّد نقطة التسريب وأصلحها:',
    promptEn: 'Oil is leaking at the valve and useful pressure drops! Locate the leak and repair it:',
    hotspots: [
      { id: 'input', label: 'ذراع الإدخال', labelEn: 'Input Lever', x: 23, y: 32 },
      { id: 'valve', label: 'صمام الإحكام المتسرب', labelEn: 'Leaking Seal Valve', x: 50, y: 66 },
      { id: 'output', label: 'منصة السيارة', labelEn: 'Vehicle Platform', x: 77, y: 28 }
    ],
    correctSpot: 'valve',
    fixes: ['إحكام غلق الصمام لمنع التسريب والحفاظ على نظام محصور', 'فتح الصمام للخارج', 'إضافة ماء فوق السيارة'],
    fixesEn: ['Tighten and seal the valve to keep the fluid strictly enclosed', 'Open the valve outward', 'Pour water onto the car'],
    correctFix: 0,
    hint: 'يشترط مبدأ باسكال أن يكون المائع محصورًا تمامًا دون تسريب.',
    hintEn: 'Pascal’s principle requires the fluid system to remain completely sealed without leaks.'
  }
];

// Interactive Buoyancy Drop Lab (2-0)
const BUOYANCY_LEVELS = [
  { name: 'مكعب خشب الصنوبر', nameEn: 'Pine Wood Cube', mass: 0.55, volL: 1.0, objRho: 550, fluidRho: 1000, fluidName: 'ماء عذب (1000 kg/m³)', fluidNameEn: 'Freshwater (1000 kg/m³)', answer: 0, hint: 'كثافة الخشب (550) أقل من كثافة الماء (1000).', hintEn: 'Wood density (550 kg/m³) is lower than water density (1000 kg/m³).' },
  { name: 'أسطوانة فولاذ مصمت', nameEn: 'Solid Steel Cylinder', mass: 7.8, volL: 1.0, objRho: 7800, fluidRho: 1000, fluidName: 'ماء عذب (1000 kg/m³)', fluidNameEn: 'Freshwater (1000 kg/m³)', answer: 1, hint: 'كثافة الفولاذ 7800 أكبر بكثير من 1000.', hintEn: 'Steel density (7800 kg/m³) far exceeds freshwater density.' },
  { name: 'كبسولة أبحاث متزنة', nameEn: 'Balanced Research Capsule', mass: 1.025, volL: 1.0, objRho: 1025, fluidRho: 1025, fluidName: 'ماء البحر المالح (1025 kg/m³)', fluidNameEn: 'Seawater (1025 kg/m³)', answer: 2, hint: 'تطابقت كثافة الكبسولة تمامًا مع ماء البحر.', hintEn: 'Capsule average density exactly equals seawater density (1025 kg/m³).' }
];

// Interactive Detective Eureka Levels (2-3)
const DETECTIVE_LEVELS = [
  {
    itemName: 'التاج الملكي المشبوه',
    itemNameEn: 'Suspected Royal Crown',
    realWeight: 20,
    apparentWeight: 18,
    displacedL: 0.2,
    prompt: 'اغمر التاج في وعاء يوريكا لقراءة وزنه الظاهري، ثم حدّد: ما قوة الطفو وهل التاج ذهب خالص (كثافة الذهب 19,300 kg/m³)؟',
    promptEn: 'Dip the crown in the Eureka vessel to read its apparent weight: what is buoyant force and is it pure gold (ρ = 19,300 kg/m³)?',
    options: ['قوة الطفو = 2 N، الكثافة = 10,000 kg/m³ (مغشوش)', 'قوة الطفو = 18 N، الكثافة = 19,300 kg/m³ (ذهب خالص)', 'قوة الطفو = 38 N (يطفو)'],
    optionsEn: ['F_b = 2 N, Density = 10,000 kg/m³ (Alloy/Fake)', 'F_b = 18 N, Density = 19,300 kg/m³ (Pure Gold)', 'F_b = 38 N (Floats)'],
    answer: 0,
    hint: 'F_b = W_real − W_apparent = 20 − 18 = 2 N؛ والحجم المزاح 0.0002 m³ والكتلة 2 kg ← الكثافة 10,000.',
    hintEn: 'F_b = 20 − 18 = 2 N; displaced volume is 0.0002 m³ and mass 2 kg → density 10,000 kg/m³.'
  },
  {
    itemName: 'صخرة البازلت المغمورة',
    itemNameEn: 'Submerged Basalt Rock',
    realWeight: 45,
    apparentWeight: 30,
    displacedL: 1.5,
    prompt: 'بعد غمر الصخرة بالكامل، قرأ الميزان الزنبركي 30 N بدلًا من 45 N. ما وزن الماء المزاح المتدفق إلى الكأس الجانبي؟',
    promptEn: 'Fully submerged, the spring scale drops from 45 N to 30 N. What is the weight of water collected in the overflow beaker?',
    options: ['15 N (يساوي قوة الطفو)', '75 N', '30 N'],
    optionsEn: ['15 N (Equal to Buoyant Force)', '75 N', '30 N'],
    answer: 0,
    hint: 'وزن السائل المزاح يساوي النقص في الوزن الظاهري: 45 − 30 = 15 N.',
    hintEn: 'Weight of displaced fluid equals the drop in apparent weight: 45 − 30 = 15 N.'
  },
  {
    itemName: 'مكعب الاختبار متعدد السوائل',
    itemNameEn: 'Multi-Fluid Test Block',
    realWeight: 12,
    apparentWeight: 4,
    displacedL: 0.8,
    prompt: 'المكعب يطفو في زيت كثافته 800 kg/m³ بنسبة غمر 75%. إذا نُقل إلى ماء مالح كثافته 1025 kg/m³، ماذا يحدث لنسبة الغمر؟',
    promptEn: 'A block floats 75% submerged in oil (800 kg/m³). When moved to salty water (1025 kg/m³), what happens to submerged depth?',
    options: ['تقل نسبة الغمر لأن السائل الأكثف يعطي الطفو بحجم مزاح أصغر', 'تزداد نسبة الغمر', 'يغوص فورًا للقاع'],
    optionsEn: ['Submerged fraction decreases because denser fluid matches weight with less displaced volume', 'Submerged fraction increases', 'It immediately sinks to the floor'],
    answer: 0,
    hint: 'للحصول على نفس قوة الطفو المساوية للوزن، يحتاج الجسم لإزاحة حجم أقل في السائل الأعلى كثافة.',
    hintEn: 'A denser liquid needs less displaced volume to generate the exact same buoyant force.'
  }
];

const MATCHING_ROUNDS = [
  [
    ['الضغط (P)', 'نيوتن / م² (Pa)'],
    ['الكثافة (ρ)', 'kg/m³'],
    ['قوة الطفو (Fᵦ)', 'وزن السائل المزاح'],
    ['مبدأ باسكال', 'ΔP₁ = ΔP₂']
  ],
  [
    ['ضغط السائل', 'ρgh'],
    ['حفظ الحجم', 'A₁d₁ = A₂d₂'],
    ['الوزن الظاهري', 'W − Fᵦ'],
    ['المائع', 'مادة قابلة للجريان']
  ],
  [
    ['الضغط المطلق', 'P_atm + ρgh'],
    ['البارومتر', 'قياس الضغط الجوي'],
    ['شرط الاتزان المعلق', 'ρ_جسم = ρ_سائل'],
    ['المكابح الهيدروليكية', 'تطبيق عملي لباسكال']
  ]
];

const MATCHING_ROUNDS_EN = [
  [
    ['Pressure (P)', 'N/m² (Pa)'],
    ['Density (ρ)', 'kg/m³'],
    ['Buoyant Force (Fᵦ)', 'Weight of displaced fluid'],
    ['Pascal’s Principle', 'ΔP₁ = ΔP₂']
  ],
  [
    ['Liquid Pressure', 'ρgh'],
    ['Volume Conservation', 'A₁d₁ = A₂d₂'],
    ['Apparent Weight', 'W − Fᵦ'],
    ['Fluid', 'Substance able to flow']
  ],
  [
    ['Absolute Pressure', 'P_atm + ρgh'],
    ['Barometer', 'Measures atmospheric pressure'],
    ['Neutral Buoyancy', 'ρ_obj = ρ_fluid'],
    ['Hydraulic Brakes', 'Pascal’s Principle in action']
  ]
];

const ENCOURAGE_OK = ['أحسنت يا بطل الفيزياء!', 'إجابة رائعة ودقيقة!', 'أداء مخبري ممتاز! استمر نحو المستوى التالي.'];
const ENCOURAGE_OK_EN = ['Awesome job, Physics Champion!', 'Accurate and sharp physics thinking!', 'Great lab precision — advance to the next level!'];
const ENCOURAGE_TRY = ['محاولة قريبة! راجع القراءة الفيزيائية والتلميح.', 'لا تقلق، التجريب جزء من الاكتشاف — جرّب ضبط المتغير بدقة.'];
const ENCOURAGE_TRY_EN = ['Close attempt! Check your live reading and scientific hint.', 'Experimenting is how scientists learn — adjust carefully and try again.'];

export function renderGamePage(i, j, { gameSession, profile, audioButton, action, link, lang = 'ar', theme = 'light' }) {
  if (i === 2 && j === 1) return renderBoatPage(profile, lang);

  const id = `${i}-${j}`;
  const meta = getGameMeta(id, lang);
  const s = gameSession;
  const best = profile().games?.[id] || 0;
  const isEn = lang === 'en';
  const stationLabel = getStationName(i, lang);

  if (!s) {
    return `
      <section class="page-banner">
        <div class="wrap">
          <div class="eyebrow">${stationLabel} · ${meta.difficulty} · ${meta.timeEstimate}</div>
          <h1>${meta.title}</h1>
          <p>${meta.subtitle}</p>
        </div>
      </section>
      <section class="wrap section">
        <article class="panel game-start-card stack">
          <div class="game-start-grid">
            ${render3DVisualBox({ key: `game-${id}`, alt: meta.title, variant: i * 4 + j, theme, lang })}
            <div class="stack" style="flex:1">
              <h2>${t('gamesStartReady', lang)}</h2>
              <p>${meta.subtitle}</p>
              <div class="game-objective-box"><strong>${t('gamesObjective', lang)}</strong> ${meta.objective}</div>
              <div class="row">
                <span class="pill">${t('gamesBest', lang)} ${best} / 30 ${isEn ? 'pts' : 'نقطة'}</span>
                <span class="pill">${meta.difficulty} · ${isEn ? '3 progressive levels' : '3 مستويات متدرجة'}</span>
              </div>
              <div class="row">
                ${action('start-game', t('gamesStartNow', lang), 'primary', 'play')}
                ${audioButton(`${meta.title}. ${meta.subtitle}`, t('gamesListen', lang), `game-${i}-${j}`)}
                ${link('games', t('gamesHub', lang), 'subtle')}
              </div>
            </div>
          </div>
        </article>
      </section>`;
  }

  if (s.level >= 3) {
    const earned = s.earned ?? Math.max(8, 30 - s.errors * 3 + (s.timedEnabled ? 3 : 0));
    const starsCount = earned >= 26 ? 3 : earned >= 18 ? 2 : 1;
    const stars = '★'.repeat(starsCount) + '☆'.repeat(3 - starsCount);
    const nextGameIdx = j < 3 ? [i, j + 1] : i < 2 ? [i + 1, 0] : null;
    const nextMeta = nextGameIdx ? getGameMeta(`${nextGameIdx[0]}-${nextGameIdx[1]}`, lang) : null;
    return `
      <section class="page-banner">
        <div class="wrap"><div class="eyebrow">${stationLabel} · ${isEn ? 'Adventure Complete' : 'انتهت المغامرة'}</div><h1>${meta.title}</h1></div>
      </section>
      <section class="wrap section">
        <article class="panel stack game-finish-card">
          <div class="game-stars">${stars}</div>
          <h2>${isEn ? `Congratulations! You mastered "${meta.title}"` : `مبارك! أكملت مستويات «${meta.title}» بنجاح`}</h2>
          <p>${meta.objective}</p>
          <div class="stats" style="width:min(560px,100%)">
            <div class="stat"><small>${isEn ? 'Round Score' : 'نقاط هذه الجولة'}</small><b>${earned} / 30</b></div>
            <div class="stat"><small>${isEn ? 'Personal Best' : 'أفضل نتيجة محفوظة'}</small><b>${Math.max(best, earned)}</b></div>
            <div class="stat"><small>${isEn ? 'Recorded Errors' : 'الأخطاء المسجلة'}</small><b>${s.errors}</b></div>
          </div>
          <div class="row" style="justify-content:center">
            ${action('start-game', t('gamesPlayAgain', lang), 'primary', 'play')}
            ${nextGameIdx && nextMeta ? link(`play/${nextGameIdx[0]}/${nextGameIdx[1]}`, `${isEn ? 'Next Game:' : 'اللعبة التالية:'} ${nextMeta.title}`, 'small', 'arrow') : ''}
            ${link('student', t('studentDash', lang), 'small', 'user')}
            ${link('games', t('gamesAllGames', lang), 'subtle')}
          </div>
        </article>
      </section>`;
  }

  let stageBody = '';
  let hintText = meta.subtitle;
  const sliderCfg = getSliderConfig(id, lang);

  if (sliderCfg) {
    const targetVal = sliderCfg.targets[s.level];
    const currentVal = s.value ?? sliderCfg.initial;
    const measured = sliderCfg.measure(currentVal);
    hintText = sliderCfg.hint;
    stageBody = `
      <p class="lead-copy">${sliderCfg.describe(targetVal)}</p>
      <canvas id="game-canvas" width="680" height="240" class="game-canvas"></canvas>
      <div class="control">
        <label for="game-value">${sliderCfg.label} <small class="muted ltr">${sliderCfg.unit}</small></label>
        <output for="game-value">${currentVal}</output>
        <input id="game-value" type="range" min="${sliderCfg.min}" max="${sliderCfg.max}" step="${sliderCfg.step}" value="${currentVal}">
      </div>
      <p class="feedback" id="game-reading">${isEn ? 'Live reading' : 'القراءة الحية'}: <b>${measured} ${sliderCfg.output}</b> (${isEn ? 'Target' : 'المطلوب'}: ${targetVal} ${sliderCfg.output})</p>`;
  } else if (id === '0-1') {
    const lvl = DAM_LEVELS[s.level];
    const widths = s.damWidths || [2, 2, 2];
    const enMeta = EN_CONTENT.games['0-1'];
    hintText = isEn ? enMeta.damHints[s.level] : lvl.hint;
    const goalText = isEn ? enMeta.damGoals[s.level] : lvl.goal;
    const zones = isEn
      ? [[enMeta.damZones[0], 0], [enMeta.damZones[1], 1], [enMeta.damZones[2], 2]]
      : [['قمة السد (السطح)', 0], ['وسط السد', 1], ['قاعدة السد (القاع)', 2]];
    stageBody = `
      <p class="lead-copy">${goalText}</p>
      <canvas id="game-canvas" width="680" height="240" class="game-canvas"></canvas>
      <div class="grid">
        ${zones
          .map(
            ([label, zIdx]) => `
          <div class="panel inner-detail stack" style="gap:8px">
            <strong>${label}</strong>
            <div class="row between">
              <button type="button" class="btn small" data-dam-zone="${zIdx}" data-dam-delta="-1" ${widths[zIdx] <= 1 ? 'disabled' : ''}>${isEn ? '- Narrow' : '- إنقاص'}</button>
              <b>${widths[zIdx]} ${isEn ? 'units' : 'وحدات'}</b>
              <button type="button" class="btn small" data-dam-zone="${zIdx}" data-dam-delta="1" ${widths[zIdx] >= 5 ? 'disabled' : ''}>${isEn ? '+ Reinforce' : '+ تدعيم'}</button>
            </div>
          </div>`
          )
          .join('')}
      </div>`;
  } else if (id === '0-2') {
    const rounds = isEn ? MATCHING_ROUNDS_EN : MATCHING_ROUNDS;
    const pairs = rounds[s.level % rounds.length];
    const lefts = pairs.map((p, idx) => ({ idx, text: p[0] }));
    const rights = [...pairs.map((p, idx) => ({ idx, text: p[1] }))].sort((a, b) => ((a.idx * 7 + 3) % 4) - ((b.idx * 7 + 3) % 4));
    const matched = s.matched || [];
    hintText = isEn ? 'Match each physics quantity with its SI unit, formula, or real-world application.' : 'طابق كل مفهوم فيزيائي مع وحدته الدولية أو قانونه أو تطبيقه العلمي الصحيح.';
    stageBody = `
      <p class="lead-copy">${isEn ? `Select a card on the left, then pick its matching card on the right (${matched.length} / ${pairs.length}):` : `اختر بطاقة من العمود الأيمن ثم البطاقة المطابقة لها من العمود الأيسر (${matched.length} / ${pairs.length}):`}</p>
      <div class="grid two">
        <div class="stack">${lefts.map(c => `<button type="button" class="btn ${matched.includes(c.idx) ? 'primary' : s.pickLeft === c.idx ? 'current' : ''}" data-match-left="${c.idx}" ${matched.includes(c.idx) ? 'disabled' : ''}>${c.text}</button>`).join('')}</div>
        <div class="stack">${rights.map(c => `<button type="button" class="btn ${matched.includes(c.idx) ? 'primary' : ''}" data-match-right="${c.idx}" ${matched.includes(c.idx) ? 'disabled' : ''}>${c.text}</button>`).join('')}</div>
      </div>`;
  } else if (id === '1-1') {
    const lvl = DIAGNOSTIC_LEVELS[s.level];
    hintText = isEn ? lvl.hintEn : lvl.hint;
    const fixes = isEn ? lvl.fixesEn : lvl.fixes;
    const pickedSpotObj = lvl.hotspots.find(h => h.id === s.pickedSpot);
    const pickedLabel = pickedSpotObj ? (isEn ? pickedSpotObj.labelEn : pickedSpotObj.label) : (isEn ? 'Click a marker pin above' : 'انقر على أحد الأزرار فوق الرسم');
    stageBody = `
      <p class="lead-copy">${isEn ? lvl.promptEn : lvl.prompt}</p>
      <div class="diag-board">
        <canvas id="game-canvas" width="680" height="230" class="game-canvas"></canvas>
        <div class="diag-pins">
          ${lvl.hotspots
            .map(
              h =>
                `<button type="button" class="diag-pin ${s.pickedSpot === h.id ? 'selected' : ''}" style="left:${h.x}%;top:${h.y}%" data-diag-spot="${h.id}">${isEn ? h.labelEn : h.label}</button>`
            )
            .join('')}
        </div>
      </div>
      <p class="muted" style="font-size:.85rem">${isEn ? '1) Selected location:' : '١) الموضع المحدد:'} <b>${pickedLabel}</b> · ${isEn ? '2) Choose engineering fix:' : '٢) اختر الإصلاح المناسب:'}</p>
      <div class="options">
        ${fixes.map((f, k) => `<label class="option"><input required type="radio" name="answer" value="${k}"> ${f}</label>`).join('')}
      </div>`;
  } else if (id === '2-0') {
    const item = BUOYANCY_LEVELS[s.level];
    hintText = isEn ? item.hintEn : item.hint;
    const opts = isEn
      ? ['Floats at the surface (partial submersion matches weight)', 'Sinks to the bottom (weight exceeds max buoyancy)', 'Hovers suspended in neutral equilibrium (equal densities)']
      : ['يطفو على السطح (قوة الطفو تتعادل عند غمر جزئي)', 'يغوص إلى القاع (الوزن أكبر من أقصى طفو)', 'يتزن معلقًا داخل السائل (الكثافتان متساويتان)'];
    stageBody = `
      <p class="lead-copy">${isEn ? `Object: <b>${item.nameEn}</b> · Mass <span class="ltr">${item.mass} kg</span> · Volume <span class="ltr">${item.volL} L</span> (density <span class="ltr">${item.objRho} kg/m³</span>) in <b>${item.fluidNameEn}</b>.` : `الجسم: <b>${item.name}</b> · الكتلة <span class="ltr">${item.mass} kg</span> · الحجم <span class="ltr">${item.volL} L</span> (كثافته <span class="ltr">${item.objRho} kg/m³</span>) في <b>${item.fluidName}</b>.`}</p>
      <canvas id="game-canvas" width="680" height="230" class="game-canvas"></canvas>
      <div class="options">
        ${opts.map((o, k) => `<label class="option"><input required type="radio" name="answer" value="${k}"> ${o}</label>`).join('')}
      </div>`;
  } else if (id === '2-3') {
    const lvl = DETECTIVE_LEVELS[s.level];
    hintText = isEn ? lvl.hintEn : lvl.hint;
    const opts = isEn ? lvl.optionsEn : lvl.options;
    stageBody = `
      <p class="lead-copy">${isEn ? lvl.promptEn : lvl.prompt}</p>
      <canvas id="game-canvas" width="680" height="230" class="game-canvas"></canvas>
      <div class="row between">
        <div class="row">
          <button type="button" class="btn small ${s.eurekaDipped ? 'primary' : ''}" data-action="eureka-dip">${s.eurekaDipped ? (isEn ? 'Lift back into air' : 'إعادة رفع الجسم للهواء') : (isEn ? 'Submerge in Eureka vessel' : 'اغمر الجسم في وعاء الإزاحة للقياس')}</button>
          <span class="muted" style="font-size:.86rem">${s.eurekaDipped ? (isEn ? `Submerged reading: ${lvl.apparentWeight} N · Displaced: ${lvl.displacedL} L` : `قراءة الميزان مغمورًا: ${lvl.apparentWeight} N · الماء المزاح: ${lvl.displacedL} L`) : (isEn ? `Weight in air: ${lvl.realWeight} N` : `قراءة الميزان بالهواء: ${lvl.realWeight} N`)}</span>
        </div>
      </div>
      <div class="options">
        ${opts.map((o, k) => `<label class="option"><input required type="radio" name="answer" value="${k}"> ${o}</label>`).join('')}
      </div>`;
  }

  const levelPct = Math.round((s.level / 3) * 100);

  return `
    <section class="page-banner">
      <div class="wrap row between">
        <div>
          <div class="eyebrow">${stationLabel} · ${isEn ? `Level ${s.level + 1} of 3` : `المستوى ${s.level + 1} من 3`}</div>
          <h1>${meta.title}</h1>
        </div>
        <div class="row">
          ${s.timedEnabled ? `<span class="pill" id="game-timer">${t('gamesTimerText', lang, { s: s.timeLeft ?? 60 })}</span>` : `<span class="pill">${t('gamesOpenTime', lang)}</span>`}
          <span class="pill">${t('gamesErrors', lang)} ${s.errors}</span>
        </div>
      </div>
    </section>

    <section class="wrap section">
      <form data-form="game" class="panel stack game-play-panel">
        <div class="progress" aria-label="${isEn ? 'Game level progress' : 'تقدم مستويات اللعبة'}"><span style="width:${Math.max(12, levelPct)}%"></span></div>
        <div class="row between">
          <div class="row">
            ${audioButton(meta.subtitle, t('gamesListen', lang), `game-${i}-${j}`)}
            ${action('game-hint', t('gamesHint', lang), 'small')}
            ${action('game-toggle-timer', s.timedEnabled ? t('gamesTimerOn', lang) : t('gamesTimerOff', lang), 'small')}
            ${action('game-pause', s.paused ? t('gamesResume', lang) : t('gamesPause', lang), 'small')}
          </div>
          ${action('reset-game', t('gamesReset', lang), 'small')}
        </div>

        ${
          s.paused
            ? `<div class="panel inner-detail stack" style="text-align:center;padding:40px">
                <h3>${t('gamesPausedTitle', lang)}</h3>
                <p class="muted">${t('gamesPausedDesc', lang)}</p>
                <div style="margin-inline:auto">${action('game-pause', t('gamesResume', lang), 'primary', 'play')}</div>
              </div>`
            : stageBody
        }

        ${!s.paused && s.showHint ? `<div class="feedback">${isEn ? 'Scientific Hint:' : 'تلميح علمي:'} ${hintText}</div>` : ''}
        ${!s.paused && s.feedback ? `<div class="feedback ${s.correct ? '' : 'incorrect'}">${s.feedback}</div>` : ''}

        ${
          s.paused
            ? ''
            : `<div class="row">
                ${s.correct ? action('next-level', s.level === 2 ? t('gamesFinishBtn', lang) : t('gamesNext', lang), 'primary', 'arrow') : id === '0-2' ? '' : `<button class="btn primary">${t('gamesCheck', lang)}</button>`}
                ${link('games', t('gamesBackHub', lang), 'subtle')}
              </div>`
        }
      </form>
    </section>`;
}

export function mountActiveGame(i, j, { $, gameSession, onTimeUp, onMatchUpdate, lang = 'ar', theme = 'light' }) {
  destroyGames();
  const id = `${i}-${j}`;
  const isEn = lang === 'en';
  if (!gameSession || gameSession.level >= 3 || gameSession.paused) return;

  if (gameSession.timedEnabled && !gameSession.correct) {
    if (gameSession.timeLeft === undefined) gameSession.timeLeft = 60;
    gameTimerId = setInterval(() => {
      if (!gameSession || gameSession.correct || gameSession.paused || !gameSession.timedEnabled) return;
      gameSession.timeLeft = Math.max(0, gameSession.timeLeft - 1);
      const timerEl = $('#game-timer');
      if (timerEl) timerEl.textContent = t('gamesTimerText', lang, { s: gameSession.timeLeft });
      if (gameSession.timeLeft === 0) {
        clearInterval(gameTimerId);
        gameTimerId = null;
        if (onTimeUp) onTimeUp();
      }
    }, 1000);
  }

  const canvas = $('#game-canvas');
  if (canvas) {
    let phase = 0;
    const loop = () => {
      const el = $('#game-canvas');
      if (!el) return;
      drawGameCanvas(el, id, gameSession, phase, { lang, theme });
      phase += 0.04;
      gameAnimId = requestAnimationFrame(loop);
    };
    loop();
  }

  const form = $('[data-form="game"]');
  if (!form) return;

  if (id === '0-1') {
    form.addEventListener('click', e => {
      const btn = e.target.closest('[data-dam-zone]');
      if (!btn) return;
      const z = Number(btn.dataset.damZone);
      const d = Number(btn.dataset.damDelta);
      gameSession.damWidths = gameSession.damWidths || [2, 2, 2];
      gameSession.damWidths[z] = Math.max(1, Math.min(5, gameSession.damWidths[z] + d));
      playSfx('click');
      onMatchUpdate();
    });
  } else if (id === '1-1') {
    form.addEventListener('click', e => {
      const btn = e.target.closest('[data-diag-spot]');
      if (!btn) return;
      gameSession.pickedSpot = btn.dataset.diagSpot;
      playSfx('click');
      onMatchUpdate();
    });
  } else if (id === '0-2') {
    const okArr = isEn ? ENCOURAGE_OK_EN : ENCOURAGE_OK;
    form.addEventListener('click', e => {
      const leftBtn = e.target.closest('[data-match-left]');
      const rightBtn = e.target.closest('[data-match-right]');
      if (leftBtn) {
        gameSession.pickLeft = Number(leftBtn.dataset.matchLeft);
        playSfx('click');
        onMatchUpdate();
      } else if (rightBtn && gameSession.pickLeft !== undefined) {
        const rIdx = Number(rightBtn.dataset.matchRight);
        gameSession.matched ||= [];
        if (rIdx === gameSession.pickLeft) {
          if (!gameSession.matched.includes(rIdx)) gameSession.matched.push(rIdx);
          gameSession.feedback = isEn ? 'Great match! Keep connecting pairs.' : 'مطابقة ممتازة! واصل التوصيل.';
          playSfx('correct');
          if (gameSession.matched.length === MATCHING_ROUNDS[gameSession.level % MATCHING_ROUNDS.length].length) {
            gameSession.correct = true;
            gameSession.feedback = okArr[gameSession.level % okArr.length];
          }
        } else {
          gameSession.errors++;
          gameSession.feedback = isEn ? 'Cards do not match — check units and laws carefully.' : 'البطاقتان غير متطابقتين — راجع الوحدات والقوانين وحاول مجددًا.';
          playSfx('wrong');
        }
        gameSession.pickLeft = undefined;
        onMatchUpdate();
      }
    });
  }
}

export function drawGameCanvas(canvas, id, s, phase = 0, opts = {}) {
  const { lang = 'ar', theme = 'light' } = opts;
  const isEn = lang === 'en';
  const isLight = theme !== 'dark';
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const labelInk = isLight ? '#0F172A' : '#FFFFFF';
  const bgTop = isLight ? '#E0F2FE' : '#092D46';
  const bgBot = isLight ? '#BAE6FD' : '#051624';

  if (id === '0-0') {
    const depth = s.value ?? 1;
    const pVal = pressure(1000, 10, depth) / 1000;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, bgTop);
    sky.addColorStop(1, bgBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = isLight ? 'rgba(14, 165, 233, 0.42)' : 'rgba(20, 152, 185, 0.58)';
    ctx.fillRect(0, 44, w, h - 44);
    ctx.strokeStyle = isLight ? '#0284C7' : '#6cf0df';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 20) ctx.lineTo(x, 44 + Math.sin(x * 0.04 + phase) * 2.5);
    ctx.stroke();

    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.6)' : 'rgba(255,255,255,0.45)';
    ctx.font = '12px Cairo, sans-serif';
    for (let m = 2; m <= 10; m += 2) {
      const y = 48 + (m / 10) * 165;
      ctx.fillRect(30, y, 14, 1.5);
      ctx.fillText(`${m}m`, 50, y + 4);
    }

    const dy = 56 + (depth / 10) * 155 + Math.sin(phase) * 3;
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.roundRect(305, dy - 14, 52, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#2DD4BF';
    ctx.beginPath();
    ctx.arc(365, dy - 2, 12, 0, Math.PI * 2);
    ctx.fill();
    for (let b = 0; b < 4; b++) {
      ctx.fillStyle = isLight ? 'rgba(255,255,255,0.85)' : 'rgba(200,250,255,0.55)';
      ctx.beginPath();
      ctx.arc(360 + b * 6, dy - 16 - ((phase * 14 + b * 22) % 45), 3 + (b % 2), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = labelInk;
    ctx.font = 'bold 14px Cairo, sans-serif';
    ctx.fillText(isEn ? `Depth: ${depth} m · Pressure: ${pVal} kPa` : `العمق: ${depth} m · الضغط: ${pVal} kPa`, 150, 26);
  } else if (id === '0-1') {
    const widths = s.damWidths || [2, 2, 2];
    const lvl = DAM_LEVELS[s.level];
    ctx.fillStyle = isLight ? '#E0F2FE' : '#082133';
    ctx.fillRect(0, 0, w, h);
    const waterH = 90 + lvl.waterDepth * 6;
    ctx.fillStyle = isLight ? 'rgba(56, 189, 248, 0.55)' : 'rgba(23, 165, 200, 0.72)';
    ctx.fillRect(40, h - 25 - waterH, 290, waterH);
    const zoneH = 56;
    widths.forEach((units, idx) => {
      const y = 38 + idx * zoneH;
      const bw = 28 + units * 22;
      ctx.fillStyle = idx === 2 ? '#94A3B8' : idx === 1 ? '#CBD5E1' : '#E2E8F0';
      ctx.strokeStyle = isLight ? '#0284C7' : '#53e6d4';
      ctx.lineWidth = 1.5;
      ctx.fillRect(330, y, bw, zoneH - 4);
      ctx.strokeRect(330, y, bw, zoneH - 4);
      const arrowLen = 20 + idx * 24 + Math.sin(phase) * 3;
      ctx.strokeStyle = idx === 2 ? '#F43F5E' : '#0D9488';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(325 - arrowLen, y + zoneH / 2);
      ctx.lineTo(325, y + zoneH / 2);
      ctx.stroke();
    });
    ctx.fillStyle = labelInk;
    ctx.font = 'bold 13px Cairo, sans-serif';
    ctx.fillText(isEn ? `Water depth: ${lvl.waterDepth} m · Base pressure: ${lvl.waterDepth * 10} kPa` : `عمق المياه: ${lvl.waterDepth} m · ضغط القاع: ${lvl.waterDepth * 10} kPa`, 48, 25);
  } else if (id === '0-3') {
    const cm = s.value ?? 40;
    const kpa = Number((pressure(13600, 10, cm / 100) / 1000).toFixed(2));
    ctx.fillStyle = isLight ? '#F0F9FF' : '#121f38';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = isLight ? '#0284C7' : '#335c75';
    ctx.fillRect(220, 185, 240, 26);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(235, 178, 210, 16);
    ctx.strokeStyle = isLight ? '#0369A1' : '#9be8f5';
    ctx.lineWidth = 2;
    ctx.strokeRect(318, 25, 44, 155);
    const colH = (cm / 100) * 145;
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(322, 178 - colH, 36, colH);
    ctx.fillStyle = isLight ? '#B45309' : '#efbc65';
    ctx.font = 'bold 14px Cairo, sans-serif';
    ctx.fillText(isEn ? `Mercury column: ${cm} cm · Pressure: ${kpa} kPa` : `طول عمود الزئبق: ${cm} cm · الضغط المقاس: ${kpa} kPa`, 40, 32);
  } else if (id === '1-0' || id === '1-2' || id === '1-3') {
    const val = s.value ?? (id === '1-0' ? 25 : id === '1-2' ? 100 : 10);
    const target = SLIDER_GAMES[id].targets[s.level];
    const ratio = id === '1-3' ? Math.min(1.2, (val / 10) / target) : Math.min(1.2, (id === '1-0' ? val * 10 : 2.5 * val) / target);
    ctx.fillStyle = isLight ? '#EFF6FF' : '#092133';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = isLight ? '#0EA5E9' : '#189cb8';
    ctx.fillRect(150, 178, 380, 24);
    ctx.fillRect(150, 102, 52, 85);
    ctx.fillRect(420, 86, 110, 100);
    const inShift = Math.sin(phase) * 2 + (id === '1-3' ? val * 0.8 : 12);
    ctx.fillStyle = '#2DD4BF';
    ctx.fillRect(154, 104 + Math.min(35, inShift), 44, 14);
    const liftY = 135 - Math.min(68, ratio * 55);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(410, liftY, 130, 16);
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.roundRect(430, liftY - 30, 90, 28, 7);
    ctx.fill();
    ctx.fillStyle = labelInk;
    ctx.font = 'bold 14px Cairo, sans-serif';
    ctx.fillText(isEn ? `Measured: ${SLIDER_GAMES[id].measure(val)} ${SLIDER_GAMES[id].output} / Target: ${target} ${SLIDER_GAMES[id].output}` : `النتيجة الحالية: ${SLIDER_GAMES[id].measure(val)} ${SLIDER_GAMES[id].output} / المطلوب: ${target} ${SLIDER_GAMES[id].output}`, 24, 30);
  } else if (id === '1-1') {
    ctx.fillStyle = isLight ? '#F0F9FF' : '#141f36';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = isLight ? '#0EA5E9' : '#1b89a8';
    ctx.fillRect(120, 155, 440, 34);
    ctx.fillRect(120, 72, 65, 95);
    ctx.fillRect(470, 72, 90, 95);
    if (s.level === 0) {
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(330 + Math.sin(phase) * 8, 172, 11, 0, Math.PI * 2);
      ctx.arc(365 + Math.cos(phase) * 6, 170, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = labelInk;
    ctx.font = 'bold 13px Cairo, sans-serif';
    ctx.fillText(isEn ? 'Click directly on the fault spot above, then choose the fix below' : 'انقر مباشرة على نقطة الخلل فوق المخطط ثم اختر الإصلاح بالأسفل', 130, 30);
  } else if (id === '2-2') {
    const rho = s.value ?? 900;
    const target = SLIDER_GAMES['2-2'].targets[s.level];
    ctx.fillStyle = isLight ? '#E0F2FE' : '#061c2e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = isLight ? '#38BDF8' : '#0f6a87';
    ctx.fillRect(0, 36, w, h - 36);
    const targetY = 126;
    ctx.strokeStyle = isLight ? '#0F766E' : 'rgba(83, 230, 212, 0.7)';
    ctx.setLineDash([7, 6]);
    ctx.strokeRect(45, targetY - 26, w - 90, 52);
    ctx.setLineDash([]);
    const subY = Math.max(60, Math.min(198, targetY + (rho - target) * 0.48)) + Math.sin(phase) * 2.5;
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.roundRect(278, subY - 18, 124, 36, 18);
    ctx.fill();
    ctx.fillStyle = '#0369A1';
    ctx.fillRect(324, subY - 32, 32, 16);
    ctx.fillStyle = labelInk;
    ctx.font = 'bold 13px Cairo, sans-serif';
    ctx.fillText(isEn ? `Target layer: ${target} kg/m³ · Your sub: ${rho} kg/m³` : `الطبقة المطلوبة: ${target} kg/m³ · كثافتك: ${rho} kg/m³`, 24, 24);
  } else if (id === '2-0') {
    const item = BUOYANCY_LEVELS[s.level];
    ctx.fillStyle = isLight ? '#F0F9FF' : '#072235';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = isLight ? 'rgba(56, 189, 248, 0.55)' : 'rgba(20, 140, 176, 0.72)';
    ctx.fillRect(90, 78, 500, 134);
    const dropY = s.correct
      ? item.answer === 0 ? 60 + Math.sin(phase) * 2 : item.answer === 1 ? 168 : 124 + Math.sin(phase) * 2
      : 32;
    ctx.fillStyle = item.objRho > 2000 ? '#64748B' : item.objRho === item.fluidRho ? '#2DD4BF' : '#D97706';
    ctx.fillRect(318, dropY, 44, 38);
    if (s.correct) {
      ctx.strokeStyle = '#0D9488';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(295, dropY + 20);
      ctx.lineTo(295, dropY - 14);
      ctx.stroke();
      ctx.strokeStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(385, dropY + 12);
      ctx.lineTo(385, dropY + 42);
      ctx.stroke();
    }
  } else if (id === '2-3') {
    const lvl = DETECTIVE_LEVELS[s.level];
    const itemName = isEn ? lvl.itemNameEn : lvl.itemName;
    ctx.fillStyle = isLight ? '#E0F2FE' : '#0c243a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = isLight ? 'rgba(14, 165, 233, 0.52)' : 'rgba(24, 155, 192, 0.65)';
    ctx.fillRect(190, 95, 170, 115);
    ctx.strokeStyle = isLight ? '#0369A1' : '#8ef0fc';
    ctx.lineWidth = 2;
    ctx.strokeRect(410, 135, 90, 75);
    if (s.eurekaDipped) {
      ctx.fillStyle = isLight ? 'rgba(45, 212, 191, 0.7)' : 'rgba(83, 230, 212, 0.75)';
      ctx.fillRect(412, 165, 86, 43);
    }
    const objY = s.eurekaDipped ? 140 : 62;
    ctx.strokeStyle = isLight ? '#334155' : '#dcebf2';
    ctx.beginPath();
    ctx.moveTo(275, 22);
    ctx.lineTo(275, objY);
    ctx.stroke();
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(275, objY + 16, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = labelInk;
    ctx.font = 'bold 13px Cairo, sans-serif';
    ctx.fillText(
      s.eurekaDipped
        ? (isEn ? `${itemName} · Apparent: ${lvl.apparentWeight} N · Displaced: ${lvl.displacedL} L` : `${itemName} · الوزن الظاهري: ${lvl.apparentWeight} N · المزاح: ${lvl.displacedL} L`)
        : (isEn ? `${itemName} · Weight in air: ${lvl.realWeight} N` : `${itemName} · الوزن في الهواء: ${lvl.realWeight} N`),
      24,
      26
    );
  }
}

export function evaluateGameSubmit(form, i, j, gameSession, lang = 'ar') {
  const id = `${i}-${j}`;
  const s = gameSession;
  const isEn = lang === 'en';
  if (!s || s.correct || s.paused) return false;
  const sliderCfg = SLIDER_GAMES[id];

  let correct = false;
  if (sliderCfg) {
    const val = Number(form.querySelector('#game-value')?.value);
    const tol = id === '0-3' ? 0.6 : 0.05;
    correct = Math.abs(sliderCfg.measure(val) - sliderCfg.targets[s.level]) <= tol;
  } else if (id === '0-1') {
    const widths = s.damWidths || [2, 2, 2];
    const req = DAM_LEVELS[s.level].minWidths;
    correct = widths[0] >= req[0] && widths[1] >= req[1] && widths[2] >= req[2] && widths[2] >= widths[1];
  } else if (id === '1-1') {
    const lvl = DIAGNOSTIC_LEVELS[s.level];
    const picked = new FormData(form).get('answer');
    correct = s.pickedSpot === lvl.correctSpot && picked !== null && Number(picked) === lvl.correctFix;
  } else if (id === '2-0') {
    const picked = new FormData(form).get('answer');
    correct = picked !== null && Number(picked) === BUOYANCY_LEVELS[s.level].answer;
  } else if (id === '2-3') {
    const picked = new FormData(form).get('answer');
    correct = picked !== null && Number(picked) === DETECTIVE_LEVELS[s.level].answer;
  }

  const okArr = isEn ? ENCOURAGE_OK_EN : ENCOURAGE_OK;
  const tryArr = isEn ? ENCOURAGE_TRY_EN : ENCOURAGE_TRY;
  s.correct = correct;
  if (!correct) {
    s.errors++;
    s.feedback = tryArr[s.errors % tryArr.length];
    playSfx('wrong');
  } else {
    s.feedback = okArr[s.level % okArr.length];
    playSfx('correct');
  }
  return true;
}

// =========================================================================
// Flagship Game (2-1): تحدي المهندس البحري (Boat Engineering Challenge)
// =========================================================================
function renderBoatPage(profile, lang = 'ar') {
  const isEn = lang === 'en';
  const history = profile().boatAttempts || [];
  return `
    <section class="page-banner">
      <div class="wrap">
        <div class="eyebrow">${isEn ? 'Marine Design Lab · Naval Architect Challenge' : 'مختبر التصميم البحري · تحدي المهندس البحري'}</div>
        <h1>${isEn ? 'Build the Optimal Cargo Boat' : 'بناء القارب المثالي'}</h1>
        <p>${isEn ? 'Shape your boat hull, load 250 g gold coins, and monitor buoyant vs. gravitational forces for maximum safe payload.' : 'صمّم هيكل قاربك، وأضف القطع النقدية (250 g لكل قطعة)، وراقب أسهم الطفو والغمر حتى تحقّق أكبر حمولة آمنة.'}</p>
      </div>
    </section>
    <section class="wrap section">
      <div class="lab-layout">
        <div class="panel stack">
          <div class="lab-canvas-wrap">
            <canvas id="boat-canvas" width="760" height="360" aria-label="${isEn ? 'Boat flotation test tank' : 'حوض اختبار القارب وحساب الغمر'}"></canvas>
          </div>
          <div id="boat-stats" class="stats"></div>
          <p id="boat-feedback" class="feedback" role="status"></p>
          <div class="row">
            <button class="btn primary" type="button" data-action="add-block">${isEn ? 'Add Coin (+250g)' : 'أضف قطعة نقدية (+250g)'}</button>
            <button class="btn small" type="button" data-action="remove-block">${isEn ? 'Remove Coin' : 'أزل قطعة'}</button>
            <button class="btn small" type="button" data-action="reset-boat">${isEn ? 'Empty Cargo' : 'أفرغ الحمولة'}</button>
            <button class="btn primary" type="button" data-action="score-boat">${isEn ? 'Record & Score Hull' : 'سجّل التصميم واحتسب النتيجة'}</button>
          </div>
        </div>
        <aside class="panel stack">
          <h2>${isEn ? 'Hull Dimensions & Load Balance' : 'أبعاد القارب وتوزيع الحمولة'}</h2>
          <div class="control"><label for="boat-length">${isEn ? 'Length' : 'الطول'} <small class="muted ltr">cm</small></label><output for="boat-length">28</output><input id="boat-length" type="range" min="15" max="50" step="1" value="28"></div>
          <div class="control"><label for="boat-width">${isEn ? 'Width' : 'العرض'} <small class="muted ltr">cm</small></label><output for="boat-width">17</output><input id="boat-width" type="range" min="10" max="30" step="1" value="17"></div>
          <div class="control"><label for="boat-depth">${isEn ? 'Wall Height' : 'ارتفاع الجوانب'} <small class="muted ltr">cm</small></label><output for="boat-depth">4</output><input id="boat-depth" type="range" min="2" max="8" step="0.5" value="4"></div>
          <label class="field" for="boat-shape">${isEn ? 'Hull Base Profile' : 'شكل قاعدة القارب'}
            <select id="boat-shape">
              <option value="1">${isEn ? 'Flat Bottom (High Displacement)' : 'مسطّحة (إزاحة كبيرة)'}</option>
              <option value="0.75">${isEn ? 'Semi-Rounded Hull' : 'بيضاوية تقريبية'}</option>
              <option value="0.55">${isEn ? 'Narrow Streamlined Hull' : 'ضيقة (انسيابية)'}</option>
            </select>
          </label>
          <div class="control"><label for="boat-bias">${isEn ? 'Cargo Balance (0 = centered)' : 'توزيع الحمولة (0 = متوازن)'}</label><output for="boat-bias">0</output><input id="boat-bias" type="range" min="-1" max="1" step="0.1" value="0"></div>
          <p class="muted">${isEn ? 'Real physics engine: hull mass is 0.4 kg, draft computed from displaced water (ρ = 1000 kg/m³) with tilt penalty when unbalanced.' : 'نموذج فيزيائي حقيقي: كتلة الهيكل ثابتة 0.4 kg، والغمر محسوب بإزاحة الماء (ρ = 1000 kg/m³) مع تقريب ميل الحافة عند عدم التوازن.'}</p>
        </aside>
      </div>
      <div class="panel stack" style="margin-top:18px">
        <h3>${isEn ? 'Recorded Design Attempts' : 'مقارنة المحاولات المسجّلة'}</h3>
        <div id="boat-history">
          ${renderBoatHistoryHtml(history, lang)}
        </div>
      </div>
    </section>`;
}

export function renderBoatHistoryHtml(history, lang = 'ar') {
  const isEn = lang === 'en';
  if (!history.length) {
    return `<p class="muted">${isEn ? 'Record your first design after loading at least 6 coins to compare trials.' : 'سجّل تصميمك الأول بعد تحميل 6 قطع أو أكثر لمقارنة المحاولات.'}</p>`;
  }
  const headers = isEn ? ['#', 'Dimensions (cm)', 'Hull', 'Coins', 'Draft (cm)', 'Score'] : ['#', 'الأبعاد (cm)', 'القاعدة', 'القطع', 'الغمر (cm)', 'النتيجة'];
  return `<div class="scroller"><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${history
    .slice(-8)
    .reverse()
    .map(
      (h, idx) =>
        `<tr><td>${history.length - idx}</td><td class="ltr">${h.dims}</td><td>${h.shape}</td><td>${h.blocks}</td><td class="ltr">${h.draft}</td><td>${h.score} ${isEn ? 'pts' : 'نقطة'}</td></tr>`
    )
    .join('')}</tbody></table></div>`;
}

export function updateBoatSimulation({ $, $$, num, boatBlocks, setBoatResult, lang = 'ar', theme = 'light' }) {
  if (boatAnimId) {
    cancelAnimationFrame(boatAnimId);
    boatAnimId = null;
  }
  const canvas = $('#boat-canvas');
  if (!canvas) return;
  const isEn = lang === 'en';
  const isLight = theme !== 'dark';

  const val = id => Number($('#' + id)?.value || 0);
  const length = val('boat-length');
  const width = val('boat-width');
  const depth = val('boat-depth');
  const bias = val('boat-bias');
  const factor = val('boat-shape');

  $$('#content input[type=range]').forEach(el => {
    if (el.previousElementSibling) el.previousElementSibling.value = el.value;
  });

  const res = boat(length / 100, width / 100, depth / 100, factor, 0.4, boatBlocks, bias);
  setBoatResult(res);

  const shown = (value, label) => `<div class="stat"><small>${label}</small><b>${value}</b></div>`;
  $('#boat-stats').innerHTML =
    shown(boatBlocks, isEn ? 'Coins Loaded' : 'عدد القطع النقدية') +
    shown(`${num(res.mass)} kg`, isEn ? 'Total Mass' : 'الكتلة الكلية') +
    shown(`${num(res.draft * 100)} cm`, isEn ? 'Computed Draft' : 'عمق الغمر المحسوب') +
    shown(`${num(Math.max(0, res.freeboard) * 100)} cm`, isEn ? 'Safe Freeboard' : 'الحافة الحرة فوق الماء');

  const fb = $('#boat-feedback');
  if (res.sunk) {
    fb.textContent = isEn
      ? 'Water spilled over the rim and sank the boat! Remove a coin, widen the base, or center the cargo.'
      : 'تسرّب الماء فوق حافة القارب وغرق! أزل قطعة أو وسّع القاعدة أو وزّع الحمولة بالتساوي.';
    fb.className = 'feedback incorrect';
  } else if (boatBlocks >= 8) {
    fb.textContent = isEn
      ? `Great stability (${boatBlocks} coins floating)! Click "Record & Score Hull" to save your mark.`
      : `أداء رائع (${boatBlocks} قطعة بأمان)! اضغط «سجّل التصميم» لتوثيق إنجازك.`;
    fb.className = 'feedback';
  } else {
    fb.textContent = isEn
      ? 'Hull is balanced and floating safely. Load at least 6 coins, then record your design.'
      : 'القارب متزن ويطفو بأمان. أضف 6 قطع على الأقل ثم سجّل تصميمك.';
    fb.className = 'feedback';
  }

  $('[data-action=add-block]').disabled = res.sunk || boatBlocks >= 100;
  $('[data-action=remove-block]').disabled = boatBlocks === 0;
  $('[data-action=score-boat]').disabled = res.sunk || boatBlocks < 6;

  const ctx = canvas.getContext('2d');
  let tm = 0;
  function drawBoatFrame() {
    if (!$('#boat-canvas')) return;
    const w = 760, h = 360;
    ctx.clearRect(0, 0, w, h);

    if (isLight) {
      const skyG = ctx.createLinearGradient(0, 0, 0, 165);
      skyG.addColorStop(0, '#E0F2FE');
      skyG.addColorStop(1, '#F0F9FF');
      ctx.fillStyle = skyG;
    } else {
      ctx.fillStyle = '#071c2b';
    }
    ctx.fillRect(0, 0, w, 165);

    const sea = ctx.createLinearGradient(0, 165, 0, h);
    if (isLight) {
      sea.addColorStop(0, '#38BDF8');
      sea.addColorStop(1, '#0284C7');
    } else {
      sea.addColorStop(0, '#1382a1');
      sea.addColorStop(1, '#06263b');
    }
    ctx.fillStyle = sea;
    ctx.fillRect(0, 165, w, h - 165);

    const waterLine = 165;
    const boatH = depth * 12;
    const topW = 90 + length * 6.5;
    const botW = topW * factor * 0.88;
    const draftPx = Math.min(boatH + 22, res.draft * 1200);
    const bob = res.sunk ? 0 : Math.sin(tm * 2.2) * 2.5;
    const keelY = res.sunk ? 315 : waterLine + draftPx + bob;
    const tilt = res.sunk ? 0.28 : bias * (boatBlocks / (boatBlocks + 3)) * 0.16;

    ctx.save();
    ctx.translate(380, keelY);
    ctx.rotate(tilt);

    ctx.fillStyle = isLight ? '#F8FAFC' : '#c8d9e4';
    ctx.strokeStyle = isLight ? '#0369A1' : '#53e6d4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-topW / 2, -boatH);
    ctx.lineTo(-botW / 2, 0);
    ctx.lineTo(botW / 2, 0);
    ctx.lineTo(topW / 2, -boatH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-topW / 2, -boatH);
    ctx.lineTo(topW / 2, -boatH);
    ctx.stroke();

    const maxDraw = Math.min(boatBlocks, 60);
    for (let k = 0; k < maxDraw; k++) {
      const col = k % 12;
      const row = Math.floor(k / 12);
      const cx = -58 + col * 10.5 + bias * 35;
      const cy = -12 - row * 10;
      ctx.fillStyle = '#FBBF24';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    if (!res.sunk) {
      ctx.fillStyle = isLight ? '#FFFFFF' : '#53e6d4';
      ctx.font = 'bold 12px Cairo, sans-serif';
      ctx.fillText(isEn ? `↑ Buoyancy F_b ≈ ${(res.mass * 9.8).toFixed(1)} N` : `↑ الطفو F_b ≈ ${(res.mass * 9.8).toFixed(1)} N`, 530, 225);
      ctx.fillStyle = isLight ? '#B45309' : '#efbc65';
      ctx.fillText(isEn ? `↓ Weight W = ${(res.mass * 9.8).toFixed(1)} N` : `↓ الوزن W = ${(res.mass * 9.8).toFixed(1)} N`, 80, 140);
    }

    ctx.strokeStyle = isLight ? 'rgba(255, 255, 255, 0.9)' : 'rgba(96, 235, 215, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      ctx.lineTo(x, waterLine + Math.sin(x * 0.03 + tm * 2.5) * 3);
    }
    ctx.stroke();

    tm += 0.016;
    boatAnimId = requestAnimationFrame(drawBoatFrame);
  }
  drawBoatFrame();
}
