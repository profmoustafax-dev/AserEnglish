import { useState } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import type { VocabMcqItem } from '../../types/english';
import { gradeVocabMcqItems, type GradeFeedback } from '../../engine/graders';

interface VocabPrefixMcqWidgetProps {
  items: VocabMcqItem[];
  sealed?: boolean;
  selections?: Record<string, number | undefined>;
  onSelectionsChange?: (next: Record<string, number | undefined>) => void;
  onGraded?: (result: { earned: number; max: number; traps: string[]; inputs: Record<string, string> }) => void;
}

const OPTION_LETTERS = ['a', 'b', 'c', 'd'];

export function VocabPrefixMcqWidget({
  items,
  sealed = false,
  selections: controlledSelections,
  onSelectionsChange,
  onGraded,
}: VocabPrefixMcqWidgetProps) {
  const [localSelections, setLocalSelections] = useState<Record<string, number | undefined>>({});
  const selections = controlledSelections ?? localSelections;
  const [result, setResult] = useState<{
    earned: number;
    max: number;
    details: Record<string, GradeFeedback>;
  } | null>(null);

  const choose = (qId: string, idx: number) => {
    const next = { ...selections, [qId]: idx };
    if (onSelectionsChange) {
      onSelectionsChange(next);
    } else {
      setLocalSelections(next);
    }
  };

  const handleCheck = () => {
    const graded = gradeVocabMcqItems(items, selections);
    setResult(graded);
    const traps = Object.values(graded.details)
      .map((d) => d.trapId)
      .filter((t): t is string => Boolean(t));
    const inputs: Record<string, string> = {};
    for (const [k, v] of Object.entries(selections)) {
      if (typeof v === 'number') inputs[k] = String(v);
    }
    onGraded?.({ earned: graded.earned, max: graded.max, traps, inputs });
  };

  return (
    <div className="space-y-4">
      {items.map((q, qIndex) => {
        const chosen = selections[q.id];
        const detail = result?.details[q.id];

        return (
          <div
            key={q.id}
            className="rounded-xl bg-slate-900 border border-slate-700/80 p-3.5 sm:p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-slate-100 leading-relaxed">
                <span className="font-mono text-sky-400 mr-1.5">{qIndex + 1}.</span>
                {q.prompt}
              </p>
              <span className="text-[11px] font-mono text-slate-400 shrink-0 tabular-nums">
                {q.maxMarks}m
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {q.options.map((opt, optIdx) => {
                const isSelected = chosen === optIdx;
                let styleClass =
                  'bg-slate-950 hover:bg-slate-800/80 border-slate-700 text-slate-200';
                if (detail && !sealed) {
                  if (optIdx === q.correctIndex) {
                    styleClass = 'bg-emerald-500/15 border-emerald-400 text-emerald-100';
                  } else if (isSelected && !detail.isCorrect) {
                    styleClass = 'bg-amber-500/15 border-amber-400 text-amber-100';
                  }
                } else if (isSelected) {
                  styleClass = 'bg-sky-500/20 border-sky-400 text-sky-100';
                }

                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => choose(q.id, optIdx)}
                    className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors min-h-[44px] ${styleClass}`}
                  >
                    <span className="w-6 h-6 rounded-md bg-slate-800/90 border border-slate-600/80 flex items-center justify-center text-xs font-mono font-bold uppercase shrink-0">
                      {OPTION_LETTERS[optIdx]}
                    </span>
                    <span className="leading-snug">{opt}</span>
                  </button>
                );
              })}
            </div>

            {detail && !sealed && (
              <div
                className={`rounded-lg px-3 py-2.5 text-xs space-y-1.5 ${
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
                  <p dir="rtl" lang="ar-EG" className="font-arabic leading-relaxed flex-1">
                    {detail.feedbackAr}
                  </p>
                </div>

                {q.morphBreakdown && (
                  <div className="pl-6 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-sky-300">
                    <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700">
                      {q.morphBreakdown.base}
                    </span>
                    {q.morphBreakdown.affix && (
                      <>
                        <span>+</span>
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/40">
                          {q.morphBreakdown.affix}
                        </span>
                      </>
                    )}
                    <span>→</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-200">
                      {q.morphBreakdown.result}
                    </span>
                    <span className="text-slate-400">({q.morphBreakdown.rule})</span>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {!sealed && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCheck}
            className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm px-4 py-2.5 min-h-[44px]"
          >
            Check Answers
          </button>
          {result && (
            <span className="text-sm font-mono font-bold tabular-nums text-emerald-400">
              {result.earned.toFixed(1)} / {result.max.toFixed(1)} marks
            </span>
          )}
        </div>
      )}
    </div>
  );
}
