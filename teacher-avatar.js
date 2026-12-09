// Interactive Animated Veiled Science Teacher Character (مرشدتك العلمية / Science Mentor)
import { lessons } from './content.js';
import { EN_CONTENT } from './i18n.js';

export const WELCOME_SPEECH =
  'أهلًا بك يا بطل الفيزياء! أنا مرشدتك العلمية، وسأرافقك في رحلة مشوقة داخل عالم الموائع السكونية. استعد للتجارب والألعاب والاكتشافات المذهلة!';

export function teacherSvg(mood = 'idle', speaking = false, size = 112, lang = 'ar') {
  const cls = [
    'vt-svg',
    speaking ? 'is-speaking' : '',
    mood === 'celebrate' ? 'is-celebrating' : '',
    mood === 'hint' ? 'is-hinting' : ''
  ]
    .filter(Boolean)
    .join(' ');

  const ariaLabel = lang === 'en'
    ? 'Virtual veiled science teacher wearing a white lab coat'
    : 'المعلمة الافتراضية المحجبة بمعطف المختبر الأبيض';

  return `
  <svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 180 180" role="img" aria-label="${ariaLabel}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="vt-bg" cx="50%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#38BDF8"/>
        <stop offset="100%" stop-color="#0C4A6E"/>
      </radialGradient>
      <linearGradient id="vt-hijab" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#2DD4BF"/>
        <stop offset="55%" stop-color="#0D9488"/>
        <stop offset="100%" stop-color="#0F766E"/>
      </linearGradient>
      <linearGradient id="vt-coat" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="100%" stop-color="#E0F2FE"/>
      </linearGradient>
      <linearGradient id="vt-skin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f7d2b5"/>
        <stop offset="100%" stop-color="#eab894"/>
      </linearGradient>
    </defs>

    <circle cx="90" cy="90" r="84" fill="url(#vt-bg)" stroke="#2DD4BF" stroke-opacity="0.6" stroke-width="2.5"/>

    <g class="vt-torso">
      <path d="M36 168 C40 132, 60 120, 90 120 C120 120, 140 132, 144 168 Z" fill="url(#vt-coat)"/>
      <path d="M74 122 L90 150 L106 122 Z" fill="#0F766E"/>
      <path d="M68 122 L88 156 L77 166 L60 138 Z" fill="#F0F9FF" stroke="#BAE6FD" stroke-width="1"/>
      <path d="M112 122 L92 156 L103 166 L120 138 Z" fill="#F0F9FF" stroke="#BAE6FD" stroke-width="1"/>
      <rect x="108" y="138" width="18" height="12" rx="3" fill="#0C4A6E" stroke="#FBBF24" stroke-width="1.2"/>
      <circle cx="117" cy="144" r="2.8" fill="#2DD4BF"/>
    </g>

    <path d="M48 82 C45 112, 54 138, 72 146 L108 146 C126 138, 135 112, 132 82 C130 46, 114 30, 90 30 C66 30, 50 46, 48 82 Z" fill="url(#vt-hijab)"/>

    <g class="vt-head">
      <path d="M56 76 C56 48, 71 38, 90 38 C109 38, 124 48, 124 76 C124 98, 110 114, 90 114 C70 114, 56 98, 56 76 Z" fill="#0F766E"/>
      <path d="M62 76 C62 56, 74 47, 90 47 C106 47, 118 56, 118 76 C118 96, 105 110, 90 110 C75 110, 62 96, 62 76 Z" fill="url(#vt-skin)"/>
      <path d="M55 72 C57 52, 72 42, 90 42 C108 42, 123 52, 125 72 C121 57, 107 50, 90 50 C73 50, 59 57, 55 72 Z" fill="#2DD4BF" opacity="0.9"/>
      <path d="M55 76 C56 105, 70 124, 90 128 C110 124, 124 105, 125 76 C120 96, 106 111, 90 111 C74 111, 60 96, 55 76 Z" fill="url(#vt-hijab)"/>

      <path d="M71 67 Q77 63 83 66" fill="none" stroke="#3b261d" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M97 66 Q103 63 109 67" fill="none" stroke="#3b261d" stroke-width="2.2" stroke-linecap="round"/>

      <g class="vt-eyes">
        <ellipse cx="77" cy="76" rx="4.2" ry="4.5" fill="#ffffff"/>
        <ellipse cx="103" cy="76" rx="4.2" ry="4.5" fill="#ffffff"/>
        <circle cx="77.5" cy="76.2" r="2.6" fill="#251a16"/>
        <circle cx="102.5" cy="76.2" r="2.6" fill="#251a16"/>
        <circle cx="78.4" cy="75" r="0.9" fill="#ffffff"/>
        <circle cx="103.4" cy="75" r="0.9" fill="#ffffff"/>
      </g>

      <ellipse cx="69" cy="86" rx="4.5" ry="2.4" fill="#FDA4AF" opacity="0.45"/>
      <ellipse cx="111" cy="86" rx="4.5" ry="2.4" fill="#FDA4AF" opacity="0.45"/>

      <path d="M90 77 Q88 84 91 86" fill="none" stroke="#cf9670" stroke-width="1.6" stroke-linecap="round"/>

      <path class="vt-mouth-smile" d="M81 94 Q90 101 99 94" fill="none" stroke="#9e4d46" stroke-width="2.3" stroke-linecap="round"/>
      <ellipse class="vt-mouth-talk" cx="90" cy="95" rx="5.5" ry="3.6" fill="#8f3936"/>
    </g>

    <g class="vt-arm">
      <path d="M133 136 Q150 124 148 103" fill="none" stroke="#ffffff" stroke-width="11" stroke-linecap="round"/>
      <path d="M133 136 Q150 124 148 103" fill="none" stroke="#BAE6FD" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="148" cy="99" r="6.2" fill="url(#vt-skin)"/>
      ${mood === 'hint' ? '<circle cx="148" cy="83" r="6" fill="#FBBF24" opacity="0.95"/><path d="M148 75 v-5 M141 78 l-4 -3 M155 78 l4 -3" stroke="#FBBF24" stroke-width="2" stroke-linecap="round"/>' : ''}
      ${mood === 'celebrate' ? '<path d="M148 76 l3 6 6 1 -4 4 1 6 -6-3 -6 3 1-6 -4-4 6-1z" fill="#FBBF24"/>' : ''}
    </g>
  </svg>`;
}

export function getContextualTeacherData({ route, id, gameIdx, lessonDoneFn, profileObj, quizResultObj, lang = 'ar' }) {
  const i = Number(id);
  const j = Number(gameIdx);
  const isEn = lang === 'en';
  const lessonObj = lessons[i] ? (isEn ? EN_CONTENT.lessons[i] : lessons[i]) : null;

  if (!route) {
    return {
      mood: 'idle',
      title: isEn ? 'Science Mentor' : 'مرشدتك العلمية',
      clip: 'welcome',
      message: isEn ? EN_CONTENT.greeting : WELCOME_SPEECH,
      hint: isEn
        ? 'Start at Station 1 "Pressure Depths", and record a prediction before testing in the virtual lab!'
        : 'ابدأ بالمحطة الأولى «أعماق الضغط»، وتوقّع قبل أن تجرّب في المختبر!'
    };
  }
  if (route === 'lesson' && lessonObj) {
    if (lessonDoneFn(profileObj, i)) {
      return {
        mood: 'celebrate',
        title: isEn ? 'Lesson Completed!' : 'تهنئة بإنجاز الدرس',
        clip: 'lesson-done',
        message: isEn
          ? `Well done! You completed "${lessonObj.title}" successfully. Print your certificate or head to the next station.`
          : `أحسنت يا بطل! أتممت ${lessons[i].title} بنجاح. يمكنك طباعة شهادتك أو الانتقال إلى المحطة التالية.`,
        hint: lessonObj.help
      };
    }
    return {
      mood: 'idle',
      title: isEn ? `Guide · ${lessonObj.station}` : `مرشدتك في ${lessons[i].station}`,
      clip: `intro-${i}`,
      message: lessonObj.hook,
      hint: lessonObj.help
    };
  }
  if (route === 'labs' && lessonObj) {
    return {
      mood: 'idle',
      title: isEn ? lessonObj.lab : `تعليمات ${lessons[i].lab}`,
      clip: `lab-${i}`,
      message: lessonObj.steps,
      hint: lessonObj.help
    };
  }
  if (route === 'play' && lessonObj) {
    return {
      mood: 'idle',
      title: isEn ? 'Challenge Mentor' : 'مرشدتك في التحدّي',
      clip: `game-${i}-${j}`,
      message:
        i === 2 && j === 1
          ? (isEn
              ? 'Shape your hull, load coins one by one, and watch the draft waterline before taking on water!'
              : 'صمّم هيكل قاربك، ثم أضف القطع واحدة تلو الأخرى وراقب خط الماء والغمر قبل تسرّب الماء!')
          : (isEn
              ? 'Read the physics quantities carefully and use the scientific hint whenever needed.'
              : 'اقرأ المعطيات الفيزيائية بدقة، واستخدم التلميح متى احتجت إليه.'),
      hint: lessonObj.help
    };
  }
  if (route === 'quiz' && quizResultObj) {
    return {
      mood: quizResultObj.passed ? 'celebrate' : 'hint',
      title: quizResultObj.passed
        ? (isEn ? 'Honors Result!' : 'نتيجة مشرّفة!')
        : (isEn ? 'Time to Review' : 'فرصة للمراجعة'),
      clip: quizResultObj.passed ? 'correct' : 'wrong',
      message: quizResultObj.passed
        ? (isEn
            ? `Congratulations! You scored ${quizResultObj.score}% and passed this assessment.`
            : `مبارك! حققت ${quizResultObj.score}% واجتزت التقويم بنجاح.`)
        : (isEn
            ? `You scored ${quizResultObj.score}%. Review the scientific explanation below each item and practice in the virtual lab.`
            : `حصلت على ${quizResultObj.score}%. راجع التفسير العلمي أسفل كل سؤال وجرّب المختبر لتثبيت الفهم.`),
      hint: isEn
        ? 'Review any missed learning goals and experiment inside the virtual physics lab.'
        : 'راجع الأهداف التي لم تكتمل وتدرّب عليها في المختبر الافتراضي.'
    };
  }
  return {
    mood: 'idle',
    title: isEn ? 'Science Mentor' : 'مرشدتك العلمية',
    clip: 'welcome',
    message: isEn ? EN_CONTENT.greeting : WELCOME_SPEECH,
    hint: isEn
      ? 'Keep one variable constant while measuring, and record 3 trials in the lab to uncover the physics law.'
      : 'ثبّت متغيرًا واحدًا عند القياس، وسجّل ثلاث قراءات متتالية في المختبر لاكتشاف العلاقة.'
  };
}
