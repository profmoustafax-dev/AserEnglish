import { useState } from 'react';
import { CheckCircle2, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import type { ParagraphItem } from '../../types/english';
import { countWords, gradeParagraphItem, type ParagraphRubricResult } from '../../engine/graders';
import { VoiceInputButton } from '../VoiceInputButton';

interface ParagraphCoachWidgetProps {
  item: ParagraphItem;
  fadeLevel?: 3 | 2 | 1 | 0;
  sealed?: boolean;
  value?: string;
  onChange?: (val: string) => void;
  onGraded?: (result: { earned: number; max: number; traps: string[]; inputs: Record<string, string> }) => void;
}

export function ParagraphCoachWidget({
  item,
  fadeLevel = 2,
  sealed = false,
  value: controlledValue,
  onChange,
  onGraded,
}: ParagraphCoachWidgetProps) {
  const [localText, setLocalText] = useState('');
  const text = controlledValue ?? localText;
  const [result, setResult] = useState<ParagraphRubricResult | null>(null);
  const [showModel, setShowModel] = useState(false);

  const setText = (next: string) => {
    if (onChange) onChange(next);
    else setLocalText(next);
  };

  const words = countWords(text);
  const wordColor =
    words >= 100
      ? 'text-emerald-400'
      : words >= 60
      ? 'text-sky-300'
      : words > 0
      ? 'text-amber-300'
      : 'text-slate-400';

  const handleCheck = () => {
    const graded = gradeParagraphItem(item, text);
    setResult(graded);
    onGraded?.({
      earned: graded.earned,
      max: graded.max,
      traps: graded.trapId ? [graded.trapId] : [],
      inputs: { paragraph: text },
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-slate-950/90 border border-slate-700/80 p-3.5 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-sky-300">
            {item.format} · Target {item.targetWords} Words
          </span>
          <span className={`text-sm font-mono font-bold tabular-nums ${wordColor}`}>
            {words} / {item.targetWords} words
          </span>
        </div>
        <p className="text-sm sm:text-base font-semibold text-slate-100">
          Write a {item.format.toLowerCase()} of ONE HUNDRED and TEN (110) words on:{' '}
          <span className="text-sky-300">“{item.topic}”</span>
        </p>
      </div>

      {/* Linking Words & Starter Frames (shown only in L1-L3 practice when fadeLevel >= 1) */}
      {!sealed && fadeLevel >= 1 && (
        <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-400 mr-1">Linking Words:</span>
            {item.linkingWords.map((lw) => (
              <button
                key={lw}
                type="button"
                onClick={() => setText(text ? `${text.trim()} ${lw}, ` : `${lw}, `)}
                className="rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-700 px-2 py-1 text-xs font-mono text-sky-300 min-h-[32px]"
              >
                + {lw}
              </button>
            ))}
          </div>

          {item.starterFrames.length > 0 && (
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-400">4-Part Structure Frames:</span>
              <div className="flex flex-wrap gap-1.5">
                {item.starterFrames.map((frame, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setText(text ? `${text.trim()} ${frame}` : frame)}
                    className="rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 text-left"
                  >
                    {frame}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Editor */}
      <div className="space-y-2">
        <textarea
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Start with a clear Topic Sentence, add 3 supporting details with linking words (However, Moreover, Therefore), and finish with a Closing Sentence..."
          className="w-full rounded-xl bg-slate-950 border border-slate-700 p-3.5 text-sm sm:text-[15px] leading-7 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400"
        />

        {!sealed && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCheck}
                className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm px-4 py-2.5 min-h-[44px]"
              >
                Grade Paragraph (6m)
              </button>
              <VoiceInputButton
                language="en"
                promptHint={`${item.topic}. ${item.linkingWords.join(', ')}`}
                onTranscript={(spoken) => setText(text ? `${text.trim()} ${spoken}` : spoken)}
              />
            </div>

            {result && (
              <span className="text-sm font-mono font-bold tabular-nums text-emerald-400">
                {result.earned.toFixed(1)} / {result.max.toFixed(1)} marks
              </span>
            )}
          </div>
        )}
      </div>

      {/* Live 4-Part MOE Rubric Checklist & Feedback (Practice only) */}
      {result && !sealed && (
        <div className="space-y-3">
          <div
            className={`rounded-xl px-3.5 py-3 text-xs space-y-2 ${
              result.isCorrect
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-200'
                : 'bg-amber-500/10 border border-amber-500/35 text-amber-200'
            }`}
          >
            <div className="flex items-start gap-2">
              {result.isCorrect ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              )}
              <p dir="rtl" lang="ar-EG" className="font-arabic text-sm leading-relaxed flex-1">
                {result.feedbackAr}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-1.5">
                <p className="text-[10px] text-slate-400 uppercase">Topic Sentence</p>
                <p className={`text-xs font-bold ${result.checklist.hasTopicSentence ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {result.checklist.hasTopicSentence ? 'Clear' : 'Add opener'}
                </p>
              </div>
              <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-1.5">
                <p className="text-[10px] text-slate-400 uppercase">Word Target</p>
                <p className={`text-xs font-bold tabular-nums ${result.checklist.hasEnoughWords ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {result.wordCount} / {item.targetWords}
                </p>
              </div>
              <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-1.5">
                <p className="text-[10px] text-slate-400 uppercase">Linking Words</p>
                <p className={`text-xs font-bold ${result.checklist.hasLinkingWords ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {result.checklist.hasLinkingWords ? '2+ Used' : 'Add linkers'}
                </p>
              </div>
              <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-1.5">
                <p className="text-[10px] text-slate-400 uppercase">Key Ideas</p>
                <p className="text-xs font-bold tabular-nums text-sky-300">
                  {result.checklist.ideasCovered} / {result.checklist.ideasTotal}
                </p>
              </div>
            </div>
          </div>

          {/* Collapsible Official MOE Model Paragraph Comparison */}
          <div className="rounded-xl bg-slate-900 border border-slate-700/80 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowModel((v) => !v)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-bold text-sky-300 hover:bg-slate-800/70 min-h-[44px]"
            >
              <span>Compare with Official MOE 110-Word Model</span>
              {showModel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showModel && (
              <div className="border-t border-slate-800 p-3.5 text-sm leading-7 text-slate-200 bg-slate-950/70">
                {item.modelParagraph}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
