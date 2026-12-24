import { useState } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import type { ComprehensionItem } from '../../types/english';
import { gradeOpenQuestion, type GradeFeedback } from '../../engine/graders';
import { VoiceInputButton } from '../VoiceInputButton';

interface ComprehensionPassageWidgetProps {
  item: ComprehensionItem;
  sealed?: boolean;
  mcqValues?: Record<string, number | undefined>;
  openValues?: Record<string, string>;
  onMcqChange?: (next: Record<string, number | undefined>) => void;
  onOpenChange?: (next: Record<string, string>) => void;
  onGraded?: (result: { earned: number; max: number; traps: string[]; inputs: Record<string, string> }) => void;
}

const LETTERS = ['a', 'b', 'c', 'd'];

function highlightTargetWord(paragraph: string, target?: string) {
  if (!target) return paragraph;
  const rx = new RegExp(`(\\b${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b)`, 'gi');
  const parts = paragraph.split(rx);
  return parts.map((p, i) =>
    p.toLowerCase() === target.toLowerCase() ? (
      <mark
        key={i}
        className="bg-sky-500/25 text-sky-200 underline decoration-sky-400 underline-offset-4 px-1 rounded"
      >
        {p}
      </mark>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}

export function ComprehensionPassageWidget({
  item,
  sealed = false,
  mcqValues: controlledMcq,
  openValues: controlledOpen,
  onMcqChange,
  onOpenChange,
  onGraded,
}: ComprehensionPassageWidgetProps) {
  const [localMcq, setLocalMcq] = useState<Record<string, number | undefined>>({});
  const [localOpen, setLocalOpen] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState<{
    earned: number;
    max: number;
    mcqOk: Record<string, boolean>;
    openDetails: Record<string, GradeFeedback>;
  } | null>(null);

  const mcq = controlledMcq ?? localMcq;
  const open = controlledOpen ?? localOpen;

  const setMcq = (id: string, idx: number) => {
    const next = { ...mcq, [id]: idx };
    if (onMcqChange) onMcqChange(next);
    else setLocalMcq(next);
  };

  const setOpen = (id: string, val: string) => {
    const next = { ...open, [id]: val };
    if (onOpenChange) onOpenChange(next);
    else setLocalOpen(next);
  };

  const handleCheck = () => {
    let earned = 0;
    const mcqOk: Record<string, boolean> = {};
    const openDetails: Record<string, GradeFeedback> = {};
    const traps: string[] = [];

    for (const q of item.mcqQuestions) {
      const ok = mcq[q.id] === q.correctIndex;
      mcqOk[q.id] = ok;
      if (ok) earned += q.maxMarks;
      else traps.push('reading_mcq_miss');
    }

    for (const oq of item.openQuestions) {
      const res = gradeOpenQuestion(oq, open[oq.id] || '');
      openDetails[oq.id] = res;
      earned += res.earned;
      if (res.trapId) traps.push(res.trapId);
    }

    const totalEarned = Math.round(earned * 2) / 2;
    setGraded({ earned: totalEarned, max: item.maxMarks, mcqOk, openDetails });
    onGraded?.({ earned: totalEarned, max: item.maxMarks, traps, inputs: open });
  };

  return (
    <div className="space-y-4">
      {/* Reading Passage */}
      <article className="rounded-xl bg-slate-950/90 border border-slate-700/80 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300">
            Reading Passage · {item.title}
          </h4>
          {item.highlightedWord && (
            <span className="text-[11px] font-mono text-slate-400">
              Target: <span className="text-sky-300 underline">{item.highlightedWord}</span>
            </span>
          )}
        </div>
        <div className="space-y-2.5 text-sm sm:text-[15px] leading-7 text-slate-200">
          {item.paragraphs.map((p, idx) => (
            <p key={idx}>{highlightTargetWord(p, item.highlightedWord)}</p>
          ))}
        </div>
      </article>

      {/* Part A: MCQ */}
      <div className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
          A. Choose the correct answer
        </p>
        {item.mcqQuestions.map((q, idx) => {
          const chosen = mcq[q.id];
          const isOk = graded?.mcqOk[q.id];
          return (
            <div key={q.id} className="rounded-xl bg-slate-900 border border-slate-700/80 p-3.5 space-y-2.5">
              <p className="text-sm font-medium text-slate-100">
                <span className="font-mono text-sky-400 mr-1.5">A{idx + 1}.</span>
                {q.prompt}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, optIdx) => {
                  const selected = chosen === optIdx;
                  let cls = 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-200';
                  if (graded && !sealed) {
                    if (optIdx === q.correctIndex) cls = 'bg-emerald-500/15 border-emerald-400 text-emerald-100';
                    else if (selected && !isOk) cls = 'bg-amber-500/15 border-amber-400 text-amber-100';
                  } else if (selected) {
                    cls = 'bg-sky-500/20 border-sky-400 text-sky-100';
                  }
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => setMcq(q.id, optIdx)}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm min-h-[44px] transition-colors ${cls}`}
                    >
                      <span className="font-mono text-xs font-bold uppercase w-5 text-slate-400">
                        {LETTERS[optIdx]})
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
              {graded && !sealed && !isOk && (
                <p dir="rtl" lang="ar-EG" className="text-xs text-amber-200 font-arabic bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
                  {q.hintAr}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Part B: Open-Ended Written Questions */}
      <div className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
          B. Answer the following questions
        </p>
        {item.openQuestions.map((oq, idx) => {
          const detail = graded?.openDetails[oq.id];
          return (
            <div key={oq.id} className="rounded-xl bg-slate-900 border border-slate-700/80 p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-slate-100">
                  <span className="font-mono text-sky-400 mr-1.5">B{idx + 3}.</span>
                  {oq.prompt}
                </p>
                <span className="text-[11px] font-mono text-slate-400 shrink-0 tabular-nums">
                  {oq.maxMarks}m
                </span>
              </div>

              <div className="flex items-start gap-2">
                <textarea
                  rows={2}
                  value={open[oq.id] || ''}
                  onChange={(e) => setOpen(oq.id, e.target.value)}
                  placeholder="Write a clear English answer based on the passage..."
                  className="flex-1 min-w-0 rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
                {!sealed && (
                  <VoiceInputButton
                    language="en"
                    compact
                    promptHint={oq.modelAnswer}
                    onTranscript={(t) => setOpen(oq.id, t)}
                  />
                )}
              </div>

              {detail && !sealed && (
                <div
                  className={`rounded-lg px-3 py-2 text-xs space-y-1 ${
                    detail.isCorrect
                      ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-200'
                      : 'bg-amber-500/10 border border-amber-500/35 text-amber-200'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {detail.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <p dir="rtl" lang="ar-EG" className="font-arabic flex-1">
                      {detail.feedbackAr}
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-300 pl-6">
                    <span className="font-semibold text-emerald-300">MOE Model:</span> {oq.modelAnswer}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!sealed && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCheck}
            className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm px-4 py-2.5 min-h-[44px]"
          >
            Check Comprehension
          </button>
          {graded && (
            <span className="text-sm font-mono font-bold tabular-nums text-emerald-400">
              {graded.earned.toFixed(1)} / {graded.max.toFixed(1)} marks
            </span>
          )}
        </div>
      )}
    </div>
  );
}
