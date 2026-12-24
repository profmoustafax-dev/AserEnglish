import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeEnglish,
  gradeDialogueBlank,
  gradeRewriteItem,
  gradeCorrectFormItem,
  gradeParagraphItem,
  gradeSealedMirrorExam,
  createEmptyMirrorSubmission,
} from './graders';
import {
  evaluateCircuitBreaker,
  detectMemorizationIllusion,
  computeTopMissions,
  buildOfflineDailyPlan,
} from './adaptive';
import { SEALED_MIRROR_EXAMS, ARCHETYPES } from '../data/index';
import { ArchetypeProgress } from '../types/english';

test('normalizeEnglish canonicalizes contractions and numbers cleanly', () => {
  assert.equal(normalizeEnglish("No, I haven't."), 'no i have not');
  assert.equal(normalizeEnglish("It's 5,000 pounds!"), 'it is 5000 pounds');
  assert.equal(normalizeEnglish("Don't waste your time."), 'do not waste your time');
});

test('Dialogue grader accepts contractions & polite variants while catching missing auxiliary', () => {
  const qTurn = {
    speaker: 'Mona',
    blankId: 'b1',
    isQuestion: true,
    modelAnswer: 'Why do you like reading?',
    acceptedAnswers: ['why do you like reading'],
  };
  assert.equal(gradeDialogueBlank(qTurn, 'Why do you like reading?').earned, 1);
  const missingAux = gradeDialogueBlank(qTurn, 'Why you like reading?');
  assert.equal(missingAux.earned, 0);
  assert.equal(missingAux.trapId, 'missing_aux');

  const ansTurn = {
    speaker: 'Salma',
    blankId: 'b2',
    isQuestion: false,
    modelAnswer: "No, I haven't.",
    acceptedAnswers: ['no i havent', 'no i have not'],
  };
  assert.equal(gradeDialogueBlank(ansTurn, 'No, I have not.').earned, 1);
  assert.equal(gradeDialogueBlank(ansTurn, '').earned, 0);
});

test('Rewrite grader scores Third Conditional, Future Passive, and catches Although + but trap', () => {
  const althoughItem = {
    id: 'rw-test',
    sourceModel: 'Model 8',
    isUnseenClone: false,
    originalSentence: 'It was raining. We went outside.',
    bracketCue: 'Although',
    modelAnswer: 'Although it was raining, we went outside.',
    acceptedAnswers: ['although it was raining we went outside'],
    trapPatterns: [{ regex: '\\bbut\\b', feedbackAr: 'No but with Although', trapId: 'although_with_but' }],
    fixHintAr: 'Drop but.',
    maxMarks: 1.5,
  };
  assert.equal(gradeRewriteItem(althoughItem, 'Although it was raining, we went outside.').earned, 1.5);
  const trapHit = gradeRewriteItem(althoughItem, 'Although it was raining, but we went outside.');
  assert.equal(trapHit.earned, 0);
  assert.equal(trapHit.trapId, 'although_with_but');
});

test('Correct Form grader handles expanded vs contracted forms', () => {
  const cf = {
    id: 'cf-1',
    sourceModel: 'Model 3',
    isUnseenClone: false,
    sentenceBefore: 'I',
    bracketWord: 'not see',
    sentenceAfter: 'the movie yet.',
    modelAnswer: "haven't seen",
    acceptedAnswers: ['havent seen', 'have not seen'],
    quickChips: ["haven't seen", 'didn’t see'],
    fixHintAr: 'Use haven’t seen.',
    maxMarks: 1,
  };
  assert.equal(gradeCorrectFormItem(cf, "haven't seen").earned, 1);
  assert.equal(gradeCorrectFormItem(cf, 'have not seen').earned, 1);
  assert.equal(gradeCorrectFormItem(cf, 'saw').earned, 0);
});

test('Paragraph grader strictly scores 0 for blank or fragment and full marks for 110-word model', () => {
  const model12Para = SEALED_MIRROR_EXAMS[0].q7Paragraph;
  assert.equal(gradeParagraphItem(model12Para, '').earned, 0);
  assert.equal(gradeParagraphItem(model12Para, 'Nice story.').earned, 0);
  const good = gradeParagraphItem(model12Para, model12Para.modelParagraph);
  assert.ok(good.earned >= 5.5, `Expected >= 5.5, got ${good.earned}`);
  assert.ok(good.wordCount >= 100);
});

test('CRITICAL: Blank Sealed Mirror Exam Model 12, 13, and 14 strictly score 0 / 30 (0%)', () => {
  for (const mirror of SEALED_MIRROR_EXAMS) {
    const res = gradeSealedMirrorExam(mirror, createEmptyMirrorSubmission());
    assert.equal(res.earnedMarks, 0, `Model ${mirror.modelNumber} blank must score 0`);
    assert.equal(res.totalMarks, 30);
    assert.equal(res.percentage, 0);
    assert.ok(res.roiDebrief.length >= 5, 'ROI Debrief must rank missed sections');
  }
});

test('Perfect Sealed Mirror Exam Model 12 scores 30 / 30 (100%)', () => {
  const m12 = SEALED_MIRROR_EXAMS[0];
  const perfect = createEmptyMirrorSubmission();
  for (const q of m12.q1Vocab) perfect.q1Vocab[q.id] = q.correctIndex;
  for (const q of m12.q2Reading.mcqQuestions) perfect.q2Mcq[q.id] = q.correctIndex;
  for (const q of m12.q2Reading.openQuestions) perfect.q2Open[q.id] = q.modelAnswer;
  for (const q of m12.q3Story.mcqQuestions) perfect.q3Mcq[q.id] = q.correctIndex;
  for (const q of m12.q3Story.openQuestions) perfect.q3Open[q.id] = q.modelAnswer;
  for (const q of m12.q4Rewrite) perfect.q4Rewrite[q.id] = q.modelAnswer;
  for (const q of m12.q5CorrectForm) perfect.q5CorrectForm[q.id] = q.modelAnswer;
  for (const t of m12.q6Dialogue.turns) {
    if (t.blankId && t.modelAnswer) perfect.q6Dialogue[t.blankId] = t.modelAnswer;
  }
  perfect.q7Paragraph = m12.q7Paragraph.modelParagraph;

  const res = gradeSealedMirrorExam(m12, perfect);
  assert.equal(res.earnedMarks, 30);
  assert.equal(res.percentage, 100);
  assert.equal(res.roiDebrief.length, 0);
});

test('2-Fail Circuit Breaker, Memorization Detector, and Home 2-Mission Cap work strictly', () => {
  assert.equal(evaluateCircuitBreaker(0), 'normal');
  assert.equal(evaluateCircuitBreaker(1), 'normal');
  assert.equal(evaluateCircuitBreaker(2), 'tool_unlock');
  assert.equal(evaluateCircuitBreaker(3), 'park_for_tomorrow');

  assert.equal(detectMemorizationIllusion(0.9, 0.3).flagged, true);
  assert.equal(detectMemorizationIllusion(0.9, 0.8).flagged, false);

  const mockMap: Record<string, ArchetypeProgress> = {};
  for (const a of ARCHETYPES) {
    mockMap[a.id] = {
      archetypeId: a.id,
      securedMarks: 0,
      maxMarks: a.marksWeight,
      status: 'unstarted',
      consecutiveFails: 0,
      fadeLevel: 2,
      gmAccuracy: null,
      cloneAccuracy: null,
      unseenPassStreak: 0,
      lastPracticedAt: null,
      nextReviewAt: null,
      recentTraps: [],
      competency: { conceptualPrereq: 50, proceduralExecution: 50, examEnglishPhrasing: 50 },
    };
  }
  const top2 = computeTopMissions(mockMap, 2);
  assert.equal(top2.length, 2);
  assert.ok(top2[0].roiScore >= top2[1].roiScore);

  const plan = buildOfflineDailyPlan(mockMap, 25);
  assert.equal(plan.missions.length, 3);
});
