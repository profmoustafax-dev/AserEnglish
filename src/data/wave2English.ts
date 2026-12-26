import type { ParagraphItem, RewriteItem } from '../types/english';

/**
 * Wave 2 MOE English Expansion — Model 3 Q7 Official Blog Post + 10 Verbatim MOE Rewrites (Models 1–11).
 * Mapped cleanly to E10 (Third Conditional), E11 (Future Passive), E13 (Reported Speech), E16 (Although), E17 (Blog Post).
 */
export const WAVE2_BLOG_POST: ParagraphItem = {
  id: 'wave2-blog-post-m3-q7',
  sourceModel: 'Model 3 · Q7',
  isUnseenClone: false,
  format: 'Blog Post',
  topic: 'Your screen time habits and goals',
  targetWords: 110,
  requiredKeywords: [
    ['screen', 'phone', 'smartphone', 'laptop'],
    ['habit', 'habits', 'daily', 'hours', 'study'],
    ['goal', 'goals', 'reduce', 'plan', 'balance'],
  ],
  linkingWords: ['however', 'therefore', 'instead', 'also', 'while'],
  starterFrames: [
    'Welcome to my blog! Today, I want to share my screen time habits and future goals.',
    'However, I recently noticed that spending too much time on social media...',
    'Therefore, my main goal is to reduce my daily screen time...',
  ],
  modelParagraph:
    'Welcome to my blog! Today, I want to share my screen time habits and future goals. Like many students, I use my smartphone and laptop every day to study online, watch educational videos, and stay in touch with my friends. However, I recently noticed that spending too much time on social media makes me tired and wastes my study time. Therefore, my main goal is to reduce my daily screen time to two hours for entertainment. I plan to turn off notifications while studying and avoid using my phone an hour before bedtime. Instead, I will spend more time reading books, exercising in the park, and talking with my family.',
  maxMarks: 7,
};

export interface Wave2RewriteEntry {
  archetypeId: 'E10' | 'E11' | 'E13' | 'E16';
  item: RewriteItem;
}

export const WAVE2_REWRITES: Wave2RewriteEntry[] = [
  {
    archetypeId: 'E10',
    item: {
      id: 'wave2-rw-01',
      sourceModel: 'Model 1 · Q4.2',
      isUnseenClone: false,
      originalSentence: 'Salma was late so her mother was angry.',
      bracketCue: 'If',
      modelAnswer: "If Salma hadn't been late, her mother wouldn't have been angry.",
      acceptedAnswers: [
        "If Salma hadn't been late, her mother wouldn't have been angry.",
        'If Salma had not been late, her mother would not have been angry.',
        "If Salma hadn't been late, her mother would not have been angry.",
        "If Salma had not been late, her mother wouldn't have been angry.",
        "Salma's mother wouldn't have been angry if Salma hadn't been late.",
        "Salma's mother would not have been angry if Salma had not been late.",
        "Salma's mother wouldn't have been angry if she hadn't been late.",
        "Her mother wouldn't have been angry if Salma hadn't been late.",
        'Her mother would not have been angry if Salma had not been late.',
      ],
      fixHintAr: 'الحالة الشرطية الثالثة (ماضي تام عكس الواقع): If + had/hadn\'t + P.P., would/wouldn\'t have + P.P.',
      maxMarks: 1,
    },
  },
  {
    archetypeId: 'E10',
    item: {
      id: 'wave2-rw-02',
      sourceModel: 'Model 2 · Q4.1',
      isUnseenClone: false,
      originalSentence: "Huda didn't phone me so I didn't go out.",
      bracketCue: 'If ...',
      modelAnswer: 'If Huda had phoned me, I would have gone out.',
      acceptedAnswers: [
        'If Huda had phoned me, I would have gone out.',
        "If Huda had phoned me, I'd have gone out.",
        'I would have gone out if Huda had phoned me.',
        "I'd have gone out if Huda had phoned me.",
      ],
      fixHintAr: 'الجملة الأصلية ماضي بسيط منفي ← في الحالة الثالثة نحولها لإثبات: If Huda had phoned me, I would have gone out.',
      maxMarks: 1,
    },
  },
  {
    archetypeId: 'E10',
    item: {
      id: 'wave2-rw-03',
      sourceModel: 'Model 11 · Q4.2',
      isUnseenClone: false,
      originalSentence: "They lost the match because they didn't score one more goal.",
      bracketCue: 'If',
      modelAnswer: "If they had scored one more goal, they wouldn't have lost the match.",
      acceptedAnswers: [
        "If they had scored one more goal, they wouldn't have lost the match.",
        'If they had scored one more goal, they would not have lost the match.',
        "They wouldn't have lost the match if they had scored one more goal.",
        'They would not have lost the match if they had scored one more goal.',
      ],
      fixHintAr: 'السبب بعد because ييجي بعد If بصيغة had + P.P.، والنتيجة wouldn\'t have + P.P.',
      maxMarks: 1,
    },
  },
  {
    archetypeId: 'E13',
    item: {
      id: 'wave2-rw-04',
      sourceModel: 'Model 2 · Q4.3',
      isUnseenClone: false,
      originalSentence: 'Omar said, "I played football yesterday."',
      bracketCue: 'Omar said that ...',
      modelAnswer: 'Omar said that he had played football the day before.',
      acceptedAnswers: [
        'Omar said that he had played football the day before.',
        'Omar said that he had played football the previous day.',
        'Omar said that he played football the day before.',
        'Omar said that he played football the previous day.',
        'Omar said he had played football the day before.',
        'Omar said he had played football the previous day.',
        'Omar said he played football the day before.',
        'Omar said he played football the previous day.',
      ],
      fixHintAr: 'في الكلام غير المباشر: I ← he، والماضي البسيط played ← had played، و yesterday ← the day before / the previous day.',
      maxMarks: 1,
    },
  },
  {
    archetypeId: 'E13',
    item: {
      id: 'wave2-rw-05',
      sourceModel: 'Model 9 · Q4.1',
      isUnseenClone: false,
      originalSentence: 'Ayman said to Hamza, "I will give you the money you need."',
      bracketCue: 'told',
      modelAnswer: 'Ayman told Hamza that he would give him the money he needed.',
      acceptedAnswers: [
        'Ayman told Hamza that he would give him the money he needed.',
        'Ayman told Hamza that he would give him the money that he needed.',
        'Ayman told Hamza he would give him the money he needed.',
        'Ayman told Hamza he would give him the money that he needed.',
      ],
      fixHintAr: 'said to ← told (بدون to!)، و will ← would، و you ← him / he، و need ← needed.',
      maxMarks: 1,
    },
  },
  {
    archetypeId: 'E13',
    item: {
      id: 'wave2-rw-06',
      sourceModel: 'Model 10 · Q4.3',
      isUnseenClone: false,
      originalSentence: 'He said, "I\'m meeting her tomorrow."',
      bracketCue: 'the day after',
      modelAnswer: 'He said that he was meeting her the day after.',
      acceptedAnswers: [
        'He said that he was meeting her the day after.',
        'He said he was meeting her the day after.',
        'He said that he was meeting her the next day.',
        'He said he was meeting her the next day.',
        'He said that he was meeting her the following day.',
        'He said he was meeting her the following day.',
      ],
      fixHintAr: 'am meeting ← was meeting، و tomorrow ← the day after / the next day / the following day.',
      maxMarks: 1,
    },
  },
  {
    archetypeId: 'E11',
    item: {
      id: 'wave2-rw-07',
      sourceModel: 'Model 3 · Q4.1',
      isUnseenClone: false,
      originalSentence: 'The secretary will send the message to everyone next week.',
      bracketCue: 'be',
      modelAnswer: 'The message will be sent to everyone next week by the secretary.',
      acceptedAnswers: [
        'The message will be sent to everyone next week by the secretary.',
        'The message will be sent to everyone next week.',
        'The message will be sent to everyone by the secretary next week.',
        'The message will be sent by the secretary to everyone next week.',
        'Everyone will be sent the message next week by the secretary.',
        'Everyone will be sent the message next week.',
      ],
      fixHintAr: 'المبني للمجهول في المستقبل: المفعول + will be + التصريف الثالث (sent).',
      maxMarks: 1,
    },
  },
  {
    archetypeId: 'E11',
    item: {
      id: 'wave2-rw-08',
      sourceModel: 'Model 7 · Q4.2',
      isUnseenClone: false,
      originalSentence: 'Shady will wash the car.',
      bracketCue: 'by',
      modelAnswer: 'The car will be washed by Shady.',
      acceptedAnswers: ['The car will be washed by Shady.'],
      fixHintAr: 'ابدأ بالمفعول (The car) + will be + washed + by Shady.',
      maxMarks: 1,
    },
  },
  {
    archetypeId: 'E11',
    item: {
      id: 'wave2-rw-09',
      sourceModel: 'Model 11 · Q4.3',
      isUnseenClone: false,
      originalSentence: 'Schools will use robots to teach students in the future.',
      bracketCue: 'be',
      modelAnswer: 'Robots will be used by schools to teach students in the future.',
      acceptedAnswers: [
        'Robots will be used by schools to teach students in the future.',
        'Robots will be used to teach students in the future by schools.',
        'Robots will be used to teach students by schools in the future.',
        'Robots will be used to teach students in the future.',
        'In the future, robots will be used by schools to teach students.',
        'In the future, robots will be used to teach students.',
      ],
      fixHintAr: 'ابدأ بالمفعول (Robots) + will be + used (التصريف الثالث) وكمل الجملة.',
      maxMarks: 1,
    },
  },
  {
    archetypeId: 'E16',
    item: {
      id: 'wave2-rw-10',
      sourceModel: 'Model 8 · Q4.1',
      isUnseenClone: false,
      originalSentence: 'It was raining. We went outside.',
      bracketCue: 'Although',
      modelAnswer: 'Although it was raining, we went outside.',
      acceptedAnswers: [
        'Although it was raining, we went outside.',
        'We went outside although it was raining.',
        'We went outside, although it was raining.',
      ],
      fixHintAr: 'Although تربط جملتين متناقضتين بدون استخدام but أبداً!',
      maxMarks: 1,
    },
  },
];
