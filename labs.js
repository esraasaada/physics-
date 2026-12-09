// Interactive Animated Virtual Physics Laboratories (Labs 0, 1, 2) — Bilingual AR/EN & Sunlit Daytime Theme
import { lessons } from './content.js';
import { pressure, hydraulic, buoyancy } from './physics.js';
import { playSfx } from './audio-engine.js';
import { t, EN_CONTENT } from './i18n.js';

let labCleanup = null;

export function destroyLab() {
  if (labCleanup) {
    labCleanup();
    labCleanup = null;
  }
}

export const recordColumns = [
  ['العمق (m)', 'الكثافة (kg/m³)', 'الجاذبية (m/s²)', 'ضغط السائل (Pa)', 'الضغط المطلق (Pa)'],
  ['مساحة الإدخال (cm²)', 'مساحة الخرج (cm²)', 'قوة الإدخال (N)', 'قوة الخرج (N)', 'الضغط (Pa)'],
  ['الكتلة (kg)', 'الحجم (L)', 'كثافة السائل (kg/m³)', 'الجاذبية (m/s²)', 'قوة الطفو (N)', 'الحالة']
];

export const recordColumnsEn = [
  ['Depth (m)', 'Density (kg/m³)', 'Gravity (m/s²)', 'Liquid Pressure (Pa)', 'Absolute Pressure (Pa)'],
  ['Input Area (cm²)', 'Output Area (cm²)', 'Input Force (N)', 'Output Force (N)', 'Pressure (Pa)'],
  ['Mass (kg)', 'Volume (L)', 'Fluid Density (kg/m³)', 'Gravity (m/s²)', 'Buoyant Force (N)', 'State']
];

export function getRecordColumns(lang = 'ar') {
  return lang === 'en' ? recordColumnsEn : recordColumns;
}

export function translateFluidState(st, lang = 'ar') {
  if (lang !== 'en') return st;
  if (st === 'يطفو') return 'Floats';
  if (st === 'يغوص') return 'Sinks';
  if (st === 'اتزان') return 'Neutral';
  if (st === 'معلّق بميزان' || st === 'معلق بالميزان') return 'Suspended on Scale';
  return st;
}

const slider = (id, label, unit, min, max, step, value) =>
  `<div class="control"><label for="${id}">${label} <small class="muted ltr">${unit}</small></label><output for="${id}">${value}</output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;

const select = (id, label, options) =>
  `<label class="field" for="${id}">${label}<select id="${id}">${options.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>`;

const densityControl = (lang = 'ar') => {
  const en = lang === 'en';
  return (
    select('fluid', en ? 'Fluid Type & Density (kg/m³)' : 'نوع السائل وكثافته (kg/m³)', [
      [1000, en ? 'Freshwater · 1000' : 'ماء عذب · 1000'],
      [1025, en ? 'Saltwater · 1025' : 'ماء مالح · 1025'],
      [850, en ? 'Oil · 850' : 'زيت · 850'],
      [13600, en ? 'Mercury (Dense) · 13600' : 'زئبق (عالي الكثافة) · 13600'],
      ['custom', en ? 'Custom Density' : 'كثافة مخصصة']
    ]) + slider('density', en ? 'Liquid Density (ρ)' : 'كثافة السائل (ρ)', 'kg/m³', 500, 14000, 25, 1000)
  );
};

const gravity = (lang = 'ar') => slider('gravity', lang === 'en' ? 'Gravity Acceleration (g)' : 'تسارع الجاذبية (g)', 'm/s²', 1, 20, 0.1, 9.8);

const buildLabControls = (i, lang = 'ar') => {
  const en = lang === 'en';
  if (i === 0) {
    return (
      slider('depth', en ? 'Diver Depth (h₁)' : 'عمق الغواص (h₁)', 'm', 0, 10, 0.1, 3) +
      `<label class="inline-check"><input type="checkbox" id="compareMode"> ${en ? 'Enable 2nd Comparison Probe (h₂)' : 'فعّل نقطة مقارنة ثانية (h₂)'}</label>` +
      `<div id="compareWrap" class="hidden">${slider('depthB', en ? 'Point B Depth (h₂)' : 'عمق النقطة الثانية (h₂)', 'm', 0, 10, 0.1, 6)}</div>` +
      densityControl(lang) +
      gravity(lang)
    );
  }
  if (i === 1) {
    return (
      select('carTarget', en ? 'Mission: Lift the Vehicle!' : 'مهمة: ارفع السيارة!', [
        [500, en ? 'Compact Car · needs 500 N' : 'سيارة صغيرة · تتطلب 500 N'],
        [750, en ? 'Family SUV · needs 750 N' : 'سيارة عائلية · تتطلب 750 N'],
        [1000, en ? 'Heavy Truck · needs 1000 N' : 'مركبة ثقيلة · تتطلب 1000 N']
      ]) +
      slider('areaIn', en ? 'Input Piston Area (A₁)' : 'مساحة مكبس الإدخال (A₁)', 'cm²', 10, 100, 5, 20) +
      slider('areaOut', en ? 'Output Piston Area (A₂)' : 'مساحة مكبس الخرج (A₂)', 'cm²', 20, 400, 10, 200) +
      slider('force', en ? 'Input Force (F₁)' : 'قوة الإدخال (F₁)', 'N', 0, 250, 5, 50) +
      slider('travel', en ? 'Input Stroke Travel (d₁)' : 'إزاحة مكبس الإدخال (d₁)', 'cm', 0, 12, 0.5, 8)
    );
  }
  return (
    select('material', en ? 'Select Test Object' : 'اختر الجسم', [
      [600, en ? 'Pine Wood · 600 kg/m³' : 'قطعة خشب · 600 kg/m³'],
      [7800, en ? 'Solid Iron · 7800 kg/m³' : 'جسم حديدي · 7800 kg/m³'],
      [950, en ? 'Plastic Block · 950 kg/m³' : 'جسم بلاستيكي · 950 kg/m³'],
      [420, en ? 'Hollow Boat · 420 kg/m³' : 'قارب مجوّف صغير · 420 kg/m³'],
      ['custom', en ? 'Custom Density Block' : 'مكعب متغير الكثافة']
    ]) +
    slider('objectDensity', en ? 'Average Object Density' : 'كثافة الجسم المتوسطة', 'kg/m³', 200, 8000, 25, 600) +
    slider('volume', en ? 'Object Volume (V)' : 'حجم الجسم (V)', 'L', 0.5, 5, 0.1, 2) +
    slider('mass', en ? 'Object Mass (m)' : 'كتلة الجسم (m)', 'kg', 0.1, 40, 0.01, 1.2) +
    select('fluid', en ? 'Fluid Type' : 'نوع السائل', [
      [1000, en ? 'Freshwater · 1000' : 'ماء عذب · 1000'],
      [1025, en ? 'Saltwater · 1025' : 'ماء مالح · 1025'],
      [850, en ? 'Oil · 850' : 'زيت · 850'],
      ['custom', en ? 'Custom Density' : 'كثافة مخصصة']
    ]) +
    slider('density', en ? 'Liquid Density (ρ)' : 'كثافة السائل (ρ)', 'kg/m³', 500, 1500, 5, 1000) +
    gravity(lang) +
    select('suspend', en ? 'Spring Scale Mode' : 'وضع الميزان الزنبركي', [
      [0, en ? 'Free Floating / Sinking in Liquid' : 'حر في السائل'],
      [1, en ? 'Suspended on Spring Scale Submerged' : 'معلّق بميزان زنبركي ومغمور كليًا']
    ])
  );
};

export function renderLabShell(i, { profile, esc, audioButton, action, recordTableHtml, dataHideGuide, lang = 'ar' }) {
  const en = lang === 'en';
  const l = en ? { ...lessons[i], ...EN_CONTENT.lessons[i] } : lessons[i];
  const predictBox =
    i === 0
      ? `<div class="panel stack">
          <h3>${t('labPredictTitle', lang)}</h3>
          <div class="row">
            <label class="field" style="flex:1">${t('labPredictInput', lang)}
              <input id="lab-predict" type="number" step="0.1" placeholder="29.4">
            </label>
            ${action('check-predict', t('labPredictBtn', lang), 'small')}
          </div>
          <p id="lab-predict-out" class="muted">${t('labPredictWait', lang)}</p>
        </div>`
      : '';

  const concludingQuestion = en
    ? [
        ['Lab Exit Question: If diver depth doubles in the same liquid, what happens to liquid pressure?', ['Doubles', 'Halves', 'Stays constant'], 0],
        ['Lab Exit Question: When output area doubles for fixed input, what happens to output stroke distance?', ['Halves to conserve volume', 'Doubles', 'Stays constant'], 0],
        ['Lab Exit Question: When a wooden block floats stably on water, buoyant force is:', ['Equal to object weight', 'Greater than object weight', 'Zero'], 0]
      ][i]
    : [
        ['سؤال ختامي للمختبر: إذا تضاعف عمق الغواص في نفس السائل، فماذا يحدث لضغط عمود السائل؟', ['يتضاعف', 'ينخفض إلى النصف', 'يبقى ثابتًا'], 0],
        ['سؤال ختامي للمختبر: عند مضاعفة مساحة الخرج مع ثبات الإدخال، ماذا يحدث لمسافة تحرك مكبس الخرج؟', ['تقل إلى النصف حفظًا للحجم', 'تتضاعف', 'تبقى ثابتة'], 0],
        ['سؤال ختامي للمختبر: عندما يطفو جسم خشبي مستقرًا على سطح الماء، تكون قوة الطفو:', ['مساوية لوزن الجسم', 'أكبر من وزن الجسم', 'صفرًا'], 0]
      ][i];

  return `
    <section class="page-banner">
      <div class="wrap">
        <div class="eyebrow">${en ? 'Interactive Virtual Physics Lab' : 'المختبر الافتراضي التفاعلي'}</div>
        <h1>${l.lab}</h1>
        <p>${l.steps}</p>
      </div>
    </section>
    <section class="wrap section">
      <div class="lab-layout">
        <article class="panel stack">
          <div class="lab-canvas-wrap">
            <canvas id="lab-canvas" width="760" height="400" aria-label="${esc(l.lab)}"></canvas>
          </div>
          <div id="lab-stats" class="stats"></div>
          <div id="lab-target"></div>
          ${predictBox}
        </article>
        <aside class="panel stack">
          <div class="row between">
            <h2>${t('labControls', lang)}</h2>
            ${action('reset-lab', t('labReset', lang), 'small')}
          </div>
          <div class="row">
            ${audioButton(l.steps, t('listen', lang), `lab-${i}`)}
            ${dataHideGuide ? '' : action('guide', t('vtTitle', lang), 'small')}
          </div>
          <div class="stack" id="lab-controls">${buildLabControls(i, lang)}</div>
          ${action('record', t('labRecord', lang), 'primary', 'check')}
        </aside>
      </div>
      <div class="grid two" style="margin-top:18px">
        <div class="panel stack">
          <h3>${t('labRecordsTitle', lang)}</h3>
          <div id="records">${recordTableHtml}</div>
        </div>
        <div class="panel stack">
          <h3>${i === 0 ? (en ? 'Live Graph (Pressure vs. Depth)' : 'الرسم البياني المباشر (الضغط مقابل العمق)') : en ? 'Live Physical Analysis' : 'التفسير الفيزيائي المباشر'}</h3>
          <div id="lab-graph"></div>
          <p class="muted">${l.help}</p>
          <div class="panel inner-detail stack">
            <b>${concludingQuestion[0]}</b>
            <div class="row">
              ${concludingQuestion[1]
                .map(
                  (opt, k) =>
                    `<button type="button" class="btn small" data-lab-q="${k}" data-lab-ans="${concludingQuestion[2]}">${opt}</button>`
                )
                .join('')}
            </div>
            <p id="lab-q-feedback" class="muted"></p>
          </div>
          <label class="field">${t('labConclusion', lang)}
            <textarea data-note="lab-${i}" placeholder="${t('labConclusionPh', lang)}">${esc(profile().notes[`lab-${i}`])}</textarea>
          </label>
        </div>
      </div>
    </section>`;
}

export function mountLabSimulation(i, { $, $$, num, profile, setCurrentRecord, lang = 'ar', theme = 'light' }) {
  destroyLab();
  const canvas = $('#lab-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const val = id => Number($('#' + id)?.value || 0);
  const shown = (value, label) => `<div class="stat"><small>${label}</small><b>${value}</b></div>`;
  const en = lang === 'en';
  const isLight = theme !== 'dark';

  const state = {
    t: 0,
    diverY: 3,
    pistonTravel: 8,
    objYRatio: 0.35,
    carRaised: false,
    draggingDiver: false,
    particles: Array.from({ length: 24 }, (_, idx) => ({
      phase: idx / 24,
      x: Math.random(),
      y: Math.random(),
      r: 2 + Math.random() * 3
    }))
  };

  let raf = 0;
  let disposed = false;

  function syncOutputs() {
    $$('#lab-controls input[type=range]').forEach(el => {
      if (el.previousElementSibling) el.previousElementSibling.value = num(Number(el.value));
    });
  }

  function updateDomStats() {
    syncOutputs();
    const stats = $('#lab-stats');
    const graph = $('#lab-graph');
    const target = $('#lab-target');
    if (!stats || !graph) return;

    if (i === 0) {
      const d = val('depth');
      const rho = val('density');
      const g = val('gravity');
      const compare = $('#compareMode')?.checked;
      const dB = compare ? val('depthB') : d;
      const p = pressure(rho, g, d);
      const pAbs = 101325 + p;
      const pB = pressure(rho, g, dB);
      setCurrentRecord([d, rho, g, p, pAbs]);

      stats.innerHTML =
        shown(`<span class="ltr">${num(p)} Pa (${num(p / 1000)} kPa)</span>`, en ? 'Liquid Column Pressure (ρgh)' : 'ضغط عمود السائل (ρgh)') +
        shown(`<span class="ltr">${num(pAbs)} Pa</span>`, en ? 'Absolute Pressure (Atm + Fluid)' : 'الضغط المطلق (جوي + سائل)') +
        (compare
          ? shown(`<span class="ltr">${num(pB)} Pa</span>`, en ? `Point B Pressure (${dB} m)` : `ضغط نقطة ب (${dB} m)`) +
            shown(`<span class="ltr">${num(Math.abs(pB - p))} Pa</span>`, en ? 'Pressure Difference ΔP' : 'الفرق ΔP')
          : '');

      target.innerHTML = `<p class="feedback">${
        en ? 'Drag the diver up or down inside the tank, or toggle the 2nd comparison probe.' : 'اسحب الغواص للأعلى أو الأسفل مباشرة داخل الحوض، أو فعّل نقطة المقارنة.'
      }</p>`;

      const maxP = Math.max(150000, rho * g * 10);
      const rows = profile().records[0] || [];
      const dots = rows
        .map(r => {
          const cx = 65 + 42 * Number(r[0]);
          const cy = 225 - (Number(r[3]) / maxP) * 170;
          return `<circle cx="${cx}" cy="${Math.max(30, cy)}" r="5" fill="#0D9488" stroke="#FFFFFF" stroke-width="1.5"/>`;
        })
        .join('');
      const axisInk = isLight ? '#334155' : '#9EC7D6';
      const lineInk = isLight ? '#0284C7' : '#55EAD5';
      const lblInk = isLight ? '#0F172A' : '#C7EAF0';
      graph.innerHTML = `<svg class="viz" viewBox="0 0 560 265" role="img" aria-label="${en ? 'Direct linear relationship between pressure and depth' : 'العلاقة الطردية بين الضغط والعمق'}">
        <path d="M65 30V225H510" fill="none" stroke="${axisInk}" stroke-width="2"/>
        <path d="M65 225L485 ${225 - ((rho * g * 10) / maxP) * 170}" stroke="${lineInk}" stroke-width="3.5"/>
        ${dots}
        <circle cx="${65 + 42 * d}" cy="${Math.max(30, 225 - (p / maxP) * 170)}" r="7" fill="#F59E0B"/>
        <text direction="ltr" x="280" y="250" text-anchor="middle" fill="${lblInk}" font-size="13">${en ? 'Depth h (m) · 0–10' : 'العمق h (m) · 0–10'}</text>
        <text direction="ltr" x="75" y="22" fill="${lblInk}" font-size="13">P = ρgh (Pa)</text>
      </svg>`;
    } else if (i === 1) {
      const a = val('areaIn');
      const b = val('areaOut');
      const f = val('force');
      const tr = val('travel');
      const carReq = val('carTarget');
      const r = hydraulic(f, a, b, tr / 100);
      const lifted = r.forceOut >= carReq;
      if (lifted && !state.carRaised) {
        state.carRaised = true;
        playSfx('correct');
      } else if (!lifted) {
        state.carRaised = false;
      }
      setCurrentRecord([a, b, f, r.forceOut, r.p]);

      stats.innerHTML =
        shown(`${num(f)} N`, en ? 'Input Force F₁' : 'قوة الإدخال F₁') +
        shown(`${num(r.forceOut)} N`, en ? 'Output Force F₂' : 'قوة الخرج F₂') +
        shown(`${num(r.p)} Pa`, en ? 'Equal Pressure P₁=P₂' : 'الضغط المتساوي P₁=P₂') +
        shown(`${num(r.travelOut * 100)} cm`, en ? 'Output Travel d₂' : 'إزاحة الخرج d₂') +
        shown(`${num((f * tr) / 100)} J`, en ? 'Ideal Work' : 'الشغل المثالي');

      target.innerHTML = lifted
        ? `<p class="feedback">${
            en
              ? `Vehicle lifted! Output force ${num(r.forceOut)} N exceeds ${carReq} N, while the wide piston rises ${num(r.travelOut * 100)} cm conserving volume.`
              : `تم رفع السيارة بنجاح! القوة الناتجة ${num(r.forceOut)} N تكفي لحمل ${carReq} N، وتحرّك المكبس الكبير مسافة أقل (${num(r.travelOut * 100)} cm) حفظًا للحجم.`
          }</p>`
        : `<p class="feedback incorrect">${
            en
              ? `Output force (${num(r.forceOut)} N) is below vehicle weight (${carReq} N). Increase output area or input force.`
              : `القوة الناتجة (${num(r.forceOut)} N) أقل من وزن السيارة (${carReq} N) — لم ترتفع السيارة! كبّر مساحة الخرج أو قوة الإدخال.`
          }</p>`;

      graph.innerHTML = `<p class="formula">F₁ / A₁ = F₂ / A₂ &nbsp;|&nbsp; A₁d₁ = A₂d₂</p>
        <p>${
          en
            ? `Amplification ratio = <b class="ltr">${num(b / a)}×</b>. For every <b class="ltr">${num(tr)} cm</b> pushed on input, output rises <b class="ltr">${num(r.travelOut * 100)} cm</b>.`
            : `نسبة التكبير = <b class="ltr">${num(b / a)}×</b>. مقابل كل <b class="ltr">${num(tr)} cm</b> يقطعها مكبس الإدخال، يتحرك مكبس الخرج <b class="ltr">${num(r.travelOut * 100)} cm</b> فقط.`
        }</p>`;
    } else {
      const mass = val('mass');
      const v = val('volume');
      const rho = val('density');
      const g = val('gravity');
      const suspended = val('suspend') === 1;
      const r = buoyancy(mass, v / 1000, rho, g, suspended);
      setCurrentRecord([mass, v, rho, g, r.lift, suspended ? 'معلّق بميزان' : r.state]);

      const stateDisplay = suspended ? translateFluidState('معلّق بميزان', lang) : translateFluidState(r.state, lang);
      const reading =
        r.apparent >= 0
          ? `${num(r.apparent)} N`
          : en
          ? `Hold-down force ${num(-r.apparent)} N`
          : `قوة تثبيت لأسفل ${num(-r.apparent)} N`;
      stats.innerHTML =
        shown(`${num(r.weight)} N`, en ? 'Real Weight W' : 'الوزن الحقيقي W') +
        shown(`${num(r.lift)} N`, en ? 'Buoyant Force Fᵦ' : 'قوة الطفو Fᵦ') +
        shown(`${num(r.displaced * 1000)} L`, en ? 'Displaced Fluid' : 'الماء المزاح') +
        shown(`${num(r.fraction * 100)}%`, en ? 'Submerged %' : 'نسبة الغمر') +
        shown(suspended ? reading : stateDisplay, suspended ? (en ? 'Spring Scale' : 'قراءة الميزان الزنبركي') : en ? 'State' : 'حالة الجسم');

      target.innerHTML = `<p class="feedback">${
        suspended
          ? `${en ? 'Spring scale reads apparent weight = W − Fᵦ =' : 'الميزان الزنبركي يقرأ الوزن الظاهري = W − Fᵦ ='} ${reading}.`
          : r.state === 'يطفو'
          ? en
            ? `Object density is lower than the liquid, so it floats with ${num(r.fraction * 100)}% submerged.`
            : `كثافة الجسم أقل من السائل، فيطفو وتغمر نسبة ${num(r.fraction * 100)}% من حجمه.`
          : r.state === 'اتزان'
          ? en
            ? 'Object density matches liquid density — neutral submerged equilibrium!'
            : 'تساوت كثافة الجسم وكثافة السائل، فيبقى الجسم متزنًا ومغمورًا.'
          : en
          ? 'Object density exceeds liquid density — gravity outweighs buoyancy and it sinks.'
          : 'كثافة الجسم أكبر من السائل، فيغلب الوزن قوة الطفو ويغوص إلى القاع.'
      }</p>`;

      graph.innerHTML = `<p class="formula">Fᵦ = ρ_fluid · g · V_displaced</p>
        <p>${en ? 'Apparent Scale Reading:' : 'الوزن الظاهري للميزان:'} <span class="formula">W_apparent = W_real − Fᵦ</span></p>`;
    }
  }

  function handlePointer(e) {
    if (i !== 0) return;
    const rect = canvas.getBoundingClientRect();
    const y = ((e.clientY - rect.top) / rect.height) * 400;
    const depth = Math.max(0, Math.min(10, (y - 90) / 24));
    const el = $('#depth');
    if (el) {
      el.value = depth.toFixed(1);
      updateDomStats();
    }
  }

  canvas.addEventListener('pointerdown', e => {
    if (i === 0) {
      state.draggingDiver = true;
      canvas.setPointerCapture?.(e.pointerId);
      handlePointer(e);
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (state.draggingDiver) handlePointer(e);
  });
  canvas.addEventListener('pointerup', () => {
    state.draggingDiver = false;
  });

  function drawLab0() {
    const w = 760, h = 400;
    const d = val('depth');
    const rho = val('density');
    const g = val('gravity');
    const compare = $('#compareMode')?.checked;
    const dB = compare ? val('depthB') : d;
    const p = pressure(rho, g, d);
    const pB = pressure(rho, g, dB);
    state.diverY += (d - state.diverY) * 0.2;

    ctx.fillStyle = isLight ? '#E0F2FE' : '#071B2A';
    ctx.fillRect(0, 0, w, 90);
    const seaGrad = ctx.createLinearGradient(0, 90, 0, h);
    seaGrad.addColorStop(0, rho > 2000 ? '#94A3B8' : rho < 900 ? '#EAB308' : isLight ? '#38BDF8' : '#127B99');
    seaGrad.addColorStop(1, rho > 2000 ? '#475569' : isLight ? '#0369A1' : '#052236');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 90, w, h - 90);

    ctx.beginPath();
    ctx.moveTo(0, 90);
    for (let x = 0; x <= w; x += 20) ctx.lineTo(x, 90 + Math.sin(x * 0.03 + state.t * 2) * 4);
    ctx.strokeStyle = isLight ? '#FFFFFF' : '#60EBD7';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = '12px Cairo, Plus Jakarta Sans, sans-serif';
    for (let m = 0; m <= 10; m += 2) {
      const ly = 90 + m * 24;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(45, ly);
      ctx.lineTo(560, ly);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = m === 0 && isLight ? '#0F172A' : '#E0F2FE';
      ctx.fillText(`${m} m`, 12, ly + 4);
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    state.particles.forEach(pt => {
      pt.y -= 0.004;
      if (pt.y < 0.24) pt.y = 0.94;
      ctx.beginPath();
      ctx.arc(70 + pt.x * 460, pt.y * h, pt.r, 0, Math.PI * 2);
      ctx.stroke();
    });

    const dy = 90 + state.diverY * 24;
    const dx = 285;
    const arrowLen = 14 + Math.min(34, p / 4500);
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([ax, ay]) => {
      drawArrow(ctx, dx + ax * (38 + arrowLen), dy + ay * (24 + arrowLen), dx + ax * 32, dy + ay * 20, '#2DD4BF');
    });

    ctx.save();
    ctx.translate(dx, dy);
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-24, -10, 48, 20, 9);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-14, -16, 22, 7);
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(26, -3, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(28, -8, 10, 8);
    ctx.restore();

    if (compare) {
      const by = 90 + dB * 24;
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(435, by, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`${en ? 'B' : 'ب'} (${dB}m): ${num(pB / 1000)} kPa`, 452, by + 4);
    }

    drawGauge(ctx, 658, 165, 68, p / Math.max(100000, rho * g * 10), `${num(p / 1000)} kPa`, en ? 'Pressure Gauge' : 'مقياس الضغط', isLight);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 13px Cairo, Plus Jakarta Sans, sans-serif';
    ctx.fillText(`P_abs = ${num((101325 + p) / 1000)} kPa`, 585, 268);
  }

  function drawLab1() {
    const w = 760, h = 400;
    const a = val('areaIn');
    const b = val('areaOut');
    const f = val('force');
    const tr = val('travel');
    const carReq = val('carTarget');
    const r = hydraulic(f, a, b, tr / 100);
    const lifted = r.forceOut >= carReq;
    state.pistonTravel += (tr - state.pistonTravel) * 0.22;

    ctx.fillStyle = isLight ? '#F0F9FF' : '#091F2E';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = isLight ? '#CBD5E1' : '#122F42';
    ctx.fillRect(0, 345, w, 55);

    const w1 = 22 + Math.sqrt(a) * 5.2;
    const w2 = 34 + Math.sqrt(b) * 5.2;
    const x1 = 180;
    const x2 = 490;
    const d1Px = state.pistonTravel * 6.5;
    const d2Px = state.pistonTravel * (a / b) * 6.5;
    const y1 = 155 + d1Px;
    const y2 = 225 - d2Px;

    ctx.strokeStyle = isLight ? '#64748B' : '#4E7388';
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.moveTo(x1, 290);
    ctx.lineTo(x1, 332);
    ctx.lineTo(x2, 332);
    ctx.lineTo(x2, 290);
    ctx.stroke();

    ctx.strokeStyle = '#0EA5E9';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 10);
    ctx.lineTo(x1, 332);
    ctx.lineTo(x2, 332);
    ctx.lineTo(x2, y2 + 10);
    ctx.stroke();

    ctx.fillStyle = '#E0F2FE';
    const flowSpeed = f > 0 ? 0.008 : 0;
    state.particles.slice(0, 10).forEach((_, idx) => {
      const pos = (idx / 10 + state.t * flowSpeed * 12) % 1;
      const px = x1 + pos * (x2 - x1);
      ctx.beginPath();
      ctx.arc(px, 332 + Math.sin(idx) * 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.strokeStyle = isLight ? '#334155' : '#9EC4D4';
    ctx.lineWidth = 4;
    ctx.strokeRect(x1 - w1 / 2, 125, w1, 165);
    ctx.strokeRect(x2 - w2 / 2, 125, w2, 165);
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(x1 - w1 / 2 + 2, y1, w1 - 4, 290 - y1);
    ctx.fillRect(x2 - w2 / 2 + 2, y2, w2 - 4, 290 - y2);

    ctx.fillStyle = isLight ? '#475569' : '#D8E9F0';
    ctx.fillRect(x1 - w1 / 2, y1 - 12, w1, 12);
    ctx.fillRect(x1 - 7, 70, 14, y1 - 80);
    ctx.fillRect(x2 - w2 / 2, y2 - 12, w2, 12);
    ctx.fillRect(x2 - 10, y2 - 42, 20, 32);

    const carBaseY = lifted ? y2 - 42 : 258;
    ctx.fillStyle = lifted ? '#2DD4BF' : '#F43F5E';
    ctx.fillRect(x2 - 75, carBaseY - 10, 150, 10);
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.roundRect(x2 - 64, carBaseY - 40, 128, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(x2 - 36, carBaseY - 62, 72, 24, 7);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(x2 - 38, carBaseY - 12, 11, 0, Math.PI * 2);
    ctx.arc(x2 + 38, carBaseY - 12, 11, 0, Math.PI * 2);
    ctx.fill();

    if (f > 0) drawArrow(ctx, x1, 42, x1, 76, '#F59E0B');
    drawArrow(ctx, x2, y2 + 28, x2, y2 - 22, '#0D9488');

    drawGauge(ctx, 665, 130, 56, Math.min(1, r.p / 250000), `${num(r.p / 1000)} kPa`, en ? 'Fluid Pressure P' : 'ضغط السائل P', isLight);

    ctx.fillStyle = isLight ? '#1E293B' : '#D6F4FA';
    ctx.font = 'bold 13px Cairo, Plus Jakarta Sans, sans-serif';
    ctx.fillText(`F₁ = ${num(f)} N`, x1 - 28, 34);
    ctx.fillText(`F₂ = ${num(r.forceOut)} N (${lifted ? (en ? 'Lifted' : 'تم الرفع') : en ? 'Too Low' : 'غير كافية'})`, x2 - 70, 34);
  }

  function drawLab2() {
    const w = 760, h = 400;
    const mass = val('mass');
    const v = val('volume');
    const rho = val('density');
    const g = val('gravity');
    const suspended = val('suspend') === 1;
    const r = buoyancy(mass, v / 1000, rho, g, suspended);

    ctx.fillStyle = isLight ? '#F0F9FF' : '#071B2A';
    ctx.fillRect(0, 0, w, h);

    const baseSurface = 148;
    const surfaceY = baseSurface - r.displaced * 1000 * 3.5;

    ctx.strokeStyle = isLight ? '#0284C7' : '#75CDE0';
    ctx.lineWidth = 3;
    ctx.strokeRect(110, 62, 410, 295);

    const fluidGrad = ctx.createLinearGradient(0, surfaceY, 0, 357);
    fluidGrad.addColorStop(0, rho < 900 ? 'rgba(251, 191, 36, 0.72)' : 'rgba(56, 189, 248, 0.72)');
    fluidGrad.addColorStop(1, rho < 900 ? 'rgba(180, 83, 9, 0.85)' : 'rgba(2, 132, 199, 0.9)');
    ctx.fillStyle = fluidGrad;
    ctx.fillRect(112, surfaceY, 406, 355 - surfaceY);

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 112; x <= 518; x += 14) ctx.lineTo(x, surfaceY + Math.sin(x * 0.05 + state.t * 2.5) * 2.5);
    ctx.stroke();

    const side = 46 + v * 9;
    let targetY;
    if (suspended) targetY = 232 - side / 2;
    else if (r.state === 'يغوص') targetY = 355 - side;
    else if (r.state === 'اتزان') targetY = 225 - side / 2;
    else targetY = surfaceY - side * (1 - r.fraction);

    const targetRatio = targetY / h;
    state.objYRatio += (targetRatio - state.objYRatio) * 0.14;
    const objY = state.objYRatio * h + (r.state === 'يطفو' && !suspended ? Math.sin(state.t * 2.2) * 2.5 : 0);
    const objX = 315 - side / 2;

    if (suspended) {
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(315, 22);
      for (let k = 0; k < 7; k++) ctx.lineTo(315 + (k % 2 === 0 ? -9 : 9), 42 + k * 14);
      ctx.lineTo(315, objY);
      ctx.stroke();

      ctx.fillStyle = isLight ? '#FFFFFF' : '#12364A';
      ctx.strokeStyle = '#0284C7';
      ctx.beginPath();
      ctx.roundRect(245, 8, 140, 30, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isLight ? '#1E293B' : '#EFF9FB';
      ctx.font = 'bold 12px Cairo, Plus Jakarta Sans, sans-serif';
      ctx.fillText(`${en ? 'Scale:' : 'الميزان:'} ${num(r.apparent)} N`, 262, 27);
    }

    const objDen = (mass * 1000) / v;
    ctx.fillStyle = objDen > 4000 ? '#64748B' : objDen < 700 ? '#D97706' : '#0D9488';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(objX, objY, side, side, 8);
    ctx.fill();
    ctx.stroke();

    const maxF = Math.max(1, r.weight, r.lift);
    const upLen = 22 + (r.lift / maxF) * 55;
    const dnLen = 22 + (r.weight / maxF) * 55;
    drawArrow(ctx, objX - 24, objY + side / 2, objX - 24, objY + side / 2 - upLen, '#2DD4BF');
    drawArrow(ctx, objX + side + 24, objY + side / 2, objX + side + 24, objY + side / 2 + dnLen, '#F59E0B');

    ctx.fillStyle = isLight ? '#1E293B' : '#BDEBF5';
    ctx.font = 'bold 12px Cairo, Plus Jakarta Sans, sans-serif';
    ctx.fillText(`Fᵦ = ${num(r.lift)} N ↑`, objX - 105, objY + side / 2);
    ctx.fillText(`W = ${num(r.weight)} N ↓`, objX + side + 34, objY + side / 2);
    ctx.fillText(`${en ? 'Displaced:' : 'الماء المزاح:'} ${num(r.displaced * 1000)} L`, 545, 165);
    ctx.fillText(`${en ? 'Submerged:' : 'الغمر:'} ${num(r.fraction * 100)}%`, 545, 195);
    ctx.fillText(`${en ? 'State:' : 'الحالة:'} ${suspended ? translateFluidState('معلّق بميزان', lang) : translateFluidState(r.state, lang)}`, 545, 225);
  }

  function loop() {
    if (disposed) return;
    state.t += 0.016;
    if (i === 0) drawLab0();
    else if (i === 1) drawLab1();
    else drawLab2();
    raf = requestAnimationFrame(loop);
  }

  const controls = $('#lab-controls');
  const onInput = event => {
    const id = event.target.id;
    if (id === 'compareMode') $('#compareWrap')?.classList.toggle('hidden', !event.target.checked);
    if (id === 'fluid' && event.target.value !== 'custom') $('#density').value = event.target.value;
    if (id === 'density' && $('#fluid')) $('#fluid').value = 'custom';
    if (i === 2) {
      if (id === 'material' && event.target.value !== 'custom') $('#objectDensity').value = event.target.value;
      if (id === 'objectDensity' && $('#material')) $('#material').value = 'custom';
      if (['volume', 'objectDensity', 'material'].includes(id)) {
        $('#mass').value = String(Math.round((val('volume') * val('objectDensity')) / 10) / 100);
      }
      if (id === 'mass') {
        if ($('#material')) $('#material').value = 'custom';
        const dCalc = Math.max(200, Math.min(8000, (val('mass') * 1000) / Math.max(0.1, val('volume'))));
        $('#objectDensity').value = String(Math.round(dCalc / 25) * 25);
      }
    }
    updateDomStats();
  };
  controls?.addEventListener('input', onInput);

  const onSectionClick = e => {
    const predictBtn = e.target.closest('[data-action="check-predict"]');
    if (predictBtn && i === 0) {
      const pred = Number($('#lab-predict')?.value);
      const actual = pressure(val('density'), val('gravity'), val('depth')) / 1000;
      const out = $('#lab-predict-out');
      if (out) {
        if (!Number.isFinite(pred) || $('#lab-predict')?.value === '') {
          out.textContent = en ? 'Enter a predicted kPa value first.' : 'أدخل قيمة متوقعة بالكيلو باسكال أولًا.';
        } else {
          const diff = Math.abs(pred - actual);
          out.textContent =
            diff <= Math.max(2, actual * 0.1)
              ? en
                ? `Spot on! Measured reading is ${num(actual)} kPa (diff ${num(diff)} kPa).`
                : `توقع دقيق! القراءة الفعلية ${num(actual)} kPa (الفرق ${num(diff)} kPa).`
              : en
              ? `Predicted ${num(pred)} kPa, measured ${num(actual)} kPa. Notice how depth & density affect pressure!`
              : `توقّعت ${num(pred)} kPa، بينما القراءة الفعلية ${num(actual)} kPa. لاحظ أثر العمق والكثافة!`;
          playSfx(diff <= Math.max(2, actual * 0.1) ? 'correct' : 'click');
        }
      }
    }
    const resetBtn = e.target.closest('[data-action="reset-lab"]');
    if (resetBtn) {
      playSfx('click');
      $('#lab-controls').innerHTML = buildLabControls(i, lang);
      updateDomStats();
    }
    const qBtn = e.target.closest('[data-lab-q]');
    if (qBtn) {
      const chosen = Number(qBtn.dataset.labQ);
      const ans = Number(qBtn.dataset.labAns);
      const fb = $('#lab-q-feedback');
      if (chosen === ans) {
        fb.textContent = en ? '✓ Scientifically accurate and matches lab observations!' : '✓ إجابة علمية صحيحة ومطابقة لنتائج المختبر!';
        fb.className = 'feedback';
        playSfx('correct');
      } else {
        fb.textContent = en ? 'Check your recorded table and vary one variable to observe the trend.' : 'راجع قراءاتك في الجدول وجرّب تغيير المتغير وملاحظة النتيجة.';
        fb.className = 'feedback incorrect';
        playSfx('wrong');
      }
    }
  };
  document.addEventListener('click', onSectionClick);

  updateDomStats();
  loop();

  labCleanup = () => {
    disposed = true;
    cancelAnimationFrame(raf);
    controls?.removeEventListener('input', onInput);
    document.removeEventListener('click', onSectionClick);
  };
}

function drawArrow(ctx, x1, y1, x2, y2, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 8 * Math.cos(angle - 0.5), y2 - 8 * Math.sin(angle - 0.5));
  ctx.lineTo(x2 - 8 * Math.cos(angle + 0.5), y2 - 8 * Math.sin(angle + 0.5));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGauge(ctx, cx, cy, r, ratio, valueLabel, title, isLight = true) {
  ctx.save();
  ctx.fillStyle = isLight ? '#FFFFFF' : '#0C2738';
  ctx.strokeStyle = isLight ? '#0284C7' : '#53E6D4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const clamped = Math.max(0, Math.min(1, ratio));
  const ang = Math.PI * 0.75 + clamped * Math.PI * 1.5;
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ang) * (r - 12), cy + Math.sin(ang) * (r - 12));
  ctx.stroke();

  ctx.fillStyle = isLight ? '#1E293B' : '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isLight ? '#0284C7' : '#53E6D4';
  ctx.font = 'bold 13px Cairo, Plus Jakarta Sans, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(valueLabel, cx, cy + 28);
  ctx.fillStyle = isLight ? '#F8FAFC' : '#A3BDC9';
  ctx.font = 'bold 12px Cairo, Plus Jakarta Sans, sans-serif';
  ctx.fillText(title, cx, cy + r + 20);
  ctx.restore();
}
