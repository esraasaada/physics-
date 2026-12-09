// Interactive Animated Virtual Physics Laboratories (Labs 0, 1, 2)
import { lessons } from './content.js';
import { pressure, hydraulic, buoyancy } from './physics.js';
import { playSfx } from './audio-engine.js';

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

const slider = (id, label, unit, min, max, step, value) =>
  `<div class="control"><label for="${id}">${label} <small class="muted ltr">${unit}</small></label><output for="${id}">${value}</output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;

const select = (id, label, options) =>
  `<label class="field" for="${id}">${label}<select id="${id}">${options.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>`;

const densityControl = () =>
  select('fluid', 'نوع السائل وكثافته (kg/m³)', [
    [1000, 'ماء عذب · 1000'],
    [1025, 'ماء مالح · 1025'],
    [850, 'زيت · 850'],
    [13600, 'زئبق (عالي الكثافة) · 13600'],
    ['custom', 'كثافة مخصصة']
  ]) + slider('density', 'كثافة السائل (ρ)', 'kg/m³', 500, 14000, 25, 1000);

const gravity = () => slider('gravity', 'تسارع الجاذبية (g)', 'm/s²', 1, 20, 0.1, 9.8);

const labControls = [
  () =>
    slider('depth', 'عمق الغواص (h₁)', 'm', 0, 10, 0.1, 3) +
    `<label class="inline-check"><input type="checkbox" id="compareMode"> فعّل نقطة مقارنة ثانية (h₂)</label>` +
    `<div id="compareWrap" class="hidden">${slider('depthB', 'عمق النقطة الثانية (h₂)', 'm', 0, 10, 0.1, 6)}</div>` +
    densityControl() +
    gravity(),
  () =>
    select('carTarget', 'مهمة: ارفع السيارة!', [
      [500, 'سيارة صغيرة · تتطلب 500 N'],
      [750, 'سيارة عائلية · تتطلب 750 N'],
      [1000, 'مركبة ثقيلة · تتطلب 1000 N']
    ]) +
    slider('areaIn', 'مساحة مكبس الإدخال (A₁)', 'cm²', 10, 100, 5, 20) +
    slider('areaOut', 'مساحة مكبس الخرج (A₂)', 'cm²', 20, 400, 10, 200) +
    slider('force', 'قوة الإدخال (F₁)', 'N', 0, 250, 5, 50) +
    slider('travel', 'إزاحة مكبس الإدخال (d₁)', 'cm', 0, 12, 0.5, 8),
  () =>
    select('material', 'اختر الجسم', [
      [600, 'قطعة خشب · 600 kg/m³'],
      [7800, 'جسم حديدي · 7800 kg/m³'],
      [950, 'جسم بلاستيكي · 950 kg/m³'],
      [420, 'قارب مجوّف صغير · 420 kg/m³'],
      ['custom', 'مكعب متغير الكثافة']
    ]) +
    slider('objectDensity', 'كثافة الجسم المتوسطة', 'kg/m³', 200, 8000, 25, 600) +
    slider('volume', 'حجم الجسم (V)', 'L', 0.5, 5, 0.1, 2) +
    slider('mass', 'كتلة الجسم (m)', 'kg', 0.1, 40, 0.01, 1.2) +
    select('fluid', 'نوع السائل', [
      [1000, 'ماء عذب · 1000'],
      [1025, 'ماء مالح · 1025'],
      [850, 'زيت · 850'],
      ['custom', 'كثافة مخصصة']
    ]) +
    slider('density', 'كثافة السائل (ρ)', 'kg/m³', 500, 1500, 5, 1000) +
    gravity() +
    select('suspend', 'وضع الميزان الزنبركي', [
      [0, 'حر في السائل'],
      [1, 'معلّق بميزان زنبركي ومغمور كليًا']
    ])
];

export function renderLabShell(i, { profile, esc, audioButton, action, recordTableHtml, dataHideGuide }) {
  const l = lessons[i];
  const predictBox =
    i === 0
      ? `<div class="panel stack">
          <h3>١. تنبأ قبل التجربة</h3>
          <div class="row">
            <label class="field" style="flex:1">توقّعك لضغط عمود السائل (kPa)
              <input id="lab-predict" type="number" step="0.1" placeholder="مثلًا: 29.4">
            </label>
            ${action('check-predict', 'قارن بالقياس الفعلي', 'small')}
          </div>
          <p id="lab-predict-out" class="muted">اضبط التوقّع ثم جرّب تحريك الغواص بالماوس أو اللمس داخل الحوض.</p>
        </div>`
      : '';

  const concludingQuestion = [
    ['سؤال ختامي للمختبر: إذا تضاعف عمق الغواص في نفس السائل، فماذا يحدث لضغط عمود السائل؟', ['يتضاعف', 'ينخفض إلى النصف', 'يبقى ثابتًا'], 0],
    ['سؤال ختامي للمختبر: عند مضاعفة مساحة الخرج مع ثبات الإدخال، ماذا يحدث لمسافة تحرك مكبس الخرج؟', ['تقل إلى النصف حفظًا للحجم', 'تتضاعف', 'تبقى ثابتة'], 0],
    ['سؤال ختامي للمختبر: عندما يطفو جسم خشبي مستقرًا على سطح الماء، تكون قوة الطفو:', ['مساوية لوزن الجسم', 'أكبر من وزن الجسم', 'صفرًا'], 0]
  ][i];

  return `
    <section class="page-banner">
      <div class="wrap">
        <div class="eyebrow">المختبر الافتراضي التفاعلي</div>
        <h1>${l.lab}</h1>
        <p>${l.steps}</p>
      </div>
    </section>
    <section class="wrap section">
      <div class="lab-layout">
        <article class="panel stack">
          <div class="lab-canvas-wrap">
            <canvas id="lab-canvas" width="760" height="400" aria-label="محاكاة مختبر ${l.lab}"></canvas>
          </div>
          <div id="lab-stats" class="stats"></div>
          <div id="lab-target"></div>
          ${predictBox}
        </article>
        <aside class="panel stack">
          <div class="row between">
            <h2>أدوات التحكم</h2>
            ${action('reset-lab', 'إعادة الضبط', 'small')}
          </div>
          <div class="row">
            ${audioButton(l.steps, 'استمع للتعليمات', `lab-${i}`)}
            ${dataHideGuide ? '' : action('guide', 'مرشدتك', 'small')}
          </div>
          <div class="stack" id="lab-controls">${labControls[i]()}</div>
          ${action('record', 'سجّل القياس في الجدول', 'primary', 'check')}
        </aside>
      </div>
      <div class="grid two" style="margin-top:18px">
        <div class="panel stack">
          <h3>جدول القياسات المسجّلة</h3>
          <div id="records">${recordTableHtml}</div>
        </div>
        <div class="panel stack">
          <h3>${i === 0 ? 'الرسم البياني المباشر (الضغط مقابل العمق)' : 'التفسير الفيزيائي المباشر'}</h3>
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
          <label class="field">استنتاجي العلمي
            <textarea data-note="lab-${i}" placeholder="اكتب الاستنتاج الذي توصلت إليه من قياساتك...">${esc(profile().notes[`lab-${i}`])}</textarea>
          </label>
        </div>
      </div>
    </section>`;
}

export function mountLabSimulation(i, { $, $$, num, profile, setCurrentRecord }) {
  destroyLab();
  const canvas = $('#lab-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const val = id => Number($('#' + id)?.value || 0);
  const shown = (value, label) => `<div class="stat"><small>${label}</small><b>${value}</b></div>`;

  // Animated physics visual state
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
        shown(`<span class="ltr">${num(p)} Pa (${num(p / 1000)} kPa)</span>`, 'ضغط عمود السائل (ρgh)') +
        shown(`<span class="ltr">${num(pAbs)} Pa</span>`, 'الضغط المطلق (جوي + سائل)') +
        (compare
          ? shown(`<span class="ltr">${num(pB)} Pa</span>`, `ضغط نقطة ب (${dB} m)`) +
            shown(`<span class="ltr">${num(Math.abs(pB - p))} Pa</span>`, 'الفرق ΔP')
          : '');

      target.innerHTML = `<p class="feedback">اسحب الغواص للأعلى أو الأسفل مباشرة داخل الحوض، أو فعّل نقطة المقارنة.</p>`;

      // Live SVG P vs h chart including recorded points
      const maxP = Math.max(150000, rho * g * 10);
      const rows = profile().records[0] || [];
      const dots = rows
        .map(r => {
          const cx = 65 + 42 * Number(r[0]);
          const cy = 225 - (Number(r[3]) / maxP) * 170;
          return `<circle cx="${cx}" cy="${Math.max(30, cy)}" r="5" fill="#53e6d4" stroke="#071723" stroke-width="1.5"/>`;
        })
        .join('');
      graph.innerHTML = `<svg class="viz" viewBox="0 0 560 265" role="img" aria-label="العلاقة الطردية بين الضغط والعمق">
        <path d="M65 30V225H510" fill="none" stroke="#9ec7d6" stroke-width="2"/>
        <path d="M65 225L485 ${225 - ((rho * g * 10) / maxP) * 170}" stroke="#55ead5" stroke-width="3.5"/>
        ${dots}
        <circle cx="${65 + 42 * d}" cy="${Math.max(30, 225 - (p / maxP) * 170)}" r="7" fill="#ffcf79"/>
        <text direction="ltr" x="280" y="250" text-anchor="middle" fill="#c7eaf0" font-size="13">العمق h (m) · 0–10</text>
        <text direction="ltr" x="75" y="22" fill="#c7eaf0" font-size="13">P = ρgh (Pa)</text>
      </svg>`;
    } else if (i === 1) {
      const a = val('areaIn');
      const b = val('areaOut');
      const f = val('force');
      const t = val('travel');
      const carReq = val('carTarget');
      const r = hydraulic(f, a, b, t / 100);
      const lifted = r.forceOut >= carReq;
      if (lifted && !state.carRaised) {
        state.carRaised = true;
        playSfx('correct');
      } else if (!lifted) {
        state.carRaised = false;
      }
      setCurrentRecord([a, b, f, r.forceOut, r.p]);

      stats.innerHTML =
        shown(`${num(f)} N`, 'قوة الإدخال F₁') +
        shown(`${num(r.forceOut)} N`, 'قوة الخرج F₂') +
        shown(`${num(r.p)} Pa`, 'الضغط المتساوي P₁=P₂') +
        shown(`${num(r.travelOut * 100)} cm`, 'إزاحة الخرج d₂') +
        shown(`${num((f * t) / 100)} J`, 'الشغل المثالي');

      target.innerHTML = lifted
        ? `<p class="feedback">تم رفع السيارة بنجاح! القوة الناتجة ${num(r.forceOut)} N تكفي لحمل ${carReq} N، وتحرّك المكبس الكبير مسافة أقل (${num(r.travelOut * 100)} cm) حفظًا للحجم.</p>`
        : `<p class="feedback incorrect">القوة الناتجة (${num(r.forceOut)} N) أقل من وزن السيارة (${carReq} N) — لم ترتفع السيارة! كبّر مساحة الخرج أو قوة الإدخال.</p>`;

      graph.innerHTML = `<p class="formula">F₁ / A₁ = F₂ / A₂ &nbsp;|&nbsp; A₁d₁ = A₂d₂</p>
        <p>نسبة التكبير = <b class="ltr">${num(b / a)}×</b>. مقابل كل <b class="ltr">${num(t)} cm</b> يقطعها مكبس الإدخال، يتحرك مكبس الخرج <b class="ltr">${num(r.travelOut * 100)} cm</b> فقط.</p>`;
    } else {
      const mass = val('mass');
      const v = val('volume');
      const rho = val('density');
      const g = val('gravity');
      const suspended = val('suspend') === 1;
      const r = buoyancy(mass, v / 1000, rho, g, suspended);
      setCurrentRecord([mass, v, rho, g, r.lift, suspended ? 'معلّق بميزان' : r.state]);

      const reading = r.apparent >= 0 ? `${num(r.apparent)} N` : `قوة تثبيت لأسفل ${num(-r.apparent)} N`;
      stats.innerHTML =
        shown(`${num(r.weight)} N`, 'الوزن الحقيقي W') +
        shown(`${num(r.lift)} N`, 'قوة الطفو Fᵦ') +
        shown(`${num(r.displaced * 1000)} L`, 'الماء المزاح') +
        shown(`${num(r.fraction * 100)}%`, 'نسبة الغمر') +
        shown(suspended ? reading : r.state, suspended ? 'قراءة الميزان الزنبركي' : 'حالة الجسم');

      target.innerHTML = `<p class="feedback">${
        suspended
          ? `الميزان الزنبركي يقرأ الوزن الظاهري = W − Fᵦ = ${reading}.`
          : r.state === 'يطفو'
          ? `كثافة الجسم أقل من السائل، فيطفو وتغمر نسبة ${num(r.fraction * 100)}% من حجمه.`
          : r.state === 'اتزان'
          ? 'تساوت كثافة الجسم وكثافة السائل، فيبقى الجسم متزنًا ومغمورًا.'
          : 'كثافة الجسم أكبر من السائل، فيغلب الوزن قوة الطفو ويغوص إلى القاع.'
      }</p>`;

      graph.innerHTML = `<p class="formula">Fᵦ = ρ_fluid · g · V_displaced</p>
        <p>الوزن الظاهري للميزان: <span class="formula">W_apparent = W_real − Fᵦ</span></p>`;
    }
  }

  // Pointer dragging for diver in Lab 0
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

    // Sky + water
    ctx.fillStyle = '#071b2a';
    ctx.fillRect(0, 0, w, 90);
    const seaGrad = ctx.createLinearGradient(0, 90, 0, h);
    seaGrad.addColorStop(0, rho > 2000 ? '#5c6e78' : rho < 900 ? '#6e5c1f' : '#127b99');
    seaGrad.addColorStop(1, rho > 2000 ? '#313d45' : '#052236');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 90, w, h - 90);

    // Animated waves
    ctx.beginPath();
    ctx.moveTo(0, 90);
    for (let x = 0; x <= w; x += 20) {
      ctx.lineTo(x, 90 + Math.sin(x * 0.03 + state.t * 2) * 4);
    }
    ctx.strokeStyle = '#60ebd7';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Depth scale layers (0m..10m)
    ctx.font = '12px Cairo, sans-serif';
    for (let m = 0; m <= 10; m += 2) {
      const ly = 90 + m * 24;
      ctx.strokeStyle = 'rgba(180, 240, 255, 0.2)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(45, ly);
      ctx.lineTo(560, ly);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#bdebf5';
      ctx.fillText(`${m} m`, 12, ly + 4);
    }

    // Bubbles
    ctx.strokeStyle = 'rgba(195, 252, 255, 0.65)';
    state.particles.forEach(pt => {
      pt.y -= 0.004;
      if (pt.y < 0.24) pt.y = 0.94;
      ctx.beginPath();
      ctx.arc(70 + pt.x * 460, pt.y * h, pt.r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Diver at depth d
    const dy = 90 + state.diverY * 24;
    const dx = 285;
    // Pressure force arrows pushing inward from all sides
    const arrowLen = 14 + Math.min(34, p / 4500);
    [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0]
    ].forEach(([ax, ay]) => {
      drawArrow(ctx, dx + ax * (38 + arrowLen), dy + ay * (24 + arrowLen), dx + ax * 32, dy + ay * 20, '#53e6d4');
    });

    // Diver figure
    ctx.save();
    ctx.translate(dx, dy);
    ctx.fillStyle = '#183f54';
    ctx.beginPath();
    ctx.roundRect(-24, -10, 48, 20, 9);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-14, -16, 22, 7);
    ctx.fillStyle = '#f2c162';
    ctx.beginPath();
    ctx.arc(26, -3, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#62f2e0';
    ctx.fillRect(28, -8, 10, 8);
    ctx.restore();

    // Comparison Probe B if active
    if (compare) {
      const by = 90 + dB * 24;
      ctx.fillStyle = '#efbc65';
      ctx.beginPath();
      ctx.arc(435, by, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5d6';
      ctx.fillText(`ب (${dB}m): ${num(pB / 1000)} kPa`, 452, by + 4);
    }

    // Analog Pressure Dial on right side
    drawGauge(ctx, 658, 165, 68, p / Math.max(100000, rho * g * 10), `${num(p / 1000)} kPa`, 'مقياس الضغط');
    ctx.fillStyle = '#c8ecf5';
    ctx.font = '13px Cairo, sans-serif';
    ctx.fillText(`P_abs = ${num((101325 + p) / 1000)} kPa`, 585, 268);
  }

  function drawLab1() {
    const w = 760, h = 400;
    const a = val('areaIn');
    const b = val('areaOut');
    const f = val('force');
    const t = val('travel');
    const carReq = val('carTarget');
    const r = hydraulic(f, a, b, t / 100);
    const lifted = r.forceOut >= carReq;
    state.pistonTravel += (t - state.pistonTravel) * 0.22;

    // Workshop backdrop
    ctx.fillStyle = '#091f2e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#122f42';
    ctx.fillRect(0, 345, w, 55);

    const w1 = 22 + Math.sqrt(a) * 5.2;
    const w2 = 34 + Math.sqrt(b) * 5.2;
    const x1 = 180;
    const x2 = 490;
    const d1Px = state.pistonTravel * 6.5;
    const d2Px = (state.pistonTravel * (a / b)) * 6.5;
    const y1 = 155 + d1Px;
    const y2 = 225 - d2Px;

    // U-tube fluid reservoir
    ctx.strokeStyle = '#4e7388';
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.moveTo(x1, 290);
    ctx.lineTo(x1, 332);
    ctx.lineTo(x2, 332);
    ctx.lineTo(x2, 290);
    ctx.stroke();

    ctx.strokeStyle = '#179ab8';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 10);
    ctx.lineTo(x1, 332);
    ctx.lineTo(x2, 332);
    ctx.lineTo(x2, y2 + 10);
    ctx.stroke();

    // Animated fluid flow particles
    ctx.fillStyle = '#8ef9ff';
    const flowSpeed = f > 0 ? 0.008 : 0;
    state.particles.slice(0, 10).forEach((pt, idx) => {
      const pos = (idx / 10 + state.t * flowSpeed * 12) % 1;
      const px = x1 + pos * (x2 - x1);
      ctx.beginPath();
      ctx.arc(px, 332 + Math.sin(idx) * 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Cylinders
    ctx.strokeStyle = '#9ec4d4';
    ctx.lineWidth = 4;
    ctx.strokeRect(x1 - w1 / 2, 125, w1, 165);
    ctx.strokeRect(x2 - w2 / 2, 125, w2, 165);
    ctx.fillStyle = '#179ab8';
    ctx.fillRect(x1 - w1 / 2 + 2, y1, w1 - 4, 290 - y1);
    ctx.fillRect(x2 - w2 / 2 + 2, y2, w2 - 4, 290 - y2);

    // Pistons
    ctx.fillStyle = '#d8e9f0';
    ctx.fillRect(x1 - w1 / 2, y1 - 12, w1, 12);
    ctx.fillRect(x1 - 7, 70, 14, y1 - 80);
    ctx.fillRect(x2 - w2 / 2, y2 - 12, w2, 12);
    ctx.fillRect(x2 - 10, y2 - 42, 20, 32);

    // Car on output lift platform (only rises if lifted!)
    const carBaseY = lifted ? y2 - 42 : 258;
    ctx.fillStyle = lifted ? '#53e6d4' : '#c94c44';
    ctx.fillRect(x2 - 75, carBaseY - 10, 150, 10);
    // Car chassis
    ctx.fillStyle = '#efbc65';
    ctx.beginPath();
    ctx.roundRect(x2 - 64, carBaseY - 40, 128, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#183f54';
    ctx.beginPath();
    ctx.roundRect(x2 - 36, carBaseY - 62, 72, 24, 7);
    ctx.fill();
    ctx.fillStyle = '#182b38';
    ctx.beginPath();
    ctx.arc(x2 - 38, carBaseY - 12, 11, 0, Math.PI * 2);
    ctx.arc(x2 + 38, carBaseY - 12, 11, 0, Math.PI * 2);
    ctx.fill();

    // Force arrows
    if (f > 0) drawArrow(ctx, x1, 42, x1, 76, '#efbc65');
    drawArrow(ctx, x2, y2 + 28, x2, y2 - 22, '#53e6d4');

    // Pressure gauge on pipe
    drawGauge(ctx, 665, 130, 56, Math.min(1, r.p / 250000), `${num(r.p / 1000)} kPa`, 'ضغط السائل P');

    ctx.fillStyle = '#d6f4fa';
    ctx.font = '13px Cairo, sans-serif';
    ctx.fillText(`F₁ = ${num(f)} N`, x1 - 28, 34);
    ctx.fillText(`F₂ = ${num(r.forceOut)} N (${lifted ? 'تم الرفع' : 'غير كافية'})`, x2 - 70, 34);
  }

  function drawLab2() {
    const w = 760, h = 400;
    const mass = val('mass');
    const v = val('volume');
    const rho = val('density');
    const g = val('gravity');
    const suspended = val('suspend') === 1;
    const r = buoyancy(mass, v / 1000, rho, g, suspended);

    // Tank backdrop
    ctx.fillStyle = '#071b2a';
    ctx.fillRect(0, 0, w, h);

    // Base water surface rises slightly with displaced volume
    const baseSurface = 148;
    const surfaceY = baseSurface - r.displaced * 1000 * 3.5;

    // Tank walls
    ctx.strokeStyle = '#75cde0';
    ctx.lineWidth = 3;
    ctx.strokeRect(110, 62, 410, 295);

    // Fluid fill
    const fluidGrad = ctx.createLinearGradient(0, surfaceY, 0, 357);
    fluidGrad.addColorStop(0, rho < 900 ? 'rgba(219, 178, 72, 0.72)' : 'rgba(20, 157, 182, 0.72)');
    fluidGrad.addColorStop(1, rho < 900 ? 'rgba(130, 96, 20, 0.9)' : 'rgba(8, 57, 85, 0.92)');
    ctx.fillStyle = fluidGrad;
    ctx.fillRect(112, surfaceY, 406, 355 - surfaceY);

    // Water surface wave
    ctx.strokeStyle = '#62f2e0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 112; x <= 518; x += 14) {
      ctx.lineTo(x, surfaceY + Math.sin(x * 0.05 + state.t * 2.5) * 2.5);
    }
    ctx.stroke();

    // Target object vertical equilibrium
    const side = 46 + v * 9;
    let targetY;
    if (suspended) {
      targetY = 232 - side / 2;
    } else if (r.state === 'يغوص') {
      targetY = 355 - side;
    } else if (r.state === 'اتزان') {
      targetY = 225 - side / 2;
    } else {
      targetY = surfaceY - side * (1 - r.fraction);
    }
    const targetRatio = targetY / h;
    state.objYRatio += (targetRatio - state.objYRatio) * 0.14;
    const objY = state.objYRatio * h + (r.state === 'يطفو' && !suspended ? Math.sin(state.t * 2.2) * 2.5 : 0);
    const objX = 315 - side / 2;

    // Spring scale if suspended
    if (suspended) {
      ctx.strokeStyle = '#efbc65';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(315, 22);
      for (let k = 0; k < 7; k++) {
        ctx.lineTo(315 + (k % 2 === 0 ? -9 : 9), 42 + k * 14);
      }
      ctx.lineTo(315, objY);
      ctx.stroke();

      ctx.fillStyle = '#12364a';
      ctx.strokeStyle = '#53e6d4';
      ctx.beginPath();
      ctx.roundRect(245, 8, 140, 30, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eff9fb';
      ctx.font = '12px Cairo, sans-serif';
      ctx.fillText(`الميزان: ${num(r.apparent)} N`, 262, 27);
    }

    // Object shape (boat silhouette if boat preset 420 else block)
    const objDen = (mass * 1000) / v;
    ctx.fillStyle = objDen > 4000 ? '#6f8291' : objDen < 700 ? '#d29354' : '#3a9eb8';
    ctx.strokeStyle = '#ffeab5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(objX, objY, side, side, 8);
    ctx.fill();
    ctx.stroke();

    // Buoyancy (up) and Weight (down) arrows scaled accurately
    const maxF = Math.max(1, r.weight, r.lift);
    const upLen = 22 + (r.lift / maxF) * 55;
    const dnLen = 22 + (r.weight / maxF) * 55;
    drawArrow(ctx, objX - 24, objY + side / 2, objX - 24, objY + side / 2 - upLen, '#53e6d4');
    drawArrow(ctx, objX + side + 24, objY + side / 2, objX + side + 24, objY + side / 2 + dnLen, '#efbc65');

    // Side displacement ruler
    ctx.fillStyle = '#bdebf5';
    ctx.font = '12px Cairo, sans-serif';
    ctx.fillText(`Fᵦ = ${num(r.lift)} N ↑`, objX - 105, objY + side / 2);
    ctx.fillText(`W = ${num(r.weight)} N ↓`, objX + side + 34, objY + side / 2);
    ctx.fillText(`الماء المزاح: ${num(r.displaced * 1000)} L`, 545, 165);
    ctx.fillText(`الغمر: ${num(r.fraction * 100)}%`, 545, 195);
    ctx.fillText(`الحالة: ${suspended ? 'معلق بالميزان' : r.state}`, 545, 225);
  }

  function loop() {
    if (disposed) return;
    state.t += 0.016;
    if (i === 0) drawLab0();
    else if (i === 1) drawLab1();
    else drawLab2();
    raf = requestAnimationFrame(loop);
  }

  // Input listeners
  const controls = $('#lab-controls');
  const onInput = event => {
    const id = event.target.id;
    if (id === 'compareMode') {
      $('#compareWrap')?.classList.toggle('hidden', !event.target.checked);
    }
    if (id === 'fluid' && event.target.value !== 'custom') {
      $('#density').value = event.target.value;
    }
    if (id === 'density' && $('#fluid')) {
      $('#fluid').value = 'custom';
    }
    if (i === 2) {
      if (id === 'material' && event.target.value !== 'custom') {
        $('#objectDensity').value = event.target.value;
      }
      if (id === 'objectDensity' && $('#material')) {
        $('#material').value = 'custom';
      }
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

  // Prediction comparison button & concluding lab question
  const onSectionClick = e => {
    const predictBtn = e.target.closest('[data-action="check-predict"]');
    if (predictBtn && i === 0) {
      const pred = Number($('#lab-predict')?.value);
      const actual = pressure(val('density'), val('gravity'), val('depth')) / 1000;
      const out = $('#lab-predict-out');
      if (out) {
        if (!Number.isFinite(pred) || $('#lab-predict')?.value === '') {
          out.textContent = 'أدخل قيمة متوقعة بالكيلو باسكال أولًا.';
        } else {
          const diff = Math.abs(pred - actual);
          out.textContent =
            diff <= Math.max(2, actual * 0.1)
              ? `توقع دقيق! القراءة الفعلية ${num(actual)} kPa (الفرق ${num(diff)} kPa).`
              : `توقّعت ${num(pred)} kPa، بينما القراءة الفعلية ${num(actual)} kPa. لاحظ أثر العمق والكثافة!`;
          playSfx(diff <= Math.max(2, actual * 0.1) ? 'correct' : 'click');
        }
      }
    }
    const resetBtn = e.target.closest('[data-action="reset-lab"]');
    if (resetBtn) {
      playSfx('click');
      $('#lab-controls').innerHTML = labControls[i]();
      updateDomStats();
    }
    const qBtn = e.target.closest('[data-lab-q]');
    if (qBtn) {
      const chosen = Number(qBtn.dataset.labQ);
      const ans = Number(qBtn.dataset.labAns);
      const fb = $('#lab-q-feedback');
      if (chosen === ans) {
        fb.textContent = '✓ إجابة علمية صحيحة ومطابقة لنتائج المختبر!';
        fb.className = 'feedback';
        playSfx('correct');
      } else {
        fb.textContent = 'راجع قراءاتك في الجدول وجرّب تغيير المتغير وملاحظة النتيجة.';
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

function drawGauge(ctx, cx, cy, r, ratio, valueLabel, title) {
  ctx.save();
  ctx.fillStyle = '#0c2738';
  ctx.strokeStyle = '#53e6d4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const clamped = Math.max(0, Math.min(1, ratio));
  const ang = Math.PI * 0.75 + clamped * Math.PI * 1.5;
  ctx.strokeStyle = '#efbc65';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ang) * (r - 12), cy + Math.sin(ang) * (r - 12));
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#53e6d4';
  ctx.font = 'bold 13px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(valueLabel, cx, cy + 28);
  ctx.fillStyle = '#a3bdc9';
  ctx.font = '12px Cairo, sans-serif';
  ctx.fillText(title, cx, cy + r + 20);
  ctx.restore();
}
