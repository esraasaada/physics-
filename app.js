import {lessons, stages, teacher, supervisor, greeting, questions, finalQuestions, responseTasks, checkResponse, gameNames, connections, videoScripts} from './content.js';
import {pressure, hydraulic, buoyancy, boat} from './physics.js';

const $ = (selector,root=document) => root.querySelector(selector);
const $$ = (selector,root=document) => [...root.querySelectorAll(selector)];
const main = $('#content');
const dialog = $('#dialog');
const key = 'static-fluids-v1';
const defaults = () => ({active:'',theme:'dark',reduce:false,hideGuide:false,volume:.8,profiles:{},settings:{pass:70,attempts:3,open:true,hidden:[]},assignments:[]});
let data;
try { data = {...defaults(), ...JSON.parse(localStorage.getItem(key) || '{}')}; } catch { data = defaults(); }
const newProfile = name => ({name,notes:{},stages:{},records:[[],[],[]],attempts:{},games:{},project:{},messages:[]});
let guest = newProfile('مستكشف الموائع');
let stage = 0, activePage = '', quizResult = null, gameSession = null, liveTimer, audio, currentSpeech = '', boatBlocks = 0;
let serverMode=false, serverRole=null, serverProfile=null, serverId=null, serverProfiles={}, syncQueue=Promise.resolve();
const profile = () => serverMode ? serverProfile || guest : data.profiles[data.active] || guest;
const signedIn = () => serverMode ? serverRole==='student' : Boolean(data.active);
async function request(endpoint,payload) {
  const options=payload===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)};
  const response=await fetch('/api/'+endpoint,options);
  const result=await response.json();
  if(!response.ok) throw new Error(result.error||'تعذّر إكمال الطلب.');
  return result;
}
function storePreferences() {
  const {theme,reduce,hideGuide,volume}=data;
  localStorage.setItem('fluids-display',JSON.stringify({theme,reduce,hideGuide,volume}));
}
try { Object.assign(data,JSON.parse(localStorage.getItem('fluids-display')||'{}')); } catch {}
function pushClass() {
  if(serverMode&&serverRole==='teacher') request('class-config',{settings:data.settings,assignments:data.assignments}).catch(e=>notify(e.message));
}
async function loadClass() {
  const result=await request('class',{});
  serverProfiles=result.profiles;
  data.settings=result.settings;
  data.assignments=result.assignments;
  teacherSession=true;
}
async function connectServer() {
  try {
    const session=await request('session');
    if(!session.enabled) return;
    serverMode=true;
    serverRole=session.role;
    serverProfile=session.profile;
    serverId=session.id;
    data.settings=session.settings;
    data.assignments=session.assignments;
    if(serverRole==='teacher'&&current()==='teacher') await loadClass();
    render();
  } catch {}
}
function save() {
  try {
    storePreferences();
    if(serverMode) {
      if(serverRole==='student'&&serverProfile) {
        const snapshot=structuredClone(serverProfile);
        syncQueue=syncQueue.catch(()=>{}).then(()=>request('profile',snapshot)).catch(e=>notify(e.message));
      }
      return;
    }
    localStorage.setItem(key,JSON.stringify(data));
  } catch { notify('تعذّر حفظ البيانات على هذا الجهاز.'); }
}
function notify(message) {
  $('#live').textContent = message;
  clearTimeout(liveTimer);
  liveTimer = setTimeout(()=>$('#live').textContent='',3200);
}
function celebrate(message) {
  notify(message);
  if (data.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#53e6d4','#efbc65','#96a9ff'];
  for (let i=0;i<24;i++) {
    const piece=document.createElement('i');
    piece.className='confetti';
    piece.style.cssText=`--x:${i*4.1}%;--color:${colors[i%3]};animation-delay:${(i%7)*.035}s`;
    document.body.append(piece);
    setTimeout(()=>piece.remove(),1350);
  }
}
const esc = (value='') => String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const num = n => new Intl.NumberFormat('en',{maximumFractionDigits:3}).format(n);
const date = s => new Intl.DateTimeFormat('ar-PS',{dateStyle:'medium',timeZone:'Asia/Dubai'}).format(new Date(s));
const icons = {
 home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>',
 map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
 flask:'<path d="M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8"/>',
 game:'<rect x="3" y="6" width="18" height="12" rx="4"/><path d="M7 12h6m-3-3v6m6-4h1m1 3h1"/>',
 check:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2m-6 9 2 2 4-4"/>',
 chart:'<path d="M4 3v17h17M8 16v-4m5 4V7m5 9v-6"/>',
 book:'<path d="M12 6a8 8 0 0 0-9-2v15a8 8 0 0 1 9 2 8 8 0 0 1 9-2V4a8 8 0 0 0-9 2Zm0 0v15"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
 moon:'<path d="M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 7 0 0 1 16 0v2"/>',
 arrow:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 play:'<path d="m8 5 12 7-12 7z"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
 medal:'<circle cx="12" cy="9" r="6"/><path d="m8 14-1 8 5-3 5 3-1-8"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4z"/>',
 leaf:'<path d="M4 20C4 9 10 4 21 3c-1 11-6 17-17 17Zm0 0 9-9"/>'
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.compass}</svg>`;
const link = (url,label,variant='',symbol='') => `<a class="btn ${variant}" href="#/${url}">${symbol?icon(symbol):''}${label}</a>`;
const action = (id,label,variant='',symbol='') => `<button class="btn ${variant}" type="button" data-action="${id}">${symbol?icon(symbol):''}${label}</button>`;
const audioButton = (text,label='استمع للشرح',id='') => `<button class="btn small" type="button" data-action="audio" data-audio="${esc(text)}" data-clip="${esc(id)}">${icon('sound')}${label}</button>`;
const path = () => location.hash.slice(2).split('/').filter(Boolean);
const current = () => path()[0] || '';
const universityLogoPath = './assets/university-logo.png';
let universityLogoAvailable = false;
const universityLogo = () => universityLogoAvailable
  ? `<img class="university-logo" src="${universityLogoPath}" alt="شعار جامعة الأقصى">`
  : '';
const brand = () => `<a class="brand" href="#/"><img src="./assets/mark.svg" alt=""><span><strong>عالم الموائع السكونية</strong><small lang="en" dir="ltr">STATIC FLUIDS UNIVERSE</small></span></a>`;
const nav = [['','الرئيسية','home'],['journey','رحلة التعلم','map'],['labs','المختبر','flask'],['games','الألعاب','game'],['tests','الاختبارات','check'],['library','المكتبة','book']];
const shown = (value,label) => `<div class="stat"><small>${label}</small><b>${value}</b></div>`;
const passed = (p,id) => (p.attempts[id] || []).find(a=>a.passed);
const lessonDone = (p,i) => (p.stages[i]?.length || 0) === 5 && Boolean(passed(p,`lesson-${i}`));
const progress = (p,i) => Math.round(((p.stages[i]?.length || 0) + Number(Boolean(passed(p,`lesson-${i}`)))) / 6 * 100);
const completion = p => Math.round(lessons.reduce((sum,_,i)=>sum+progress(p,i),0)/3);
const points = p => lessons.filter((_,i)=>lessonDone(p,i)).length*100 + p.records.filter(r=>r.length>=3).length*35 + Object.values(p.games).reduce((a,b)=>a+b,0) + (passed(p,'final')?150:0);
const banner = (tag,title,copy='') => `<section class="page-banner"><div class="wrap"><div class="eyebrow">${tag}</div><h1>${title}</h1><p>${copy}</p></div></section>`;
const section = body => `<section class="wrap section">${body}</section>`;
function shell() {
  document.body.classList.toggle('light',data.theme==='light');
  document.body.classList.toggle('reduce',data.reduce);
  const route = current();
  $('#header').innerHTML = `<div class="wrap head"><div class="brand-group">${brand()}${universityLogo()}</div><nav class="nav" aria-label="التنقل الرئيسي">${nav.map(([url,label,symbol])=>`<a class="${route===url || url==='journey'&&route==='lesson'?'active':''}" href="#/${url}">${icon(symbol)}${label}</a>`).join('')}</nav><div class="header-actions"><button type="button" class="btn icon-only subtle" data-action="theme" aria-label="تغيير المظهر">${icon(data.theme==='light'?'moon':'sun')}</button><button type="button" class="btn icon-only subtle" data-action="preferences" aria-label="إعدادات الصوت والحركة">${icon('compass')}</button>${signedIn()?link('student','لوحة الطالب','small','user'):action('login','تسجيل الدخول','small','user')}</div></div>`;
  $('#footer').innerHTML = `<div class="wrap row between"><div>${brand()}<div>جامعة الأقصى · كلية التربية · قسم الفيزياء</div></div><div>${teacher}<br>${supervisor}</div><div class="row"><a href="#/about">عن المشروع</a><a href="#/thanks">الشكر والتقدير</a><a href="#/student">لوحة الطالب</a><a href="#/teacher">لوحة العرض للمعلمة</a></div></div>`;
}
function stationCards(type='lesson') {
  return `<div class="grid">${lessons.map((l,i)=>`<a href="#/${type}/${i}" class="card station"><div class="station-picture"><img src="./assets/station-${i}.webp" alt=""><span class="pill">المحطة ${['الأولى','الثانية','الثالثة'][i]}</span></div><div class="station-body"><h3>${type==='labs'?l.lab:l.title}</h3><p>${l.desc}</p><div class="progress" role="progressbar" aria-label="تقدم المحطة" aria-valuenow="${progress(profile(),i)}"><span style="width:${progress(profile(),i)}%"></span></div><div class="row between station-foot"><span>${type==='labs'?'افتح المختبر':'استكشف المحطة'} ${icon('arrow')}</span><span>${progress(profile(),i)}%</span></div></div></a>`).join('')}</div>`;
}
function home() {
  return `<section class="hero">${[8,14,23,34,43,53,66].map((x,i)=>`<i class="bubble" style="--x:${x}%;--size:${9+i%4*4}px;--time:${11+i}s;--delay:-${i*2}s"></i>`).join('')}<div class="wrap hero-inner"><div class="hero-copy"><span class="hero-tag"><i class="dot"></i> الفيزياء · الصف العاشر الأساسي</span><h1>مرحبًا بك في عالم<span>الموائع السكونية!</span></h1><p>هل أنت مستعد لاكتشاف أسرار الضغط والطفو والقوى الخفية في السوائل؟</p><div class="row">${link('journey','ابدأ رحلتك','primary','arrow')}${link('labs','المختبر الافتراضي','subtle','flask')}</div></div>${data.hideGuide?'':`<button class="guide-float" type="button" data-action="guide"><img src="./assets/guide.webp" alt=""><span><b>مرشدتك العلمية</b><small>استمع إلى رسالة الترحيب</small></span>${icon('sound')}</button>`}</div></section><section class="facts"><div class="wrap">${[['map','٣ محطات تعليمية','تعلّم بالاستقصاء والتجريب','journey'],['flask','٣ مختبرات افتراضية','جرّب وسجّل ملاحظاتك','labs'],['game','١٢ لعبة وتحدّيًا','طبّق ما تعلّمته','games'],['medal','شارات وشهادات','تابع إنجازاتك','student']].map(([symbol,title,copy,url])=>`<a class="fact" href="#/${url}">${icon(symbol)}<span><b>${title}</b><small>${copy}</small></span></a>`).join('')}</div></section>${section(`<div class="row between section-title"><div><div class="eyebrow">خريطة الاستكشاف</div><h2>محطات رحلتك التعليمية</h2><p class="muted">ابدأ بأعماق الضغط، ثم انتقل من الورشة إلى سطح الماء.</p></div>${link('journey','استكشف الدروس','subtle','map')}</div>${stationCards()}<div class="row between panel" style="margin-top:22px"><div><h3>التحدي الكبير: ابتكر قارب المستقبل</h3><p class="muted">اكتشف، جرّب، فكّر، وتعلّم الفيزياء بطريقة مختلفة!</p></div><div class="row">${link('project','المشروع العلمي','primary')}${link('tests','الاختبارات','subtle')}${link('student','لوحة الطالب','subtle')}</div></div>`) }`;
}
function lesson(i) {
  const l=lessons[i], p=profile(), completed=p.stages[i] || [];
  const notes = p.notes;
  const content = [
    `<h2>توقّع قبل أن تجرّب</h2><p>${l.hook}</p>${audioButton(l.hook,'استمع للشرح',`hook-${i}`)}<label class="field">توقعي<textarea data-note="${i}-prediction">${esc(notes[`${i}-prediction`])}</textarea></label><details><summary>تعلّم قبلي</summary><p>${questions[i][0].prompt}</p>${link(`quiz/pre-${i}`,'أرسل إجابتك','small')}</details>`,
    `<h2>استكشف العلاقة</h2><p>${l.steps}</p>${audioButton(l.steps,'استمع للتعليمات',`lab-${i}`)}<p>${link(`labs/${i}`,l.lab,'primary','flask')}</p><label class="field">ماذا لاحظت؟<textarea data-note="${i}-observation">${esc(notes[`${i}-observation`])}</textarea></label>`,
    `<h2>فسّر ما لاحظته</h2>${l.theory.map(([name,copy,eq],k)=>`<article class="panel stack"><h3>${name}</h3><p>${copy}</p><div class="row"><span class="formula">${eq}</span>${audioButton(copy,'استمع للشرح',`concept-${i}-${k}`)}</div></article>`).join('')}`,
    `<h2>طبّق معرفتك في موقف جديد</h2><p>${l.case}</p><details class="panel"><summary>تحقّق من حلك</summary><p>${l.solution}</p></details><div class="panel stack"><h3>اختر مسارًا للتدريب</h3><p>${l.enrich}</p><details><summary>تلميح تدريجي</summary><p>${l.help}</p></details><div class="row">${[1,2,3].map((d)=>link(`quiz/dok-${i}-${d}`,['استرجاع المفاهيم','تطبيق وتحليل','تحدٍّ متقدم'][d-1],'small')).join('')}</div></div><div class="row">${gameNames[i].map((n,j)=>link(`play/${i}/${j}`,n,'small','game')).join('')}</div>`,
    `<h2>قوّم فهمك</h2><div class="grid two">${l.goals.map((goal,j)=>`<div class="panel"><h3>${goal}</h3>${link(`quiz/goal-${i}-${j}`,'التقويم البنائي','small')}</div>`).join('')}</div><label class="field">تذكرة خروج · ما الفكرة التي تستطيع تفسيرها الآن؟<textarea data-note="${i}-exit">${esc(notes[`${i}-exit`])}</textarea></label><div class="row">${link(`quiz/lesson-${i}`,'اختبار نهاية الدرس','primary','check')}${lessonDone(p,i)?link(`certificate/${i}`,'شهادة المحطة','small','medal'):''}</div>`
  ][stage];
  return banner(l.strategy,l.title,l.desc)+section(`<div class="lesson-layout"><aside class="panel stack"><h3>مراحل الدرس</h3><div class="steps">${stages.map((name,j)=>`<button type="button" data-action="stage-${j}" class="btn small ${j===stage?'current':''}" ${j===stage?'aria-current="step"':''}>${completed.includes(j)?'✓':j+1} · ${name}</button>`).join('')}</div><div class="progress"><span style="width:${progress(p,i)}%"></span></div><small class="muted">التقدم ${progress(p,i)}%</small></aside><article class="panel lesson-panel">${content}<div class="row between">${stage?action(`stage-${stage-1}`,'المرحلة السابقة','subtle'):''}${action('stage-complete',stage<4?'أكمل وانتقل':'سجّل إكمال التقويم','primary','arrow')}</div></article></div>`);
}
const slider = (id,label,unit,min,max,step,value) => `<div class="control"><label for="${id}">${label} <small class="muted ltr">${unit}</small></label><output for="${id}">${value}</output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;
const select = (id,label,options) => `<label class="field" for="${id}">${label}<select id="${id}">${options.map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label>`;
const svg = (label,inner) => `<svg class="viz" viewBox="0 0 560 270" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="water" x2="0" y2="1"><stop stop-color="#149db6" stop-opacity=".7"/><stop offset="1" stop-color="#083955"/></linearGradient><linearGradient id="metal"><stop stop-color="#7793aa"/><stop offset=".5" stop-color="#e0eff8"/><stop offset="1" stop-color="#597c91"/></linearGradient><marker id="force-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="context-stroke"/></marker></defs>${inner}</svg>`;
const water = (y=102) => `<path d="M0 ${y}Q70 ${y-12} 140 ${y}T280 ${y}T420 ${y}T560 ${y}V270H0Z" fill="url(#water)" stroke="#51d9e4" stroke-width="2"/>`;
const tankGrid = text => `<rect x="30" y="27" width="500" height="215" rx="14" stroke="#70c6db" stroke-opacity=".43" fill="none"/>${text}`;
const densityControl = () => select('fluid','السائل والكثافة (kg/m³)',[[1000,'ماء عذب · 1000'],[1025,'ماء مالح · 1025'],[850,'زيت · 850'],['custom','كثافة مخصصة']])+slider('density','كثافة السائل','kg/m³',500,1500,1,1000);
const gravity = () => slider('gravity','تسارع الجاذبية','m/s²',1,20,.1,9.8);
const labControls = [
()=> slider('depth','عمق المقياس','m',0,10,.1,3)+densityControl()+gravity(),
()=>slider('areaIn','مساحة مكبس الإدخال','cm²',10,100,5,20)+slider('areaOut','مساحة مكبس الخرج','cm²',10,400,5,200)+slider('force','قوة الإدخال','N',0,200,5,50)+slider('travel','إزاحة مكبس الإدخال','cm',0,10,.5,10),
()=>select('material','مادة الجسم',[[600,'خشب'],[7800,'معدن'],[950,'بلاستيك'],['custom','كثافة مخصصة']])+slider('objectDensity','كثافة الجسم','kg/m³',200,8000,25,600)+slider('volume','حجم الجسم','L',.5,5,.1,2)+slider('mass','كتلة الجسم','kg',.1,40,.01,1.2)+densityControl()+gravity()+select('suspend','وضع الجسم',[[0,'حر في السائل'],[1,'معلّق ومغمور كليًا']])
];
const recordColumns = [
['العمق (m)','الكثافة (kg/m³)','الجاذبية (m/s²)','الضغط (Pa)'],
['مساحة الإدخال (cm²)','مساحة الخرج (cm²)','قوة الإدخال (N)','قوة الخرج (N)','ضغط المكبسين (Pa)'],
['الكتلة (kg)','الحجم (L)','كثافة السائل (kg/m³)','الجاذبية (m/s²)','الطفو (N)','الحالة']
];
function recordTable(i) {
  const rows=profile().records[i];
  return rows.length?`<div class="scroller"><table><thead><tr>${recordColumns[i].map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${typeof v==='number'?num(v):esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<p class="muted">سجّل أول قياس بعد ضبط أدوات التجربة.</p>';
}
let currentRecord;
function lab(i) {
  const l=lessons[i];
  return banner('المختبر الافتراضي',l.lab,l.steps)+section(`<div class="lab-layout"><article class="panel"><div id="viz"></div><div id="lab-stats" class="stats"></div><div id="lab-target"></div></article><aside class="panel stack"><h2>أدوات التجربة</h2><div class="row">${audioButton(l.steps,'استمع للتعليمات',`lab-${i}`)}${data.hideGuide?'':action('guide','مرشدتك العلمية','small')}</div><div class="stack" id="lab-controls">${labControls[i]()}</div>${action('record','سجّل القياس','primary','check')}</aside></div><div class="grid two" style="margin-top:18px"><div class="panel stack"><h3>جدول القياسات</h3><div id="records">${recordTable(i)}</div></div><div class="panel stack"><h3>${i===0?'العلاقة بين الضغط والعمق':'تفسير النتائج'}</h3><div id="lab-graph"></div><p>${l.help}</p><label class="field">استنتاجي<textarea data-note="lab-${i}">${esc(profile().notes[`lab-${i}`])}</textarea></label></div></div>`);
}
const val = id => Number($('#'+id).value);
function updateLaboratory(i) {
  $$('#lab-controls input[type=range]').forEach(el=>el.previousElementSibling.value=num(Number(el.value)));
  const stats=$('#lab-stats'), viz=$('#viz'), graph=$('#lab-graph'), target=$('#lab-target');
  if (i===0) {
    const d=val('depth'),rho=val('density'),g=val('gravity'),p=pressure(rho,g,d), y=49+d*17;
    viz.innerHTML=svg('غواص ينزل في الخزان بحسب العمق',water(48)+tankGrid(Array.from({length:6},(_,k)=>`<path d="M48 ${49+k*34}H505" stroke="#b8eafa" opacity=".2" stroke-dasharray="4 5"/><text x="59" y="${45+k*34}" fill="#d5f7ff" font-size="12" direction="ltr">${2*k} m</text>`).join(''))+`<g transform="translate(270 ${y})"><path d="M-39 8L-10 5 16 -9M-12 5L-37 -2M8 1l20 11 16-5" fill="none" stroke="#f0bb55" stroke-width="9" stroke-linecap="round"/><rect x="-9" y="-16" width="24" height="10" rx="5" fill="#ffe49a"/><circle cx="22" cy="-10" r="12" fill="#f2c565"/><path d="M24 -15h10v8H24z" fill="#284b5e"/><circle cx="43" cy="-20" r="3" fill="#b1fbef"/><circle cx="50" cy="-30" r="2" fill="#b1fbef"/></g><circle cx="457" cy="${y}" r="${5+d/2}" fill="#65f4dd"/><text x="442" y="${y-10}" fill="#c6fff6" text-anchor="end" direction="ltr" font-size="15">${num(p/1000)} kPa</text>`);
    stats.innerHTML=shown(`<span class="ltr">${num(p)} Pa</span>`,'ضغط عمود السائل')+shown(`<span class="ltr">${num(101325+p)} Pa</span>`,'الضغط المطلق عند جو قياسي');
    graph.innerHTML=svg('خط الضغط مقابل العمق. الميل يساوي الكثافة في الجاذبية',`<path d="M65 32V225H510" fill="none" stroke="#a4cbd7" stroke-width="2"/><path d="M65 225L485 ${225-rho*g/30000*170}" stroke="#55ead5" stroke-width="4"/><circle cx="${65+42*d}" cy="${225-p/300000*170}" r="7" fill="#ffcf79"/><text direction="ltr" x="280" y="251" text-anchor="middle" fill="#c7eaf0">h (m) · 0–10</text><text direction="ltr" x="82" y="24" fill="#c7eaf0">P (Pa) · 0–300,000</text>`);
    currentRecord=[d,rho,g,p];
  } else if (i===1) {
    const a=val('areaIn'), b=val('areaOut'), f=val('force'), t=val('travel');
    const r=hydraulic(f,a,b,t/100), scale=Math.min(300,1050*b/a);
    const w1=8*Math.sqrt(a), w2=8*Math.sqrt(b), y1=93+t/100*scale, y2=148-r.travelOut*scale;
    viz.innerHTML=svg('مكبسان متصلان بسائل. يتحرك مكبس الخرج بعكس مكبس الإدخال',`<path d="M130 192V220H426V192" fill="none" stroke="#53798b" stroke-width="32"/><path d="M130 192V220H426V192" fill="none" stroke="#3bbed0" stroke-width="15"/><path d="M${130-w1/2} 70V196H${130+w1/2}V70M${426-w2/2} 42V196H${426+w2/2}V42" fill="none" stroke="#a2c3d1" stroke-width="4"/><rect x="${130-w1/2+3}" y="${y1}" width="${w1-6}" height="${196-y1}" fill="#1595b7"/><rect x="${426-w2/2+3}" y="${y2}" width="${w2-6}" height="${196-y2}" fill="#1595b7"/><path d="M130 50V${y1}M426 ${y2-25}V${y2}" stroke="url(#metal)" stroke-width="11"/><rect x="${130-w1/2}" y="${y1}" width="${w1}" height="9" rx="3" fill="url(#metal)"/><rect x="${426-w2/2}" y="${y2}" width="${w2}" height="9" rx="3" fill="url(#metal)"/><rect x="396" y="${y2-28}" width="60" height="25" rx="4" fill="#efb864"/><text x="130" y="27" text-anchor="middle" fill="#caeaf2">الإدخال</text><text x="426" y="27" text-anchor="middle" fill="#caeaf2">الخرج</text>`);
    stats.innerHTML=shown(`${num(f)} N`,'F₁')+shown(`${num(a)} cm²`,'A₁')+shown(`${num(r.p)} Pa`,'P₁')+shown(`${num(r.forceOut)} N`,'F₂')+shown(`${num(b)} cm²`,'A₂')+shown(`${num(r.p)} Pa`,'P₂')+shown(`${num(r.travelOut*100)} cm`,'إزاحة الخرج');
    target.innerHTML=`<p class="feedback">${Math.abs(r.forceOut-500)<1?'بلغت 500 N! قارن مسافتي المكبسين.':'المهمة: اضبط المكبسين لتوليد 500 N.'}</p>`;
    graph.innerHTML=`<p class="formula">A₁d₁ = A₂d₂</p><p>شغل الإدخال والخرج في هذا النموذج المثالي = <b class="ltr">${num(f*t/100)} J</b>.</p>`;
    currentRecord=[a,b,f,r.forceOut,r.p];
  } else {
    const mass=val('mass'), v=val('volume'), rho=val('density'), g=val('gravity'), suspended=val('suspend')===1;
    const r=buoyancy(mass,v/1000,rho,g,suspended);
    const side=40+v*8, y=suspended?141:r.state==='يغوص'?244-side:r.state==='اتزان'?144:102-side*(1-r.fraction);
    const arrowMax=Math.max(r.weight,r.lift), up=24+38*r.lift/arrowMax, down=24+38*r.weight/arrowMax;
    viz.innerHTML=svg('خزان جسم، سهم الطفو للأعلى وسهم الوزن للأسفل',water()+tankGrid('')+`${suspended?'<path d="M280 9v10l-9 5 18 7-18 7 18 7-9 5v91" stroke="#f0dabb" fill="none" stroke-width="2"/>':''}<rect x="${280-side/2}" y="${y}" width="${side}" height="${side}" rx="7" fill="#d3a567" stroke="#ffe7af" stroke-width="2"/><path d="M236 ${y+side/2}v-${up}" stroke="#5ef7d5" stroke-width="4" marker-end="url(#force-arrow)"/><path d="M327 ${y+side/2}v${down}" stroke="#ffb36d" stroke-width="4" marker-end="url(#force-arrow)"/><text x="141" y="33" fill="#5ef7d5">قوة الطفو ↑</text><text x="454" y="33" fill="#ffb36d">الوزن ↓</text>`);
    const reading = r.apparent>=0?`${num(r.apparent)} N`:`تثبيت لأسفل ${num(-r.apparent)} N`;
    stats.innerHTML=shown(`${num(r.weight)} N`,'الوزن الحقيقي')+shown(`${num(r.lift)} N`,'قوة الطفو')+shown(`${num(r.displaced*1000)} L`,'حجم السائل المزاح')+shown(`${num(r.fraction*100)}%`,'نسبة الغمر')+shown(suspended?reading:r.state,suspended?'قراءة الميزان / التثبيت':'حالة الجسم');
    graph.innerHTML='<p class="formula">Fᵦ = ρgV</p><p>في وضع الغوص الحر تُعرض القوتان قبل ملامسة القاع. إذا طفا الجسم أو اتزن فإن القوتين تتساويان.</p>';
    currentRecord=[mass,v,rho,g,r.lift,suspended?'معلق':r.state];
  }
}
function labInput(event,i) {
  const id=event.target.id;
  if (id==='fluid' && event.target.value!=='custom') $('#density').value=event.target.value;
  if (id==='density') $('#fluid').value='custom';
  if(i===2) {
    if(id==='material' && event.target.value!=='custom') $('#objectDensity').value=event.target.value;
    if(id==='objectDensity') $('#material').value='custom';
    if(['volume','objectDensity','material'].includes(id)) {
      $('#mass').value=String(Math.round(val('volume')*val('objectDensity')/10)/100);
    }
    if(id==='mass') $('#material').value='custom';
  }
  if(i===2 && id==='mass') {
    const density=Math.max(200,Math.min(8000,val('mass')*1000/val('volume')));
    $('#objectDensity').value=String(Math.round(density/25)*25);
    $('#mass').value=String(Math.round(val('volume')*val('objectDensity')/10)/100);
  }
  updateLaboratory(i);
}
function quizConfig(id) {
  if(id==='final') return ['الاختبار النهائي للوحدة',finalQuestions,true];
  const [mode,s,j]=id.split('-'), group=questions[Number(s)];
  if(!group) return null;
  if(mode==='pre') return ['التعلّم القبلي',group.slice(0,2),false];
  if(mode==='goal') return ['تقويم بنائي · '+lessons[s].goals[j],group.filter(q=>q.goal===Number(j)).slice(0,2),false];
  if(mode==='dok') return ['التعلّم المتمايز',group.filter(q=>q.dok===Number(j)),false];
  if(mode==='lesson') return ['اختبار نهاية الدرس · '+lessons[s].station,group.slice(1,8),true];
  return null;
}
function bankItems(id, config) {
  return config[1].filter(q=>id==='final'||!data.settings.hidden.includes(q.id)).map(q=>({...q,...(data.settings.custom?.[q.id] || {})}));
}
function questionControls(q,i) {
  const task=responseTasks[q.id];
  if(task) return `<div class="options">${task.labels.map((label,j)=>task.choices.length?`<label class="field">${label}<select required name="q${i}-${j}"><option value="">اختر</option>${task.choices.map((choice,k)=>`<option value="${k}">${choice}</option>`).join('')}</select></label>`:`<label class="field">${label}<input required name="q${i}-${j}" autocomplete="off"></label>`).join('')}</div>`;
  return q.options?`<div class="options">${q.options.map((o,j)=>`<label class="option"><input required type="radio" name="q${i}" value="${j}"> ${esc(o)}</label>`).join('')}</div>`:`<label class="field">القيمة العددية<input required name="q${i}" inputmode="decimal" autocomplete="off"></label>`;
}
const questionIllustration = q => q.id==='0-7'?svg('نقطتان عند عمق واحد في وعاء متجانس',water(67)+tankGrid('<path d="M70 151H491" stroke="#b2f0f1" stroke-dasharray="6 6"/><circle cx="160" cy="151" r="8" fill="#ffcc71"/><circle cx="406" cy="151" r="8" fill="#ffcc71"/><text x="160" y="185" fill="#edfaff" text-anchor="middle">أ</text><text x="406" y="185" fill="#edfaff" text-anchor="middle">ب</text>')):'';
let quizStarted=0;
function quiz(id) {
  const config=quizConfig(id);
  if(!config) return unavailable();
  const [title,,official]=config;
  const items=bankItems(id,config);
  const attempts=profile().attempts[id] || [];
  const result=quizResult?.id===id?quizResult:null;
  const locked=official&&(!data.settings.open||attempts.length>=data.settings.attempts);
  const content = result ? `<div class="panel stack"><h2>نتيجتك ${result.score}%</h2><p>${result.passed?'أحسنت! حققت درجة النجاح.':'راجع التغذية الراجعة ثم أعد المحاولة عند توفرها.'}</p><div class="progress"><span style="width:${result.score}%"></span></div><div class="row">${locked?'':action('retake','إعادة المحاولة','primary')}${link('student','لوحة الطالب','small')}${audioButton(result.passed?'أحسنت! حققت درجة النجاح.':'راجع التغذية الراجعة ثم أعد المحاولة.','استمع للتغذية الراجعة')}</div></div>${section(items.map((q,i)=>`<article class="panel" style="margin-bottom:10px"><b>${i+1}. ${esc(q.prompt)}</b><div class="feedback ${result.items[i].ok?'':'incorrect'}">${result.items[i].ok?'✓ إجابة صحيحة':'راجع هذه الإجابة'} · ${esc(q.explain)}</div><small class="muted">${lessons[q.lesson].goals[q.goal]} · ${q.difficulty} · DOK ${q.dok}</small></article>`).join(''))}` : locked ? `<div class="panel"><p>${data.settings.open?'استُخدمت كل المحاولات المتاحة.':'الاختبارات الرسمية مغلقة في إعدادات العرض.'}</p>${link('student','عرض سجل النتائج','small')}</div>` : items.length ? `<form class="panel" data-form="quiz">${items.map((q,i)=>`<fieldset class="question"><legend>${i+1}. ${esc(q.prompt)}</legend><div class="row" style="margin-bottom:7px"><small class="muted">${q.difficulty} · DOK ${q.dok}</small>${audioButton(q.prompt,'استمع للسؤال',`question-${q.id}`)}</div>${questionIllustration(q)}${questionControls(q,i)}</fieldset>`).join('')}<button class="btn primary">أرسل إجاباتي</button></form>` : '<p class="panel">لا توجد أسئلة مفعّلة لهذا التقويم.</p>';
  return banner('القياس والتقويم',title,official?`المحاولات ${attempts.length} من ${data.settings.attempts} · درجة النجاح ${data.settings.pass}%`:'تدريب مفتوح الوقت مع تغذية راجعة بعد الإرسال.')+section(content);
}
function tests() {
  return banner('القياس والتقويم','الاختبارات','اختبر فهمك بعد كل محطة. بعد الإرسال يمكنك مراجعة تفسير كل إجابة.')+
    section(`<div class="grid">${lessons.map((l,i)=>`<article class="panel stack"><h3>${l.title}</h3><p class="muted">${(profile().attempts[`lesson-${i}`]||[]).length} محاولات مسجّلة</p>${link(`quiz/lesson-${i}`,'افتح الاختبار','primary','check')}</article>`).join('')}</div><article class="panel row between" style="margin-top:18px"><div><h3>الاختبار النهائي للوحدة</h3><p class="muted">٢٠ سؤالًا تغطي المحطات الثلاث</p></div>${link('quiz/final','افتح الاختبار النهائي','primary','check')}</article>`);
}
const numeric = input => String(input).trim().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=1776?1776:1632))).replace(/[٬,]/g,'').replace('٫','.');
async function submitQuiz(form,id) {
  const config=quizConfig(id), items=bankItems(id,config), official=config[2];
  const p=profile();
  const prior=p.attempts[id] || [];
  if(!items.length || official&&(!data.settings.open||prior.length>=data.settings.attempts)) return;
  const values=new FormData(form);
  const answers=items.map((q,i)=>{
    const task=responseTasks[q.id];
    return task?task.labels.map((_,j)=>String(values.get(`q${i}-${j}`)||'').trim()).join('|'):numeric(values.get('q'+i)||'');
  });
  if(serverMode&&serverRole==='student'&&serverId) {
    const button=$('button:not([type])',form);
    button.disabled=true;
    try {
      await syncQueue;
      const {attempt}=await request('grade',{id,answers,elapsed:Math.round((Date.now()-quizStarted)/1000)});
      p.attempts[id]=[...prior,attempt].slice(0,100);
      quizResult=attempt;
      render();
      window.scrollTo(0,0);
      if(attempt.passed) celebrate('أحسنت، حققت درجة النجاح!');
    } catch(e) {notify(e.message);}
    finally {button.disabled=false;}
    return;
  }
  const outcomes=items.map((q,i)=>{
    return {id:q.id,lesson:q.lesson,goal:q.goal,ok:checkResponse(q,answers[i])};
  });
  const score=Math.round(outcomes.filter(r=>r.ok).length/outcomes.length*100);
  const result={id,date:Date.now(),score,passed:score>=data.settings.pass,elapsed:Math.max(1,Math.round((Date.now()-quizStarted)/1000)),items:outcomes};
  p.attempts[id]=[...prior,result].slice(0,100);
  quizResult=result;
  save();
  render();
  window.scrollTo(0,0);
  if(result.passed) celebrate('أحسنت، حققت درجة النجاح!');
}
const challenges = {
 '0-0':{label:'عمق المقياس',unit:'m',min:0,max:10,step:.5,initial:1,targets:[20,40,75],describe:v=>`ثبّت عوامة المقياس عند ضغط ${v} kPa في الماء عند g = 10.`,measure:v=>pressure(1000,10,v)/1000,output:'kPa'},
 '0-2':{label:'كثافة السائل',unit:'kg/m³',min:500,max:1500,step:25,initial:750,targets:[18,24,30],describe:v=>`اختر سائلًا يعطي ${v} kPa عند عمق 2 m وg = 10.`,measure:v=>pressure(v,10,2)/1000,output:'kPa'},
 '1-0':{label:'قوة الإدخال',unit:'N',min:5,max:150,step:5,initial:25,targets:[500,700,950],describe:v=>`ارفع الحمولة التي تتطلب ${v} N. مساحتا المكبسين 20 و200 cm².`,measure:v=>hydraulic(v,20,200).forceOut,output:'N'},
 '1-1':{label:'إزاحة مكبس الإدخال',unit:'cm',min:0,max:20,step:1,initial:4,targets:[2,3,4.5],describe:v=>`حرّك مكبس الخرج ${v} cm. مساحة الخرج ضعف مساحة الإدخال.`,measure:v=>hydraulic(50,20,40,v/100).travelOut*100,output:'cm'},
 '1-2':{label:'مساحة مكبس الخرج',unit:'cm²',min:20,max:400,step:10,initial:100,targets:[300,500,800],describe:v=>`صمّم رافعة بقوة خرج ${v} N. قوة الإدخال 50 N ومساحته 20 cm².`,measure:v=>hydraulic(50,20,v).forceOut,output:'N'},
 '2-2':{label:'كثافة الغواصة المتوسطة',unit:'kg/m³',min:800,max:1250,step:25,initial:900,targets:[1000,1025,1125],describe:v=>`اضبط خزانات الغواصة لتبقى متزنة في طبقة كثافتها ${v} kg/m³.`,measure:v=>v,output:'kg/m³'}
};
function games() {
  return banner('الألعاب التعليمية','تحديات عالم الموائع','اختر مهمة، واستخدم ما تعلّمته لتتقدم في المستويات وتكسب النقاط.')+
    section(`<div class="grid">${lessons.map((l,i)=>`<article class="panel stack"><div class="eyebrow">${l.station}</div>${gameNames[i].map((n,j)=>`<div class="row between"><b>${n}</b>${link(`play/${i}/${j}`,profile().games[`${i}-${j}`]?'العب مجددًا':'افتح اللعبة','small','game')}</div>`).join('')}</article>`).join('')}</div>`);
}
function game(i,j) {
  if(i===2&&j===1) return boatPage();
  const id=`${i}-${j}`, custom=challenges[id], s=gameSession;
  const classification=id==='2-0';
  const cards=[[600,'خشب'],[1050,'قطعة معدنية مجوّفة'],[1000,'كبسولة متوازنة']];
  const indices=i===0&&j===1?[8,7,4]:i===0?[1,3,5]:i===1?[0,4,5]:[0,4,7];
  const q=questions[i][indices[Math.min(2,s?.level||0)]];
  const prompt=classification?`صنّف ${cards[Math.min(2,s?.level||0)][1]} في الماء. كثافته ${cards[Math.min(2,s?.level||0)][0]} kg/m³.`:custom?custom.describe(custom.targets[Math.min(2,s?.level||0)]):q.prompt;
  const options=classification?['يطفو','يغوص','يتزن']:q.options;
  const controls=s?.level<3?`<form data-form="game" class="stack"><div class="game-shape">${icon(i===1?'flask':i===2?'compass':'map')} <span>${classification?cards[s.level][1]:`المستوى ${s.level+1} / 3`}</span></div><p>${prompt}</p>${audioButton(prompt,'استمع للسؤال')}${custom?slider('game-value',custom.label,custom.unit,custom.min,custom.max,custom.step,s.value??custom.initial)+`<p class="feedback" id="game-reading"></p>`:options?`<div class="options">${options.map((o,k)=>`<label class="option"><input required type="radio" name="answer" value="${k}">${o}</label>`).join('')}</div>`:'<label class="field">القيمة العددية<input required name="answer" inputmode="decimal"></label>'}${s.feedback?`<div class="feedback">${s.feedback}</div>`:''}<div class="row">${s.correct?action('next-level','تابع','primary','arrow'):'<button class="btn primary">تحقّق</button>'}${action('reset-game','أعد المحاولة','small')}</div></form>`:'';
  return banner(lessons[i].station,gameNames[i][j],custom?'اضبط أداة التحكم حتى تبلغ هدف كل مستوى.':'حلّ التحديات الثلاثة بالترتيب.')+section(`<div class="panel stack">${!s?action('start-game','ابدأ','primary','play'):s.level===3?`<h2>أكملت اللعبة!</h2><p>أفضل نتيجة محفوظة ${profile().games[id]||0} نقطة.</p>${action('start-game','العب مجددًا','primary')}`:controls}</div>`);
}
function updateGameReading() {
  const field=$('#game-value');
  if(!field) return;
  const custom=challenges[path().slice(1).join('-')];
  field.previousElementSibling.value=field.value;
  gameSession.value=Number(field.value);
  $('#game-reading').textContent=`القراءة الآن · ${num(custom.measure(gameSession.value))} ${custom.output}`;
}
function submitGame(form,i,j) {
  if(!gameSession||gameSession.correct) return;
  const id=`${i}-${j}`, custom=challenges[id], s=gameSession;
  const value=new FormData(form).get('answer');
  const indices=i===0&&j===1?[8,7,4]:i===0?[1,3,5]:i===1?[0,4,5]:[0,4,7];
  const q=questions[i][indices[s.level]];
  const correct=custom?Math.abs(custom.measure(Number($('#game-value').value))-custom.targets[s.level])<.01:id==='2-0'?Number(value)===s.level:value?.trim()!==''&&Number(numeric(value))===q.answer;
  s.correct=correct;
  if(!correct) s.errors++;
  s.feedback=correct?'أحسنت! انتقل إلى المستوى التالي.':id==='2-0'?'قارن كثافة الجسم مع 1000 kg/m³.':custom?lessons[i].help:'حاول مجددًا بعد مراجعة قانون الدرس.';
  render();
}
function boatPage() {
  return banner('مختبر التصميم البحري','بناء القارب','أضف قطعًا كتلة كل منها 250 g، وراقب غمر الهيكل قبل تسرّب الماء.')+section(`<div class="lab-layout"><div class="panel stack"><div id="boat-viz"></div><div id="boat-stats" class="stats"></div><p id="boat-feedback" class="feedback" role="status"></p><div class="row">${action('add-block','أضف قطعة','primary')}${action('remove-block','أزل قطعة','small')}${action('reset-boat','أفرغ الحمولة','small')}${action('score-boat','سجّل التصميم','small','check')}</div></div><aside class="panel stack"><h2>الهندسة والحمولة</h2>${slider('boat-length','الطول','cm',15,50,1,28)}${slider('boat-width','العرض','cm',10,30,1,17)}${slider('boat-depth','العمق','cm',2,8,.5,4)}${select('boat-shape','شكل القاعدة',[[1,'مسطّحة'],[.75,'بيضاوية تقريبية'],[.55,'ضيقة']])}${slider('boat-bias','توزيع الحمولة','',-1,1,.1,0)}<p class="muted">صفر للتوزيع المتوازن. كتلة الهيكل ثابتة عند 0.4 kg. الغمر المتوسط محسوب بالإزاحة. أثر توزيع الحمولة تقريب تعليمي لميل الحافة.</p></aside></div>`);
}
let boatResult;
function updateBoat() {
  const length=val('boat-length'), width=val('boat-width'), depth=val('boat-depth'), bias=val('boat-bias'), factor=val('boat-shape');
  $$('#content input[type=range]').forEach(el=>el.previousElementSibling.value=el.value);
  boatResult=boat(length/100,width/100,depth/100,factor,.4,boatBlocks,bias);
  const {draft,mass,sunk,freeboard}=boatResult;
  const y=sunk?175:97+Math.min(91,draft*950), h=depth*8, w=65+length*5, b=w*factor*.9, x=280, tilt=sunk?21:bias*boatBlocks/(boatBlocks+3)*9;
  const coins=Array.from({length:Math.min(boatBlocks,48)},(_,k)=>`<rect x="${225+k%12*9+bias*38}" y="${y-h-1-Math.floor(k/12)*8}" width="8" height="8" rx="2" fill="#ffcf6a" stroke="#9b6522"/>`).join('');
  $('#boat-viz').innerHTML=svg('قارب بحمولة متغيرة وخط الماء',water(97)+`<g transform="rotate(${tilt} 280 ${y})"><path d="M${x-w/2} ${y-h}L${x-b/2} ${y}H${x+b/2}L${x+w/2} ${y-h}Z" fill="url(#metal)" stroke="#cae4ec" stroke-width="3"/><path d="M${x-w/2} ${y-h}H${x+w/2}" stroke="#f4b86a" stroke-width="4"/>${coins}</g><path d="M0 97H560" stroke="#83f7fb" opacity=".48" stroke-dasharray="7 5"/>`);
  $('#boat-stats').innerHTML=shown(boatBlocks,'عدد القطع')+shown(`${num(mass)} kg`,'الكتلة الكلية')+shown(`${num(draft*100)} cm`,'الغمر المحسوب')+shown(`${num(Math.max(0,freeboard)*100)} cm`,'ارتفاع الحافة عن الماء');
  $('#boat-feedback').textContent=sunk?'دخل الماء من الحافة. أزل شيئًا من الحمولة أو عدّل التصميم.':'القارب يطفو. حاول حمل 6 قطع أو أكثر ثم سجّل تصميمك.';
  $('[data-action=add-block]').disabled=sunk||boatBlocks>=100;
  $('[data-action=remove-block]').disabled=boatBlocks===0;
  $('[data-action=score-boat]').disabled=sunk||boatBlocks<6;
}
const allAttempts = p => Object.values(p.attempts).flat().sort((a,b)=>a.date-b.date);
const officialAttempts = p => allAttempts(p).filter(a=>a.id==='final'||a.id.startsWith('lesson-'));
const average = attempts => attempts.length?Math.round(attempts.reduce((sum,a)=>sum+a.score,0)/attempts.length):null;
const percent = value => value===null?'—':value+'%';
function metrics(p) {
  return lessons.flatMap((l,i)=>l.goals.map((goal,j)=>{
    const events=allAttempts(p).flatMap(a=>a.items).filter(r=>r.lesson===i&&r.goal===j);
    return {goal,station:l.station,i,score:events.length?Math.round(100*events.filter(e=>e.ok).length/events.length):null};
  }));
}
function student() {
  const p=profile(), attempts=officialAttempts(p), targets=metrics(p), weak=targets.filter(t=>t.score!==null&&t.score<data.settings.pass).sort((a,b)=>a.score-b.score);
  const recommended=weak[0]?.i??lessons.findIndex((_,i)=>!lessonDone(p,i));
  const badges=lessons.flatMap((_,i)=>lessonDone(p,i)?[['مستكشف الضغط','عبقري باسكال','مهندس الطفو'][i]]:[]);
  if(p.records.every(r=>r.length>=3)) badges.push('خبير المختبر');
  if(Object.keys(p.games).length>=6) badges.push('بطل التحديات');
  if(lessons.every((_,i)=>lessonDone(p,i))&&passed(p,'final')) badges.push('عالم الموائع السكونية');
  return banner('لوحة الطالب',`مرحبًا، ${esc(p.name)}`,'الصف العاشر الأساسي · تعلّمك وإنجازاتك في مكان واحد')+section(`<div class="panel stack"><div class="row between"><h2>${icon('user')} تقدّم رحلتك</h2><div class="row">${link(recommended<0?'tests':`lesson/${recommended}`,'تابع رحلتك','primary','arrow')}${signedIn()?action('logout','إنهاء الجلسة','small'):action('login','احفظ تقدّمك محليًا','small')}</div></div>${localNotice()}<div class="stats">${shown(completion(p)+'%','إكمال الوحدة')}${shown(lessons.filter((_,i)=>lessonDone(p,i)).length+'/3','الدروس المكتملة')}${shown(p.records.flat().length,'القياسات المسجّلة')}${shown(Object.keys(p.games).length,'الألعاب المكتملة')}${shown(points(p),'النقاط')}${shown(percent(average(attempts)),'متوسط الاختبارات')}</div><div class="progress"><span style="width:${completion(p)}%"></span></div><p>${weak.length?`بناءً على إجاباتك، راجع هدف «${weak[0].goal}» في محطة ${weak[0].station}.`:attempts.length?'تابع المحطات المتبقية أو راجع سجل محاولاتك.':'ابدأ بالتعلّم القبلي لتحديد المفاهيم التي تحتاج إلى مراجعة.'}</p></div><div class="grid two" style="margin-top:18px"><article class="panel stack"><h3>الشارات والشهادات</h3><div class="row">${badges.map(b=>`<span class="pill gold-text">${icon('medal')}${b}</span>`).join('')||'<p class="muted">ستظهر شاراتك هنا عند إكمال الأنشطة.</p>'}</div><div class="row">${lessons.map((l,i)=>lessonDone(p,i)?link(`certificate/${i}`,l.station,'small','medal'):'').join('')}${badges.includes('عالم الموائع السكونية')?link('certificate/final','شهادة الوحدة','primary','medal'):''}</div></article><article class="panel stack"><h3>رسائل وواجبات</h3>${(p.messages||[]).map(m=>`<p class="feedback">${esc(m)}</p>`).join('')||'<p class="muted">لا توجد رسائل في ملف العرض.</p>'}${data.assignments.map(a=>`<p>• ${esc(a)}</p>`).join('')}</article></div>${report(p)}`);
}
function report(p) {
  const attempts=officialAttempts(p), targets=metrics(p);
  return `<article class="panel stack" style="margin-top:18px"><div class="row between"><h3>سجل الأداء والمحاولات</h3><div class="row">${action('csv','تصدير CSV','small')}${action('print','طباعة / حفظ PDF','small')}</div></div>${attempts.length?`<div class="chart" role="img" aria-label="درجات المحاولات بالترتيب الزمني">${attempts.slice(-20).map(a=>`<div class="bar" style="height:${Math.max(2,a.score)}%" title="${a.score}%"></div>`).join('')}</div><div class="scroller"><table><thead><tr><th>الاختبار</th><th>النتيجة</th><th>الوقت</th><th>التاريخ</th></tr></thead><tbody>${attempts.map(a=>`<tr><td>${quizConfig(a.id)[0]}</td><td>${a.score}%</td><td>${a.elapsed} s</td><td>${date(a.date)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">يظهر الرسم البياني بعد أول اختبار رسمي.</p>'}<details><summary>تحقيق الأهداف والمهارات</summary><div class="scroller"><table><thead><tr><th>المحطة</th><th>الهدف</th><th>الإجابات الصحيحة</th></tr></thead><tbody>${targets.map(t=>`<tr><td>${t.station}</td><td>${t.goal}</td><td>${percent(t.score)}</td></tr>`).join('')}</tbody></table></div></details></article>`;
}
function certificate(id) {
  const p=profile(), isFinal=id==='final', i=Number(id);
  const earned=isFinal?lessons.every((_,j)=>lessonDone(p,j))&&passed(p,'final'):lessons[i]&&lessonDone(p,i);
  if(!earned) return banner('الإنجازات','شهادة الإنجاز','أكمل المراحل واجتز الاختبار للحصول على الشهادة.')+section(link('student','العودة إلى لوحة الطالب','primary'));
  const result=passed(p,isFinal?'final':`lesson-${i}`);
  const earnedDate=Math.max(result.date,...(isFinal?lessons.map((_,j)=>p.completionDates?.[j]||0):[p.completionDates?.[i]||0]));
  return section(`<article class="certificate stack">${universityLogo() || icon('medal')}<p>جامعة الأقصى · كلية التربية · قسم الفيزياء</p><h1>شهادة إتمام ${isFinal?'الوحدة':'المحطة'}</h1><p>عالم الموائع السكونية – رحلة في أعماق الفيزياء</p><p>تُمنح هذه الشهادة إلى</p><h2>${esc(p.name)}</h2><p>لإتمام ${isFinal?'وحدة الموائع السكونية':lessons[i].title} بنجاح.</p><p>الدرجة ${result.score}% · ${date(earnedDate)}</p><p>${teacher}<br>${supervisor}</p></article><div class="row no-print" style="margin-top:18px">${action('print','طباعة / تحميل PDF','primary')}${link('student','لوحة الطالب','small')}</div>`);
}
const localNotice = () => serverMode?'<p class="muted">تُحفظ بيانات الحساب على خادم المنصة بعد تسجيل الدخول.</p>':'<p class="muted">وضع العرض المحلي · تبقى البيانات في متصفح هذا الجهاز. استخدم أسماءً تجريبية.</p>';
let teacherSession=false, selectedStudent='';
function teacherPage() {
  if(!teacherSession) return banner('الإدارة التعليمية','لوحة العرض للمعلمة')+section(`<div class="panel stack">${localNotice()}<p>تتيح اللوحة مراجعة الملفات التجريبية وضبط الاختبارات على هذا الجهاز.</p>${action('teacher-login',serverMode||data.teacherPin?'افتح لوحة المعلمة':'أنشئ رمزًا للوحة العرض','primary','user')}</div>`);
  const group=serverMode?serverProfiles:data.profiles;
  const profiles=Object.entries(group), p=group[selectedStudent];
  const aggregate=profiles.flatMap(([,student])=>officialAttempts(student));
  return banner('الإدارة التعليمية','لوحة العرض للمعلمة','إعدادات محلية ومؤشرات تستند إلى نشاط ملفات العرض.')+section(`<div class="panel stack"><div class="row between"><h2>الصف التجريبي</h2><div class="row">${action('class-csv','تصدير CSV','small')}${action('print','طباعة / حفظ PDF','small')}${action('teacher-logout','أغلق لوحة العرض','small')}</div></div>${localNotice()}<div class="stats">${shown(profiles.length,'الملفات المسجلة')}${shown(percent(average(aggregate)),'متوسط الاختبارات')}${shown(profiles.reduce((n,[,student])=>n+student.records.flat().length,0),'القياسات')}${shown(profiles.reduce((n,[,student])=>n+Object.keys(student.games).length,0),'الألعاب المكتملة')}</div><div class="scroller"><table><thead><tr><th>الطالب</th><th>إكمال الوحدة</th><th>متوسط الاختبارات</th><th>أهداف تحتاج دعمًا</th><th>عرض</th></tr></thead><tbody>${profiles.map(([id,student])=>`<tr><td>${esc(student.name)}</td><td>${completion(student)}%</td><td>${percent(average(officialAttempts(student)))}</td><td>${metrics(student).filter(m=>m.score!==null&&m.score<data.settings.pass).length}</td><td>${action('show-student-'+id,'التقرير','small')}</td></tr>`).join('')}</tbody></table></div></div>${p?`<div class="panel stack" style="margin-top:18px"><h3>${esc(p.name)}</h3><div class="stats">${lessons.map((l,i)=>shown(progress(p,i)+'%',l.station)).join('')}</div><form data-form="teacher-message" class="stack"><label class="field">ملاحظات خاصة بالمعلمة<textarea name="note" maxlength="800">${esc(p.teacherNote)}</textarea></label><label class="field">رسالة تشجيع للطالب<input name="message" maxlength="250"></label><button class="btn primary">حفظ</button></form><details><summary>سجل المختبرات والألعاب</summary>${p.records.map((r,i)=>`<p>${lessons[i].station} · ${r.length} قياسات</p>`).join('')}${Object.entries(p.games).map(([id,score])=>{const [i,j]=id.split('-');return `<p>${gameNames[i][j]} · ${score} نقطة</p>`;}).join('')}</details></div>${report(p)}`:''}<div class="grid two" style="margin-top:18px"><form class="panel stack" data-form="settings"><h3>إعدادات الاختبارات</h3><label><input type="checkbox" name="open" ${data.settings.open?'checked':''}> الاختبارات الرسمية مفتوحة</label><label class="field">عدد المحاولات<input type="number" name="attempts" required min="1" max="20" value="${data.settings.attempts}"></label><label class="field">درجة النجاح (%)<input type="number" name="pass" required min="1" max="100" value="${data.settings.pass}"></label><button class="btn primary">حفظ الإعدادات</button></form><form class="panel stack" data-form="assignment"><h3>الواجبات</h3>${data.assignments.map((a,i)=>`<div class="row between"><span>${esc(a)}</span>${action('remove-assignment-'+i,'حذف','small')}</div>`).join('')}<label class="field">واجب جديد<input required name="title" maxlength="150"></label><button class="btn primary">أضف واجبًا</button></form></div><details class="panel" style="margin-top:18px"><summary>إدارة بنك الأسئلة</summary>${questions.flat().map(q=>`<div class="row between" style="padding-block:7px"><span>${esc(data.settings.custom?.[q.id]?.prompt||q.prompt)}</span><div class="row">${action('edit-question-'+q.id,'حرّر النص والتفسير','small')}${finalQuestions.includes(q)?'<small class="muted">ضمن النهائي</small>':action('toggle-question-'+q.id,data.settings.hidden.includes(q.id)?'فعّل':'عطّل','small')}</div></div>`).join('')}</details>`);
}
function library() {
  const raw=path()[1], filter=raw===undefined?null:Number(raw), indices=filter===null?[0,1,2]:[filter].filter(i=>lessons[i]);
  return banner('المكتبة التعليمية','مراجع وأوراق عمل','راجع القوانين، واستخدم أوراق العمل وخرائط المفاهيم أثناء التجارب.')+section(`<div class="row no-print" style="margin-bottom:17px">${link('library','كل الدروس',filter===null?'primary':'small')}${lessons.map((l,i)=>link(`library/${i}`,l.station,filter===i?'primary':'small')).join('')}${action('print','اطبع / احفظ PDF','small')}${link('connections','الفيزياء تربط العلوم بالحياة','small','leaf')}</div><div class="grid ${indices.length===1?'two':''}">${indices.map(i=>{const l=lessons[i];return `<article class="panel stack"><h2>${l.station}</h2><h3>فيديو مراجعة قصير</h3><video class="library-video" controls playsinline preload="none" poster="./assets/station-${i}.webp" aria-label="فيديو مراجعة ${l.station}"><source src="./assets/video/review-${i}.mp4" type="video/mp4"></video><details><summary>النص المكتوب للفيديو</summary><ol>${videoScripts[i].map(line=>`<li>${line}</li>`).join('')}</ol></details><h3>ملخص وبطاقات مراجعة</h3>${l.theory.map(([label,summary,eq])=>`<details><summary>${label}</summary><p>${summary}</p><span class="formula">${eq}</span></details>`).join('')}<h3>خريطة المفاهيم</h3><p>${l.goals.join(' ← ')}</p><h3>ورقة عمل</h3><p>${l.case}</p><details><summary>مفتاح الحل</summary><p>${l.solution}</p></details><p>${l.enrich}</p>${link(`labs/${i}`,'مختبر المحطة','small','flask')}</article>`;}).join('')}</div><div class="panel stack" style="margin-top:19px"><h3>محاكاة موثوقة من جامعة كولورادو بولدر</h3><div class="row"><a class="btn small" href="https://phet.colorado.edu/ar/simulations/under-pressure" target="_blank" rel="noopener noreferrer">محاكاة الضغط</a><a class="btn small" href="https://phet.colorado.edu/ar/simulations/buoyancy" target="_blank" rel="noopener noreferrer">محاكاة الطفو</a></div><p class="muted">تحتاج المحاكاة الخارجية إلى اتصال بالإنترنت.</p></div>`);
}
function connectionsPage() {
  return banner('التطبيقات العابرة للمواد','الفيزياء تربط العلوم بالحياة')+section(`<div class="grid">${connections.map(([subject,name,exercise,solution],i)=>`<article class="panel stack"><div class="station-picture"><img src="./assets/station-${[0,2,0,1,2][i]}.webp" alt=""></div><div class="eyebrow">${subject}</div><h3>${name}</h3><p>${exercise}</p><details><summary>تحقّق من فكرتك</summary><p>${solution}</p></details></article>`).join('')}</div>`);
}
function projectPage() {
  const p=profile().project;
  return banner('المشروع العلمي','التحدي الكبير: ابتكر قارب المستقبل','صمّم قاربًا يحمل أكبر عدد من القطع المتماثلة. ثبّت كتلة الهيكل، ووثّق كل تعديل.')+section(`<div class="grid two"><article class="panel stack"><h2>خطة المشروع</h2><ol>${['فهم المشكلة وحدود الأبعاد والحمولة','تخطيط التصميم ورسم مقطع القارب','بناء النموذج في المختبر','اختبار القطع الواحدة تلو الأخرى','تحليل الغمر والحمولة','تحسين عنصر واحد ثم إعادة القياس','عرض المشروع وتفسير القرار'].map(t=>`<li>${t}</li>`).join('')}</ol>${link('play/2/1','افتح محاكاة بناء القارب','primary','game')}<h3>سلم التقدير · 20 درجة</h3><ul>${['صحة التفسير العلمي','جودة التصميم','توثيق النتائج','تطوير النموذج','العرض والتعاون'].map(x=>`<li>${x} · 4 درجات</li>`).join('')}</ul><p class="muted">4 متقن بالأدلة، 3 صحيح غالبًا، 2 جزئي، 1 أولي، 0 دون دليل.</p></article><form data-form="project" class="panel stack"><h2>دفتر المشروع</h2>${localNotice()}<label class="field">صورة التصميم (PNG أو JPEG أو WebP، حتى 500 KB)<input type="file" name="image" accept="image/png,image/jpeg,image/webp"></label>${p.image?`<img src="${esc(p.image)}" alt="صورة تصميم القارب المحفوظة" style="max-height:160px"> ${action('remove-project-image','احذف الصورة','small')}`:''}${[['notes','ملاحظات'],['results','نتائج التجربة'],['insights','استنتاجات']].map(([name,label])=>`<label class="field">${label}<textarea name="${name}" maxlength="1500">${esc(p[name])}</textarea></label>`).join('')}<button class="btn primary">احفظ دفتر المشروع</button></form></div>`);
}
function about(thanks=false) {
  return banner('جامعة الأقصى · كلية التربية · قسم الفيزياء',thanks?'الشكر والتقدير':'عن المشروع')+section(`<article class="panel stack">${universityLogo()}<h2>${thanks?'الشكر والتقدير':'عالم الموائع السكونية – رحلة في أعماق الفيزياء'}</h2><p>${thanks?'نتقدم بخالص الشكر والتقدير إلى الدكتور محمد أسامة عبد العزيز عامر، تقديرًا لإشرافه الأكاديمي وتوجيهاته العلمية والتربوية التي أسهمت في تطوير هذه البيئة التعليمية.':'صُممت هذه البيئة التعليمية لجعل الفيزياء تجربة علمية تفاعلية تجمع بين الاكتشاف والتجريب والتفكير والإبداع.'}</p>${thanks?'':`<p>جامعة الأقصى · كلية التربية · قسم الفيزياء. الفيزياء للصف العاشر الأساسي · المنهاج الفلسطيني · الفصل الخامس.</p><h3>أهداف البيئة التعليمية</h3><p>استقصاء ضغط الموائع، حل مسائل المكبس الهيدروليكي، وتفسير قوة الطفو بتصميم قارب.</p><h3>الاستراتيجيات</h3><p>مراحل 5E، والاستقصاء العلمي الموجّه، والتعلم القائم على حل المشكلات والمشاريع، والتعلم المتمايز.</p><h3>المميزات التقنية</h3><p>محاكاة حسابية، تقويم تفاعلي، تقارير مبنية على المحاولات، ومحتوى أساسي متاح عند انقطاع الاتصال بعد تخزينه.</p>${localNotice()}` }<p>${teacher}<br>${supervisor}</p></article>`);
}
function unavailable() {
  return banner('عالم الموائع السكونية','الصفحة غير متاحة')+section(link('','العودة إلى الرئيسية','primary'));
}
function render() {
  shell();
  const [route,id,index]=path();
  const i=Number(id), j=Number(index);
  const routes={
    journey:()=>banner('خريطة رحلة التعلم','اختر محطتك التعليمية','يمكنك استكشاف المحطات بالترتيب المقترح أو العودة في أي وقت إلى مفهوم تود مراجعته.')+section(stationCards()),
    lesson:()=>lessons[i]?lesson(i):unavailable(),
    labs:()=>id===undefined?banner('التجريب والاستقصاء','المختبر الافتراضي','توقّع النتيجة، غيّر عاملًا واحدًا، ثم قارن القراءات. تسمح لك المختبرات بإعادة التجربة مباشرة.')+section(stationCards('labs')):lessons[i]?lab(i):unavailable(),
    games,play:()=>gameNames[i]?.[j]?game(i,j):unavailable(),tests,quiz:()=>quiz(id||''),
    student, teacher:teacherPage, certificate:()=>certificate(id), library, connections:connectionsPage, project:projectPage, about:()=>about(), thanks:()=>about(true)
  };
  main.innerHTML=route?(Object.hasOwn(routes,route)?routes[route]():unavailable()):home();
  if(route==='labs' && lessons[i]) updateLaboratory(i);
  if(route==='play' && i===2 && j===1) updateBoat();
  if(route==='play') updateGameReading();
  document.title=(main.querySelector('h1')?.textContent || 'عالم الموائع السكونية')+' | عالم الموائع السكونية';
}
function onRoute() {
  const route=location.hash;
  if(route!==activePage) {
    activePage=route;
    stage=0;
    quizResult=null;
    quizStarted=Date.now();
    gameSession=null;
    boatBlocks=0;
    stopSound();
    if(dialog.open) dialog.close();
    if(current()!=='teacher') teacherSession=false;
    else if(serverRole==='teacher') loadClass().then(render).catch(e=>notify(e.message));
  }
  render();
  window.scrollTo(0,0);
  main.focus({preventScroll:true});
}
function showDialog(title,body) {
  if(dialog.open) dialog.close();
  dialog.innerHTML=`<div class="row between" style="margin-bottom:14px"><h2>${title}</h2>${action('close','إغلاق','small')}</div><div class="stack">${body}</div>`;
  dialog.showModal();
}
function guide(hint=false) {
  const i=Number(path()[1]), l=lessons[i];
  const inActivity=['labs','lesson'].includes(current())&&l;
  const message=hint?(l?.help||'ابدأ بالمحطة الأولى. توقّع العلاقة بين العمق والضغط ثم اختبر توقّعك.'):inActivity?l.steps:greeting;
  showDialog('مرشدتك العلمية',`<div class="guide-content row"><img src="./assets/guide.webp" alt="المرشدة العلمية بحجاب أزرق ومعطف مختبر"><p>${message}</p></div><div class="row">${audioButton(message,'استمع للتعليمات',hint?'':inActivity?`lab-${i}`:'welcome')}${action('replay','أعد الشرح','small')}${action('hint','أعطني تلميحًا','small')}${action('stop-audio','أوقف الصوت','small')}${action('hide-guide','أخفِ المعلمة الافتراضية','small')}</div>`);
}
function preferences() {
  showDialog('إعدادات العرض والصوت',`<label><input id="reduce" type="checkbox" ${data.reduce?'checked':''}> تقليل الحركة وإيقاف الاحتفالات البصرية</label><br><label><input id="hideGuide" type="checkbox" ${data.hideGuide?'checked':''}> إخفاء المرشدة العلمية</label>${slider('volumePreference','مستوى الصوت','%',0,100,5,Math.round(data.volume*100))}${action('stop-audio','أوقف الصوت','small')}<p class="muted">تُشغّل ملفات MP3 عند إضافتها. عند غياب التسجيل يعتمد زر الاستماع على توفر صوت عربي في جهازك.</p>`);
}
let clipMap;
let soundTicket=0;
function stopSound() {
  soundTicket++;
  if(audio) { audio.pause(); audio=null; }
  window.speechSynthesis?.cancel();
}
async function playSound(text,clip) {
  stopSound();
  currentSpeech={text,clip};
  const ticket=soundTicket;
  if(!clipMap) clipMap=fetch('./assets/audio/clips.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
  const map=await clipMap;
  if(ticket!==soundTicket) return;
  if(clip && /^[a-zA-Z0-9_-]+\.mp3$/.test(map[clip]||'')) {
    audio=new Audio('./assets/audio/'+map[clip]);
    audio.volume=data.volume;
    try { await audio.play(); return; } catch { if(ticket!==soundTicket) return; }
  }
  const synth=window.speechSynthesis;
  if(!synth) {notify('الصوت غير متاح على هذا الجهاز. يمكنك قراءة النص المكتوب.');return;}
  let voices=synth.getVoices();
  if(!voices.length) {
    await new Promise(resolve=>{
      synth.addEventListener('voiceschanged',resolve,{once:true});
      setTimeout(resolve,500);
    });
    voices=synth.getVoices();
  }
  if(ticket!==soundTicket) return;
  const arabic=voices.filter(v=>v.lang.startsWith('ar'));
  const voice=arabic.find(v=>/hoda|salma|zeina|layla|female|هُدى|سلمى/i.test(v.name))||arabic[0];
  if(!voice) {notify('لا يتوفر صوت عربي في هذا المتصفح. النص المكتوب متاح للقراءة.');return;}
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.voice=voice;
  utterance.lang=voice.lang;
  utterance.volume=data.volume;
  utterance.rate=.9;
  utterance.onerror=e=>{if(e.error!=='interrupted'&&e.error!=='canceled') notify('تعذّر تشغيل الصوت.');};
  synth.speak(utterance);
}
function localLogin() {
  if(serverMode) {
    showDialog('حساب الطالب',`<form class="stack" data-form="student-login"><label class="field">اسم العرض<input name="name" required maxlength="48" autocomplete="username"></label><label class="field">كلمة المرور<input name="pin" type="password" required minlength="8" maxlength="80" autocomplete="current-password"></label><label><input type="checkbox" name="register"> أنشئ حسابًا جديدًا بهذا الاسم</label><button class="btn primary">تابع</button></form>`);
    return;
  }
  showDialog('ملف الطالب المحلي',`${localNotice()}<form class="stack" data-form="student-login"><label class="field">اسم العرض<input name="name" required maxlength="48" autocomplete="username"></label><label class="field">رمز الملف (4 محارف على الأقل)<input name="pin" type="password" required minlength="4" maxlength="80" autocomplete="current-password"></label><button class="btn primary">افتح ملفي</button><p class="muted">يُنشأ ملف جديد عند استخدام اسم عرض جديد.</p></form>`);
}
async function hashPin(pin,salt) {
  const encoder=new TextEncoder();
  const material=await crypto.subtle.importKey('raw',encoder.encode(pin),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:encoder.encode(salt),iterations:120000,hash:'SHA-256'},material,256);
  return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join('');
}
async function openLocalProfile(values,isTeacher) {
  if(serverMode) {
    if(serverRole) {
      await syncQueue;
      await request('logout',{});
      serverRole=null;serverId=null;serverProfile=null;serverProfiles={};teacherSession=false;
    }
    const result=await request('login',{name:values.get('name'),pin:values.get('pin'),register:values.has('register'),role:isTeacher?'teacher':'student'});
    serverRole=result.role;
    serverId=result.id;
    serverProfile=result.profile;
    if(isTeacher) await loadClass();
    dialog.close();
    if(isTeacher||current()==='student') render();
    else location.hash='#/student';
    return;
  }
  if(!crypto.subtle) {
    notify('افتح الموقع عبر HTTPS أو localhost لاستخدام الملفات المحلية.');
    return;
  }
  const pin=String(values.get('pin'));
  const name=String(values.get('name')||'').trim();
  const existing=Object.entries(data.profiles).find(([,p])=>p.name===name);
  if(!isTeacher&&!name) return;
  const id=existing?.[0]||crypto.randomUUID();
  const credential=isTeacher?data.teacherPin:existing?.[1].pin;
  const salt=credential?.salt||crypto.randomUUID();
  const hash=await hashPin(pin,salt);
  if(credential && credential.hash!==hash) {
    notify('رمز الملف غير صحيح.');
    return;
  }
  if(isTeacher) {
    data.teacherPin ||= {salt,hash};
    teacherSession=true;
  } else {
    if(!existing) {
      data.profiles[id]=guest;
      data.profiles[id].name=name;
      data.profiles[id].pin={salt,hash};
      guest=newProfile('مستكشف الموائع');
    }
    data.active=id;
  }
  save();
  dialog.close();
  if(isTeacher||current()==='student') render();
  else location.hash='#/student';
}
function csv(profiles) {
  const rows=[['الطالب','الاختبار','الدرجة','الوقت (ثانية)','التاريخ','إكمال الوحدة']];
  for(const p of profiles) {
    const attempts=officialAttempts(p);
    if(!attempts.length) rows.push([p.name,'','','','',completion(p)+'%']);
    for(const a of attempts) rows.push([p.name,quizConfig(a.id)[0],a.score,a.elapsed,date(a.date),completion(p)+'%']);
  }
  const encode = v => {
    const value=String(v);
    return '"'+(/^[=+@\-\t\r]/.test(value)?"'":'')+value.replaceAll('"','""')+'"';
  };
  const blob=new Blob(['\uFEFF',rows.map(row=>row.map(encode).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const objectUrl=URL.createObjectURL(blob), anchor=document.createElement('a');
  anchor.href=objectUrl;
  anchor.download='نتائج-الموائع.csv';
  anchor.click();
  setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);
}
function printPage() {
  const closed=$$('main details:not([open])');
  closed.forEach(d=>d.open=true);
  window.print();
  closed.forEach(d=>d.open=false);
}
document.addEventListener('click', event=>{
  const button=event.target.closest('[data-action]');
  if(!button) return;
  const id=button.dataset.action;
  const [route, index, gameIndex]=path(), i=Number(index), j=Number(gameIndex);
  if(id.startsWith('stage-') && route==='lesson') {
    if(id==='stage-complete') {
      const p=profile();
      const completed=p.stages[i] ||= [];
      if(!completed.includes(stage)) {
        completed.push(stage);
        if(completed.length===5) (p.completionDates ||= {})[i]=Date.now();
        save();
        if(lessonDone(p,i)) celebrate('أكملت المحطة وحصلت على شهادة!');
        else notify('حُفظ التقدّم.');
      }
      stage=Math.min(4,stage+1);
    } else stage=Number(id.slice(6));
    render();
    $('.lesson-panel h2')?.setAttribute('tabindex','-1');
    $('.lesson-panel h2')?.focus({preventScroll:true});
    return;
  }
  if(id==='audio') {playSound(button.dataset.audio,button.dataset.clip);return;}
  if(id==='replay') {
    const clip=$('[data-action=audio]',dialog)?.dataset;
    if(clip) playSound(clip.audio,clip.clip);
    else if(currentSpeech) playSound(currentSpeech.text,currentSpeech.clip);
    return;
  }
  if(id==='stop-audio') {stopSound();return;}
  if(id==='guide'||id==='hint') {guide(id==='hint');return;}
  if(id==='preferences') {preferences();return;}
  if(id==='login') {localLogin();return;}
  if(id==='close') {dialog.close();return;}
  if(id==='theme') {data.theme=data.theme==='dark'?'light':'dark';save();shell();$('[data-action=theme]').focus();return;}
  if(id==='hide-guide') {data.hideGuide=true;save();dialog.close();render();return;}
  if(id==='logout') {
    if(serverMode) syncQueue.then(()=>request('logout',{})).then(()=>{serverRole=null;serverProfile=null;serverId=null;render();}).catch(e=>notify(e.message));
    else {data.active='';save();render();}
    return;
  }
  if(id==='teacher-login') {
    if(serverMode) {
      showDialog('حساب المعلمة',`<form data-form="teacher-login" class="stack"><label class="field">اسم الحساب<input name="name" required maxlength="48" autocomplete="username"></label><label class="field">كلمة المرور<input type="password" required minlength="12" maxlength="80" name="pin" autocomplete="current-password"></label><button class="btn primary">افتح اللوحة</button></form>`);
      return;
    }
    showDialog(data.teacherPin?'رمز لوحة العرض':'أنشئ رمز لوحة العرض',`${localNotice()}<form data-form="teacher-login" class="stack"><label class="field">الرمز (4 محارف على الأقل)<input type="password" required name="pin" minlength="4" maxlength="80"></label><button class="btn primary">افتح اللوحة</button></form>`);
    return;
  }
  if(id==='teacher-logout') {
    teacherSession=false;selectedStudent='';
    if(serverMode) request('logout',{}).then(()=>{serverRole=null;serverId=null;serverProfiles={};render();}).catch(e=>notify(e.message));
    else render();
    return;
  }
  if(id==='record') {
    const rows=profile().records[i];
    if(rows.length>=60) {notify('بلغت الحد الأقصى للقياسات في هذا المختبر.');return;}
    if(rows.some(row=>JSON.stringify(row)===JSON.stringify(currentRecord))) {notify('هذه القراءة مسجلة. غيّر أحد المتغيرات.');return;}
    rows.push(currentRecord);
    save();
    $('#records').innerHTML=recordTable(i);
    if(rows.length===3) celebrate('رائع، سجّلت ثلاث قراءات!');
    else notify('حُفظ القياس.');
    return;
  }
  if(id==='retake') {quizResult=null;quizStarted=Date.now();render();return;}
  if(id==='start-game'||id==='reset-game') {gameSession={level:0,errors:0};render();return;}
  if(id==='next-level'&&gameSession?.correct) {
    const s=gameSession;
    s.level++;
    s.correct=false;
    s.feedback='';
    s.value=undefined;
    if(s.level===3) {
      const k=`${i}-${j}`, games=profile().games;
      games[k]=Math.max(games[k]||0,Math.max(5,30-s.errors*3));
      save();
      celebrate('أكملت التحدّي!');
    }
    render();
    return;
  }
  if(['add-block','remove-block','reset-boat','score-boat'].includes(id)) {
    if(id==='add-block'&&!boatResult.sunk) boatBlocks++;
    if(id==='remove-block') boatBlocks=Math.max(0,boatBlocks-1);
    if(id==='reset-boat') boatBlocks=0;
    if(id==='score-boat'&&!boatResult.sunk&&boatBlocks>=6) {
      const p=profile();
      p.games['2-1']=Math.max(p.games['2-1']||0,Math.min(boatBlocks*3,60));
      save();
      celebrate('حُفظت نتيجة القارب.');
    }
    updateBoat();
    return;
  }
  if(id==='print') {printPage();return;}
  if(id==='csv') {csv([route==='teacher'&&teacherSession?(serverMode?serverProfiles:data.profiles)[selectedStudent]:profile()].filter(Boolean));return;}
  if(id==='remove-project-image') {delete profile().project.image;save();render();return;}
  if(!teacherSession||route!=='teacher') return;
  if(id==='class-csv') csv(Object.values(serverMode?serverProfiles:data.profiles));
  if(id.startsWith('show-student-')) {selectedStudent=id.slice(13);render();}
  if(id.startsWith('remove-assignment-')) {data.assignments.splice(Number(id.slice(18)),1);pushClass();save();render();}
  if(id.startsWith('toggle-question-')) {
    const qid=id.slice(16);
    if(data.settings.hidden.includes(qid)) data.settings.hidden=data.settings.hidden.filter(k=>k!==qid);
    else data.settings.hidden.push(qid);
    pushClass();save();render();
  }
  if(id.startsWith('edit-question-')) {
    const qid=id.slice(14);
    const question=questions.flat().find(q=>q.id===qid);
    if(!question) return;
    const original={...question,...data.settings.custom?.[qid]};
    showDialog('تحرير السؤال',`<form class="stack" data-form="question-edit"><input type="hidden" name="id" value="${qid}"><label class="field">نص السؤال<textarea name="prompt" required maxlength="400">${esc(original.prompt)}</textarea></label><label class="field">تفسير الإجابة<textarea name="explain" required maxlength="400">${esc(original.explain)}</textarea></label><button class="btn primary">حفظ السؤال</button></form>`);
  }
});
document.addEventListener('input',event=>{
  const el=event.target;
  if(el.dataset.note) {profile().notes[el.dataset.note]=el.value.slice(0,1800);save();return;}
  if(el.id==='volumePreference') {
    data.volume=Number(el.value)/100;
    el.previousElementSibling.value=el.value;
    if(audio) audio.volume=data.volume;
    save();
    return;
  }
  if(el.id==='reduce'||el.id==='hideGuide') {
    data[el.id]=el.checked;
    save();
    render();
    return;
  }
  if(el.closest('#lab-controls')) labInput(event,Number(path()[1]));
  if(el.id==='game-value') updateGameReading();
  if(el.id.startsWith('boat-')&&el.matches('input,select')) updateBoat();
});
document.addEventListener('submit',async event=>{
  const form=event.target, type=form.dataset.form;
  if(!type) return;
  event.preventDefault();
  const values=new FormData(form);
  const [,id,j]=path();
  if(type==='quiz') {submitQuiz(form,id);return;}
  if(type==='game') {submitGame(form,Number(id),Number(j));return;}
  if(type==='student-login'||type==='teacher-login') {
    const submit=$('button[type=submit],button:not([type])',form);
    submit.disabled=true;
    try {await openLocalProfile(values,type==='teacher-login');}
    catch(e) {notify(serverMode?e.message:'تعذّر فتح الملف المحلي.');}
    finally {submit.disabled=false;}
    return;
  }
  if(type==='project') {
    const p=profile(), file=values.get('image');
    if(file.size) {
      if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>512000) {notify('اختر صورة مدعومة ضمن الحد المحدد.');return;}
      try {
        const bitmap=await createImageBitmap(file);
        bitmap.close();
        p.project.image=await new Promise((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(reader.result);
          reader.onerror=reject;
          reader.readAsDataURL(file);
        });
      } catch {notify('تعذّر قراءة الصورة.');return;}
    }
    for(const key of ['notes','results','insights']) p.project[key]=String(values.get(key)).trim();
    save();render();notify('حُفظ دفتر المشروع.');
    return;
  }
  if(!teacherSession||current()!=='teacher') return;
  if(type==='settings') {
    data.settings.pass=Number(values.get('pass'));
    data.settings.attempts=Number(values.get('attempts'));
    data.settings.open=values.has('open');
  }
  if(type==='assignment') {
    const title=values.get('title').trim();
    if(title) data.assignments.push(title);
  }
  if(type==='teacher-message'&&serverMode) {
    try {
      const out=await request('message',{id:selectedStudent,note:values.get('note'),message:values.get('message')});
      serverProfiles[selectedStudent]=out.profile;
      render();notify('حُفظت التغييرات.');
    } catch(e) {notify(e.message);}
    return;
  }
  if(type==='teacher-message'&&data.profiles[selectedStudent]) {
    const p=data.profiles[selectedStudent], message=values.get('message').trim();
    p.teacherNote=values.get('note').trim();
    if(message) (p.messages ||= []).push(message);
  }
  if(type==='question-edit') {
    const prompt=values.get('prompt').trim(), explain=values.get('explain').trim(), qid=values.get('id');
    if(prompt&&explain&&questions.flat().some(q=>q.id===qid)) (data.settings.custom ||= {})[qid]={prompt,explain};
    dialog.close();
  }
  pushClass();save();render();notify('حُفظت التغييرات.');
});
window.addEventListener('hashchange',onRoute);
onRoute();
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
