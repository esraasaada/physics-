// Professional Arabic Audio & Web Audio SFX Engine
// Supports recorded MP3 files mapped in ./assets/audio/clips.json with Arabic SpeechSynthesis fallback

let clipMapPromise = null;
let activeAudio = null;
let soundTicket = 0;
let currentSpeech = { text: '', clip: '' };
let isPlaying = false;
let isPaused = false;
let audioCtx = null;
let volumeGetter = () => 0.8;
let notifyFn = () => {};
const listeners = new Set();

export const audioCategories = [
  { id: 'welcome', label: 'ترحيب المعلمة' },
  { id: 'intro-0', label: 'مقدمة الدرس الأول' },
  { id: 'intro-1', label: 'مقدمة الدرس الثاني' },
  { id: 'intro-2', label: 'مقدمة الدرس الثالث' },
  { id: 'concept', label: 'شرح المفاهيم العلمية' },
  { id: 'lab', label: 'تعليمات التجارب المختبرية' },
  { id: 'game', label: 'تعليمات الألعاب التعليمية' },
  { id: 'correct', label: 'تشجيع الإجابة الصحيحة' },
  { id: 'hint', label: 'التلميحات الإرشادية' },
  { id: 'wrong', label: 'تصحيح الأخطاء برفق' },
  { id: 'lesson-done', label: 'التهنئة بإنجاز الدرس' },
  { id: 'unit-done', label: 'رسالة ختامية للوحدة' }
];

export function configureAudio({ getVolume, onNotify }) {
  if (getVolume) volumeGetter = getVolume;
  if (onNotify) notifyFn = onNotify;
}

export function onAudioState(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emitState() {
  const state = { isPlaying, isPaused, clip: currentSpeech.clip, text: currentSpeech.text };
  listeners.forEach(fn => {
    try { fn(state); } catch {}
  });
}

export function getAudioState() {
  return { isPlaying, isPaused, ...currentSpeech };
}

export function getClipMap() {
  if (!clipMapPromise) {
    clipMapPromise = fetch('./assets/audio/clips.json')
      .then(r => (r.ok ? r.json() : {}))
      .catch(() => ({}));
  }
  return clipMapPromise;
}

export function setVolume(vol) {
  const v = Math.max(0, Math.min(1, Number(vol)));
  if (activeAudio) activeAudio.volume = v;
}

export function stopSound() {
  soundTicket++;
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {}
    activeAudio = null;
  }
  try {
    window.speechSynthesis?.cancel();
  } catch {}
  isPlaying = false;
  isPaused = false;
  emitState();
}

export function togglePauseSound() {
  if (!isPlaying) return;
  if (activeAudio) {
    if (activeAudio.paused) {
      activeAudio.play().catch(() => {});
      isPaused = false;
    } else {
      activeAudio.pause();
      isPaused = true;
    }
    emitState();
    return;
  }
  const synth = window.speechSynthesis;
  if (synth) {
    if (isPaused) {
      synth.resume();
      isPaused = false;
    } else {
      synth.pause();
      isPaused = true;
    }
    emitState();
  }
}

export function replaySound() {
  if (currentSpeech.text) {
    return playSound(currentSpeech.text, currentSpeech.clip);
  }
}

export async function playSound(text, clip = '') {
  if (!text && !clip) return;
  stopSound();
  currentSpeech = { text: text || '', clip: clip || '' };
  const ticket = soundTicket;
  const map = await getClipMap();
  if (ticket !== soundTicket) return;

  const vol = volumeGetter();
  const mappedFile = clip && map[clip];
  if (mappedFile && /^[a-zA-Z0-9_/-]+\.mp3$/.test(mappedFile)) {
    const el = new Audio('./assets/audio/' + mappedFile);
    el.volume = vol;
    activeAudio = el;
    el.onended = () => {
      if (ticket !== soundTicket) return;
      activeAudio = null;
      isPlaying = false;
      isPaused = false;
      emitState();
    };
    el.onerror = () => {
      if (ticket !== soundTicket) return;
      activeAudio = null;
      speakWithSynthesis(text, ticket, vol);
    };
    try {
      isPlaying = true;
      isPaused = false;
      emitState();
      await el.play();
      return;
    } catch {
      if (ticket !== soundTicket) return;
      activeAudio = null;
    }
  }

  await speakWithSynthesis(text, ticket, vol);
}

async function speakWithSynthesis(text, ticket, vol) {
  const synth = window.speechSynthesis;
  if (!synth) {
    isPlaying = false;
    isPaused = false;
    emitState();
    notifyFn('الصوت غير متاح على هذا المتصفح. النص المكتوب متاح للقراءة أمامك.');
    return;
  }
  let voices = synth.getVoices();
  if (!voices.length) {
    await new Promise(resolve => {
      synth.addEventListener('voiceschanged', resolve, { once: true });
      setTimeout(resolve, 450);
    });
    voices = synth.getVoices();
  }
  if (ticket !== soundTicket) return;

  const arabic = voices.filter(v => v.lang && v.lang.toLowerCase().startsWith('ar'));
  const voice = arabic.find(v => /hoda|salma|zeina|layla|mariam|fatima|female|هُدى|سلمى/i.test(v.name)) || arabic[0];
  if (!voice) {
    isPlaying = false;
    isPaused = false;
    emitState();
    notifyFn('لا يتوفر صوت عربي في هذا المتصفح حاليًا؛ يمكنك قراءة النص المكتوب المرفق.');
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.volume = vol;
  utterance.rate = 0.92;
  utterance.pitch = 1.05;
  utterance.onstart = () => {
    if (ticket !== soundTicket) return;
    isPlaying = true;
    isPaused = false;
    emitState();
  };
  utterance.onend = () => {
    if (ticket !== soundTicket) return;
    isPlaying = false;
    isPaused = false;
    emitState();
  };
  utterance.onerror = e => {
    if (ticket !== soundTicket) return;
    isPlaying = false;
    isPaused = false;
    emitState();
    if (e.error !== 'interrupted' && e.error !== 'canceled') {
      notifyFn('تعذّر تشغيل الصوت؛ النص المكتوب متاح للقراءة.');
    }
  };
  isPlaying = true;
  isPaused = false;
  emitState();
  synth.speak(utterance);
}

// Gentle Web Audio API synthesized feedback sounds (zero external MP3 dependency)
export function playSfx(type = 'click') {
  const vol = volumeGetter();
  if (vol <= 0.01) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});

    const now = audioCtx.currentTime;
    const gain = audioCtx.createGain();
    gain.connect(audioCtx.destination);

    const tone = (freqStart, freqEnd, dur, wave = 'sine', offset = 0, peak = 0.14) => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freqStart, now + offset);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + offset + dur);
      }
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.exponentialRampToValueAtTime(peak * vol, now + offset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.02);
    };

    if (type === 'click') {
      tone(540, 680, 0.07, 'sine', 0, 0.08);
    } else if (type === 'bubble') {
      tone(320, 760, 0.11, 'sine', 0, 0.09);
    } else if (type === 'splash') {
      tone(220, 110, 0.16, 'triangle', 0, 0.11);
    } else if (type === 'correct') {
      tone(523.25, 523.25, 0.14, 'sine', 0, 0.12);
      tone(659.25, 659.25, 0.18, 'sine', 0.09, 0.12);
      tone(783.99, 783.99, 0.24, 'sine', 0.18, 0.13);
    } else if (type === 'wrong') {
      tone(280, 210, 0.18, 'triangle', 0, 0.1);
    } else if (type === 'win') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        tone(f, f, 0.25, 'sine', idx * 0.1, 0.14);
      });
    }
  } catch {}
}
