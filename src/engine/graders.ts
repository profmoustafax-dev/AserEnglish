import {
  ClozeItem,
  ComprehensionOpenQ,
  CorrectFormItem,
  DialogueItem,
  DialogueTurn,
  MirrorExamResult,
  MirrorQuestionReviewItem,
  ParagraphItem,
  RewriteItem,
  SealedMirrorExam,
  VocabMcqItem,
} from '../types/english';
import { ARCHETYPES } from '../data/index';

const REGULAR_ED_ADJECTIVES = new Set([
  'tired', 'bored', 'interested', 'excited', 'stressed', 'relaxed', 'delighted',
  'depressed', 'confused', 'puzzled', 'frustrated', 'worried', 'scared', 'surprised',
  'amazed', 'pleased', 'satisfied', 'disappointed', 'married', 'closed', 'crowded',
  'used', 'located', 'situated', 'injured', 'damaged', 'fixed', 'mixed', 'advanced',
  'developed', 'complicated', 'dedicated', 'allowed', 'prohibited', 'banned',
  'required', 'expected', 'supposed', 'needed', 'called', 'named', 'filled', 'glued',
  'related', 'connected', 'concerned', 'based', 'combined', 'balanced', 'limited',
  'organized', 'prepared', 'selected', 'encouraged', 'inspired', 'respected',
  'valued', 'ashamed', 'afraid', 'educated', 'talented', 'gifted', 'skilled',
  'experienced', 'crowded', 'polluted', 'protected', 'endangered', 'ashamed',
]);

const HAS_PARTICIPLES_AND_ADVERBS = new Set([
  'just', 'already', 'never', 'ever', 'been', 'yet', 'recently', 'always',
  'got', 'gotten', 'had', 'done', 'made', 'gone', 'seen', 'taken', 'given',
  'known', 'written', 'read', 'won', 'lost', 'bought', 'sold', 'sent', 'built',
  'found', 'become', 'come', 'run', 'met', 'told', 'said', 'left', 'kept',
  'put', 'set', 'cut', 'hurt', 'felt', 'eaten', 'driven', 'broken', 'spoken',
  'chosen', 'forgotten', 'caught', 'brought', 'taught', 'thought', 'heard',
  'paid', 'spent', 'grown', 'shown', 'drawn', 'flown', 'swum', 'begun',
  'drunk', 'sung', 'rung', 'woken', 'worn', 'torn', 'hidden', 'bitten',
  'fallen', 'risen', 'shaken', 'stolen', 'thrown', 'blown', 'learnt', 'spent',
]);

const HAD_FOLLOWERS = new Set([
  'better', 'never', 'already', 'just', 'ever', 'been', 'had', 'done', 'gone',
  'seen', 'won', 'lost', 'caught', 'brought', 'sent', 'sold', 'told', 'bought',
  'made', 'taken', 'given', 'written', 'read', 'known', 'eaten', 'driven',
  'found', 'built', 'left', 'met', 'spoken', 'chosen', 'forgotten', 'begun',
  'grown', 'shown', 'paid', 'spent', 'felt', 'kept', 'heard', 'taught',
  'thought', 'got', 'gotten', 'run', 'come', 'become', 'swum', 'flown',
  'drawn', 'drunk', 'sung', 'woken', 'worn', 'torn', 'hidden', 'fallen',
  'risen', 'shaken', 'stolen', 'thrown', 'blown', 'learnt',
]);

const WOULD_FOLLOWERS = new Set([
  'like', 'love', 'rather', 'prefer', 'have', 'be', 'go', 'do', 'make', 'get',
  'take', 'give', 'come', 'see', 'win', 'lose', 'play', 'watch', 'help', 'send',
  'buy', 'visit', 'try', 'enjoy', 'succeed', 'avoid', 'pass', 'tell', 'say',
]);

function isLikelyPastParticipleForHas(word: string, pronoun: string): boolean {
  if (!word) return false;
  if (HAS_PARTICIPLES_AND_ADVERBS.has(word)) return true;
  if (/^[a-z]{3,}ed$/.test(word) && !REGULAR_ED_ADJECTIVES.has(word)) {
    // For "it's" / "that's" / "there's" / "what's", be conservative unless clearly active/intransitive
    if (pronoun === 'it' || pronoun === 'that' || pronoun === 'there' || pronoun === 'here' || pronoun === 'where') {
      return /^(rained|happened|arrived|started|stopped|changed|improved|worked|helped|cost|lasted|passed|failed|succeeded)$/.test(word);
    }
    return true;
  }
  return false;
}

function isLikelyHadForD(nextWord: string, afterNextWord: string, isInsideIfClause: boolean): boolean {
  if (!nextWord) return false;
  if (WOULD_FOLLOWERS.has(nextWord)) return false;
  if (nextWord === 'not') {
    if (WOULD_FOLLOWERS.has(afterNextWord)) return false;
    if (HAD_FOLLOWERS.has(afterNextWord) || /^[a-z]{3,}ed$/.test(afterNextWord)) return true;
    return isInsideIfClause;
  }
  if (HAD_FOLLOWERS.has(nextWord)) return true;
  if (/^[a-z]{3,}ed$/.test(nextWord)) return true;
  return isInsideIfClause;
}

const CONTRACTION_MAP: Array<[RegExp, string]> = [
  // Unambiguous negative n't contractions (allow optional apostrophe ONLY for forms that never collide with English words)
  [/\bdon'?t\b/g, 'do not'],
  [/\bdoesn'?t\b/g, 'does not'],
  [/\bdidn'?t\b/g, 'did not'],
  [/\bhaven'?t\b/g, 'have not'],
  [/\bhasn'?t\b/g, 'has not'],
  [/\bhadn'?t\b/g, 'had not'],
  [/\bwouldn'?t\b/g, 'would not'],
  [/\bshouldn'?t\b/g, 'should not'],
  [/\bcouldn'?t\b/g, 'could not'],
  [/\bmustn'?t\b/g, 'must not'],
  [/\bisn'?t\b/g, 'is not'],
  [/\baren'?t\b/g, 'are not'],
  [/\bwasn'?t\b/g, 'was not'],
  [/\bweren'?t\b/g, 'were not'],

  // Strict literal apostrophe required for contractions colliding with real words (cant/wont/well/were/ill/its/id/hell/shell/lets/etc.)
  [/\bcan't\b/g, 'cannot'],
  [/\bcan\s+not\b/g, 'cannot'],
  [/\bwon't\b/g, 'will not'],
  [/\blet's\b/g, 'let us'],

  [/\bi'm\b/g, 'i am'],
  [/\bi've\b/g, 'i have'],
  [/\bi'll\b/g, 'i will'],
  [/\byou're\b/g, 'you are'],
  [/\byou've\b/g, 'you have'],
  [/\byou'll\b/g, 'you will'],
  [/\bwe're\b/g, 'we are'],
  [/\bwe've\b/g, 'we have'],
  [/\bwe'll\b/g, 'we will'],
  [/\bthey're\b/g, 'they are'],
  [/\bthey've\b/g, 'they have'],
  [/\bthey'll\b/g, 'they will'],
  [/\bhe'll\b/g, 'he will'],
  [/\bshe'll\b/g, 'she will'],
  [/\bit'll\b/g, 'it will'],
];

export function normalizeEnglish(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/(\d),(\d)/g, '$1$2') // 5,000 -> 5000
    .trim();

  // Context-dependent 'd (had vs would) — requires literal apostrophe!
  s = s.replace(
    /(\bif\s+)?\b(i|you|he|she|it|we|they)'d\b(?:\s+([a-z]+))?(?:\s+([a-z]+))?/g,
    (match, ifPrefix: string | undefined, pron: string, w1: string | undefined, w2: string | undefined) => {
      const nextWord = w1 ?? '';
      const afterNext = w2 ?? '';
      const verb = isLikelyHadForD(nextWord, afterNext, Boolean(ifPrefix)) ? 'had' : 'would';
      const tail = (w1 ? ` ${w1}` : '') + (w2 ? ` ${w2}` : '');
      return `${ifPrefix ?? ''}${pron} ${verb}${tail}`;
    },
  );

  // Context-dependent 's (has vs is) — requires literal apostrophe!
  s = s.replace(
    /\b(he|she|it|that|what|there|here|where|who)'s\b(?:\s+([a-z]+))?/g,
    (_match, pron: string, w1: string | undefined) => {
      const nextWord = w1 ?? '';
      const verb = isLikelyPastParticipleForHas(nextWord, pron) ? 'has' : 'is';
      return `${pron} ${verb}${w1 ? ` ${w1}` : ''}`;
    },
  );

  for (const [pattern, replacement] of CONTRACTION_MAP) {
    s = s.replace(pattern, replacement);
  }

  return s
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesWholeWord(normalizedHaystack: string, keyword: string): boolean {
  const kw = normalizeEnglish(keyword);
  if (!kw || !normalizedHaystack) return false;
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i').test(normalizedHaystack);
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

// ==================== DIALOGUE STRUCTURAL GRADER ====================

const AUX_WORDS = new Set([
  'is', 'are', 'am', 'was', 'were',
  'do', 'does', 'did',
  'have', 'has', 'had',
  'can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might', 'must',
]);

const WH_WORDS = new Set([
  'what', 'where', 'when', 'why', 'how', 'which', 'who', 'whose', 'whom',
]);

const WHAT_NOUN_HEADS = new Set([
  'time', 'kind', 'type', 'sort', 'color', 'colour', 'size', 'price',
  'sport', 'hobby', 'habit', 'book', 'books', 'apps', 'app', 'day',
  'subject', 'subjects', 'language', 'place', 'job', 'career',
]);

const STOPWORDS = new Set([
  'a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'for', 'from', 'with', 'about', 'by', 'as',
  'it', 'this', 'that', 'these', 'those', 'and', 'or', 'please', 'very', 'really',
]);

type QuestionCategory =
  | 'YES_NO'
  | 'REASON'
  | 'PLACE'
  | 'TIME'
  | 'DURATION'
  | 'PRICE'
  | 'DISTANCE'
  | 'FREQUENCY'
  | 'MANNER'
  | 'WHAT'
  | 'WHICH'
  | 'WHO'
  | 'OTHER';

type AuxFamily = 'be' | 'do' | 'have' | 'modal' | 'none';

function getAuxFamily(aux: string | null): AuxFamily {
  if (!aux) return 'none';
  if (['is', 'are', 'am', 'was', 'were'].includes(aux)) return 'be';
  if (['do', 'does', 'did'].includes(aux)) return 'do';
  if (['have', 'has', 'had'].includes(aux)) return 'have';
  if (['can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might', 'must'].includes(aux)) return 'modal';
  return 'none';
}

interface ParsedQuestion {
  startsWithAuxOrWh: boolean;
  category: QuestionCategory;
  hasAux: boolean;
  auxWord: string | null;
  auxFamily: AuxFamily;
  hasProperInversion: boolean;
}

function parseQuestionStructure(norm: string): ParsedQuestion {
  const tokens = norm.split(' ').filter(Boolean);
  if (tokens.length === 0) {
    return {
      startsWithAuxOrWh: false,
      category: 'OTHER',
      hasAux: false,
      auxWord: null,
      auxFamily: 'none',
      hasProperInversion: false,
    };
  }

  const first = tokens[0];
  const second = tokens[1] ?? '';
  const third = tokens[2] ?? '';
  const foundAux = tokens.find((t) => AUX_WORDS.has(t)) ?? null;

  // Yes/No question: starts directly with an Auxiliary verb
  if (AUX_WORDS.has(first)) {
    return {
      startsWithAuxOrWh: true,
      category: 'YES_NO',
      hasAux: true,
      auxWord: first,
      auxFamily: getAuxFamily(first),
      hasProperInversion: tokens.length >= 2 && !AUX_WORDS.has(second),
    };
  }

  if (!WH_WORDS.has(first)) {
    return {
      startsWithAuxOrWh: false,
      category: 'OTHER',
      hasAux: Boolean(foundAux),
      auxWord: foundAux,
      auxFamily: getAuxFamily(foundAux),
      hasProperInversion: false,
    };
  }

  // Determine Wh-phrase length and semantic category
  let whLen = 1;
  let category: QuestionCategory = 'OTHER';

  if (first === 'why') {
    category = 'REASON';
  } else if (first === 'where') {
    category = 'PLACE';
  } else if (first === 'when') {
    category = 'TIME';
  } else if (first === 'who' || first === 'whose' || first === 'whom') {
    category = 'WHO';
  } else if (first === 'which') {
    category = 'WHICH';
    if (second && !AUX_WORDS.has(second)) whLen = 2;
  } else if (first === 'what') {
    if (second === 'time') {
      category = 'TIME';
      whLen = 2;
    } else if (second === 'is' && (tokens.includes('price') || tokens.includes('cost'))) {
      category = 'PRICE';
      whLen = 1;
    } else if (second && WHAT_NOUN_HEADS.has(second)) {
      category = 'WHAT';
      whLen = 2;
    } else {
      category = 'WHAT';
      whLen = 1;
    }
  } else if (first === 'how') {
    if (second === 'long') {
      category = 'DURATION';
      whLen = 2;
    } else if (second === 'much' && third === 'time') {
      category = 'DURATION';
      whLen = 3;
    } else if (second === 'many' && (third === 'hours' || third === 'minutes' || third === 'days')) {
      category = 'DURATION';
      whLen = 3;
    } else if (second === 'much') {
      category = 'PRICE';
      whLen = third && !AUX_WORDS.has(third) ? 3 : 2;
    } else if (second === 'many') {
      category = 'MANNER';
      whLen = third && !AUX_WORDS.has(third) ? 3 : 2;
    } else if (second === 'far') {
      category = 'DISTANCE';
      whLen = 2;
    } else if (second === 'often') {
      category = 'FREQUENCY';
      whLen = 2;
    } else {
      category = 'MANNER';
      whLen = 1;
    }
  }

  const tokenAfterWh = tokens[whLen] ?? '';
  const hasProperInversion = AUX_WORDS.has(tokenAfterWh);
  const effectiveAux = hasProperInversion ? tokenAfterWh : foundAux;

  return {
    startsWithAuxOrWh: true,
    category,
    hasAux: Boolean(effectiveAux),
    auxWord: effectiveAux,
    auxFamily: getAuxFamily(effectiveAux),
    hasProperInversion,
  };
}

function hasNegativePolarity(norm: string): boolean {
  return /\b(no|not|never|none|nothing|neither|cannot)\b/.test(norm);
}

function hasContradictoryAdjective(inputNorm: string, accNorm: string): boolean {
  const antonymPairs: Array<[string, string]> = [
    ['easy', 'difficult'],
    ['easy', 'hard'],
    ['yes', 'no'],
    ['near', 'far'],
    ['close', 'far'],
    ['cheap', 'expensive'],
    ['good', 'bad'],
    ['like', 'hate'],
  ];
  for (const [a, b] of antonymPairs) {
    const inA = matchesWholeWord(inputNorm, a);
    const inB = matchesWholeWord(inputNorm, b);
    const accA = matchesWholeWord(accNorm, a);
    const accB = matchesWholeWord(accNorm, b);
    if ((inA && accB && !inB && !accA) || (inB && accA && !inA && !accB)) {
      return true;
    }
  }
  return false;
}

function matchesOpenDialogueTemplate(template: 'past_time' | 'price', norm: string): boolean {
  if (!norm || hasNegativePolarity(norm)) return false;
  // Reject questions in reply blanks
  if (/^(what|where|when|why|how|which|who|is|are|do|does|did|can|could|will|would)\b/.test(norm)) {
    return false;
  }

  if (template === 'past_time') {
    if (/\b(tomorrow|next|will|going to)\b/.test(norm)) return false;
    return (
      /\byesterday\b/.test(norm) ||
      /\blast\s+(week|month|year|night|weekend|day|summer|winter|spring|autumn|friday|saturday|sunday|monday|tuesday|wednesday|thursday)\b/.test(norm) ||
      /\b(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten|few|several|couple\s+of)\s+(days?|weeks?|months?|years?)\s+ago\b/.test(norm) ||
      /\bin\s+(20\d\d|january|february|march|april|may|june|july|august|september|october|november|december)\b/.test(norm) ||
      /\bon\s+(friday|saturday|sunday|monday|tuesday|wednesday|thursday)\b/.test(norm) ||
      /\b(this\s+morning|earlier\s+today)\b/.test(norm)
    );
  }

  if (template === 'price') {
    const hasAmount =
      /\b\d{2,6}\b/.test(norm) ||
      /\b(hundred|thousand)\b/.test(norm);
    const hasCurrencyOrPriceCue =
      /\b(pounds?|egp|le|l\s*e|dollars?|euros?|costs?|price|is)\b/.test(norm);
    return hasAmount && hasCurrencyOrPriceCue;
  }

  return false;
}

export function gradeDialogueBlank(turn: DialogueTurn, rawInput: string): GradeFeedback {
  const max = 1;
  const rawNorm = normalizeEnglish(rawInput);
  if (!rawNorm) {
    return {
      earned: 0,
      max,
      isCorrect: false,
      trapId: 'blank_answer',
      feedbackAr: 'الخانة فاضية يا آسر. بص على السطر اللي تحت الفراغ واكتب سؤال أو رد مناسب.',
    };
  }

  // Strip optional official turn prefix if student typed it (e.g. "Reading! Why do you like reading?")
  const candidateNorms = [rawNorm];
  if (turn.prefix) {
    const prefNorm = normalizeEnglish(turn.prefix);
    if (prefNorm && rawNorm.startsWith(`${prefNorm} `)) {
      const stripped = rawNorm.slice(prefNorm.length).trim();
      if (stripped) candidateNorms.push(stripped);
    }
  }

  const accepted = Array.from(
    new Set(
      [
        ...(turn.acceptedAnswers ?? []).map(normalizeEnglish),
        ...(turn.modelAnswer ? [normalizeEnglish(turn.modelAnswer)] : []),
      ].filter(Boolean),
    ),
  );

  for (const norm of candidateNorms) {
    if (accepted.includes(norm)) {
      return {
        earned: 1,
        max,
        isCorrect: true,
        feedbackAr: 'درجة كاملة يا آسر. الصياغة والـ Auxiliary في مكانهم الصح بالضبط.',
      };
    }
  }

  const norm = candidateNorms[candidateNorms.length - 1];

  // Open-ended value templates (e.g. Model 14 Q6 past time / price)
  const effectiveTemplate =
    turn.openTemplate ??
    (turn.blankId === 'm14-d1' ? 'past_time' : turn.blankId === 'm14-d2' ? 'price' : undefined);

  if (!turn.isQuestion && effectiveTemplate) {
    for (const c of candidateNorms) {
      if (matchesOpenDialogueTemplate(effectiveTemplate, c)) {
        return {
          earned: 1,
          max,
          isCorrect: true,
          feedbackAr: 'درجة كاملة يا آسر. رد طبيعي ومضبوط على الموقف.',
        };
      }
    }
  }

  if (turn.isQuestion) {
    const parsedIn = parseQuestionStructure(norm);

    if (parsedIn.startsWithAuxOrWh && !parsedIn.hasAux) {
      return {
        earned: 0,
        max,
        isCorrect: false,
        trapId: 'missing_aux',
        feedbackAr: 'الفكرة قريبة، بس نسيت الـ Auxiliary Verb قبل الـ Subject! طبّق: Wh-word + Aux + Subject + Inf.',
      };
    }

    if (parsedIn.startsWithAuxOrWh && parsedIn.hasAux && !parsedIn.hasProperInversion) {
      return {
        earned: 0,
        max,
        isCorrect: false,
        trapId: 'wrong_word_order',
        feedbackAr: 'ترتيب السؤال غلط! لازم تحط الـ Auxiliary Verb قبل الـ Subject (مثلاً: What will the robot do? مش What the robot will do?).',
      };
    }

    const parsedAccepted = accepted.map((acc) => ({
      acc,
      parsed: parseQuestionStructure(acc),
    }));

    const allowedCategories = new Set(parsedAccepted.map((p) => p.parsed.category));
    if (!allowedCategories.has(parsedIn.category)) {
      return {
        earned: 0,
        max,
        isCorrect: false,
        trapId: 'wrong_wh_word',
        feedbackAr:
          turn.hintAr ||
          `أداة الاستفهام مش مطابقة للإجابة اللي تحت! راجع الصياغة النموذجية: "${turn.modelAnswer ?? ''}".`,
      };
    }

    // For Yes/No questions, ensure Auxiliary family matches (reject "Does it difficult?" for "Is it difficult?")
    if (parsedIn.category === 'YES_NO') {
      const allowedFamilies = new Set(
        parsedAccepted
          .filter((p) => p.parsed.category === 'YES_NO')
          .map((p) => p.parsed.auxFamily),
      );
      if (allowedFamilies.size > 0 && !allowedFamilies.has(parsedIn.auxFamily)) {
        return {
          earned: 0,
          max,
          isCorrect: false,
          trapId: 'wrong_aux_family',
          feedbackAr:
            turn.hintAr ||
            `الفعل المساعد (Auxiliary) مش مناسب هنا! راجع الإجابة اللي تحت: "${turn.modelAnswer ?? ''}".`,
        };
      }
    }

    // Semantic match ONLY against accepted answers with matching category + compatible aux + proper inversion
    const inputWords = new Set(norm.split(' ').filter(Boolean));
    for (const { acc, parsed } of parsedAccepted) {
      if (parsed.category !== parsedIn.category) continue;
      if (parsedIn.category === 'YES_NO' && parsed.auxFamily !== parsedIn.auxFamily) continue;
      if (hasNegativePolarity(norm) !== hasNegativePolarity(acc)) continue;
      if (hasContradictoryAdjective(norm, acc)) continue;

      const accWords = acc.split(' ').filter((w) => w.length > 1);
      if (accWords.length === 0) continue;
      const matched = accWords.filter((w) => inputWords.has(w)).length;
      const contentAcc = accWords.filter((w) => !STOPWORDS.has(w) && !AUX_WORDS.has(w) && !WH_WORDS.has(w));
      const contentMatched = contentAcc.filter((w) => inputWords.has(w)).length;
      const contentOk = contentAcc.length === 0 || contentMatched / contentAcc.length >= 0.65;

      if (parsedIn.hasProperInversion && matched / accWords.length >= 0.78 && contentOk) {
        return {
          earned: 1,
          max,
          isCorrect: true,
          feedbackAr: 'درجة كاملة يا آسر. سؤال سليم ومطابق للسطر اللي تحته.',
        };
      }
    }
  } else {
    // Non-question turn: enforce polarity + meaningful content overlap
    for (const cand of candidateNorms) {
      const inputNeg = hasNegativePolarity(cand);
      const inputWords = new Set(cand.split(' ').filter(Boolean));

      for (const acc of accepted) {
        const accNeg = hasNegativePolarity(acc);
        if (inputNeg !== accNeg) continue;
        if (hasContradictoryAdjective(cand, acc)) continue;

        const accWords = acc.split(' ').filter((w) => w.length > 2);
        if (accWords.length === 0) continue;
        const matched = accWords.filter((w) => inputWords.has(w)).length;
        const contentAcc = accWords.filter((w) => !STOPWORDS.has(w));
        const contentMatched = contentAcc.filter((w) => inputWords.has(w)).length;

        if (matched / accWords.length >= 0.75 && (contentAcc.length === 0 || contentMatched >= 1)) {
          return {
            earned: 1,
            max,
            isCorrect: true,
            feedbackAr: 'درجة كاملة يا آسر. رد طبيعي ومضبوط على الموقف.',
          };
        }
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

const NEGATIVE_OPINION_TOKENS = new Set(['no', 'not', 'should not', 'do not', 'disagree', 'never']);
const POSITIVE_OPINION_TOKENS = new Set(['yes', 'agree', 'of course', 'sure', 'certainly', 'definitely', 'i think so', 'i do']);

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

  // Guard opinion polarity contradictions (e.g. answering "Yes..." to a "No..." required question)
  for (const group of q.requiredKeywords) {
    const normGroup = group.map(normalizeEnglish);
    const isNegOnlyGroup = normGroup.length > 0 && normGroup.every((kw) => NEGATIVE_OPINION_TOKENS.has(kw));
    const isPosOnlyGroup = normGroup.length > 0 && normGroup.every((kw) => POSITIVE_OPINION_TOKENS.has(kw));

    if (isNegOnlyGroup && /^\byes\b/.test(norm) && !hasNegativePolarity(norm)) {
      return {
        earned: 0,
        max: q.maxMarks,
        isCorrect: false,
        trapId: 'wrong_opinion_polarity',
        feedbackAr: `${q.hintAr} قارن إجابتك بالـ Model Answer.`,
      };
    }
    if (isPosOnlyGroup && /^\bno\b/.test(norm) && !/\b(yes|agree|of course|sure|certainly)\b/.test(norm)) {
      return {
        earned: 0,
        max: q.maxMarks,
        isCorrect: false,
        trapId: 'wrong_opinion_polarity',
        feedbackAr: `${q.hintAr} قارن إجابتك بالـ Model Answer.`,
      };
    }
  }

  let matchedGroups = 0;
  for (const group of q.requiredKeywords) {
    const hit = group.some((kw) => matchesWholeWord(norm, kw));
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

function expandRewriteEquivalents(norm: string, bracketCue: string): string[] {
  const forms = new Set<string>([norm]);
  const cueNorm = normalizeEnglish(bracketCue);

  // Support inverted If-clause order: "He would have won the match if he had trained hard" <-> "If he had trained hard he would have won the match"
  if (cueNorm === 'if' || cueNorm.startsWith('if ')) {
    const ifSplit = norm.match(/^(.+?)\s+if\s+(.+)$/);
    if (ifSplit && !norm.startsWith('if ')) {
      forms.add(`if ${ifSplit[2]} ${ifSplit[1]}`);
    }
  }

  // Support optional "that" omission in Reported Speech (said / told)
  const addThat = norm.replace(/\b(said|told\s+[a-z]+)\s+(?!that\b)(he|she|they|we|i|it|you)\b/, '$1 that $2');
  if (addThat !== norm) forms.add(addThat);
  const dropThat = norm.replace(/\b(said|told\s+[a-z]+)\s+that\s+/, '$1 ');
  if (dropThat !== norm) forms.add(dropThat);

  return Array.from(forms);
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

  const acceptedSet = new Set<string>();
  for (const a of [...item.acceptedAnswers, item.modelAnswer]) {
    const aNorm = normalizeEnglish(a);
    if (!aNorm) continue;
    acceptedSet.add(aNorm);
    for (const eq of expandRewriteEquivalents(aNorm, item.bracketCue)) {
      acceptedSet.add(eq);
    }
  }

  const inputVariants = expandRewriteEquivalents(norm, item.bracketCue);
  if (inputVariants.some((v) => acceptedSet.has(v))) {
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

  // Partial credit check (0.5m) if cue word used and >72% word match
  const modelWords = normalizeEnglish(item.modelAnswer).split(' ');
  const inputSet = new Set(norm.split(' '));
  const overlap = modelWords.filter((w) => inputSet.has(w)).length / Math.max(1, modelWords.length);
  const cueNorm = normalizeEnglish(item.bracketCue);
  if (overlap >= 0.72 && (!cueNorm || matchesWholeWord(norm, cueNorm.split(' ')[0]))) {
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

const OPEN_PROSE_FADED_ARCHETYPES = new Set(['E07', 'E09', 'E17', 'E18']);

export function gradeFadedExample(
  expectedAnswer: string | undefined,
  rawInput: string,
  archetypeId?: string,
): boolean {
  if (!expectedAnswer) return false;
  const normIn = normalizeEnglish(rawInput);
  const normExp = normalizeEnglish(expectedAnswer);
  if (!normIn || !normExp) return false;

  if (normIn === normExp) return true;

  // Allow inverted If-clause or optional "that" / optional "by <agent>" on rewrite faded examples
  const inputEquivs = expandRewriteEquivalents(normIn, normExp.startsWith('if ') ? 'if' : '');
  const expEquivs = new Set(expandRewriteEquivalents(normExp, normExp.startsWith('if ') ? 'if' : ''));
  const expWithoutBy = normExp.replace(/\s+by\s+(?:the\s+)?[a-z]+$/, '').trim();
  if (expWithoutBy) expEquivs.add(expWithoutBy);
  if (inputEquivs.some((v) => expEquivs.has(v))) return true;

  // Flexible semantic matching for multi-word open prose faded examples (E07, E09, E17, E18)
  const expTokens = normExp.split(' ').filter(Boolean);
  const isOpenProse =
    (archetypeId && OPEN_PROSE_FADED_ARCHETYPES.has(archetypeId)) ||
    (expTokens.length >= 12 && !normExp.startsWith('if ') && !/\bwill be\b/.test(normExp));

  if (isOpenProse) {
    const inTokens = normIn.split(' ').filter(Boolean);
    if (inTokens.length < 4) return false;
    const contentWords = Array.from(
      new Set(expTokens.filter((w) => w.length >= 4 && !STOPWORDS.has(w))),
    );
    if (contentWords.length === 0) return false;
    const matched = contentWords.filter((w) => matchesWholeWord(normIn, w)).length;
    if (matched / contentWords.length >= 0.5) return true;
  }

  return false;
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

const PARAGRAPH_LINKERS = [
  'however', 'moreover', 'therefore', 'instead', 'also', 'while', 'because', 'although',
  'in addition', 'besides', 'furthermore', 'on the other hand',
  'in short', 'to sum up', 'in conclusion', 'finally', 'first', 'second', 'third',
  'in my opinion', 'for example', 'such as', 'one day', 'after', 'usually', 'sometimes',
  'every day', 'in the evening', 'at school',
];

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
  const normSentences = sentences.map(normalizeEnglish).filter(Boolean);
  const uniqueSentences = Array.from(new Set(normSentences));
  const uniqueSentenceRatio = normSentences.length > 0 ? uniqueSentences.length / normSentences.length : 0;

  const allWords = norm.split(' ').filter(Boolean);
  const uniqueWords = new Set(allWords);
  const lexicalDiversity = allWords.length > 0 ? uniqueWords.size / allWords.length : 0;

  const uniqueWordCount = uniqueSentences.reduce((sum, s) => sum + s.split(' ').filter(Boolean).length, 0);
  const isRepetitionSpam =
    (normSentences.length >= 3 && uniqueSentenceRatio < 0.65) ||
    (wordCount >= 40 && lexicalDiversity < 0.3) ||
    (wordCount >= 40 && uniqueSentences.length < 3);

  const effectiveWordCount = isRepetitionSpam ? Math.min(wordCount, uniqueWordCount) : wordCount;

  const hasTopicSentence = sentences.length >= 1 && countWords(sentences[0]) >= 6;
  const hasEnoughWords = effectiveWordCount >= 95;

  const matchedLinkers = PARAGRAPH_LINKERS.filter((l) => matchesWholeWord(norm, l));
  const hasLinkingWords = matchedLinkers.length >= 2;

  const hasClosingSignal =
    /\b(in short|to sum up|in conclusion|to conclude|all in all|finally|therefore|in my opinion|i think|she learned|he learned|we learn|i learned|makes? (?:our|my) (?:bodies|minds|life|free time)|make the best of it|ensures we enjoy)\b/.test(
      norm,
    );

  let ideasCovered = 0;
  for (const group of item.requiredKeywords) {
    if (group.some((kw) => matchesWholeWord(norm, kw))) {
      ideasCovered += 1;
    }
  }

  // 4 official rubric buckets summing to 6.0 marks:
  // 1) Word Count (max 2.0m) — based on effective (non-duplicated) word count
  let lengthScore = 0;
  if (effectiveWordCount >= 100) lengthScore = 2.0;
  else if (effectiveWordCount >= 75) lengthScore = 1.5;
  else if (effectiveWordCount >= 50) lengthScore = 1.0;
  else if (effectiveWordCount >= 25) lengthScore = 0.5;

  // 2) Topic Ideas (max 2.0m)
  const ideaRatio = item.requiredKeywords.length > 0 ? ideasCovered / item.requiredKeywords.length : 1;
  const ideaScore = Math.round(ideaRatio * 4) / 2; // 0, 0.5, 1.0, 1.5, 2.0

  // 3) Organization & Linkers (max 1.0m)
  const orgScore = (hasTopicSentence ? 0.5 : 0) + (hasLinkingWords ? 0.5 : 0);

  // 4) Sentence Craft & Closing (max 1.0m)
  const capitalizedStarts = sentences.filter((s) => /^[A-Z]/.test(s)).length;
  const craftScore =
    (!isRepetitionSpam && uniqueSentences.length >= 5 && capitalizedStarts / Math.max(1, sentences.length) >= 0.7
      ? 0.5
      : 0) + (hasClosingSignal ? 0.5 : 0);

  let earned = Math.min(item.maxMarks, Math.round((lengthScore + ideaScore + orgScore + craftScore) * 2) / 2);
  let trapId: string | undefined;

  if (isRepetitionSpam) {
    trapId = 'repetition_spam';
    earned = Math.min(earned, 2.0);
  }

  const isCorrect = !isRepetitionSpam && earned >= 4.5;

  let feedbackAr = '';
  if (isRepetitionSpam) {
    feedbackAr = `فيه تكرار كبير في الجمل (${uniqueSentences.length} جملة مختلفة بس من أصل ${normSentences.length})! المصحح بيحسب الأفكار الجديدة بس — اكتب جمل متنوعة بدون نسخ وتكرار.`;
  } else if (earned >= 5.5) {
    feedbackAr = `عاش يا آسر! جبت ${earned} / ${item.maxMarks} بـ ${wordCount} كلمة وهيكل متماسك و Linking Words قوية.`;
  } else if (effectiveWordCount < 100) {
    feedbackAr = `خدت ${earned} / ${item.maxMarks} عشان الأفكار صح، بس عدد الكلمات ${wordCount} كلمة. زوّد جملتين عشان تقفل الـ 110 words!`;
  } else if (!hasLinkingWords) {
    feedbackAr = `خدت ${earned} / ${item.maxMarks} وطول البراجراف ممتاز (${wordCount} كلمة). اربط الجمل بـ However و Therefore و In short عشان تقفل الدرجة.`;
  } else if (!hasClosingSignal) {
    feedbackAr = `خدت ${earned} / ${item.maxMarks}. ضيف جملة ختامية واضحة تبدأ بـ In short أو To sum up أو In conclusion عشان تقفل الـ 6 درجات.`;
  } else {
    feedbackAr = `خدت ${earned} / ${item.maxMarks}. قارن أفكارك بالـ Model Paragraph عشان تضمن كل تفاصيل الموضوع.`;
  }

  return {
    earned,
    max: item.maxMarks,
    isCorrect,
    wordCount,
    trapId,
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
  const questionReview: MirrorQuestionReviewItem[] = [];

  // Q1 Vocab (2.5m)
  const q1 = gradeVocabMcqItems(exam.q1Vocab, submission.q1Vocab);
  for (const item of exam.q1Vocab) {
    const pickedIdx = submission.q1Vocab[item.id];
    const detail = q1.details[item.id];
    questionReview.push({
      section: 'Q1',
      id: item.id,
      prompt: item.prompt,
      userAnswer: typeof pickedIdx === 'number' ? item.options[pickedIdx] : '(Blank)',
      modelAnswer: item.options[item.correctIndex],
      earned: detail?.earned ?? 0,
      max: item.maxMarks,
      isCorrect: Boolean(detail?.isCorrect),
      feedbackAr: item.trapExplanationAr,
    });
  }

  // Q2 Reading (6.0m)
  let q2Earned = 0;
  for (const mcq of exam.q2Reading.mcqQuestions) {
    const pickedIdx = submission.q2Mcq[mcq.id];
    const ok = pickedIdx === mcq.correctIndex;
    if (ok) q2Earned += mcq.maxMarks;
    questionReview.push({
      section: 'Q2',
      id: mcq.id,
      prompt: mcq.prompt,
      userAnswer: typeof pickedIdx === 'number' ? mcq.options[pickedIdx] : '(Blank)',
      modelAnswer: mcq.options[mcq.correctIndex],
      earned: ok ? mcq.maxMarks : 0,
      max: mcq.maxMarks,
      isCorrect: ok,
      feedbackAr: mcq.hintAr,
    });
  }
  for (const oq of exam.q2Reading.openQuestions) {
    const raw = (submission.q2Open[oq.id] || '').trim();
    const res = gradeOpenQuestion(oq, raw);
    q2Earned += res.earned;
    questionReview.push({
      section: 'Q2',
      id: oq.id,
      prompt: oq.prompt,
      userAnswer: raw || '(Blank)',
      modelAnswer: oq.modelAnswer,
      earned: res.earned,
      max: oq.maxMarks,
      isCorrect: res.isCorrect,
      feedbackAr: res.feedbackAr,
    });
  }

  // Q3 Story (4.0m)
  let q3Earned = 0;
  for (const mcq of exam.q3Story.mcqQuestions) {
    const pickedIdx = submission.q3Mcq[mcq.id];
    const ok = pickedIdx === mcq.correctIndex;
    if (ok) q3Earned += mcq.maxMarks;
    questionReview.push({
      section: 'Q3',
      id: mcq.id,
      prompt: mcq.prompt,
      userAnswer: typeof pickedIdx === 'number' ? mcq.options[pickedIdx] : '(Blank)',
      modelAnswer: mcq.options[mcq.correctIndex],
      earned: ok ? mcq.maxMarks : 0,
      max: mcq.maxMarks,
      isCorrect: ok,
      feedbackAr: mcq.hintAr,
    });
  }
  for (const oq of exam.q3Story.openQuestions) {
    const raw = (submission.q3Open[oq.id] || '').trim();
    const res = gradeOpenQuestion(oq, raw);
    q3Earned += res.earned;
    questionReview.push({
      section: 'Q3',
      id: oq.id,
      prompt: oq.prompt,
      userAnswer: raw || '(Blank)',
      modelAnswer: oq.modelAnswer,
      earned: res.earned,
      max: oq.maxMarks,
      isCorrect: res.isCorrect,
      feedbackAr: res.feedbackAr,
    });
  }

  // Q4 Rewrite (4.5m)
  let q4Earned = 0;
  for (const rw of exam.q4Rewrite) {
    const raw = (submission.q4Rewrite[rw.id] || '').trim();
    const res = gradeRewriteItem(rw, raw);
    q4Earned += res.earned;
    questionReview.push({
      section: 'Q4',
      id: rw.id,
      prompt: `${rw.originalSentence} (${rw.bracketCue})`,
      userAnswer: raw || '(Blank)',
      modelAnswer: rw.modelAnswer,
      earned: res.earned,
      max: rw.maxMarks,
      isCorrect: res.isCorrect,
      feedbackAr: res.feedbackAr,
    });
  }

  // Q5 Correct Form (3.0m)
  let q5Earned = 0;
  for (const cf of exam.q5CorrectForm) {
    const raw = (submission.q5CorrectForm[cf.id] || '').trim();
    const res = gradeCorrectFormItem(cf, raw);
    q5Earned += res.earned;
    questionReview.push({
      section: 'Q5',
      id: cf.id,
      prompt: `${cf.sentenceBefore} (${cf.bracketWord}) ${cf.sentenceAfter}`.trim(),
      userAnswer: raw || '(Blank)',
      modelAnswer: cf.modelAnswer,
      earned: res.earned,
      max: cf.maxMarks,
      isCorrect: res.isCorrect,
      feedbackAr: res.feedbackAr,
    });
  }

  // Q6 Dialogue (4.0m)
  const q6 = gradeDialogueItem(exam.q6Dialogue, submission.q6Dialogue);
  for (const turn of exam.q6Dialogue.turns) {
    if (!turn.blankId) continue;
    const raw = (submission.q6Dialogue[turn.blankId] || '').trim();
    const detail = q6.details[turn.blankId];
    questionReview.push({
      section: 'Q6',
      id: turn.blankId,
      prompt: `${turn.speaker}: ${turn.prefix ?? ''}[____]${turn.punctuation ?? (turn.isQuestion ? '?' : '.')}`,
      userAnswer: raw || '(Blank)',
      modelAnswer: `${turn.prefix ?? ''}${turn.modelAnswer ?? ''}`,
      earned: detail?.earned ?? 0,
      max: 1,
      isCorrect: Boolean(detail?.isCorrect),
      feedbackAr: detail?.feedbackAr,
    });
  }

  // Q7 Paragraph (6.0m)
  const q7 = gradeParagraphItem(exam.q7Paragraph, submission.q7Paragraph);
  questionReview.push({
    section: 'Q7',
    id: exam.q7Paragraph.id,
    prompt: `${exam.q7Paragraph.format} (${exam.q7Paragraph.targetWords} words): "${exam.q7Paragraph.topic}"`,
    userAnswer: submission.q7Paragraph.trim()
      ? `${q7.wordCount} words — ${submission.q7Paragraph.trim()}`
      : '(Blank)',
    modelAnswer: exam.q7Paragraph.modelParagraph,
    earned: q7.earned,
    max: exam.q7Paragraph.maxMarks,
    isCorrect: q7.isCorrect,
    feedbackAr: q7.feedbackAr,
  });

  const sectionBreakdown: MirrorExamResult['sectionBreakdown'] = [
    { section: 'Q1', label: 'Vocabulary MCQ', earned: q1.earned, max: 2.5, archetypeIds: ['E04', 'E05'] },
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
    questionReview,
  };
}
