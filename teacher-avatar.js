// Interactive Animated Veiled Science Teacher Character (مرشدتك العلمية)
import { lessons } from './content.js';

export const WELCOME_SPEECH =
  'أهلًا بك يا بطل الفيزياء! أنا مرشدتك العلمية، وسأرافقك في رحلة مشوقة داخل عالم الموائع السكونية. استعد للتجارب والألعاب والاكتشافات المذهلة!';

export function teacherSvg(mood = 'idle', speaking = false, size = 112) {
  const cls = [
    'vt-svg',
    speaking ? 'is-speaking' : '',
    mood === 'celebrate' ? 'is-celebrating' : '',
    mood === 'hint' ? 'is-hinting' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return `
  <svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 180 180" role="img" aria-label="المعلمة الافتراضية المحجبة بمعطف المختبر الأبيض" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="vt-bg" cx="50%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#15586f"/>
        <stop offset="100%" stop-color="#071e2d"/>
      </radialGradient>
      <linearGradient id="vt-hijab" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#22a5a0"/>
        <stop offset="55%" stop-color="#137583"/>
        <stop offset="100%" stop-color="#0c4c5c"/>
      </linearGradient>
      <linearGradient id="vt-coat" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="100%" stop-color="#dfeef4"/>
      </linearGradient>
      <linearGradient id="vt-skin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f7d2b5"/>
        <stop offset="100%" stop-color="#eab894"/>
      </linearGradient>
    </defs>

    <!-- Backdrop circle -->
    <circle cx="90" cy="90" r="84" fill="url(#vt-bg)" stroke="#53e6d4" stroke-opacity="0.45" stroke-width="2.5"/>

    <!-- Lab Coat & Torso -->
    <g class="vt-torso">
      <path d="M36 168 C40 132, 60 120, 90 120 C120 120, 140 132, 144 168 Z" fill="url(#vt-coat)"/>
      <!-- Inner teal blouse -->
      <path d="M74 122 L90 150 L106 122 Z" fill="#176a7d"/>
      <!-- Coat lapels -->
      <path d="M68 122 L88 156 L77 166 L60 138 Z" fill="#e6f2f6" stroke="#b9d4df" stroke-width="1"/>
      <path d="M112 122 L92 156 L103 166 L120 138 Z" fill="#e6f2f6" stroke="#b9d4df" stroke-width="1"/>
      <!-- Science badge -->
      <rect x="108" y="138" width="18" height="12" rx="3" fill="#0d3b4d" stroke="#efbc65" stroke-width="1.2"/>
      <circle cx="117" cy="144" r="2.8" fill="#53e6d4"/>
    </g>

    <!-- Left/Back Hijab Drape -->
    <path d="M48 82 C45 112, 54 138, 72 146 L108 146 C126 138, 135 112, 132 82 C130 46, 114 30, 90 30 C66 30, 50 46, 48 82 Z" fill="url(#vt-hijab)"/>

    <!-- Head & Face -->
    <g class="vt-head">
      <!-- Inner hijab cap -->
      <path d="M56 76 C56 48, 71 38, 90 38 C109 38, 124 48, 124 76 C124 98, 110 114, 90 114 C70 114, 56 98, 56 76 Z" fill="#0d5466"/>
      <!-- Face oval -->
      <path d="M62 76 C62 56, 74 47, 90 47 C106 47, 118 56, 118 76 C118 96, 105 110, 90 110 C75 110, 62 96, 62 76 Z" fill="url(#vt-skin)"/>
      <!-- Hijab front folds framing face neatly -->
      <path d="M55 72 C57 52, 72 42, 90 42 C108 42, 123 52, 125 72 C121 57, 107 50, 90 50 C73 50, 59 57, 55 72 Z" fill="#2cc2b8" opacity="0.85"/>
      <path d="M55 76 C56 105, 70 124, 90 128 C110 124, 124 105, 125 76 C120 96, 106 111, 90 111 C74 111, 60 96, 55 76 Z" fill="url(#vt-hijab)"/>

      <!-- Eyebrows -->
      <path d="M71 67 Q77 63 83 66" fill="none" stroke="#3b261d" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M97 66 Q103 63 109 67" fill="none" stroke="#3b261d" stroke-width="2.2" stroke-linecap="round"/>

      <!-- Eyes with blink group -->
      <g class="vt-eyes">
        <ellipse cx="77" cy="76" rx="4.2" ry="4.5" fill="#ffffff"/>
        <ellipse cx="103" cy="76" rx="4.2" ry="4.5" fill="#ffffff"/>
        <circle cx="77.5" cy="76.2" r="2.6" fill="#251a16"/>
        <circle cx="102.5" cy="76.2" r="2.6" fill="#251a16"/>
        <circle cx="78.4" cy="75" r="0.9" fill="#ffffff"/>
        <circle cx="103.4" cy="75" r="0.9" fill="#ffffff"/>
      </g>

      <!-- Gentle rosy cheeks -->
      <ellipse cx="69" cy="86" rx="4.5" ry="2.4" fill="#e58d7a" opacity="0.35"/>
      <ellipse cx="111" cy="86" rx="4.5" ry="2.4" fill="#e58d7a" opacity="0.35"/>

      <!-- Nose -->
      <path d="M90 77 Q88 84 91 86" fill="none" stroke="#cf9670" stroke-width="1.6" stroke-linecap="round"/>

      <!-- Mouth (idle smile vs speaking animated mouth) -->
      <path class="vt-mouth-smile" d="M81 94 Q90 101 99 94" fill="none" stroke="#9e4d46" stroke-width="2.3" stroke-linecap="round"/>
      <ellipse class="vt-mouth-talk" cx="90" cy="95" rx="5.5" ry="3.6" fill="#8f3936"/>
    </g>

    <!-- Articulated Guiding Arm & Hand -->
    <g class="vt-arm">
      <path d="M133 136 Q150 124 148 103" fill="none" stroke="#ffffff" stroke-width="11" stroke-linecap="round"/>
      <path d="M133 136 Q150 124 148 103" fill="none" stroke="#cfe3ec" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="148" cy="99" r="6.2" fill="url(#vt-skin)"/>
      ${mood === 'hint' ? '<circle cx="148" cy="83" r="6" fill="#efbc65" opacity="0.9"/><path d="M148 75 v-5 M141 78 l-4 -3 M155 78 l4 -3" stroke="#efbc65" stroke-width="2" stroke-linecap="round"/>' : ''}
      ${mood === 'celebrate' ? '<path d="M148 76 l3 6 6 1 -4 4 1 6 -6-3 -6 3 1-6 -4-4 6-1z" fill="#efbc65"/>' : ''}
    </g>
  </svg>`;
}

export function getContextualTeacherData({ route, id, gameIdx, lessonDoneFn, profileObj, quizResultObj }) {
  const i = Number(id);
  const j = Number(gameIdx);

  if (!route) {
    return {
      mood: 'idle',
      title: 'مرشدتك العلمية',
      clip: 'welcome',
      message: WELCOME_SPEECH,
      hint: 'ابدأ بالمحطة الأولى «أعماق الضغط»، وتوقّع قبل أن تجرّب في المختبر!'
    };
  }
  if (route === 'lesson' && lessons[i]) {
    if (lessonDoneFn(profileObj, i)) {
      return {
        mood: 'celebrate',
        title: 'تهنئة بإنجاز الدرس',
        clip: 'lesson-done',
        message: `أحسنت يا بطل! أتممت ${lessons[i].title} بنجاح. يمكنك طباعة شهادتك أو الانتقال إلى المحطة التالية.`,
        hint: lessons[i].help
      };
    }
    return {
      mood: 'idle',
      title: `مرشدتك في ${lessons[i].station}`,
      clip: `intro-${i}`,
      message: `${lessons[i].hook}`,
      hint: lessons[i].help
    };
  }
  if (route === 'labs' && lessons[i]) {
    return {
      mood: 'idle',
      title: `تعليمات ${lessons[i].lab}`,
      clip: `lab-${i}`,
      message: lessons[i].steps,
      hint: lessons[i].help
    };
  }
  if (route === 'play' && lessons[i]) {
    return {
      mood: 'idle',
      title: 'مرشدتك في التحدّي',
      clip: `game-${i}-${j}`,
      message:
        i === 2 && j === 1
          ? 'صمّم هيكل قاربك، ثم أضف القطع واحدة تلو الأخرى وراقب خط الماء والغمر قبل تسرّب الماء!'
          : 'اقرأ المعطيات الفيزيائية بدقة، واستخدم التلميح متى احتجت إليه.',
      hint: lessons[i].help
    };
  }
  if (route === 'quiz' && quizResultObj) {
    return {
      mood: quizResultObj.passed ? 'celebrate' : 'hint',
      title: quizResultObj.passed ? 'نتيجة مشرّفة!' : 'فرصة للمراجعة',
      clip: quizResultObj.passed ? 'correct' : 'wrong',
      message: quizResultObj.passed
        ? `مبارك! حققت ${quizResultObj.score}% واجتزت التقويم بنجاح.`
        : `حصلت على ${quizResultObj.score}%. راجع التفسير العلمي أسفل كل سؤال وجرّب المختبر لتثبيت الفهم.`,
      hint: 'راجع الأهداف التي لم تكتمل وتدرّب عليها في المختبر الافتراضي.'
    };
  }
  return {
    mood: 'idle',
    title: 'مرشدتك العلمية',
    clip: 'welcome',
    message: WELCOME_SPEECH,
    hint: 'ثبّت متغيرًا واحدًا عند القياس، وسجّل ثلاث قراءات متتالية في المختبر لاكتشاف العلاقة.'
  };
}
