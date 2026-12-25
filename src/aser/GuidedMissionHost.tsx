import React, { useMemo } from 'react';
import { ARCHETYPES, getArchetypeById } from '../data/index';
import { WhiteboardCard } from '../components/WhiteboardCard';
import { AudioTutorBar } from '../components/AudioTutorBar';
import { parseDrop } from './contract';
import {
  GuidedMissionWizard,
  type WizardExamQuestion,
  type WizardLessonBundle,
  type WizardPracticeQuestion,
} from './GuidedMissionWizard';
import type { Archetype } from '../types/english';

function extractQuestionsFromArchetype(arch: Archetype): WizardPracticeQuestion[] {
  const out: WizardPracticeQuestion[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const gm: any = arch.guidingModelPractice;
  const kind = gm?.kind;
  const data = gm?.data;

  if (kind === 'vocab-mcq' && data?.options) {
    out.push({
      id: `${arch.id}-vm`,
      prompt: data.prompt,
      options: data.options,
      correctIndex: data.correctIndex ?? 0,
      hint: data.trapExplanationAr || arch.fadedWorkedExample.takeawayAr,
      whyRight: `إجابة صحيحة! ${data.trapExplanationAr || arch.fadedWorkedExample.takeawayAr}`,
      whyWrong: `الإجابة الصحيحة هي "${data.options[data.correctIndex ?? 0]}". ${data.trapExplanationAr || arch.fadedWorkedExample.takeawayAr}`,
      dir: 'ltr',
    });
  } else if (kind === 'dialogue' && Array.isArray(data?.turns)) {
    for (const t of data.turns) {
      if (t.blankId && Array.isArray(t.scaffoldChips) && t.scaffoldChips.length >= 2) {
        const idx = Math.max(
          0,
          t.scaffoldChips.findIndex(
            (c: string) => c.toLowerCase().trim() === String(t.modelAnswer ?? '').toLowerCase().trim(),
          ),
        );
        out.push({
          id: `${arch.id}-${t.blankId}`,
          context: data.context,
          prompt: `Choose the best line for ${t.speaker}:`,
          options: t.scaffoldChips,
          correctIndex: idx,
          hint: t.hintAr || arch.fadedWorkedExample.takeawayAr,
          whyRight: `صح! ${t.hintAr || arch.fadedWorkedExample.takeawayAr}`,
          whyWrong: `الإجابة الصحيحة: "${t.scaffoldChips[idx]}". ${t.hintAr || arch.fadedWorkedExample.takeawayAr}`,
          dir: 'ltr',
        });
      }
    }
  } else if (kind === 'comprehension' && Array.isArray(data?.mcqs)) {
    for (const q of data.mcqs) {
      out.push({
        id: `${arch.id}-${q.id}`,
        context: String(data.passage ?? '').slice(0, 260) + '...',
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex ?? 0,
        hint: q.hintAr || arch.fadedWorkedExample.takeawayAr,
        whyRight: `مظبوط! ${q.hintAr || arch.fadedWorkedExample.takeawayAr}`,
        whyWrong: `الإجابة الصحيحة: "${q.options[q.correctIndex ?? 0]}". ${q.hintAr || arch.fadedWorkedExample.takeawayAr}`,
        dir: 'ltr',
      });
    }
  } else if (kind === 'cloze' && Array.isArray(data?.wordBox) && data?.answers) {
    const entries = Object.entries(data.answers as Record<string, string>);
    for (const [blankId, ans] of entries.slice(0, 2)) {
      const opts = Array.from(new Set([ans, ...(data.wordBox as string[])])).slice(0, 4);
      out.push({
        id: `${arch.id}-${blankId}`,
        prompt: `Select the correct word from the box for blank (${blankId.toUpperCase()}):`,
        options: opts,
        correctIndex: 0,
        hint: (data.hintsAr?.[blankId] as string) || arch.fadedWorkedExample.takeawayAr,
        whyRight: `صح! ${(data.hintsAr?.[blankId] as string) || arch.fadedWorkedExample.takeawayAr}`,
        whyWrong: `الكلمة الصحيحة هي "${ans}". ${(data.hintsAr?.[blankId] as string) || arch.fadedWorkedExample.takeawayAr}`,
        dir: 'ltr',
      });
    }
  }

  // Always add a crisp formula-check question from the archetype's own whiteboard
  out.push({
    id: `${arch.id}-rule`,
    context: arch.fadedWorkedExample.prompt,
    prompt: `Which exam rule applies to "${arch.shortTitle}"?`,
    options: [
      arch.whiteboard.formulaBox.line1,
      arch.whiteboard.trapBox.wrongLine1,
      'Skip the grammar clue and translate word-for-word',
    ],
    correctIndex: 0,
    hint: arch.fadedWorkedExample.takeawayAr,
    whyRight: `ممتاز! القاعدة الصحيحة: ${arch.whiteboard.formulaBox.line1}. (${arch.fadedWorkedExample.takeawayAr})`,
    whyWrong: `خلي بالك من الفخ! القاعدة الصح هي: ${arch.whiteboard.formulaBox.line1}. (${arch.fadedWorkedExample.takeawayAr})`,
    dir: 'ltr',
  });

  return out;
}

export const GuidedMissionHost: React.FC = () => {
  const params = useMemo(() => parseDrop(window.location.search), []);

  const lesson = useMemo<WizardLessonBundle | null>(() => {
    if (!params) return null;
    const arch = getArchetypeById(params.archetypeId) ?? ARCHETYPES[0];

    const own = extractQuestionsFromArchetype(arch);
    const peers = ARCHETYPES.filter((a) => a.id !== arch.id);
    const pool: WizardPracticeQuestion[] = [...own];
    for (const p of peers) {
      const qs = extractQuestionsFromArchetype(p);
      if (qs[0]) pool.push(qs[0]);
      if (pool.length >= 9) break;
    }

    const practice2 = pool.slice(0, 2);
    const exam5: WizardExamQuestion[] = pool.slice(2, 7).map((q, i) => ({
      id: `${q.id}-ex-${i}`,
      context: q.context,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.whyRight,
      dir: 'ltr',
    }));

    return {
      subjectId: 'english',
      subjectLabelEn: 'English',
      archetypeId: arch.id,
      title: arch.title,
      titleDir: 'ltr',
      keyRule: arch.fadedWorkedExample.takeawayAr,
      keyRuleDir: 'rtl',
      whiteboard: <WhiteboardCard spec={arch.whiteboard} />,
      audioPlayer: (
        <AudioTutorBar
          id={arch.id}
          label="Listen to Cairo Explanation"
          staticRelPath={arch.audioClipRelPath}
          scriptAr={arch.audioScriptAr}
          keyTerms={arch.keyTerms}
        />
      ),
      practice2,
      exam5,
    };
  }, [params]);

  if (!params || !lesson) return null;
  return <GuidedMissionWizard params={params} lesson={lesson} />;
};
