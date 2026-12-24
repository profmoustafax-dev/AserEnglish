import { useState } from 'react';
import { CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import type { DialogueItem } from '../../types/english';
import { gradeDialogueItem, type GradeFeedback } from '../../engine/graders';
import { VoiceInputButton } from '../VoiceInputButton';

interface DialogueBuilderWidgetProps {
  item: DialogueItem;
  fadeLevel?: 3 | 2 | 1 | 0;
  sealed?: boolean;
  initialInputs?: Record<string, string>;
  onInputsChange?: (inputs: Record<string, string>) => void;
  onGraded?: (result: { earned: number; max: number; traps: string[]; inputs: Record<string, string> }) => void;
}

export function DialogueBuilderWidget({
  item,
  fadeLevel = 2,
  sealed = false,
  initialInputs,
  onInputsChange,
  onGraded,
}: DialogueBuilderWidgetProps) {
  const [inputs, setInputs] = useState<Record<string, string>>(initialInputs ?? {});
  const [result, setResult] = useState<{
    earned: number;
    max: number;
    details: Record<string, GradeFeedback>;
  } | null>(null);

  const updateInput = (blankId: string, val: string) => {
    const next = { ...inputs, [blankId]: val };
    setInputs(next);
    onInputsChange?.(next);
  };

  const handleCheck = () => {
    const graded = gradeDialogueItem(item, inputs);
    setResult(graded);
    const traps = Object.values(graded.details)
      .map((d) => d.trapId)
      .filter((t): t is string => Boolean(t));
    onGraded?.({ earned: graded.earned, max: graded.max, traps, inputs });
  };

  const handleRetryMissed = () => {
    if (!result) return;
    const next = { ...inputs };
    for (const [id, detail] of Object.entries(result.details)) {
      if (!detail.isCorrect) {
        next[id] = '';
      }
    }
    setInputs(next);
    setResult(null);
    onInputsChange?.(next);
  };

  const speakers = Array.from(new Set(item.turns.map((t) => t.speaker)));
  const firstSpeaker = speakers[0];

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-3.5 py-2.5">
        <p className="text-xs font-semibold text-sky-300 uppercase tracking-wide">Situation</p>
        <p className="text-sm text-slate-200 mt-0.5 italic">{item.context}</p>
      </div>

      <div className="space-y-3">
        {item.turns.map((turn, idx) => {
          const isFirst = turn.speaker === firstSpeaker;
          const blankId = turn.blankId;
          const detail = blankId && result ? result.details[blankId] : undefined;

          return (
            <div
              key={`${turn.speaker}-${idx}`}
              className={`rounded-xl border p-3.5 ${
                isFirst
                  ? 'bg-slate-900/90 border-slate-700/80'
                  : 'bg-slate-800/60 border-slate-700/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-bold text-sky-300">{turn.speaker}</span>
                {blankId && (
                  <span className="text-[11px] font-mono text-slate-400">
                    Blank ({blankId}) {turn.isQuestion ? '· Question (?)' : '· Response (.)'}
                  </span>
                )}
              </div>

              {!blankId ? (
                <p className="text-sm text-slate-100 leading-relaxed">{turn.text}</p>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-stretch gap-2">
                    <input
                      type="text"
                      value={inputs[blankId] || ''}
                      onChange={(e) => updateInput(blankId, e.target.value)}
                      placeholder={
                        turn.isQuestion
                          ? 'Type full English question...'
                          : 'Type natural English response...'
                      }
                      className={`flex-1 min-w-0 rounded-lg bg-slate-950 border px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400 min-h-[44px] ${
                        detail
                          ? detail.isCorrect
                            ? 'border-emerald-500/80'
                            : 'border-amber-500/80'
                          : 'border-slate-700'
                      }`}
                    />
                    {!sealed && (
                      <VoiceInputButton
                        language="en"
                        compact
                        promptHint={turn.modelAnswer || item.context}
                        onTranscript={(t) => updateInput(blankId, t)}
                      />
                    )}
                  </div>

                  {/* Scaffold chips (shown in L1-L3 when fadeLevel >= 1 and not sealed) */}
                  {!sealed && fadeLevel >= 1 && turn.scaffoldChips && turn.scaffoldChips.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {turn.scaffoldChips.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => updateInput(blankId, chip)}
                          className="rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 transition-colors min-h-[34px]"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Per-turn Wise Feedback */}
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
                        <p dir="rtl" lang="ar-EG" className="font-arabic leading-relaxed flex-1">
                          {detail.feedbackAr}
                        </p>
                      </div>
                      {!detail.isCorrect && turn.modelAnswer && (
                        <p className="text-[11px] text-slate-300 font-mono pl-6">
                          MOE Model: <span className="text-emerald-300">{turn.modelAnswer}</span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!sealed && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCheck}
              className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm px-4 py-2.5 min-h-[44px] transition-colors"
            >
              Check Step
            </button>
            {result && result.earned < result.max && (
              <button
                type="button"
                onClick={handleRetryMissed}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs px-3.5 py-2.5 min-h-[44px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Fix Missed Lines</span>
              </button>
            )}
          </div>

          {result && (
            <div className="text-sm font-mono font-bold tabular-nums">
              <span className={result.earned >= result.max * 0.75 ? 'text-emerald-400' : 'text-amber-400'}>
                {result.earned.toFixed(1)} / {result.max.toFixed(1)} marks
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
