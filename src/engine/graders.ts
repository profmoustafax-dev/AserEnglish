import {
  ClozeItem,
  ComprehensionOpenQ,
  CorrectFormItem,
  DialogueItem,
  DialogueTurn,
  ExamSectionId,
  MirrorExamResult,
  ParagraphItem,
  RewriteItem,
  SealedMirrorExam,
  VocabMcqItem,
} from '../types/english';
import { ARCHETYPES } from '../data/index';

const CONTRACTION_MAP: Array<[RegExp, string]> = [
  [/\bdon'?t\b/g, 'do not'],
  [/\bdoesn'?t\b/g, 'does not'],
  [/\bdidn'?t\b/g, 'did not'],
  [/\bhaven'?t\b/g, 'have not'],
  [/\bhasn'?t\b/g, 'has not'],
  [/\bhadn'?t\b/g, 'had not'],
  [/\bwouldn'?t\b/g, 'would not'],
  [/\bshouldn'?t\b/g, 'should not'],
  [/\bmustn'?t\b/g, 'must not'],
  [/\bcan'?t\b/g, 'cannot'],
  [/\bwon'?t\b/g, 'will not'],
  [/\bisn'?t\b/g, 'is not'],
  [/\baren'?t\b/g, 'are not'],
  [/\bwasn'?t\b/g, 'was not'],
  [/\bweren'?t\b/g, 'were not'],
  [/\bi'?m\b/g, 'i am'],
  [/\bi'?d\b/g, 'i would'],
  [/\bi'?ll\b/g, 'i will'],
  [/\bi'?ve\b/g, 'i have'],
  [/\byou'?re\b/g, 'you are'],
  [/\bwe'?ll\b/g, 'we will'],
  [/\bwe'?re\b/g, 'we are'],
  [/\bit'?s\b/g, 'it is'],
  [/\bthat'?s\b/g, 'that is'],
  [/\bwhat'?s\b/g, 'what is'],
  [/\bhe'?s\b/g, 'he is'],
  [/\bshe'?s\b/g, 'she is'],
];

export function normalizeEnglish(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/(\d),(\d)/g, '$1$2') // 5,000 -> 5000
    .trim();

  for (const [pattern, replacement] of CONTRACTION_MAP) {
    s = s.replace(pattern, replacement);
  }

  return s
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function countWords(text: string): number {
  const cleaned = (text || '').trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export interface GradeFeedback {
  earned: number;
  max: number;
  isCorrect: boolean;
  trapId?: string;
  feedbackAr: string;
}

export function gradeDialogueBlank(turn: DialogueTurn, rawInput: string): GradeFeedback {
  const max = 1;
  const norm = normalizeEnglish(rawInput);
  if (!norm) {
    return {
      earned: 0,
      max,
      isCorrect: false,
      trapId: 'blank_answer',
      feedbackAr: 'الخانة فاضية يا آسر. بص على السطر اللي تحت الفراغ واكتب سؤال أو رد مناسب.',
    };
  }

  const accepted = (turn.acceptedAnswers ?? []).map(normalizeEnglish);
  if (turn.modelAnswer) {
    accepted.push(normalizeEnglish(turn.modelAnswer));
  }

  if (accepted.includes(norm)) {
    return {
      earned: 1,
      max,
      isCorrect: true,
      feedbackAr: 'درجة كاملة يا آسر. الصياغة والـ Auxiliary في مكانهم الصح بالضبط.',
    };
  }

  // Flexible semantic equivalence for valid Dialogue answers
  if (turn.isQuestion) {
    const startsWithAuxOrWh =
      /^(what|where|when|why|how|which|who|is|are|do|does|did|have|has|can|may|could|will|would|shall)\b/.test(norm);
    const hasAux = /\b(is|are|do|does|did|have|has|can|may|could|will|would|shall)\b/.test(norm);

    if (startsWithAuxOrWh && !hasAux) {
      return {
        earned: 0,
        max,
        isCorrect: false,
        trapId: 'missing_aux',
        feedbackAr: 'الفكرة قريبة، بس نسيت الـ Auxiliary Verb قبل الـ Subject! طبّق: Wh-word + Aux + Subject + Inf.',
      };
    }

    // Check high token overlap with any accepted question when structure is valid
    const inputWords = new Set(norm.split(' '));
    for (const acc of accepted) {
      const accWords = acc.split(' ').filter((w) => w.length > 1);
      if (accWords.length === 0) continue;
      const matched = accWords.filter((w) => inputWords.has(w)).length;
      if (startsWithAuxOrWh && hasAux && matched / accWords.length >= 0.72) {
        return {
          earned: 1,
          max,
          isCorrect: true,
          feedbackAr: 'درجة كاملة يا آسر. سؤال سليم ومطابق للسطر اللي تحته.',
        };
      }
    }
  } else {
    // Non-question turn: check strong keyword overlap with accepted keys
    const inputWords = new Set(norm.split(' '));
    for (const acc of accepted) {
      const accWords = acc.split(' ').filter((w) => w.length > 2);
      if (accWords.length === 0) continue;
      const matched = accWords.filter((w) => inputWords.has(w)).length;
      if (matched / accWords.length >= 0.75) {
        return {
          earned: 1,
          max,
          isCorrect: true,
          feedbackAr: 'درجة كاملة يا آسر. رد طبيعي ومضبوط على الموقف.',
        };
      }
    }
  }

  return {
    earned: 0,
    max,
    isCorrect: false,
    trapId: turn.trapRule || 'dialogue_mismatch',
    feedbackAr:
      turn.hintAr ||
      `راجع السطر اللي تحت الفراغ وقارنه بالصياغة النموذجية: "${turn.modelAnswer ?? ''}".`,
  };
}

export function gradeDialogueItem(
  item: DialogueItem,
  inputs: Record<string, string>,
): { earned: number; max: number; details: Record<string, GradeFeedback> } {
  const details: Record<string, GradeFeedback> = {};
  let earned = 0;
  let blankCount = 0;
  for (const turn of item.turns) {
    if (!turn.blankId) continue;
    blankCount += 1;
    const res = gradeDialogueBlank(turn, inputs[turn.blankId] || '');
    details[turn.blankId] = res;
    earned += res.earned;
  }
  const scale = blankCount > 0 ? item.maxMarks / blankCount : 1;
  return {
    earned: Math.round(earned * scale * 2) / 2,
    max: item.maxMarks,
    details,
  };
}

export function gradeClozeItem(
  item: ClozeItem,
  selections: Record<string, string>,
): { earned: number; max: number; details: Record<string, GradeFeedback> } {
  const blankIds = Object.keys(item.answers);
  const perBlank = blankIds.length > 0 ? item.maxMarks / blankIds.length : 1;
  const details: Record<string, GradeFeedback> = {};
  let earned = 0;

  for (const id of blankIds) {
    const picked = normalizeEnglish(selections[id] || '');
    const expected = normalizeEnglish(item.answers[id]);
    const ok = Boolean(picked && picked === expected);
    if (ok) earned += perBlank;
    details[id] = {
      earned: ok ? perBlank : 0,
      max: perBlank,
      isCorrect: ok,
      trapId: ok ? undefined : 'collocation_mismatch',
      feedbackAr: ok
        ? 'اختيار مظبوط.'
        : item.hintsAr[id] || `الكلمة الصح هنا هي "${item.answers[id]}".`,
    };
  }

  return {
    earned: Math.round(earned * 2) / 2,
    max: item.maxMarks,
    details,
  };
}

export function gradeVocabMcqItems(
  items: VocabMcqItem[],
  selections: Record<string, number | undefined>,
): { earned: number; max: number; details: Record<string, GradeFeedback> } {
  const details: Record<string, GradeFeedback> = {};
  let earned = 0;
  let max = 0;

  for (const q of items) {
    max += q.maxMarks;
    const chosen = selections[q.id];
    const ok = typeof chosen === 'number' && chosen === q.correctIndex;
    if (ok) earned += q.maxMarks;
    details[q.id] = {
      earned: ok ? q.maxMarks : 0,
      max: q.maxMarks,
      isCorrect: ok,
      trapId: ok ? undefined : 'vocab_mcq_trap',
      feedbackAr: ok ? 'ممتاز يا آسر — اختيار صح.' : q.trapExplanationAr,
    };
  }

  return {
    earned: Math.round(earned * 2) / 2,
    max: Math.round(max * 2) / 2,
    details,
  };
}

export function gradeOpenQuestion(q: ComprehensionOpenQ, rawInput: string): GradeFeedback {
  const norm = normalizeEnglish(rawInput);
  if (!norm || norm.length < 2) {
    return {
      earned: 0,
      max: q.maxMarks,
      isCorrect: false,
      trapId: 'blank_open_answer',
      feedbackAr: 'الخانة فاضية. اكتب إجابة واضحة ومختصرة من النص عشان تاخد الدرجة.',
    };
  }

  let matchedGroups = 0;
  for (const group of q.requiredKeywords) {
    const hit = group.some((kw) => norm.includes(normalizeEnglish(kw)));
    if (hit) matchedGroups += 1;
  }

  if (matchedGroups >= q.minGroupsForFull) {
    return {
      earned: q.maxMarks,
      max: q.maxMarks,
      isCorrect: true,
      feedbackAr: 'درجة كاملة يا آسر. الفكرة الأساسية وصلت بوضوح من غير تعقيد.',
    };
  }

  if (matchedGroups > 0 && q.minGroupsForFull > 1) {
    const partial = Math.round((q.maxMarks / 2) * 2) / 2;
    return {
      earned: partial,
      max: q.maxMarks,
      isCorrect: false,
      trapId: 'partial_open_answer',
      feedbackAr: `خدت ${partial} من ${q.maxMarks} لأنك جبت جزء من الفكرة! كمّل الجزء التاني: ${q.hintAr}`,
    };
  }

  return {
    earned: 0,
    max: q.maxMarks,
    isCorrect: false,
    trapId: 'missing_key_idea',
    feedbackAr: `${q.hintAr} قارن إجابتك بالـ Model Answer.`,
  };
}

export function gradeRewriteItem(item: RewriteItem, rawInput: string): GradeFeedback {
  const norm = normalizeEnglish(rawInput);
  if (!norm) {
    return {
      earned: 0,
      max: item.maxMarks,
      isCorrect: false,
      trapId: 'blank_rewrite',
      feedbackAr: 'الخانة فاضية يا آسر. أعد كتابة الجملة باستخدام الكلمة اللي بين القوسين.',
    };
  }

  const accepted = [
    ...item.acceptedAnswers.map(normalizeEnglish),
    normalizeEnglish(item.modelAnswer),
  ];

  if (accepted.includes(norm)) {
    return {
      earned: item.maxMarks,
      max: item.maxMarks,
      isCorrect: true,
      feedbackAr: 'درجة كاملة يا آسر! تحويل القاعدة والزمن مظبوط 100%.',
    };
  }

  // Check named Egyptian exam traps
  for (const trap of item.trapPatterns ?? []) {
    const rx = new RegExp(trap.regex, 'i');
    if (rx.test(rawInput) || rx.test(norm)) {
      return {
        earned: 0,
        max: item.maxMarks,
        isCorrect: false,
        trapId: trap.trapId,
        feedbackAr: trap.feedbackAr,
      };
    }
  }

  // Partial credit check (0.5m) if cue word used and >65% word match
  const modelWords = normalizeEnglish(item.modelAnswer).split(' ');
  const inputSet = new Set(norm.split(' '));
  const overlap = modelWords.filter((w) => inputSet.has(w)).length / Math.max(1, modelWords.length);
  const cueNorm = normalizeEnglish(item.bracketCue);
  if (overlap >= 0.72 && (!cueNorm || norm.includes(cueNorm.split(' ')[0]))) {
    const partial = 0.5;
    return {
      earned: partial,
      max: item.maxMarks,
      isCorrect: false,
      trapId: 'rewrite_minor_slip',
      feedbackAr: `خدت 0.5 درجة لأن الهيكل قريب، بس فيه تفصيلة صغيرة في الزمن أو الضمير. ${item.fixHintAr}`,
    };
  }

  return {
    earned: 0,
    max: item.maxMarks,
    isCorrect: false,
    trapId: 'rewrite_structure_error',
    feedbackAr: item.fixHintAr,
  };
}

export function gradeCorrectFormItem(item: CorrectFormItem, rawInput: string): GradeFeedback {
  const norm = normalizeEnglish(rawInput);
  if (!norm) {
    return {
      earned: 0,
      max: item.maxMarks,
      isCorrect: false,
      trapId: 'blank_correct_form',
      feedbackAr: 'الخانة فاضية يا آسر. بص على الـ Signal Word واكتب التصحيح الصح.',
    };
  }

  const accepted = [
    ...item.acceptedAnswers.map(normalizeEnglish),
    normalizeEnglish(item.modelAnswer),
  ];

  if (accepted.includes(norm)) {
    return {
      earned: item.maxMarks,
      max: item.maxMarks,
      isCorrect: true,
      feedbackAr: 'ممتاز يا آسر — درجة كاملة. لقطت الـ Signal Word صح.',
    };
  }

  for (const trap of item.trapPatterns ?? []) {
    if (normalizeEnglish(trap.wrongForm) === norm) {
      return {
        earned: 0,
        max: item.maxMarks,
        isCorrect: false,
        trapId: trap.trapId,
        feedbackAr: trap.feedbackAr,
      };
    }
  }

  return {
    earned: 0,
    max: item.maxMarks,
    isCorrect: false,
    trapId: 'correct_form_error',
    feedbackAr: item.fixHintAr,
  };
}

export interface ParagraphRubricResult extends GradeFeedback {
  wordCount: number;
  checklist: {
    hasTopicSentence: boolean;
    hasEnoughWords: boolean;
    hasLinkingWords: boolean;
    hasClosingSignal: boolean;
    ideasCovered: number;
    ideasTotal: number;
  };
}

export function gradeParagraphItem(item: ParagraphItem, rawText: string): ParagraphRubricResult {
  const text = (rawText || '').trim();
  const wordCount = countWords(text);
  const norm = normalizeEnglish(text);

  if (wordCount === 0) {
    return {
      earned: 0,
      max: item.maxMarks,
      isCorrect: false,
      wordCount: 0,
      trapId: 'blank_paragraph',
      feedbackAr: 'البراجراف فاضي يا آسر (0 / 6). اكتب 110 كلمة على الأقل باستخدام الهيكل الرباعي.',
      checklist: {
        hasTopicSentence: false,
        hasEnoughWords: false,
        hasLinkingWords: false,
        hasClosingSignal: false,
        ideasCovered: 0,
        ideasTotal: item.requiredKeywords.length,
      },
    };
  }

  // Strictly refuse tiny fragments (<15 words) from earning bogus credit
  if (wordCount < 15) {
    return {
      earned: 0,
      max: item.maxMarks,
      isCorrect: false,
      wordCount,
      trapId: 'too_short_paragraph',
      feedbackAr: `كتبت ${wordCount} كلمة بس — ده أقل بكتير من الحد الأدنى (110 words). كمّل البلوكات الأربعة.`,
      checklist: {
        hasTopicSentence: wordCount >= 8,
        hasEnoughWords: false,
        hasLinkingWords: false,
        hasClosingSignal: false,
        ideasCovered: 0,
        ideasTotal: item.requiredKeywords.length,
      },
    };
  }

  const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.length > 4);
  const hasTopicSentence = sentences.length >= 1 && countWords(sentences[0]) >= 6;
  const hasEnoughWords = wordCount >= 95;

  const commonLinkers = [
    'however', 'moreover', 'therefore', 'instead', 'also', 'while', 'because',
    'in short', 'to sum up', 'in conclusion', 'finally', 'first', 'second',
    'in my opinion', 'for example', 'such as', 'one day', 'after', 'usually',
  ];
  const matchedLinkers = commonLinkers.filter((l) => norm.includes(l));
  const hasLinkingWords = matchedLinkers.length >= 2;
  const hasClosingSignal =
    /\b(in short|to sum up|in conclusion|finally|therefore|in my opinion|i think|she learned|we learn)\b/.test(norm) ||
    sentences.length >= 6;

  let ideasCovered = 0;
  for (const group of item.requiredKeywords) {
    if (group.some((kw) => norm.includes(normalizeEnglish(kw)))) {
      ideasCovered += 1;
    }
  }

  // 4 official rubric buckets summing to 6.0 marks:
  // 1) Word Count (max 2.0m)
  let lengthScore = 0;
  if (wordCount >= 100) lengthScore = 2.0;
  else if (wordCount >= 75) lengthScore = 1.5;
  else if (wordCount >= 50) lengthScore = 1.0;
  else if (wordCount >= 25) lengthScore = 0.5;

  // 2) Topic Ideas (max 2.0m)
  const ideaRatio = item.requiredKeywords.length > 0 ? ideasCovered / item.requiredKeywords.length : 1;
  const ideaScore = Math.round(ideaRatio * 4) / 2; // 0, 0.5, 1.0, 1.5, 2.0

  // 3) Organization & Linkers (max 1.0m)
  const orgScore = (hasTopicSentence ? 0.5 : 0) + (hasLinkingWords ? 0.5 : 0);

  // 4) Sentence Craft & Closing (max 1.0m)
  const capitalizedStarts = sentences.filter((s) => /^[A-Z]/.test(s)).length;
  const craftScore =
    (sentences.length >= 5 && capitalizedStarts / Math.max(1, sentences.length) >= 0.7 ? 0.5 : 0) +
    (hasClosingSignal ? 0.5 : 0);

  const earned = Math.min(item.maxMarks, Math.round((lengthScore + ideaScore + orgScore + craftScore) * 2) / 2);
  const isCorrect = earned >= 4.5;

  let feedbackAr = '';
  if (earned >= 5.5) {
    feedbackAr = `عاش يا آسر! جبت ${earned} / ${item.maxMarks} بـ ${wordCount} كلمة وهيكل متماسك و Linking Words قوية.`;
  } else if (wordCount < 100) {
    feedbackAr = `خدت ${earned} / ${item.maxMarks} عشان الأفكار صح، بس عدد الكلمات ${wordCount} كلمة. زوّد جملتين عشان تقفل الـ 110 words!`;
  } else if (!hasLinkingWords) {
    feedbackAr = `خدت ${earned} / ${item.maxMarks} وطول البراجراف ممتاز (${wordCount} كلمة). اربط الجمل بـ However و Therefore و In short عشان تقفل الدرجة.`;
  } else {
    feedbackAr = `خدت ${earned} / ${item.maxMarks}. قارن أفكارك بالـ Model Paragraph عشان تضمن كل تفاصيل الموضوع.`;
  }

  return {
    earned,
    max: item.maxMarks,
    isCorrect,
    wordCount,
    feedbackAr,
    checklist: {
      hasTopicSentence,
      hasEnoughWords,
      hasLinkingWords,
      hasClosingSignal,
      ideasCovered,
      ideasTotal: item.requiredKeywords.length,
    },
  };
}

export interface MirrorSubmission {
  q1Vocab: Record<string, number | undefined>;
  q2Mcq: Record<string, number | undefined>;
  q2Open: Record<string, string>;
  q3Mcq: Record<string, number | undefined>;
  q3Open: Record<string, string>;
  q4Rewrite: Record<string, string>;
  q5CorrectForm: Record<string, string>;
  q6Dialogue: Record<string, string>;
  q7Paragraph: string;
}

export function createEmptyMirrorSubmission(): MirrorSubmission {
  return {
    q1Vocab: {},
    q2Mcq: {},
    q2Open: {},
    q3Mcq: {},
    q3Open: {},
    q4Rewrite: {},
    q5CorrectForm: {},
    q6Dialogue: {},
    q7Paragraph: '',
  };
}

export function gradeSealedMirrorExam(
  exam: SealedMirrorExam,
  submission: MirrorSubmission,
): MirrorExamResult {
  // Q1 Vocab (2.5m)
  const q1 = gradeVocabMcqItems(exam.q1Vocab, submission.q1Vocab);

  // Q2 Reading (6.0m)
  let q2Earned = 0;
  for (const mcq of exam.q2Reading.mcqQuestions) {
    if (submission.q2Mcq[mcq.id] === mcq.correctIndex) q2Earned += mcq.maxMarks;
  }
  for (const oq of exam.q2Reading.openQuestions) {
    q2Earned += gradeOpenQuestion(oq, submission.q2Open[oq.id] || '').earned;
  }

  // Q3 Story (4.0m)
  let q3Earned = 0;
  for (const mcq of exam.q3Story.mcqQuestions) {
    if (submission.q3Mcq[mcq.id] === mcq.correctIndex) q3Earned += mcq.maxMarks;
  }
  for (const oq of exam.q3Story.openQuestions) {
    q3Earned += gradeOpenQuestion(oq, submission.q3Open[oq.id] || '').earned;
  }

  // Q4 Rewrite (4.5m)
  let q4Earned = 0;
  for (const rw of exam.q4Rewrite) {
    q4Earned += gradeRewriteItem(rw, submission.q4Rewrite[rw.id] || '').earned;
  }

  // Q5 Correct Form (3.0m)
  let q5Earned = 0;
  for (const cf of exam.q5CorrectForm) {
    q5Earned += gradeCorrectFormItem(cf, submission.q5CorrectForm[cf.id] || '').earned;
  }

  // Q6 Dialogue (4.0m)
  const q6 = gradeDialogueItem(exam.q6Dialogue, submission.q6Dialogue);

  // Q7 Paragraph (6.0m)
  const q7 = gradeParagraphItem(exam.q7Paragraph, submission.q7Paragraph);

  const sectionBreakdown: MirrorExamResult['sectionBreakdown'] = [
    { section: 'Q1', label: 'Vocabulary MCQ', earned: q1.earned, max: 2.5, archetypeIds: ['E04', 'E05', 'E03'] },
    { section: 'Q2', label: 'Reading Comprehension', earned: Math.round(q2Earned * 2) / 2, max: 6.0, archetypeIds: ['E06', 'E07'] },
    { section: 'Q3', label: 'Story: The School Garden', earned: Math.round(q3Earned * 2) / 2, max: 4.0, archetypeIds: ['E08', 'E09'] },
    { section: 'Q4', label: 'Rewrite Sentences', earned: Math.round(q4Earned * 2) / 2, max: 4.5, archetypeIds: ['E10', 'E11', 'E13', 'E16'] },
    { section: 'Q5', label: 'Correct Bracket Form', earned: Math.round(q5Earned * 2) / 2, max: 3.0, archetypeIds: ['E12', 'E14', 'E15'] },
    { section: 'Q6', label: 'Complete Dialogue', earned: q6.earned, max: 4.0, archetypeIds: ['E01', 'E02'] },
    { section: 'Q7', label: '110-Word Paragraph', earned: q7.earned, max: 6.0, archetypeIds: ['E17', 'E18'] },
  ];

  const earnedMarks = Math.round(sectionBreakdown.reduce((acc, s) => acc + s.earned, 0) * 2) / 2;
  const percentage = Math.round((earnedMarks / exam.totalMarks) * 100);

  // Compute ROI Debrief: ROI(a) = ((MaxMarks - EarnedMarks) * P(Appear)) / EstHoursToMastery
  const roiEntries: MirrorExamResult['roiDebrief'] = [];
  for (const sec of sectionBreakdown) {
    const missed = Math.round((sec.max - sec.earned) * 2) / 2;
    if (missed <= 0) continue;
    const primaryArch = ARCHETYPES.find((a) => a.id === sec.archetypeIds[0]);
    if (!primaryArch) continue;
    const roiScore = Number(((missed * primaryArch.appearProbability) / primaryArch.estHoursToMastery).toFixed(2));
    roiEntries.push({
      archetypeId: primaryArch.id,
      title: `${sec.section} · ${primaryArch.shortTitle}`,
      missedMarks: missed,
      roiScore,
      reason: `Recover +${missed.toFixed(1)}m in ~${primaryArch.estimatedMinutes} min (${roiScore} marks/hr)`,
    });
  }

  roiEntries.sort((a, b) => b.roiScore - a.roiScore);

  return {
    examId: exam.id,
    modelNumber: exam.modelNumber,
    completedAt: new Date().toISOString(),
    earnedMarks,
    totalMarks: exam.totalMarks,
    percentage,
    sectionBreakdown,
    roiDebrief: roiEntries,
  };
}
