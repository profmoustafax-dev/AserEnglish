import { useState } from 'react';
import { CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import type { ClozeItem } from '../../types/english';
import { gradeClozeItem, type GradeFeedback } from '../../engine/graders';

interface ClozeWordBoxWidgetProps {
  item: ClozeItem;
  sealed?: boolean;
  onGraded?: (result: { earned: number; max: number; traps: string[]; inputs: Record<string, string> }) => void;
}

export function ClozeWordBoxWidget({ item, sealed = false, onGraded }: ClozeWordBoxWidgetProps) {
  const blankIds = Object.keys(item.answers);
  const [activeBlank, setActiveBlank] = useState<string>(blankIds[0] || '');
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{
    earned: number;
    max: number;
    details: Record<string, GradeFeedback>;
  } | null>(null);

  const usedWords = new Set(Object.values(selections).filter(Boolean));
  const allFilled = blankIds.every((id) => Boolean(selections[id]));

  const handleWordTap = (word: string) => {
    if (!activeBlank) return;
    const next = { ...selections };
    // If word was already placed in another blank, move it cleanly
    for (const [bId, val] of Object.entries(next)) {
      if (val === word) delete next[bId];
    }
    next[activeBlank] = word;
    setSelections(next);
    setResult(null);

    // Advance focus to next empty blank
    const nextEmpty = blankIds.find((id) => !next[id]);
    if (nextEmpty) setActiveBlank(nextEmpty);
  };

  const handleClearBlank = (blankId: string) => {
    const next = { ...selections };
    delete next[blankId];
    setSelections(next);
    setActiveBlank(blankId);
    setResult(null);
  };

  const handleCheck = () => {
    const graded = gradeClozeItem(item, selections);
    setResult(graded);
    const traps = Object.values(graded.details)
      .map((d) => d.trapId)
      .filter((t): t is string => Boolean(t));
    onGraded?.({ earned: graded.earned, max: graded.max, traps, inputs: selections });
  };

  return (
    <div className="space-y-4">
      {/* 6-Word Box (tap-first, zero drag-only traps) */}
      <div className="rounded-xl bg-slate-950/90 border border-slate-700/80 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wide text-sky-300">
            Word Box (Tap a blank, then tap a word)
          </span>
          <span className="text-[11px] font-mono text-slate-400">
            {blankIds.length} gaps · 2 distractors
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {item.wordBox.map((word) => {
            const isUsed = usedWords.has(word);
            const isDistractorCrossed = allFilled && !isUsed;
            return (
              <button
                key={word}
                type="button"
                onClick={() => handleWordTap(word)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold border transition-colors min-h-[44px] ${
                  isUsed
                    ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                    : isDistractorCrossed
                    ? 'bg-slate-900/50 border-slate-800 text-slate-500 line-through'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100'
                }`}
              >
                {word}
              </button>
            );
          })}
        </div>
      </div>

      {/* Passage with inline interactive blanks */}
      <div className="rounded-xl bg-slate-900 border border-slate-700/80 p-4 text-sm sm:text-base leading-8 text-slate-100">
        {item.segments.map((seg, idx) => {
          if (seg.text) {
            return <span key={idx}>{seg.text}</span>;
          }
          if (!seg.blankId) return null;
          const bId = seg.blankId;
          const chosen = selections[bId];
          const detail = result?.details[bId];
          const isFocused = activeBlank === bId;

          return (
            <button
              key={idx}
              type="button"
              onClick={() => (chosen && isFocused ? handleClearBlank(bId) : setActiveBlank(bId))}
              className={`inline-flex items-center justify-center mx-1 px-2.5 py-0.5 rounded-md font-mono font-semibold text-sm border align-baseline min-w-[76px] min-h-[34px] transition-colors ${
                detail
                  ? detail.isCorrect
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : isFocused
                  ? 'bg-sky-500/20 border-sky-400 text-sky-100 ring-2 ring-sky-400/40'
                  : chosen
                  ? 'bg-slate-800 border-slate-600 text-sky-200'
                  : 'bg-slate-950 border-dashed border-slate-600 text-slate-400'
              }`}
            >
              {chosen || `(${bId})`}
            </button>
          );
        })}
      </div>

      {/* Per-blank Wise Feedback */}
      {result && !sealed && (
        <div className="space-y-2">
          {blankIds.map((bId) => {
            const d = result.details[bId];
            if (!d) return null;
            return (
              <div
                key={bId}
                className={`rounded-lg px-3 py-2 text-xs flex items-start gap-2 ${
                  d.isCorrect
                    ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-200'
                    : 'bg-amber-500/10 border border-amber-500/35 text-amber-200'
                }`}
              >
                {d.isCorrect ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                )}
                <span className="font-mono font-bold text-slate-300 shrink-0">({bId})</span>
                <p dir="rtl" lang="ar-EG" className="font-arabic flex-1">
                  {d.feedbackAr}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {!sealed && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCheck}
              className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm px-4 py-2.5 min-h-[44px]"
            >
              Check Step
            </button>
            <button
              type="button"
              onClick={() => {
                setSelections({});
                setResult(null);
                setActiveBlank(blankIds[0] || '');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs px-3.5 py-2.5 min-h-[44px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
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
