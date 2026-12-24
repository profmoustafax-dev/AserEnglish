import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Clock, Lock, RotateCcw, Send, ShieldCheck } from 'lucide-react';
import { getSealedMirrorById } from '../data/index';
import {
  createEmptyMirrorSubmission,
  gradeSealedMirrorExam,
  type MirrorSubmission,
} from '../engine/graders';
import { useAserStore } from '../store/useAserStore';
import { useScreenContext } from '../context/ScreenContext';
import type { ExamSectionId, MirrorExamResult } from '../types/english';
import { VocabPrefixMcqWidget } from '../components/widgets/VocabPrefixMcqWidget';
import { ComprehensionPassageWidget } from '../components/widgets/ComprehensionPassageWidget';
import { StoryQuestionWidget } from '../components/widgets/StoryQuestionWidget';
import { RewriteSentenceWidget } from '../components/widgets/RewriteSentenceWidget';
import { CorrectBracketFormWidget } from '../components/widgets/CorrectBracketFormWidget';
import { DialogueBuilderWidget } from '../components/widgets/DialogueBuilderWidget';
import { ParagraphCoachWidget } from '../components/widgets/ParagraphCoachWidget';

const SECTIONS: Array<{ id: ExamSectionId; label: string; marks: string }> = [
  { id: 'Q1', label: 'Q1 Vocab', marks: '2.5m' },
  { id: 'Q2', label: 'Q2 Reading', marks: '6.0m' },
  { id: 'Q3', label: 'Q3 Story', marks: '4.0m' },
  { id: 'Q4', label: 'Q4 Rewrite', marks: '4.5m' },
  { id: 'Q5', label: 'Q5 Form', marks: '3.0m' },
  { id: 'Q6', label: 'Q6 Dialogue', marks: '4.0m' },
  { id: 'Q7', label: 'Q7 Paragraph', marks: '6.0m' },
];

function formatTimer(secondsLeft: number): string {
  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MirrorExamPage() {
  const { examId } = useParams<{ examId: string }>();
  const navigate = useNavigate();
  const { setScreenContext } = useScreenContext();
  const recordMirrorResult = useAserStore((s) => s.recordMirrorResult);

  const exam = getSealedMirrorById(examId || 'mirror-12') || getSealedMirrorById('mirror-12')!;

  const [activeSection, setActiveSection] = useState<ExamSectionId>('Q1');
  const [submission, setSubmission] = useState<MirrorSubmission>(() => createEmptyMirrorSubmission());
  const [secondsLeft, setSecondsLeft] = useState(exam.durationMinutes * 60);
  const [result, setResult] = useState<MirrorExamResult | null>(null);

  // Hermetic Sealed Exam Context Lock (Ask Tutor becomes UI-only while exam is active!)
  useEffect(() => {
    setScreenContext({
      currentScreen: result
        ? `ROI Debrief · Model ${exam.modelNumber}`
        : `Sealed Mirror Exam · Model ${exam.modelNumber}`,
      visibleControls: result
        ? ['Section Breakdown', 'ROI Recovery Queue', 'Retake Mirror', 'Ask Tutor', 'My Plan']
        : ['Q1–Q7 Section Jump Tabs', '120-Minute Timer', 'Submit Exam', 'Ask Tutor (UI Help Only)'],
      isSealedExam: !result,
    });
    return () => {
      setScreenContext({
        currentScreen: 'Exam Cockpit',
        visibleControls: ['Ask Tutor', 'My Plan'],
        isSealedExam: false,
      });
    };
  }, [exam.modelNumber, result, setScreenContext]);

  // Live 120-minute countdown timer
  useEffect(() => {
    if (result) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [result]);

  const handleSubmit = () => {
    const graded = gradeSealedMirrorExam(exam, submission);
    setResult(graded);
    recordMirrorResult(graded);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetake = () => {
    setSubmission(createEmptyMirrorSubmission());
    setSecondsLeft(exam.durationMinutes * 60);
    setResult(null);
    setActiveSection('Q1');
  };

  if (result) {
    return (
      <div className="space-y-6" data-testid="mirror-debrief-view">
        {/* Top Score Summary */}
        <div className="rounded-2xl bg-slate-900 border border-slate-700/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-sky-500/15 border border-sky-400/40 px-2.5 py-0.5 text-xs font-mono font-bold text-sky-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                ROI Exam Debrief · Official Model {exam.modelNumber}
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-100 mt-1.5">
                Sealed Mirror Result
              </h1>
            </div>
            <div className="text-right">
              <p
                data-testid="mirror-score-display"
                className={`text-3xl sm:text-4xl font-mono font-extrabold tabular-nums ${
                  result.percentage >= 75
                    ? 'text-emerald-400'
                    : result.percentage >= 50
                    ? 'text-sky-400'
                    : 'text-amber-400'
                }`}
              >
                {result.earnedMarks.toFixed(1)} / {result.totalMarks} ({result.percentage}%)
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Official 2026–2027 Blueprint Readiness Score
              </p>
            </div>
          </div>

          {/* 7-Section Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
            {result.sectionBreakdown.map((sec) => (
              <div
                key={sec.section}
                className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-xs font-mono font-bold text-sky-300">{sec.section}</p>
                  <p className="text-xs text-slate-300">{sec.label}</p>
                </div>
                <span
                  className={`text-sm font-mono font-bold tabular-nums ${
                    sec.earned >= sec.max * 0.75
                      ? 'text-emerald-400'
                      : sec.earned > 0
                      ? 'text-amber-300'
                      : 'text-slate-400'
                  }`}
                >
                  {sec.earned.toFixed(1)}/{sec.max.toFixed(1)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ROI Debrief Queue (Marks Recoverable / Hour) */}
        <section className="space-y-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-100">
              Fastest Marks to Recover Next (ROI Ranked)
            </h2>
            <p className="text-xs text-slate-400">
              Ordered by (Missed Marks × Exam Probability) ÷ Est. Hours to Mastery
            </p>
          </div>

          {result.roiDebrief.length === 0 ? (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/35 p-4 text-sm text-emerald-200">
              Full 30 / 30 marks verified on Sealed Model {exam.modelNumber}.
            </div>
          ) : (
            <div className="space-y-2.5">
              {result.roiDebrief.map((entry, idx) => (
                <div
                  key={`${entry.archetypeId}-${idx}`}
                  className="rounded-xl bg-slate-900 border border-slate-700/80 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-sky-400">
                        #{idx + 1} · {entry.archetypeId}
                      </span>
                      <span className="text-sm font-bold text-slate-100">{entry.title}</span>
                    </div>
                    <p className="text-xs font-mono text-amber-300">{entry.reason}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/mission/${entry.archetypeId}`)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs px-3.5 py-2.5 min-h-[44px]"
                  >
                    <span>Repair Now</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRetake}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs px-4 py-2.5 min-h-[44px]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retake Model {exam.modelNumber}</span>
          </button>
          <Link
            to="/mirrors"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 font-semibold text-xs px-4 py-2.5 min-h-[44px]"
          >
            <span>Back to Sealed Mirrors</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Hermetic Exam Paper Header */}
      <div className="rounded-2xl bg-slate-900 border border-slate-700/80 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded bg-slate-800 border border-slate-700 px-2 py-0.5 text-[11px] font-mono text-amber-300">
              <Lock className="w-3 h-3" />
              Sealed Mirror · Model {exam.modelNumber}
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              100% English · Zero Hints · 30 Marks
            </span>
          </div>
          <h1 className="text-base sm:text-lg font-extrabold text-slate-100 mt-1">
            {exam.title}
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm font-mono font-bold text-sky-300 tabular-nums">
            <Clock className="w-4 h-4" />
            <span>{formatTimer(secondsLeft)}</span>
          </div>
          <button
            type="button"
            onClick={handleSubmit}
            data-testid="submit-sealed-exam"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2.5 min-h-[44px]"
          >
            <Send className="w-4 h-4" />
            <span>Submit Exam</span>
          </button>
        </div>
      </div>

      {/* Section Jump Bar (Q1..Q7) */}
      <div className="flex flex-wrap gap-1.5">
        {SECTIONS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => setActiveSection(sec.id)}
            className={`rounded-lg border px-3 py-2 text-xs font-mono font-semibold min-h-[40px] transition-colors ${
              activeSection === sec.id
                ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            {sec.label} ({sec.marks})
          </button>
        ))}
      </div>

      {/* Active Exam Section Paper */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-700/80 p-4 sm:p-6">
        {activeSection === 'Q1' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-sky-300">
              Question 1 · Vocabulary — Choose the correct answer (2.5 Marks)
            </h2>
            <VocabPrefixMcqWidget
              items={exam.q1Vocab}
              sealed
              selections={submission.q1Vocab}
              onSelectionsChange={(q1Vocab) => setSubmission((s) => ({ ...s, q1Vocab }))}
            />
          </div>
        )}

        {activeSection === 'Q2' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-sky-300">
              Question 2 · Reading Comprehension (6.0 Marks)
            </h2>
            <ComprehensionPassageWidget
              item={exam.q2Reading}
              sealed
              mcqValues={submission.q2Mcq}
              openValues={submission.q2Open}
              onMcqChange={(q2Mcq) => setSubmission((s) => ({ ...s, q2Mcq }))}
              onOpenChange={(q2Open) => setSubmission((s) => ({ ...s, q2Open }))}
            />
          </div>
        )}

        {activeSection === 'Q3' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-sky-300">
              Question 3 · The Story — The School Garden Project (4.0 Marks)
            </h2>
            <StoryQuestionWidget
              item={exam.q3Story}
              sealed
              mcqValues={submission.q3Mcq}
              openValues={submission.q3Open}
              onMcqChange={(q3Mcq) => setSubmission((s) => ({ ...s, q3Mcq }))}
              onOpenChange={(q3Open) => setSubmission((s) => ({ ...s, q3Open }))}
            />
          </div>
        )}

        {activeSection === 'Q4' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-sky-300">
              Question 4 · Rewrite the following sentences (4.5 Marks)
            </h2>
            <RewriteSentenceWidget
              items={exam.q4Rewrite}
              sealed
              fadeLevel={0}
              values={submission.q4Rewrite}
              onValuesChange={(q4Rewrite) => setSubmission((s) => ({ ...s, q4Rewrite }))}
            />
          </div>
        )}

        {activeSection === 'Q5' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-sky-300">
              Question 5 · Complete with the correct form of the word(s) in brackets (3.0 Marks)
            </h2>
            <CorrectBracketFormWidget
              items={exam.q5CorrectForm}
              sealed
              fadeLevel={0}
              values={submission.q5CorrectForm}
              onValuesChange={(q5CorrectForm) => setSubmission((s) => ({ ...s, q5CorrectForm }))}
            />
          </div>
        )}

        {activeSection === 'Q6' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-sky-300">
              Question 6 · Complete the following dialogue (4.0 Marks)
            </h2>
            <DialogueBuilderWidget
              item={exam.q6Dialogue}
              sealed
              fadeLevel={0}
              initialInputs={submission.q6Dialogue}
              onInputsChange={(q6Dialogue) => setSubmission((s) => ({ ...s, q6Dialogue }))}
            />
          </div>
        )}

        {activeSection === 'Q7' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-sky-300">
              Question 7 · Paragraph Writing — 110 Words (6.0 Marks)
            </h2>
            <ParagraphCoachWidget
              item={exam.q7Paragraph}
              sealed
              fadeLevel={0}
              value={submission.q7Paragraph}
              onChange={(q7Paragraph) => setSubmission((s) => ({ ...s, q7Paragraph }))}
            />
          </div>
        )}
      </div>

      {/* Next Section / Final Submit Footer */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={activeSection === 'Q1'}
          onClick={() => {
            const idx = SECTIONS.findIndex((s) => s.id === activeSection);
            if (idx > 0) setActiveSection(SECTIONS[idx - 1].id);
          }}
          className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs px-4 py-2.5 min-h-[44px] disabled:opacity-40"
        >
          ← Previous Section
        </button>

        {activeSection !== 'Q7' ? (
          <button
            type="button"
            onClick={() => {
              const idx = SECTIONS.findIndex((s) => s.id === activeSection);
              if (idx < SECTIONS.length - 1) setActiveSection(SECTIONS[idx + 1].id);
            }}
            className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs px-4 py-2.5 min-h-[44px]"
          >
            Next Section →
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-4 py-2.5 min-h-[44px]"
          >
            <Send className="w-4 h-4" />
            <span>Finish &amp; Grade Exam</span>
          </button>
        )}
      </div>
    </div>
  );
}
