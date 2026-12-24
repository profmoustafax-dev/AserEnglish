import { useEffect, useState } from 'react';
import { Lightbulb, CheckCircle2 } from 'lucide-react';
import { LAYER3_MOCK_ARCHETYPES } from '../data/index';
import { useScreenContext } from '../context/ScreenContext';
import { PracticeItemRenderer } from '../components/widgets/PracticeItemRenderer';

export function MockPage() {
  const { setScreenContext } = useScreenContext();
  const [activeIdx, setActiveIdx] = useState(0);
  const [unlockedHints, setUnlockedHints] = useState<Record<string, boolean>>({});
  const [sectionScores, setSectionScores] = useState<Record<string, { earned: number; max: number }>>({});

  const current = LAYER3_MOCK_ARCHETYPES[activeIdx] || LAYER3_MOCK_ARCHETYPES[0];

  useEffect(() => {
    setScreenContext({
      currentScreen: 'Layer 3 Scaffolded Mock',
      currentArchetypeId: current?.id,
      currentArchetypeTitle: current?.title,
      currentAudioScript: current?.audioScriptAr,
      visibleControls: ['Section Tabs', 'Priced Hint Unlock (-0.5m cap)', 'Check Step', 'Speak', 'Ask Tutor', 'My Plan'],
      isSealedExam: false,
    });
  }, [current, setScreenContext]);

  const hintUnlocked = Boolean(unlockedHints[current.id]);

  const handleGraded = (res: { earned: number; max: number }) => {
    // Priced Step Unlock: unlocking the scaffold hint caps section credit by -0.5m
    const maxAllowed = hintUnlocked ? Math.max(0, res.max - 0.5) : res.max;
    const cappedEarned = Math.min(res.earned, maxAllowed);
    setSectionScores((prev) => ({
      ...prev,
      [current.id]: { earned: cappedEarned, max: res.max },
    }));
  };

  const totalEarned = Object.values(sectionScores).reduce((a, b) => a + b.earned, 0);
  const totalMax = Object.values(sectionScores).reduce((a, b) => a + b.max, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-sky-500/15 border border-sky-400/40 px-2 py-0.5 text-[11px] font-mono font-bold text-sky-300">
              Layer 3 · Scaffolded Mock
            </span>
            <span className="rounded-md bg-slate-800 border border-slate-700 px-2 py-0.5 text-[11px] font-mono text-slate-300">
              Practice Estimate — Supported
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-100 mt-1">
            Guided Blueprint Mock (Models 1–11)
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Priced checkpoint hints + Cairo Wise Feedback + Speak dictation. Held-out Models 12–14 stay sealed in Mirrors.
          </p>
        </div>

        <div className="rounded-xl bg-slate-900 border border-slate-700/80 px-4 py-2.5 text-right">
          <p className="text-[10px] font-mono uppercase text-slate-400">Supported Progress</p>
          <p className="text-base font-mono font-bold text-emerald-400 tabular-nums">
            {totalEarned.toFixed(1)} / {totalMax > 0 ? totalMax.toFixed(1) : '30.0'}m
          </p>
        </div>
      </div>

      {/* Section Stepper */}
      <div className="flex flex-wrap gap-1.5">
        {LAYER3_MOCK_ARCHETYPES.map((arch, idx) => {
          const scored = sectionScores[arch.id];
          const active = idx === activeIdx;
          return (
            <button
              key={arch.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-mono font-semibold min-h-[40px] transition-colors ${
                active
                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                  : scored
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              {scored && <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>
                {arch.section} · {arch.shortTitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Mock Section Workspace */}
      <div className="rounded-2xl bg-slate-900 border border-slate-700/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div>
            <p className="text-xs font-mono text-sky-400">
              {current.section} · {current.sectionLabel}
            </p>
            <h2 className="text-base font-bold text-slate-100">{current.title}</h2>
          </div>

          <button
            type="button"
            onClick={() => setUnlockedHints((prev) => ({ ...prev, [current.id]: true }))}
            disabled={hintUnlocked}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold min-h-[42px] ${
              hintUnlocked
                ? 'bg-amber-500/10 border-amber-500/35 text-amber-300'
                : 'bg-slate-800 hover:bg-slate-700 border-amber-400/40 text-amber-200'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
            <span>
              {hintUnlocked
                ? 'Checkpoint Unlocked (-0.5m cap)'
                : 'Unlock Checkpoint Hint (-0.5m cap)'}
            </span>
          </button>
        </div>

        {hintUnlocked && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 space-y-1">
            <p className="text-[11px] font-mono font-bold text-amber-300">
              Rule Formula: {current.whiteboard.formulaBox.line1}
            </p>
            <p dir="rtl" lang="ar-EG" className="text-xs text-amber-100 font-arabic leading-6">
              {current.fadedWorkedExample.takeawayAr}
            </p>
          </div>
        )}

        <PracticeItemRenderer
          key={current.id}
          item={current.unseenClonePractice}
          fadeLevel={hintUnlocked ? 2 : 0}
          onGraded={handleGraded}
        />
      </div>
    </div>
  );
}
