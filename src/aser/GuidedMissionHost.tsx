import React, { useMemo } from 'react';
import { ARCHETYPES, getArchetypeById } from '../data/index';
import { WAVE2_BLOG_POST, WAVE2_REWRITES } from '../data/wave2English';
import { WhiteboardCard } from '../components/WhiteboardCard';
import { AudioTutorBar } from '../components/AudioTutorBar';
import {
  gradeCorrectFormItem,
  gradeDialogueBlank,
  gradeOpenQuestion,
  gradeParagraphItem,
  gradeRewriteItem,
  normalizeEnglish,
} from '../engine/graders';
import { parseDrop } from './contract';
import {
  GuidedMissionWizard,
  pickDiverseQuestions,
  shuffleMcqOptions,
  type WizardAnswer,
  type WizardLessonBundle,
  type WizardQuestion,
} from './GuidedMissionWizard';
import type { Archetype, PracticeItem } from '../types/english';

function extractFromPracticeItem(
  item: PracticeItem,
  arch: Archetype,
  tag: string,
): WizardQuestion[] {
  const out: WizardQuestion[] = [];

  if (item.kind === 'dialogue') {
    const d = item.data;
    d.turns.forEach((turn, idx) => {
      if (!turn.blankId) return;
      const snippetLines: string[] = [`Situation: ${d.context}`];
      d.turns.forEach((t, tIdx) => {
        if (tIdx === idx) {
          snippetLines.push(
            `${t.speaker}: [ ________ ]${t.punctuation ?? (t.isQuestion ? '?' : '.')}`,
          );
        } else if (tIdx <= idx + 1) {
          snippetLines.push(`${t.speaker}: ${t.text ?? t.modelAnswer ?? '____'}`);
        }
      });
      const baseId = `${d.id}-${turn.blankId}`;
      out.push({
        id: `${baseId}-${tag}`,
        baseId,
        formatBadge: 'Dialogue',
        kind: 'text',
        dir: 'ltr',
        inputDir: 'ltr',
        context: snippetLines.join('\n'),
        prompt: `Complete ${turn.speaker}'s missing line (${turn.isQuestion ? 'Question' : 'Reply'}):`,
        placeholder: turn.isQuestion ? 'Type the question...' : 'Type the reply...',
        hint: turn.hintAr || arch.fadedWorkedExample.takeawayAr,
        grade: (ans: WizardAnswer) => {
          const raw = (ans.text ?? '').trim();
          const fb = gradeDialogueBlank(turn, raw);
          return {
            isCorrect: fb.isCorrect,
            userAnswerDisplay: raw || '—',
            modelAnswerDisplay: turn.modelAnswer ?? turn.acceptedAnswers?.[0] ?? '',
            whyRight: fb.feedbackAr,
            whyWrong: fb.feedbackAr,
            explanation: fb.feedbackAr,
          };
        },
      });
    });
    return out;
  }

  if (item.kind === 'cloze') {
    const cl = item.data;
    const blankIds = Object.keys(cl.answers);
    for (const blankId of blankIds) {
      const expected = cl.answers[blankId];
      const renderedPassage = cl.segments
        .map((seg) => {
          if (seg.text) return seg.text;
          if (seg.blankId === blankId) return ' [ ____ ] ';
          return seg.blankId ? ` (${cl.answers[seg.blankId] ?? '...'}) ` : '';
        })
        .join('')
        .replace(/\s+/g, ' ')
        .trim();

      const baseId = `${cl.id}-${blankId}`;
      out.push({
        id: `${baseId}-${tag}`,
        baseId,
        formatBadge: 'Cloze Word Box',
        kind: 'text',
        dir: 'ltr',
        inputDir: 'ltr',
        context: (
          <div className="space-y-2" dir="ltr">
            <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">
              Word Box
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cl.wordBox.map((w) => (
                <span
                  key={w}
                  className="px-2 py-0.5 rounded-md bg-[#131A22] border border-[#24303F] text-sky-200 font-semibold text-xs"
                >
                  {w}
                </span>
              ))}
            </div>
            <p className="text-xs text-slate-200 leading-relaxed pt-1">{renderedPassage}</p>
          </div>
        ),
        prompt: 'Type the exact word from the Word Box for the blank [ ____ ]:',
        placeholder: 'Type one word from the box...',
        hint: cl.hintsAr[blankId] || arch.fadedWorkedExample.takeawayAr,
        grade: (ans: WizardAnswer) => {
          const raw = (ans.text ?? '').trim();
          const ok = Boolean(raw && normalizeEnglish(raw) === normalizeEnglish(expected));
          const hint = cl.hintsAr[blankId] || arch.fadedWorkedExample.takeawayAr;
          return {
            isCorrect: ok,
            userAnswerDisplay: raw || '—',
            modelAnswerDisplay: expected,
            whyRight: `صح يا آسر! "${expected}" هي الكلمة المظبوطة للسياق. ${hint}`,
            whyWrong: `الكلمة الصحيحة من الـ Word Box هي "${expected}". ${hint}`,
            explanation: hint,
          };
        },
      });
    }
    return out;
  }

  if (item.kind === 'rewrite') {
    for (const rw of item.data) {
      const baseId = rw.id;
      out.push({
        id: `${baseId}-${tag}`,
        baseId,
        formatBadge: 'Rewrite',
        kind: 'text',
        dir: 'ltr',
        inputDir: 'ltr',
        context: `${rw.originalSentence}\nBracket cue: (${rw.bracketCue})`,
        prompt: `Rewrite the sentence using (${rw.bracketCue}):`,
        placeholder: 'Type the full rewritten sentence...',
        hint: rw.fixHintAr,
        grade: (ans: WizardAnswer) => {
          const raw = (ans.text ?? '').trim();
          const fb = gradeRewriteItem(rw, raw);
          return {
            isCorrect: fb.isCorrect,
            userAnswerDisplay: raw || '—',
            modelAnswerDisplay: rw.modelAnswer,
            whyRight: fb.feedbackAr,
            whyWrong: fb.feedbackAr,
            explanation: `${rw.fixHintAr}`,
          };
        },
      });
    }
    return out;
  }

  if (item.kind === 'correct-form') {
    for (const cf of item.data) {
      const baseId = cf.id;
      out.push({
        id: `${baseId}-${tag}`,
        baseId,
        formatBadge: 'Correct Form',
        kind: 'text',
        dir: 'ltr',
        inputDir: 'ltr',
        context: `${cf.sentenceBefore} (${cf.bracketWord}) ${cf.sentenceAfter}`,
        prompt: `Type the correct grammatical form of "${cf.bracketWord}":`,
        placeholder: 'Type the corrected form...',
        hint: cf.fixHintAr,
        grade: (ans: WizardAnswer) => {
          const raw = (ans.text ?? '').trim();
          const fb = gradeCorrectFormItem(cf, raw);
          return {
            isCorrect: fb.isCorrect,
            userAnswerDisplay: raw || '—',
            modelAnswerDisplay: cf.modelAnswer,
            whyRight: fb.feedbackAr,
            whyWrong: fb.feedbackAr,
            explanation: cf.fixHintAr,
          };
        },
      });
    }
    return out;
  }

  if (item.kind === 'comprehension') {
    const comp = item.data;
    const excerpt = comp.paragraphs.join('\n\n');
    for (const oq of comp.openQuestions) {
      const baseId = `${comp.id}-${oq.id}`;
      out.push({
        id: `${baseId}-${tag}`,
        baseId,
        formatBadge: 'Comprehension Open',
        kind: 'textarea',
        dir: 'ltr',
        inputDir: 'ltr',
        context: `${comp.title}\n\n${excerpt}`,
        prompt: oq.prompt,
        placeholder: 'Write a clear short answer from the passage...',
        hint: oq.hintAr,
        grade: (ans: WizardAnswer) => {
          const raw = (ans.text ?? '').trim();
          const fb = gradeOpenQuestion(oq, raw);
          return {
            isCorrect: fb.isCorrect,
            userAnswerDisplay: raw || '—',
            modelAnswerDisplay: oq.modelAnswer,
            whyRight: fb.feedbackAr,
            whyWrong: fb.feedbackAr,
            explanation: oq.hintAr,
          };
        },
      });
    }
    for (const mq of comp.mcqQuestions) {
      const { options, correctIndex } = shuffleMcqOptions(mq.options, mq.correctIndex);
      const baseId = `${comp.id}-${mq.id}`;
      out.push({
        id: `${baseId}-${tag}`,
        baseId,
        formatBadge: 'Comprehension MCQ',
        kind: 'mcq',
        dir: 'ltr',
        context: `${comp.title}\n\n${excerpt}`,
        prompt: mq.prompt,
        options,
        correctIndex,
        hint: mq.hintAr,
        grade: (ans: WizardAnswer) => {
          const ok = ans.mcqIndex === correctIndex;
          const picked = typeof ans.mcqIndex === 'number' ? options[ans.mcqIndex] : '—';
          return {
            isCorrect: ok,
            userAnswerDisplay: picked,
            modelAnswerDisplay: options[correctIndex],
            whyRight: `مظبوط! ${mq.hintAr}`,
            whyWrong: `الإجابة الصحيحة هي "${options[correctIndex]}". ${mq.hintAr}`,
            explanation: mq.hintAr,
          };
        },
      });
    }
    return out;
  }

  if (item.kind === 'story') {
    const st = item.data;
    for (const oq of st.openQuestions) {
      const baseId = `${st.id}-${oq.id}`;
      out.push({
        id: `${baseId}-${tag}`,
        baseId,
        formatBadge: 'Story Open',
        kind: 'textarea',
        dir: 'ltr',
        inputDir: 'ltr',
        context: 'Reader Story: The School Garden',
        prompt: oq.prompt,
        placeholder: 'Write your answer in 1–2 sentences...',
        hint: oq.hintAr,
        grade: (ans: WizardAnswer) => {
          const raw = (ans.text ?? '').trim();
          const fb = gradeOpenQuestion(oq, raw);
          return {
            isCorrect: fb.isCorrect,
            userAnswerDisplay: raw || '—',
            modelAnswerDisplay: oq.modelAnswer,
            whyRight: fb.feedbackAr,
            whyWrong: fb.feedbackAr,
            explanation: oq.hintAr,
          };
        },
      });
    }
    for (const mq of st.mcqQuestions) {
      const { options, correctIndex } = shuffleMcqOptions(mq.options, mq.correctIndex);
      const baseId = `${st.id}-${mq.id}`;
      out.push({
        id: `${baseId}-${tag}`,
        baseId,
        formatBadge: 'Story MCQ',
        kind: 'mcq',
        dir: 'ltr',
        context: 'Reader Story: The School Garden',
        prompt: mq.prompt,
        options,
        correctIndex,
        hint: mq.hintAr,
        grade: (ans: WizardAnswer) => {
          const ok = ans.mcqIndex === correctIndex;
          const picked = typeof ans.mcqIndex === 'number' ? options[ans.mcqIndex] : '—';
          return {
            isCorrect: ok,
            userAnswerDisplay: picked,
            modelAnswerDisplay: options[correctIndex],
            whyRight: `مظبوط! ${mq.hintAr}`,
            whyWrong: `الإجابة الصحيحة هي "${options[correctIndex]}". ${mq.hintAr}`,
            explanation: mq.hintAr,
          };
        },
      });
    }
    return out;
  }

  if (item.kind === 'vocab-mcq') {
    for (const vm of item.data) {
      const { options, correctIndex } = shuffleMcqOptions(vm.options, vm.correctIndex);
      const baseId = vm.id;
      out.push({
        id: `${baseId}-${tag}`,
        baseId,
        formatBadge: 'Vocab MCQ',
        kind: 'mcq',
        dir: 'ltr',
        prompt: vm.prompt,
        options,
        correctIndex,
        hint: vm.trapExplanationAr || arch.fadedWorkedExample.takeawayAr,
        grade: (ans: WizardAnswer) => {
          const ok = ans.mcqIndex === correctIndex;
          const picked = typeof ans.mcqIndex === 'number' ? options[ans.mcqIndex] : '—';
          return {
            isCorrect: ok,
            userAnswerDisplay: picked,
            modelAnswerDisplay: options[correctIndex],
            whyRight: `صح! ${vm.trapExplanationAr}`,
            whyWrong: `الإجابة الصح: "${options[correctIndex]}". ${vm.trapExplanationAr}`,
            explanation: vm.trapExplanationAr,
          };
        },
      });
    }
    return out;
  }

  if (item.kind === 'paragraph') {
    const pg = item.data;
    const baseId = pg.id;
    out.push({
      id: `${baseId}-${tag}`,
      baseId,
      formatBadge: pg.format === 'Blog Post' ? 'Blog Post Writing' : 'Paragraph Writing',
      kind: 'textarea',
      dir: 'ltr',
      inputDir: 'ltr',
      context: `Format: ${pg.format} · Target: ~${pg.targetWords} words · Linking words: ${pg.linkingWords.slice(0, 5).join(', ')}`,
      prompt: `Write a ${pg.format.toLowerCase()} of about ${pg.targetWords} words on: "${pg.topic}"`,
      placeholder: `Write your ${pg.format.toLowerCase()} (${pg.targetWords} words)...`,
      hint: arch.fadedWorkedExample.takeawayAr,
      grade: (ans: WizardAnswer) => {
        const raw = (ans.text ?? '').trim();
        const fb = gradeParagraphItem(pg, raw);
        return {
          isCorrect: fb.isCorrect,
          userAnswerDisplay: raw || '—',
          modelAnswerDisplay: pg.modelParagraph,
          whyRight: fb.feedbackAr,
          whyWrong: fb.feedbackAr,
          explanation: fb.feedbackAr,
        };
      },
    });
    return out;
  }

  return out;
}

function extractAllFromArchetype(arch: Archetype, tag: string): WizardQuestion[] {
  const out: WizardQuestion[] = [
    ...extractFromPracticeItem(arch.guidingModelPractice, arch, `${tag}-gm`),
    ...extractFromPracticeItem(arch.unseenClonePractice, arch, `${tag}-cl`),
  ];

  // Append Wave 2 MOE official Rewrites & Model 3 Q7 Blog Post for matching archetypes
  const extraRewrites = WAVE2_REWRITES.filter((r) => r.archetypeId === arch.id).map((r) => r.item);
  if (extraRewrites.length > 0) {
    out.push(...extractFromPracticeItem({ kind: 'rewrite', data: extraRewrites }, arch, `${tag}-w2`));
  }
  if (arch.id === 'E17') {
    out.push(...extractFromPracticeItem({ kind: 'paragraph', data: WAVE2_BLOG_POST }, arch, `${tag}-w2`));
  }

  // Transfer check MCQ
  const { options, correctIndex } = shuffleMcqOptions(
    arch.transferCheck.options,
    arch.transferCheck.correctIndex,
  );
  const tcBase = `${arch.id}-transfer`;
  out.push({
    id: `${tcBase}-${tag}`,
    baseId: tcBase,
    formatBadge: 'Vocab MCQ',
    kind: 'mcq',
    dir: 'ltr',
    context: arch.shortTitle,
    prompt: arch.transferCheck.question,
    options,
    correctIndex,
    hint: arch.fadedWorkedExample.takeawayAr,
    grade: (ans: WizardAnswer) => {
      const ok = ans.mcqIndex === correctIndex;
      const picked = typeof ans.mcqIndex === 'number' ? options[ans.mcqIndex] : '—';
      return {
        isCorrect: ok,
        userAnswerDisplay: picked,
        modelAnswerDisplay: options[correctIndex],
        whyRight: arch.transferCheck.explanationAr,
        whyWrong: `الإجابة الصح: "${options[correctIndex]}". ${arch.transferCheck.explanationAr}`,
        explanation: arch.transferCheck.explanationAr,
      };
    },
  });

  return out;
}

export const GuidedMissionHost: React.FC = () => {
  const params = useMemo(() => parseDrop(window.location.search), []);

  const lesson = useMemo<WizardLessonBundle | null>(() => {
    if (!params) return null;
    const arch = getArchetypeById(params.archetypeId) ?? ARCHETYPES[0];

    const ownP = extractAllFromArchetype(arch, 'p');
    const peers = ARCHETYPES.filter((a) => a.id !== arch.id);
    const peerP = peers.flatMap((p) => extractAllFromArchetype(p, 'p'));

    // Practice (5): Anchor 2 from current lesson + fill to 5 distinct MOE formats (Dialogue, Cloze, Rewrite/Correct-Form, Comprehension, Vocab MCQ)
    const pAnchor = pickDiverseQuestions(ownP, 'english', 2);
    const pExclude = new Set(pAnchor.map((q) => q.baseId ?? q.id));
    const pFormats = new Set(pAnchor.map((q) => q.formatBadge));
    const pRest = pickDiverseQuestions(peerP, 'english', 5 - pAnchor.length, pExclude, pFormats);
    const practice5 = [...pAnchor, ...pRest].slice(0, 5);

    // Exam (5): Strictly non-overlapping MOE-format exam mix (exclude non-MOE Cloze from official exam!)
    const examExclude = new Set(practice5.map((q) => q.baseId ?? q.id));
    const ownE = extractAllFromArchetype(arch, 'e').filter((q) => q.formatBadge !== 'Cloze Word Box');
    const peerE = peers
      .flatMap((p) => extractAllFromArchetype(p, 'e'))
      .filter((q) => q.formatBadge !== 'Cloze Word Box');
    const eAnchor = pickDiverseQuestions(ownE, 'english', 2, examExclude);
    const eExclude2 = new Set([...examExclude, ...eAnchor.map((q) => q.baseId ?? q.id)]);
    const eFormats = new Set(eAnchor.map((q) => q.formatBadge));
    const eRest = pickDiverseQuestions(peerE, 'english', 5 - eAnchor.length, eExclude2, eFormats);
    const exam5 = [...eAnchor, ...eRest].slice(0, 5);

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
      practice5,
      exam5,
    };
  }, [params]);

  if (!params || !lesson) return null;
  return <GuidedMissionWizard params={params} lesson={lesson} />;
};
