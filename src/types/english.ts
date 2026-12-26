export type ExamSectionId = 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'Q5' | 'Q6' | 'Q7';

export type WidgetType =
  | 'dialogue'
  | 'cloze'
  | 'comprehension'
  | 'vocab-mcq'
  | 'rewrite'
  | 'correct-form'
  | 'story'
  | 'paragraph';

export type AuthorityBadge = 'official' | 'practice-estimate';

export interface EnglishTermPill {
  term: string;
  glossAr: string;
}

export interface WhiteboardDiagramSpec {
  id: string;
  title: string;
  subtitle: string;
  trapBox: {
    label: string;
    wrongLine1: string;
    wrongLine2?: string;
  };
  signalFlow: {
    fromLine1: string;
    fromLine2?: string;
    arrowLabel: string;
    toLine1: string;
    toLine2?: string;
  };
  formulaBox: {
    label: string;
    line1: string;
    line2?: string;
  };
  watchOutBox: {
    label: string;
    line1: string;
    line2?: string;
  };
}

export interface DialogueTurn {
  speaker: string;
  text?: string;
  prefix?: string;
  blankId?: string;
  isQuestion?: boolean;
  punctuation?: '?' | '.';
  openTemplate?: 'past_time' | 'price';
  acceptedAnswers?: string[];
  modelAnswer?: string;
  scaffoldChips?: string[];
  hintAr?: string;
  trapRule?: string;
}

export interface DialogueItem {
  id: string;
  sourceModel: string;
  isUnseenClone: boolean;
  context: string;
  turns: DialogueTurn[];
  maxMarks: number;
}

export interface ClozeItem {
  id: string;
  sourceModel: string;
  isUnseenClone: boolean;
  wordBox: string[]; // 6 words (4 answers + 2 distractors)
  segments: Array<{ text?: string; blankId?: string }>;
  answers: Record<string, string>;
  hintsAr: Record<string, string>;
  maxMarks: number;
}

export interface VocabMcqItem {
  id: string;
  sourceModel: string;
  isUnseenClone: boolean;
  prompt: string;
  underlinedWord?: string;
  options: [string, string, string, string];
  correctIndex: number;
  morphBreakdown?: {
    base: string;
    affix?: string;
    result: string;
    rule: string;
  };
  trapExplanationAr: string;
  maxMarks: number;
}

export interface ComprehensionOpenQ {
  id: string;
  prompt: string;
  requiredKeywords: string[][]; // groups of synonyms; hitting >= threshold earns full/partial credit
  minGroupsForFull: number;
  modelAnswer: string;
  hintAr: string;
  maxMarks: number;
}

export interface ComprehensionMcqQ {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  hintAr: string;
  maxMarks: number;
}

export interface ComprehensionItem {
  id: string;
  sourceModel: string;
  isUnseenClone: boolean;
  title: string;
  paragraphs: string[];
  highlightedWord?: string;
  highlightedParagraphIndex?: number;
  highlightedOccurrence?: number;
  mcqQuestions: ComprehensionMcqQ[];
  openQuestions: ComprehensionOpenQ[];
  maxMarks: number;
}

export interface StoryItem {
  id: string;
  sourceModel: string;
  isUnseenClone: boolean;
  mcqQuestions: ComprehensionMcqQ[];
  openQuestions: ComprehensionOpenQ[];
  maxMarks: number;
}

export interface RewriteItem {
  id: string;
  sourceModel: string;
  isUnseenClone: boolean;
  originalSentence: string;
  bracketCue: string;
  acceptedAnswers: string[];
  modelAnswer: string;
  signalHighlight?: string;
  scaffoldChips?: string[];
  trapPatterns?: Array<{ regex: string; feedbackAr: string; trapId: string }>;
  fixHintAr: string;
  maxMarks: number;
}

export interface CorrectFormItem {
  id: string;
  sourceModel: string;
  isUnseenClone: boolean;
  sentenceBefore: string;
  bracketWord: string;
  sentenceAfter: string;
  signalWord?: string;
  acceptedAnswers: string[];
  modelAnswer: string;
  quickChips: string[];
  trapPatterns?: Array<{ wrongForm: string; feedbackAr: string; trapId: string }>;
  fixHintAr: string;
  maxMarks: number;
}

export interface ParagraphItem {
  id: string;
  sourceModel: string;
  isUnseenClone: boolean;
  format: 'Paragraph' | 'Blog Post';
  topic: string;
  targetWords: number;
  requiredKeywords: string[][];
  linkingWords: string[];
  starterFrames: string[];
  modelParagraph: string;
  maxMarks: number;
}

export type PracticeItem =
  | { kind: 'dialogue'; data: DialogueItem }
  | { kind: 'cloze'; data: ClozeItem }
  | { kind: 'vocab-mcq'; data: VocabMcqItem[] }
  | { kind: 'comprehension'; data: ComprehensionItem }
  | { kind: 'story'; data: StoryItem }
  | { kind: 'rewrite'; data: RewriteItem[] }
  | { kind: 'correct-form'; data: CorrectFormItem[] }
  | { kind: 'paragraph'; data: ParagraphItem };

export interface Archetype {
  id: string; // E01..E18
  section: ExamSectionId;
  sectionLabel: string;
  title: string;
  shortTitle: string;
  marksWeight: number;
  authority: AuthorityBadge;
  appearProbability: number; // 0..1
  estHoursToMastery: number;
  estimatedMinutes: number;
  widgetType: WidgetType;
  sourceModels: string[];
  prereqToolIds: string[];
  keyTerms: EnglishTermPill[];
  whiteboard: WhiteboardDiagramSpec;
  audioClipRelPath: string; // e.g. subjects/english-prep3/audio/E01.m4a
  audioScriptAr: string; // Uncapped brisk Cairo Arabic mentor walkthrough
  fadedWorkedExample: {
    prompt: string;
    steps: Array<{ label: string; detail: string; isBlank?: boolean; answer?: string }>;
    takeawayAr: string;
  };
  guidingModelPractice: PracticeItem;
  unseenClonePractice: PracticeItem;
  transferCheck: {
    question: string;
    options: [string, string, string, string];
    correctIndex: number;
    explanationAr: string;
  };
}

export interface ToolUnlockRescue {
  id: string; // T01..T07
  title: string;
  examMarksLinkAr: string;
  durationLabel: string;
  whiteboard: WhiteboardDiagramSpec;
  audioClipRelPath: string;
  audioScriptAr: string;
  contrastExample: {
    wrong: string;
    right: string;
    whyAr: string;
  };
  microChecks: Array<{
    id: string;
    prompt: string;
    options: [string, string, string, string];
    correctIndex: number;
    feedbackAr: string;
  }>;
}

export interface SealedMirrorExam {
  id: 'mirror-12' | 'mirror-13' | 'mirror-14';
  modelNumber: 12 | 13 | 14;
  title: string;
  subtitle: string;
  durationMinutes: 120;
  totalMarks: 30;
  authority: AuthorityBadge;
  q1Vocab: VocabMcqItem[]; // 5 * 0.5 = 2.5m
  q2Reading: ComprehensionItem; // 2*1 + 4*1 = 6.0m
  q3Story: StoryItem; // 2*0.5 + 2*1.5 = 4.0m
  q4Rewrite: RewriteItem[]; // 3 * 1.5 = 4.5m
  q5CorrectForm: CorrectFormItem[]; // 3 * 1.0 = 3.0m
  q6Dialogue: DialogueItem; // 4 * 1.0 = 4.0m
  q7Paragraph: ParagraphItem; // 6.0m
}

export interface CompetencyVector {
  conceptualPrereq: number; // 0..100
  proceduralExecution: number; // 0..100
  examEnglishPhrasing: number; // 0..100
}

export interface ArchetypeProgress {
  archetypeId: string;
  securedMarks: number;
  maxMarks: number;
  status: 'unstarted' | 'in_progress' | 'rescue_needed' | 'memorization_guard' | 'mastered';
  consecutiveFails: number;
  fadeLevel: 3 | 2 | 1 | 0;
  gmAccuracy: number | null;
  cloneAccuracy: number | null;
  unseenPassStreak: number;
  lastPracticedAt: string | null;
  nextReviewAt: string | null;
  recentTraps: string[];
  competency: CompetencyVector;
}

export interface RescueCheckpoint {
  archetypeId: string;
  toolId: string;
  stage: 'guiding' | 'clone';
  savedInputs: Record<string, string>;
  savedAt: string;
}

export interface MirrorQuestionReviewItem {
  section: ExamSectionId;
  id: string;
  prompt: string;
  userAnswer: string;
  modelAnswer: string;
  earned: number;
  max: number;
  isCorrect: boolean;
  feedbackAr?: string;
}

export interface MirrorExamResult {
  examId: string;
  modelNumber: number;
  completedAt: string;
  earnedMarks: number;
  totalMarks: number;
  percentage: number;
  sectionBreakdown: Array<{
    section: ExamSectionId;
    label: string;
    earned: number;
    max: number;
    archetypeIds: string[];
  }>;
  roiDebrief: Array<{
    archetypeId: string;
    title: string;
    missedMarks: number;
    roiScore: number;
    reason: string;
  }>;
  questionReview?: MirrorQuestionReviewItem[];
}
