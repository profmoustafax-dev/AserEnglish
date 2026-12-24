import { useState } from 'react';
import { CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import type { RewriteItem } from '../../types/english';
import { gradeRewriteItem, type GradeFeedback } from '../../engine/graders';
import { VoiceInputButton } from '../VoiceInputButton';

interface RewriteSentenceWidgetProps {
  items: RewriteItem[];
  fadeLevel?: 3 | 2 | 1 | 0;
  sealed?: boolean;
  values?: Record<string, string>;
  onValuesChange?: (next: Record<string, string>) => void;
  onGraded?: (result: { earned: number; max: number; traps: string[]; inputs: Record<string, string> }) => void;
}

export function RewriteSentenceWidget({
  items,
  fadeLevel = 2,
  sealed = false,
  values: controlledValues,
  onValuesChange,
  onGraded,
}: RewriteSentenceWidgetProps) {
  const [localValues, setLocalValues] = useState<Record<string, string>>({});
  const values = controlledValues ?? localValues;
  const [details, setDetails] = useState<Record<string, GradeFeedback> | null>(null);

  const setVal = (id: string, val: string) => {
    const next = { ...values, [id]: val };
    if (onValuesChange) onValuesChange(next);
    else setLocalValues(next);
  };

  const handleCheck = () => {
    const nextDetails: Record<string, GradeFeedback> = {};
    let earned = 0;
    let max = 0;
    const traps: string[] = [];

    for (const item of items) {
      const res = gradeRewriteItem(item, values[item.id] || '');
      nextDetails[item.id] = res;
      earned += res.earned;
      max += item.maxMarks;
      if (res.trapId) traps.push(res.trapId);
    }

    setDetails(nextDetails);
    onGraded?.({
      earned: Math.round(earned * 2) / 2,
      max: Math.round(max * 2) / 2,
      traps,
      inputs: values,
    });
  };

  const handleRetryMissed = () => {
    if (!details) return;
    const next = { ...values };
    for (const item of items) {
      if (!details[item.id]?.isCorrect) {
        next[item.id] = '';
      }
    }
    if (onValuesChange) onValuesChange(next);
    else setLocalValues(next);
    setDetails(null);
  };

  const totalEarned = details
    ? Math.round(Object.values(details).reduce((a, b) => a + b.earned, 0) * 2) / 2
    : 0;
  const totalMax = Math.round(items.reduce((a, b) => a + b.maxMarks, 0) * 2) / 2;

  return (
    <div className="space-y-4">
      {items.map((item, idx) => {
        const d = details?.[item.id];
        return (
          <div
            key={item.id}
            className="rounded-xl bg-slate-900 border border-slate-700/80 p-3.5 sm:p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm sm:text-[15px] text-slate-100 font-medium leading-relaxed">
                <span className="font-mono text-sky-400 mr-1.5">{idx + 1}.</span>
                {item.originalSentence}{' '}
                <span className="inline-block ml-1 rounded-md bg-sky-500/15 border border-sky-400/40 px-2 py-0.5 font-mono text-xs font-bold text-sky-300">
                  ({item.bracketCue})
                </span>
              </p>
              <span className="text-[11px] font-mono text-slate-400 shrink-0 tabular-nums">
                {item.maxMarks}m
              </span>
            </div>

            <div className="flex items-stretch gap-2">
              <input
                type="text"
                value={values[item.id] || ''}
                onChange={(e) => setVal(item.id, e.target.value)}
                placeholder={`Rewrite using (${item.bracketCue})...`}
                className={`flex-1 min-w-0 rounded-lg bg-slate-950 border px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400 min-h-[44px] ${
                  d
                    ? d.isCorrect
                      ? 'border-emerald-500/80'
                      : 'border-amber-500/80'
                    : 'border-slate-700'
                }`}
              />
              {!sealed && (
                <VoiceInputButton
                  language="en"
                  compact
                  promptHint={item.modelAnswer}
                  onTranscript={(t) => setVal(item.id, t)}
                />
              )}
            </div>

            {!sealed && fadeLevel >= 1 && item.scaffoldChips && item.scaffoldChips.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {item.scaffoldChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      const cur = (values[item.id] || '').trim();
                      setVal(item.id, cur ? `${cur} ${chip}` : chip);
                    }}
                    className="rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs font-mono text-sky-200 min-h-[34px]"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            )}

            {d && !sealed && (
              <div
                className={`rounded-lg px-3 py-2 text-xs space-y-1 ${
                  d.isCorrect
                    ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-200'
                    : 'bg-amber-500/10 border border-amber-500/35 text-amber-200'
                }`}
              >
                <div className="flex items-start gap-2">
                  {d.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <p dir="rtl" lang="ar-EG" className="font-arabic flex-1 leading-relaxed">
                    {d.feedbackAr}
                  </p>
                </div>
                {!d.isCorrect && (
                  <p className="text-[11px] text-slate-300 font-mono pl-6">
                    MOE Model: <span className="text-emerald-300">{item.modelAnswer}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}

      {!sealed && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCheck}
              className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm px-4 py-2.5 min-h-[44px]"
            >
              Check Rewrites
            </button>
            {details && totalEarned < totalMax && (
              <button
                type="button"
                onClick={handleRetryMissed}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs px-3.5 py-2.5 min-h-[44px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Fix Missed Only</span>
              </button>
            )}
          </div>
          {details && (
            <span className="text-sm font-mono font-bold tabular-nums text-emerald-400">
              {totalEarned.toFixed(1)} / {totalMax.toFixed(1)} marks
            </span>
          )}
        </div>
      )}
    </div>
  );
}
