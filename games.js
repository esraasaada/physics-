// 12 Distinct Educational Physics Games + Flagship Boat Engineering Challenge
import { lessons, gameNames } from './content.js';
import { pressure, hydraulic, boat } from './physics.js';
import { playSfx } from './audio-engine.js';

let gameTimerId = null;
let boatAnimId = null;

export function destroyGames() {
  if (gameTimerId) {
    clearInterval(gameTimerId);
    gameTimerId = null;
  }
  if (boatAnimId) {
    cancelAnimationFrame(boatAnimId);
    boatAnimId = null;
  }
}

export const gameMeta = {
  '0-0': { title: 'غواص الأعماق', subtitle: 'تحكّم بعمق الغواص للوصول إلى الضغط المطلوب بدقة', mechanic: 'slider-canvas', timed: false, icon: 'map' },
  '0-1': { title: 'مهندس السدود', subtitle: 'صمّم مقطع السد وحدّد مناطق الضغط الأعلى والأضعف', mechanic: 'dam-builder', timed: false, icon: 'compass' },
  '0-2': { title: 'مطابقة المفاهيم', subtitle: 'طابق البطاقات العلمية بين المفهوم والوحدة والقانون', mechanic: 'matching', timed: true, icon: 'book' },
  '0-3': { title: 'سباق القوانين', subtitle: 'أكمل القوانين واحسب الضغط قبل انتهاء المؤقت', mechanic: 'timed-quiz', timed: true, icon: 'check' },
  '1-0': { title: 'الرافعة الذكية', subtitle: 'اضبط قوة الإدخال لرفع سيارات بأوزان متزايدة', mechanic: 'slider-canvas', timed: false, icon: 'flask' },
  '1-1': { title: 'إصلاح النظام الهيدروليكي', subtitle: 'شخّص الأعطال الهندسية في نظام المكبس وأصلحها', mechanic: 'diagnostic', timed: false, icon: 'flask' },
  '1-2': { title: 'تحدي القوى', subtitle: 'اضبط مساحة مكبس الخرج وحقّق القوة المطلوبة بسرعة', mechanic: 'slider-canvas', timed: true, icon: 'compass' },
  '1-3': { title: 'مغامرة باسكال', subtitle: 'نفّذ 3 مهام هندسية في المكابح والرافعات والمكابس', mechanic: 'mission', timed: false, icon: 'game' },
  '2-0': { title: 'يطفو أم يغوص؟', subtitle: 'توقّع مصير كل جسم في السائل وشاهد المحاكاة الفورية', mechanic: 'buoyancy-drop', timed: false, icon: 'compass' },
  '2-1': { title: 'تحدي المهندس البحري (بناء القارب)', subtitle: 'صمّم قاربًا يحمل أكبر عدد من القطع النقدية دون غرق', mechanic: 'boat', timed: false, icon: 'medal' },
  '2-2': { title: 'رحلة الغواصة', subtitle: 'اضبط خزانات التوازن للغواصة لتستقر في طبقة الكثافة المحددة', mechanic: 'slider-canvas', timed: false, icon: 'compass' },
  '2-3': { title: 'محقق الطفو', subtitle: 'اكشف ألغاز أرخميدس وحجم السائل المزاح والوزن الظاهري', mechanic: 'detective', timed: false, icon: 'medal' }
};

export function gameCoverSvg(i, j) {
  const colors = [
    ['#0d4e66', '#53e6d4'],
    ['#3c301d', '#efbc65'],
    ['#182d57', '#86b5ff']
  ][i] || ['#0d4e66', '#53e6d4'];
  const shapes = [
    `<circle cx="90" cy="48" r="24" fill="${colors[1]}" opacity="0.22"/><path d="M55 62 Q90 36 125 62" stroke="${colors[1]}" stroke-width="4" fill="none"/><circle cx="90" cy="48" r="9" fill="${colors[1]}"/>`,
    `<rect x="44" y="34" width="24" height="34" rx="4" fill="${colors[1]}" opacity="0.7"/><rect x="100" y="24" width="38" height="44" rx="4" fill="${colors[1]}"/><path d="M56 70 h63" stroke="${colors[1]}" stroke-width="6"/>`,
    `<path d="M48 54 L66 72 H114 L132 54 Z" fill="${colors[1]}"/><path d="M32 76 Q90 64 148 76" stroke="#8defff" stroke-width="3" fill="none"/>`
  ][i];
  return `<svg class="game-cover-art" viewBox="0 0 180 96" aria-hidden="true"><rect width="180" height="96" rx="12" fill="${colors[0]}"/>${shapes}<text x="16" y="24" fill="#ffffff" opacity="0.55" font-size="11" font-weight="bold">0${i * 4 + j + 1}</text></svg>`;
}

export function renderGamesHub({ profile, link }) {
  return `
    <section class="page-banner">
      <div class="wrap">
        <div class="eyebrow">الألعاب التعليمية التفاعلية</div>
        <h1>تحديات عالم الموائع الـ ١٢</h1>
        <p>كل لعبة بأسلوب بصري وميكانيكية لعب مستقلة. اجمع النجوم والنقاط لتتصدر لوحة الإنجازات.</p>
      </div>
    </section>
    <section class="wrap section">
      <div class="grid">
        ${lessons
          .map(
            (l, i) => `
          <article class="panel stack">
            <div class="eyebrow">${l.station}</div>
            <div class="stack">
              ${gameNames[i]
                .map((origName, j) => {
                  const id = `${i}-${j}`;
                  const meta = gameMeta[id];
                  const best = profile().games[id] || 0;
                  const stars = best >= 26 ? '★★★' : best >= 18 ? '★★☆' : best > 0 ? '★☆☆' : '☆☆☆';
                  return `
                  <div class="game-hub-item">
                    ${gameCoverSvg(i, j)}
                    <div class="game-hub-info">
                      <b>${meta.title}</b>
                      <small class="muted">${meta.subtitle}</small>
                      <div class="row between">
                        <span class="gold-text">${stars} · ${best} نقطة</span>
                        ${link(`play/${i}/${j}`, best ? 'العب مجددًا' : 'ابدأ التحدي', 'small', 'game')}
                      </div>
                    </div>
                  </div>`;
                })
                .join('')}
            </div>
          </article>`
          )
          .join('')}
      </div>
    </section>`;
}

// Level definitions per distinct game mechanic
const SLIDER_GAMES = {
  '0-0': {
    label: 'عمق الغواص', unit: 'm', min: 0, max: 10, step: 0.5, initial: 1,
    targets: [20, 45, 80],
    describe: v => `حرّك الغواص حتى يصل مقياس الضغط إلى ${v} kPa في الماء (ρ=1000, g=10).`,
    measure: v => pressure(1000, 10, v) / 1000, output: 'kPa',
    hint: 'استخدم العلاقة P = ρgh، أي كل متر عمق يضيف 10 kPa.'
  },
  '1-0': {
    label: 'قوة الإدخال F₁', unit: 'N', min: 5, max: 150, step: 5, initial: 25,
    targets: [500, 750, 1000],
    describe: v => `ارفع مركبة وزنها ${v} N باستخدام مكبسين مساحتهما 20 cm² و200 cm².`,
    measure: v => hydraulic(v, 20, 200).forceOut, output: 'N',
    hint: 'المضاعفة هنا 10 أضعاف (200 ÷ 20 = 10).'
  },
  '1-2': {
    label: 'مساحة مكبس الخرج A₂', unit: 'cm²', min: 20, max: 400, step: 10, initial: 100,
    targets: [300, 600, 900],
    describe: v => `صمّم رافعة لتوليد قوة خرج ${v} N إذا كانت F₁ = 50 N وA₁ = 20 cm².`,
    measure: v => hydraulic(50, 20, v).forceOut, output: 'N',
    hint: 'A₂ = A₁ × (F₂ / F₁) = 20 × (F₂ / 50).'
  },
  '2-2': {
    label: 'كثافة الغواصة المتوسطة', unit: 'kg/m³', min: 800, max: 1250, step: 25, initial: 900,
    targets: [1000, 1025, 1125],
    describe: v => `اضبط خزانات التوازن لتتزن الغواصة تمامًا في طبقة بحرية كثافتها ${v} kg/m³.`,
    measure: v => v, output: 'kg/m³',
    hint: 'تتزن الغواصة معلقَة عندما تساوي كثافتها المتوسطة كثافة الطبقة المحيطة.'
  }
};

const SPECIAL_LEVELS = {
  '0-1': [
    { prompt: 'أين يجب زيادة سماكة جدار السد الخرساني؟', options: ['عند قاعدة السد في الأسفل حيث يشتد ضغط الماء', 'عند قمة السد قرب سطح الهواء', 'سماكة متساوية لأن الضغط لا يتغير بالعمق'], answer: 0, hint: 'الضغط P = ρgh يزداد طرديًا كلما نزلنا نحو القاع.' },
    { prompt: 'ارتفاع الماء خلف سد 12 m (ρ=1000, g=10). ما ضغط الماء عند القاع؟', options: ['120 kPa', '12 kPa', '1200 kPa'], answer: 0, hint: 'P = 1000 × 10 × 12 = 120,000 Pa = 120 kPa.' },
    { prompt: 'يمتد خزان سد أفقيًا لمسافة 5 km بنفس العمق 10 m. هل يتغير الضغط على القاعدة؟', options: ['لا، الضغط يعتمد على العمق الرأسي والكثافة والجاذبية فقط', 'نعم، يزيد طول البحيرة الضغط عشر مرات', 'ينعدم الضغط في المنتصف'], answer: 0, hint: 'في السائل المتجانس الساكن يعتمد الضغط على العمق h لا مساحة السطح.' }
  ],
  '0-3': [
    { prompt: 'أكمل القانون السريع: ضغط عمود السائل P = ρ × g × _____', options: ['h (العمق الرأسي)', 'A (المساحة)', 'V (الحجم)'], answer: 0, hint: 'h هو الارتفاع/العمق الرأسي تحت سطح السائل.' },
    { prompt: 'قوة 200 N على مساحة 0.04 m². احسب الضغط سريعًا بالباسكال:', options: ['5000 Pa', '800 Pa', '50 Pa'], answer: 0, hint: 'P = F / A = 200 ÷ 0.04.' },
    { prompt: 'في وعاء مفتوح، الضغط المطلق عند السطح يساوي:', options: ['الضغط الجوي P_atm', 'صفرًا دائمًا', 'ضعف الضغط الجوي'], answer: 0, hint: 'عند السطح h = 0، فيبقى P_atm فقط.' }
  ],
  '1-1': [
    { prompt: 'عطل #1: يضغط الفني المكبس الصغير فينضغط بلا رفع السيارة، ولاحظنا فقاعات هواء داخل الأنبوب. ما السبب؟', options: ['وجود هواء قابل للانضغاط يمتص الضغط بدل نقله', 'السائل بارد جدًا', 'السيارة مصنوعة من الخشب'], answer: 0, hint: 'مبدأ باسكال يشترط سائلًا غير قابل للانضغاط محصورًا دون فقاعات هواء.' },
    { prompt: 'عطل #2: مكبس إدخال مساحته 200 cm² ومكبس خرج مساحته 20 cm². لماذا يحتاج الفني قوة أكبر بدل مضاعفتها؟', options: ['عكس المساحتين فصارت نسبة الخرج أصغر من الإدخال', 'تساوي الجاذبية صفرًا', 'حجم السائل غير محفوظ'], answer: 0, hint: 'للحصول على كسب قوة، يجب أن تكون مساحة الخرج أكبر من مساحة الإدخال.' },
    { prompt: 'عطل #3: المكبس الأكبر يتحرك مسافة أكبر من المكبس الصغير في محاكاة مزيفة! ماذا ينتهك هذا؟', options: ['مبدأ حفظ الحجم والشغل (A₁d₁ = A₂d₂)', 'قاعدة اللون الأزرق', 'قانون أوم الكهربائي'], answer: 0, hint: 'حجم السائل المزاح متساوٍ، لذا المكبس الأكبر يتحرك مسافة أقصر.' }
  ],
  '1-3': [
    { prompt: 'مهمة ١ (المكابح الهيدروليكية): ضغطت القدم بقوة 100 N على أسطوانة 2 cm². ما الضغط المنتقل إلى مكابس العجلة 8 cm²؟', options: ['نفس الضغط 500,000 Pa والقوة تصبح 400 N', 'القوة تبقى 100 N والضغط يتضاعف', 'ينقطع الضغط قبل العجلة'], answer: 0, hint: 'ΔP₁ = ΔP₂، والقوة تتضاعف بنسبة 8/2 = 4.' },
    { prompt: 'مهمة ٢ (رافعة الورشة): نريد رفع سيارة 1200 N بقوة يد 60 N. كم يجب أن تكون نسبة A₂ / A₁؟', options: ['20', '10', '2'], answer: 0, hint: '1200 ÷ 60 = 20.' },
    { prompt: 'مهمة ٣ (المكبس الضاغط): تحرك المكبس الصغير 20 cm وكانت نسبة المساحات 1:10. كم يتحرك المكبس الكبير؟', options: ['2 cm', '200 cm', '10 cm'], answer: 0, hint: 'd₂ = d₁ × (A₁/A₂) = 20 ÷ 10 = 2 cm.' }
  ],
  '2-0': [
    { name: 'مكعب خشب الصنوبر', objRho: 550, fluidRho: 1000, fluidName: 'ماء عذب (1000)', answer: 0, hint: 'كثافته 550 أقل من 1000.' },
    { name: 'مسمار فولاذي صلب', objRho: 7800, fluidRho: 1000, fluidName: 'ماء عذب (1000)', answer: 1, hint: 'كثافة الفولاذ 7800 أكبر بكثير من الماء.' },
    { name: 'كبسولة أبحاث متزنة', objRho: 1025, fluidRho: 1025, fluidName: 'ماء مالح (1025)', answer: 2, hint: 'تساوت كثافة الكبسولة مع الماء المالح.' }
  ],
  '2-3': [
    { prompt: 'لغز التاج الملكي: تاج كتلته 2 kg أزاح 0.0002 m³ من الماء. ما كثافته (kg/m³) وهل هو ذهب خالص (19300)؟', options: ['كثافته 10,000 kg/m³ — مغشوش بمعدن أخف', 'كثافته 19,300 kg/m³ — ذهب خالص', 'كثافته 400 kg/m³ — يطفو'], answer: 0, hint: 'الكثافة = الكتلة ÷ الحجم = 2 ÷ 0.0002 = 10,000.' },
    { prompt: 'لغز الميزان: صخرة وزنها بالهواء 45 N وعند غمرها في الماء قرأ الميزان 30 N. ما وزن الماء المزاح؟', options: ['15 N', '75 N', '30 N'], answer: 0, hint: 'قوة الطفو = وزن السائل المزاح = 45 − 30.' },
    { prompt: 'لغز الغمر: مكعب يطفو في الزيت و70% منه مغمور، ثم نُقل إلى ماء مالح أكثر كثافة. ماذا يحدث لنسبة الغمر؟', options: ['تقل نسبة الغمر لأن السائل الأكثر كثافة يعطي طفوًا بحجم مزاح أصغر', 'تزداد نسبة الغمر', 'يغوص إلى القاع'], answer: 0, hint: 'كلما زادت كثافة السائل احتاج الجسم لإزاحة حجم أقل لمعادلة وزنه.' }
  ]
};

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
  ]
];

export function renderGamePage(i, j, { gameSession, profile, audioButton, action, link }) {
  if (i === 2 && j === 1) return renderBoatPage(profile);

  const id = `${i}-${j}`;
  const meta = gameMeta[id];
  const s = gameSession;
  const best = profile().games[id] || 0;

  if (!s) {
    return `
      <section class="page-banner">
        <div class="wrap">
          <div class="eyebrow">${lessons[i].station} · لعبة تفاعلية</div>
          <h1>${meta.title}</h1>
          <p>${meta.subtitle}</p>
        </div>
      </section>
      <section class="wrap section">
        <article class="panel game-start-card stack">
          <div class="row between">
            ${gameCoverSvg(i, j)}
            <div class="stack" style="flex:1">
              <h2>استعد للتحدي</h2>
              <p>${meta.subtitle}. تتكوّن اللعبة من مستويات متدرجة وتكسب فيها حتى ٣ نجوم و٣٠ نقطة.</p>
              <div class="row">
                <span class="pill">أفضل نتيجة محفوظة: ${best} نقطة</span>
                ${meta.timed ? '<span class="pill">تحدٍ موقوت بالثواني</span>' : '<span class="pill">تركيز واستكشاف مفتوح</span>'}
              </div>
              <div class="row">
                ${action('start-game', 'ابدأ اللعبة الآن', 'primary', 'play')}
                ${audioButton(`${meta.title}. ${meta.subtitle}`, 'استمع لتعليمات اللعبة', `game-${i}-${j}`)}
                ${link('games', 'كل الألعاب', 'subtle')}
              </div>
            </div>
          </div>
        </article>
      </section>`;
  }

  if (s.level >= 3) {
    const earned = Math.max(5, 30 - s.errors * 3 + (s.bonus || 0));
    const stars = earned >= 26 ? '★★★' : earned >= 18 ? '★★☆' : '★☆☆';
    return `
      <section class="page-banner">
        <div class="wrap"><div class="eyebrow">${lessons[i].station}</div><h1>${meta.title}</h1></div>
      </section>
      <section class="wrap section">
        <article class="panel stack game-finish-card">
          <div class="game-stars">${stars}</div>
          <h2>أكملت جميع مستويات «${meta.title}»!</h2>
          <p>نتيجتك في هذه الجولة: <b>${earned} نقطة</b> · أفضل نتيجة محفوظة: <b>${profile().games[id] || earned} نقطة</b>.</p>
          <div class="row">
            ${action('start-game', 'العب مجددًا', 'primary', 'play')}
            ${link('student', 'شاهد نقاطك في لوحة الطالب', 'small', 'user')}
            ${link('games', 'العودة لقائمة الألعاب', 'subtle')}
          </div>
        </article>
      </section>`;
  }

  // Active level content by mechanic
  let stageBody = '';
  const sliderCfg = SLIDER_GAMES[id];
  if (sliderCfg) {
    const targetVal = sliderCfg.targets[s.level];
    const currentVal = s.value ?? sliderCfg.initial;
    const measured = sliderCfg.measure(currentVal);
    stageBody = `
      <p class="lead-copy">${sliderCfg.describe(targetVal)}</p>
      <canvas id="game-canvas" width="660" height="210" class="game-canvas"></canvas>
      <div class="control">
        <label for="game-value">${sliderCfg.label} <small class="muted ltr">${sliderCfg.unit}</small></label>
        <output for="game-value">${currentVal}</output>
        <input id="game-value" type="range" min="${sliderCfg.min}" max="${sliderCfg.max}" step="${sliderCfg.step}" value="${currentVal}">
      </div>
      <p class="feedback" id="game-reading">القراءة الحالية: ${measured} ${sliderCfg.output} (الهدف: ${targetVal} ${sliderCfg.output})</p>`;
  } else if (id === '0-2') {
    const pairs = MATCHING_ROUNDS[s.level % MATCHING_ROUNDS.length];
    const lefts = pairs.map((p, idx) => ({ idx, text: p[0] }));
    const rights = [...pairs.map((p, idx) => ({ idx, text: p[1] }))].sort((a, b) => ((a.idx * 7 + 3) % 4) - ((b.idx * 7 + 3) % 4));
    const matched = s.matched || [];
    stageBody = `
      <p class="lead-copy">اختر بطاقة من اليمين ثم ما يطابقها من اليسار (${matched.length}/${pairs.length}):</p>
      <div class="grid two">
        <div class="stack">${lefts.map(c => `<button type="button" class="btn ${matched.includes(c.idx) ? 'primary' : s.pickLeft === c.idx ? 'current' : ''}" data-match-left="${c.idx}" ${matched.includes(c.idx) ? 'disabled' : ''}>${c.text}</button>`).join('')}</div>
        <div class="stack">${rights.map(c => `<button type="button" class="btn ${matched.includes(c.idx) ? 'primary' : ''}" data-match-right="${c.idx}" ${matched.includes(c.idx) ? 'disabled' : ''}>${c.text}</button>`).join('')}</div>
      </div>`;
  } else if (id === '2-0') {
    const item = SPECIAL_LEVELS['2-0'][s.level];
    stageBody = `
      <p class="lead-copy">جسم: <b>${item.name}</b> (كثافته <span class="ltr">${item.objRho} kg/m³</span>) سيُسقط في <b>${item.fluidName}</b>. ماذا سيحدث؟</p>
      <canvas id="game-canvas" width="660" height="210" class="game-canvas"></canvas>
      <div class="options">
        ${['يطفو على السطح', 'يغوص إلى القاع', 'يتزن معلقًا داخل السائل']
          .map((o, k) => `<label class="option"><input required type="radio" name="answer" value="${k}"> ${o}</label>`)
          .join('')}
      </div>`;
  } else {
    const lvl = SPECIAL_LEVELS[id][s.level];
    stageBody = `
      <p class="lead-copy">${lvl.prompt}</p>
      <div class="options">
        ${lvl.options.map((o, k) => `<label class="option"><input required type="radio" name="answer" value="${k}"> ${o}</label>`).join('')}
      </div>`;
  }

  const hintText = sliderCfg
    ? sliderCfg.hint
    : id === '0-2'
    ? 'اربط كل كمية فيزيائية بوحدتها الدولية أو قانونها.'
    : SPECIAL_LEVELS[id][s.level].hint;

  return `
    <section class="page-banner">
      <div class="wrap row between">
        <div>
          <div class="eyebrow">${lessons[i].station} · المستوى ${s.level + 1} من 3</div>
          <h1>${meta.title}</h1>
        </div>
        <div class="row">
          ${meta.timed ? `<span class="pill" id="game-timer">الوقت: ${s.timeLeft ?? 45} ث</span>` : ''}
          <span class="pill">الأخطاء: ${s.errors}</span>
        </div>
      </div>
    </section>
    <section class="wrap section">
      <form data-form="game" class="panel stack">
        <div class="row between">
          <div class="row">
            ${audioButton(meta.subtitle, 'استمع للتعليمات', `game-${i}-${j}`)}
            ${action('game-hint', 'تلميح', 'small')}
          </div>
          ${action('reset-game', 'إعادة من البداية', 'small')}
        </div>
        ${stageBody}
        ${s.showHint ? `<div class="feedback">تلميح المعلمة: ${hintText}</div>` : ''}
        ${s.feedback ? `<div class="feedback ${s.correct ? '' : 'incorrect'}">${s.feedback}</div>` : ''}
        <div class="row">
          ${s.correct ? action('next-level', 'انتقل للمستوى التالي', 'primary', 'arrow') : id === '0-2' ? '' : '<button class="btn primary">تحقّق من الإجابة</button>'}
          ${link('games', 'الخروج للألعاب', 'subtle')}
        </div>
      </form>
    </section>`;
}

export function mountActiveGame(i, j, { $, gameSession, onTimeUp, onMatchUpdate }) {
  destroyGames();
  const id = `${i}-${j}`;
  const meta = gameMeta[id];
  if (!gameSession || gameSession.level >= 3) return;

  if (meta.timed && !gameSession.correct) {
    if (gameSession.timeLeft === undefined) gameSession.timeLeft = 45;
    gameTimerId = setInterval(() => {
      if (gameSession.correct) return;
      gameSession.timeLeft = Math.max(0, gameSession.timeLeft - 1);
      const timerEl = $('#game-timer');
      if (timerEl) timerEl.textContent = `الوقت: ${gameSession.timeLeft} ث`;
      if (gameSession.timeLeft === 0) {
        clearInterval(gameTimerId);
        gameTimerId = null;
        if (onTimeUp) onTimeUp();
      }
    }, 1000);
  }

  // Draw live game canvas visual
  const canvas = $('#game-canvas');
  if (canvas) {
    drawGameCanvas(canvas, id, gameSession);
  }

  if (id === '0-2') {
    const form = $('[data-form="game"]');
    form?.addEventListener('click', e => {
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
          gameSession.feedback = 'مطابقة صحيحة!';
          playSfx('correct');
          if (gameSession.matched.length === MATCHING_ROUNDS[gameSession.level % MATCHING_ROUNDS.length].length) {
            gameSession.correct = true;
            gameSession.feedback = 'أحسنت! طابقت جميع المفاهيم بنجاح.';
          }
        } else {
          gameSession.errors++;
          gameSession.feedback = 'البطاقتان غير متطابقتين، حاول مرة أخرى.';
          playSfx('wrong');
        }
        gameSession.pickLeft = undefined;
        onMatchUpdate();
      }
    });
  }
}

export function drawGameCanvas(canvas, id, s) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (id === '0-0') {
    const depth = s.value ?? 1;
    ctx.fillStyle = '#072437';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#117996';
    ctx.fillRect(0, 40, w, h - 40);
    const dy = 48 + (depth / 10) * 140;
    ctx.fillStyle = '#efbc65';
    ctx.beginPath();
    ctx.arc(330, dy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#53e6d4';
    ctx.font = 'bold 14px Cairo, sans-serif';
    ctx.fillText(`العمق: ${depth} m · الضغط: ${pressure(1000, 10, depth) / 1000} kPa`, 20, 28);
  } else if (id === '1-0' || id === '1-2') {
    const val = s.value ?? (id === '1-0' ? 25 : 100);
    const fOut = id === '1-0' ? hydraulic(val, 20, 200).forceOut : hydraulic(50, 20, val).forceOut;
    const target = SLIDER_GAMES[id].targets[s.level];
    const ratio = Math.min(1.2, fOut / target);
    ctx.fillStyle = '#0a2233';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#179ab8';
    ctx.fillRect(150, 155, 360, 22);
    ctx.fillRect(150, 95, 45, 70);
    ctx.fillRect(420, 80, 90, 85);
    const liftY = 120 - Math.min(55, ratio * 45);
    ctx.fillStyle = fOut >= target ? '#53e6d4' : '#efbc65';
    ctx.fillRect(405, liftY, 120, 16);
    ctx.fillStyle = '#d14c42';
    ctx.fillRect(425, liftY - 26, 80, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Cairo, sans-serif';
    ctx.fillText(`قوة الخرج الحالية: ${Math.round(fOut)} N / المطلوب: ${target} N`, 20, 32);
  } else if (id === '2-2') {
    const rho = s.value ?? 900;
    const target = SLIDER_GAMES['2-2'].targets[s.level];
    ctx.fillStyle = '#062032';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f6a87';
    ctx.fillRect(0, 30, w, h - 30);
    const targetY = 105;
    ctx.strokeStyle = 'rgba(83, 230, 212, 0.5)';
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(40, targetY - 22, w - 80, 44);
    ctx.setLineDash([]);
    const subY = Math.max(52, Math.min(172, targetY + (rho - target) * 0.45));
    ctx.fillStyle = '#efbc65';
    ctx.beginPath();
    ctx.roundRect(275, subY - 16, 110, 32, 16);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Cairo, sans-serif';
    ctx.fillText(`طبقة التوازن المطلوبة: ${target} kg/m³ · كثافتك: ${rho} kg/m³`, 20, 22);
  } else if (id === '2-0') {
    const item = SPECIAL_LEVELS['2-0'][s.level];
    ctx.fillStyle = '#072235';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#117492';
    ctx.fillRect(100, 72, 460, 120);
    const dropY = s.correct
      ? item.answer === 0 ? 58 : item.answer === 1 ? 156 : 112
      : 30;
    ctx.fillStyle = item.objRho > 2000 ? '#778896' : '#d69956';
    ctx.fillRect(310, dropY, 40, 34);
  }
}

export function evaluateGameSubmit(form, i, j, gameSession, { numeric }) {
  const id = `${i}-${j}`;
  const s = gameSession;
  if (!s || s.correct) return false;
  const sliderCfg = SLIDER_GAMES[id];

  let correct = false;
  if (sliderCfg) {
    const val = Number(form.querySelector('#game-value')?.value);
    correct = Math.abs(sliderCfg.measure(val) - sliderCfg.targets[s.level]) < 0.01;
  } else if (id === '2-0') {
    const picked = new FormData(form).get('answer');
    correct = picked !== null && Number(picked) === SPECIAL_LEVELS['2-0'][s.level].answer;
  } else {
    const picked = new FormData(form).get('answer');
    correct = picked !== null && Number(picked) === SPECIAL_LEVELS[id][s.level].answer;
  }

  s.correct = correct;
  if (!correct) {
    s.errors++;
    s.feedback = 'ليست مطابقة بعد — راجع التلميح وحاول مرة أخرى.';
    playSfx('wrong');
  } else {
    s.feedback = 'إجابة ممتازة! انتقل إلى المستوى التالي.';
    playSfx('correct');
  }
  return true;
}

// =========================================================================
// Flagship Game: تحدي المهندس البحري (Boat Engineering Challenge)
// =========================================================================
function renderBoatPage(profile) {
  const history = profile().boatAttempts || [];
  return `
    <section class="page-banner">
      <div class="wrap">
        <div class="eyebrow">مختبر التصميم البحري · تحدي المهندس البحري</div>
        <h1>بناء القارب المثالي</h1>
        <p>صمّم هيكل قاربك، وأضف القطع النقدية (250 g لكل قطعة)، وقارن محاولاتك حتى تصبح مهندسًا بحريًا محترفًا.</p>
      </div>
    </section>
    <section class="wrap section">
      <div class="lab-layout">
        <div class="panel stack">
          <div class="lab-canvas-wrap">
            <canvas id="boat-canvas" width="760" height="360" aria-label="حوض اختبار القارب وحساب الغمر"></canvas>
          </div>
          <div id="boat-stats" class="stats"></div>
          <p id="boat-feedback" class="feedback" role="status"></p>
          <div class="row">
            <button class="btn primary" type="button" data-action="add-block">أضف قطعة نقدية (+250g)</button>
            <button class="btn small" type="button" data-action="remove-block">أزل قطعة</button>
            <button class="btn small" type="button" data-action="reset-boat">أفرغ الحمولة</button>
            <button class="btn primary" type="button" data-action="score-boat">سجّل التصميم واحتسب النتيجة</button>
          </div>
        </div>
        <aside class="panel stack">
          <h2>أبعاد القارب وتوزيع الحمولة</h2>
          <div class="control"><label for="boat-length">الطول <small class="muted ltr">cm</small></label><output for="boat-length">28</output><input id="boat-length" type="range" min="15" max="50" step="1" value="28"></div>
          <div class="control"><label for="boat-width">العرض <small class="muted ltr">cm</small></label><output for="boat-width">17</output><input id="boat-width" type="range" min="10" max="30" step="1" value="17"></div>
          <div class="control"><label for="boat-depth">ارتفاع الجوانب <small class="muted ltr">cm</small></label><output for="boat-depth">4</output><input id="boat-depth" type="range" min="2" max="8" step="0.5" value="4"></div>
          <label class="field" for="boat-shape">شكل قاعدة القارب
            <select id="boat-shape">
              <option value="1">مسطّحة (إزاحة كبيرة)</option>
              <option value="0.75">بيضاوية تقريبية</option>
              <option value="0.55">ضيقة (انسيابية)</option>
            </select>
          </label>
          <div class="control"><label for="boat-bias">توزيع الحمولة (0 = متوازن)</label><output for="boat-bias">0</output><input id="boat-bias" type="range" min="-1" max="1" step="0.1" value="0"></div>
          <p class="muted">نموذج فيزيائي حقيقي: كتلة الهيكل ثابتة 0.4 kg، والغمر محسوب بإزاحة الماء (ρ = 1000 kg/m³) مع تقريب ميل الحافة عند عدم التوازن.</p>
        </aside>
      </div>
      <div class="panel stack" style="margin-top:18px">
        <h3>مقارنة المحاولات المسجّلة</h3>
        <div id="boat-history">
          ${renderBoatHistoryHtml(history)}
        </div>
      </div>
    </section>`;
}

export function renderBoatHistoryHtml(history) {
  if (!history.length) return '<p class="muted">سجّل تصميمك الأول بعد تحميل 6 قطع أو أكثر لمقارنة المحاولات.</p>';
  return `<div class="scroller"><table><thead><tr><th>#</th><th>الأبعاد (cm)</th><th>القاعدة</th><th>القطع</th><th>الغمر (cm)</th><th>النتيجة</th></tr></thead><tbody>${history
    .slice(-8)
    .reverse()
    .map(
      (h, idx) =>
        `<tr><td>${history.length - idx}</td><td class="ltr">${h.dims}</td><td>${h.shape}</td><td>${h.blocks}</td><td class="ltr">${h.draft}</td><td>${h.score} نقطة</td></tr>`
    )
    .join('')}</tbody></table></div>`;
}

export function updateBoatSimulation({ $, $$, num, boatBlocks, setBoatResult }) {
  if (boatAnimId) {
    cancelAnimationFrame(boatAnimId);
    boatAnimId = null;
  }
  const canvas = $('#boat-canvas');
  if (!canvas) return;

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
    shown(boatBlocks, 'عدد القطع النقدية') +
    shown(`${num(res.mass)} kg`, 'الكتلة الكلية') +
    shown(`${num(res.draft * 100)} cm`, 'عمق الغمر المحسوب') +
    shown(`${num(Math.max(0, res.freeboard) * 100)} cm`, 'الحافة الحرة فوق الماء');

  const fb = $('#boat-feedback');
  if (res.sunk) {
    fb.textContent = 'تسرّب الماء فوق حافة القارب وغرق! أزل قطعة أو وسّع القاعدة أو وزّع الحمولة بالتساوي.';
    fb.className = 'feedback incorrect';
  } else if (boatBlocks >= 8) {
    fb.textContent = `أداء رائع (${boatBlocks} قطعة بأمان)! اضغط «سجّل التصميم» لتوثيق إنجازك.`;
    fb.className = 'feedback';
  } else {
    fb.textContent = 'القارب متزن ويطفو بأمان. أضف 6 قطع على الأقل ثم سجّل تصميمك.';
    fb.className = 'feedback';
  }

  $('[data-action=add-block]').disabled = res.sunk || boatBlocks >= 100;
  $('[data-action=remove-block]').disabled = boatBlocks === 0;
  $('[data-action=score-boat]').disabled = res.sunk || boatBlocks < 6;

  // Animated water tank rendering
  const ctx = canvas.getContext('2d');
  let t = 0;
  function drawBoatFrame() {
    if (!$('#boat-canvas')) return;
    const w = 760, h = 360;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#071c2b';
    ctx.fillRect(0, 0, w, 165);
    const sea = ctx.createLinearGradient(0, 165, 0, h);
    sea.addColorStop(0, '#1382a1');
    sea.addColorStop(1, '#06263b');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 165, w, h - 165);

    const waterLine = 165;
    const boatH = depth * 12;
    const topW = 90 + length * 6.5;
    const botW = topW * factor * 0.88;
    const draftPx = Math.min(boatH + 22, res.draft * 1200);
    const bob = res.sunk ? 0 : Math.sin(t * 2.2) * 2.5;
    const keelY = res.sunk ? 315 : waterLine + draftPx + bob;
    const tilt = res.sunk ? 0.28 : bias * (boatBlocks / (boatBlocks + 3)) * 0.16;

    ctx.save();
    ctx.translate(380, keelY);
    ctx.rotate(tilt);

    // Hull trapezoid
    ctx.fillStyle = '#c8d9e4';
    ctx.strokeStyle = '#53e6d4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-topW / 2, -boatH);
    ctx.lineTo(-botW / 2, 0);
    ctx.lineTo(botW / 2, 0);
    ctx.lineTo(topW / 2, -boatH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold gunwale rim
    ctx.strokeStyle = '#efbc65';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-topW / 2, -boatH);
    ctx.lineTo(topW / 2, -boatH);
    ctx.stroke();

    // Gold coins inside hull
    const maxDraw = Math.min(boatBlocks, 60);
    for (let k = 0; k < maxDraw; k++) {
      const col = k % 12;
      const row = Math.floor(k / 12);
      const cx = -58 + col * 10.5 + bias * 35;
      const cy = -12 - row * 10;
      ctx.fillStyle = '#ffcf6a';
      ctx.strokeStyle = '#99621d';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Animated surface waves across hull
    ctx.strokeStyle = 'rgba(96, 235, 215, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      ctx.lineTo(x, waterLine + Math.sin(x * 0.03 + t * 2.5) * 3);
    }
    ctx.stroke();

    t += 0.016;
    boatAnimId = requestAnimationFrame(drawBoatFrame);
  }
  drawBoatFrame();
}
