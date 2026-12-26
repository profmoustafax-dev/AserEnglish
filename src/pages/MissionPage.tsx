import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { getArchetypeById, getToolUnlockById } from '../data/index';
import { useAserStore } from '../store/useAserStore';
import { useScreenContext } from '../context/ScreenContext';
import { WhiteboardCard } from '../components/WhiteboardCard';
import { AudioTutorBar } from '../components/AudioTutorBar';
import { PracticeItemRenderer } from '../components/widgets/PracticeItemRenderer';
import { normalizeEnglish } from '../engine/graders';
import type { CircuitBreakerAction } from '../engine/adaptive';

type MissionTab = 'brief' | 'guiding' | 'clone' | 'transfer';

export function MissionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { setScreenContext } = useScreenContext();

  const archetype = getArchetypeById(id || 'E01') || getArchetypeById('E01')!;
  const prog = useAserStore((s) => s.progress[archetype.id]);
  const recordPracticeAttempt = useAserStore((s) => s.recordPracticeAttempt);
  const rescueCheckpoint = useAserStore((s) => s.rescueCheckpoint);
  const saveRescueCheckpoint = useAserStore((s) => s.saveRescueCheckpoint);
  const clearRescueCheckpoint = useAserStore((s) => s.clearRescueCheckpoint);

  const restoredHere = rescueCheckpoint?.archetypeId === archetype.id ? rescueCheckpoint : null;
  const [tab, setTab] = useState<MissionTab>(restoredHere ? restoredHere.stage : 'brief');
  const [circuitNotice, setCircuitNotice] = useState<CircuitBreakerAction>('normal');
  const [lastSavedInputs, setLastSavedInputs] = useState<Record<string, string>>(restoredHere?.savedInputs ?? {});
  const [fadedAnswer, setFadedAnswer] = useState('');
  const [fadedChecked, setFadedChecked] = useState(false);
  const [transferPicked, setTransferPicked] = useState<number | null>(null);
  const [parkedNotice, setParkedNotice] = useState(false);

  const primaryToolId = archetype.prereqToolIds[0] || 'T01';
  const primaryTool = getToolUnlockById(primaryToolId);

  useEffect(() => {
    setScreenContext({
      currentScreen: `Mission ${archetype.id}`,
      currentArchetypeId: archetype.id,
      currentArchetypeTitle: archetype.title,
      currentAudioScript: archetype.audioScriptAr,
      visibleControls: [
        'Zoom Whiteboard',
        'Listen / Speed 1.15x',
        '1. Brief & Example',
        '2. Guiding Practice',
        '3. Unseen Clone',
        '4. Transfer Check',
        'Tool Unlock',
        'Ask Tutor',
        'My Plan',
      ],
      isSealedExam: false,
    });
  }, [archetype, setScreenContext]);

  const handleGraded = (
    isUnseenClone: boolean,
    res: { earned: number; max: number; traps: string[]; inputs: Record<string, string> },
  ) => {
    setLastSavedInputs(res.inputs);
    if (restoredHere) clearRescueCheckpoint();
    const outcome = recordPracticeAttempt({
      archetypeId: archetype.id,
      isUnseenClone,
      earned: res.earned,
      max: res.max,
      traps: res.traps,
    });
    setCircuitNotice(outcome.circuitBreaker);
  };

  const handleLaunchRescue = () => {
    saveRescueCheckpoint({
      archetypeId: archetype.id,
      toolId: primaryToolId,
      stage: tab === 'clone' ? 'clone' : 'guiding',
      savedInputs: lastSavedInputs,
      savedAt: new Date().toISOString(),
    });
    navigate(`/rescue/${primaryToolId}`);
  };

  const blankStep = archetype.fadedWorkedExample.steps.find((s) => s.isBlank);
  const fadedCorrect =
    blankStep?.answer &&
    normalizeEnglish(fadedAnswer) === normalizeEnglish(blankStep.answer);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-sky-300"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Cockpit</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-sky-500/15 border border-sky-400/35 px-2 py-0.5 text-xs font-mono font-bold text-sky-300">
              {archetype.id} · {archetype.section}
            </span>
            <span className="rounded-md bg-slate-800 border border-slate-700 px-2 py-0.5 text-[11px] font-mono text-slate-300">
              {archetype.authority === 'official' ? 'Official Spec' : 'Practice Estimate'}
            </span>
            <span className="text-xs font-mono text-emerald-400 tabular-nums">
              {(prog?.securedMarks ?? 0).toFixed(1)} / {archetype.marksWeight}m secured
            </span>
          </div>
          <h1 className="text-lg sm:text-2xl font-extrabold text-slate-100">{archetype.title}</h1>
        </div>

        {/* 3-Axis Competency Strip */}
        {prog && (
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-center">
            <div className="px-1.5">
              <p className="text-[10px] font-mono text-slate-400">Concept</p>
              <p className="text-xs font-mono font-bold text-sky-300 tabular-nums">
                {prog.competency.conceptualPrereq}%
              </p>
            </div>
            <div className="px-1.5 border-x border-slate-800">
              <p className="text-[10px] font-mono text-slate-400">Execution</p>
              <p className="text-xs font-mono font-bold text-emerald-300 tabular-nums">
                {prog.competency.proceduralExecution}%
              </p>
            </div>
            <div className="px-1.5">
              <p className="text-[10px] font-mono text-slate-400">Phrasing</p>
              <p className="text-xs font-mono font-bold text-amber-300 tabular-nums">
                {prog.competency.examEnglishPhrasing}%
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Checkpoint Restored Banner */}
      {restoredHere && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/35 px-4 py-3 flex items-center justify-between gap-2 text-xs text-emerald-200">
          <span>Tool Unlock complete — your exact Prep 3 mission step was restored.</span>
          <button
            type="button"
            onClick={clearRescueCheckpoint}
            className="text-emerald-300 underline font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Memorization Illusion Guard Banner */}
      {prog?.status === 'memorization_guard' && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/40 p-4 flex items-start gap-3 text-xs text-amber-200">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-amber-300">Unseen Transfer Verification Needed</p>
            <p dir="rtl" lang="ar-EG" className="font-arabic leading-6">
              الـ Guiding Model مشي كويس، بس الـ Unseen Clone وقع في تفصيلة. عشان نضمن إن الدرجة مضمونة في الامتحان الحقيقي، قفّل الـ Unseen Clone لوحدك بدون تلميحات عشان نفتحلك الدرجة الكاملة.
            </p>
          </div>
        </div>
      )}

      {/* 2-FAIL CIRCUIT BREAKER CARD (Never forces a 3rd cold retry!) */}
      {(circuitNotice === 'tool_unlock' || circuitNotice === 'park_for_tomorrow') && !parkedNotice && (
        <div
          data-testid="circuit-breaker-card"
          className="rounded-xl bg-amber-500/10 border border-amber-400/50 p-4 space-y-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-amber-300">
                {circuitNotice === 'park_for_tomorrow'
                  ? 'Smart Pause — Lock In Tomorrow'
                  : '2-Fail Circuit Breaker — 90s Tool Unlock Ready'}
              </h2>
              <p dir="rtl" lang="ar-EG" className="text-xs text-amber-100 font-arabic leading-6">
                {circuitNotice === 'park_for_tomorrow'
                  ? 'كفاية محاولات باردة على النقطة دي النهاردة يا آسر. هنركنها نضيفة لبكرة، أو نفتح الـ Tool Unlock السريع ونرجع بعدين.'
                  : 'وقّف محاولات عشوائية يا آسر — في 90 ثانية هنفك العقبة الأساسية في الـ Tool Unlock ونرجع لنفس مكانك بالضبط وشغلك محفوظ.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {primaryTool && (
              <button
                type="button"
                onClick={handleLaunchRescue}
                data-testid="launch-tool-unlock-btn"
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs px-4 py-2.5 min-h-[44px]"
              >
                <Wrench className="w-4 h-4" />
                <span>Launch 90s Tool Unlock ({primaryTool.id})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setTab('brief');
                setCircuitNotice('normal');
              }}
              className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs px-3.5 py-2.5 min-h-[44px]"
            >
              Review Faded Example
            </button>
            {circuitNotice === 'park_for_tomorrow' && (
              <button
                type="button"
                onClick={() => setParkedNotice(true)}
                className="rounded-lg bg-slate-900 border border-slate-700 text-slate-300 text-xs font-semibold px-3.5 py-2.5 min-h-[44px]"
              >
                Park Cleanly for Tomorrow
              </button>
            )}
          </div>
        </div>
      )}

      {parkedNotice && (
        <div className="rounded-xl bg-slate-900 border border-slate-700 p-4 text-xs text-slate-200 flex items-center justify-between gap-2">
          <span>Parked cleanly for tomorrow’s fresh session. Pick another mission or take a break.</span>
          <Link to="/" className="text-sky-300 font-bold underline">
            Cockpit
          </Link>
        </div>
      )}

      {/* Stage Switcher Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(
          [
            { id: 'brief', label: '1. Brief & Board' },
            { id: 'guiding', label: '2. Guiding Practice' },
            { id: 'clone', label: '3. Unseen Clone' },
            { id: 'transfer', label: '4. Transfer Check' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors min-h-[44px] ${
              tab === t.id
                ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Desktop 2-Column Workspace: Left = Whiteboard + Audio, Right = Active Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Reference Column */}
        <div className="lg:col-span-5 space-y-4">
          <WhiteboardCard spec={archetype.whiteboard} />
          <AudioTutorBar
            id={`arch:${archetype.id}`}
            label={`${archetype.id} · ${archetype.shortTitle}`}
            staticRelPath={archetype.audioClipRelPath}
            scriptAr={archetype.audioScriptAr}
            keyTerms={archetype.keyTerms}
          />
          {primaryTool && (
            <button
              type="button"
              onClick={handleLaunchRescue}
              className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/35 px-4 py-3 flex items-center justify-between text-xs font-semibold text-amber-300 min-h-[44px]"
            >
              <span className="inline-flex items-center gap-2">
                <Wrench className="w-4 h-4" />
                <span>Need a 90s Prerequisite Unlock? ({primaryTool.title})</span>
              </span>
              <span className="font-mono">90s</span>
            </button>
          )}
        </div>

        {/* Right Interactive Column */}
        <div className="lg:col-span-7 rounded-2xl bg-slate-900/90 border border-slate-700/80 p-4 sm:p-5 space-y-4">
          {tab === 'brief' && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-sky-400">
                  Faded Worked Example · Models {archetype.sourceModels.join(', ')}
                </p>
                <h2 className="text-base font-bold text-slate-100 mt-1">
                  {archetype.fadedWorkedExample.prompt}
                </h2>
              </div>

              <div className="space-y-2.5">
                {archetype.fadedWorkedExample.steps.map((st, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-slate-950/90 border border-slate-800 p-3.5 space-y-2"
                  >
                    <p className="text-xs font-mono font-bold text-sky-300">{st.label}</p>
                    {!st.isBlank ? (
                      <p className="text-sm text-slate-200">{st.detail}</p>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-sm text-slate-300">{st.detail}</p>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={fadedAnswer}
                            onChange={(e) => {
                              setFadedAnswer(e.target.value);
                              setFadedChecked(false);
                            }}
                            placeholder="Fill the final faded step..."
                            className="flex-1 min-w-0 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm font-mono text-slate-100 min-h-[44px]"
                          />
                          <button
                            type="button"
                            onClick={() => setFadedChecked(true)}
                            className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs px-3.5 py-2.5 min-h-[44px]"
                          >
                            Verify
                          </button>
                        </div>
                        {fadedChecked && (
                          <p
                            className={`text-xs font-mono ${
                              fadedCorrect ? 'text-emerald-400' : 'text-amber-300'
                            }`}
                          >
                            {fadedCorrect
                              ? 'Exact match! Ready for Guiding Practice.'
                              : `Expected: ${st.answer}`}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5">
                <p dir="rtl" lang="ar-EG" className="text-sm text-emerald-200 font-arabic leading-7">
                  {archetype.fadedWorkedExample.takeawayAr}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setTab('guiding')}
                className="w-full rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm py-3 min-h-[44px]"
              >
                Continue to Guiding Practice →
              </button>
            </div>
          )}

          {tab === 'guiding' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-sky-400">
                    Step 2 · Guiding Model Practice (Fade Level {prog?.fadeLevel ?? 2})
                  </p>
                  <h2 className="text-base font-bold text-slate-100">Official Exam Pattern</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('clone')}
                  className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 underline"
                >
                  Jump to Unseen Clone →
                </button>
              </div>

              <PracticeItemRenderer
                key={`${archetype.id}-guiding`}
                item={archetype.guidingModelPractice}
                fadeLevel={prog?.fadeLevel ?? 2}
                initialInputs={restoredHere?.stage === 'guiding' ? restoredHere.savedInputs : undefined}
                onGraded={(res) => handleGraded(false, res)}
              />
            </div>
          )}

          {tab === 'clone' && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                  Step 3 · Unseen Isomorphic Clone (Independent · Fade 0)
                </p>
                <h2 className="text-base font-bold text-slate-100">
                  Prove Transfer to Lock Full Certificate Marks
                </h2>
              </div>

              <PracticeItemRenderer
                key={`${archetype.id}-clone`}
                item={archetype.unseenClonePractice}
                fadeLevel={0}
                initialInputs={restoredHere?.stage === 'clone' ? restoredHere.savedInputs : undefined}
                onGraded={(res) => handleGraded(true, res)}
              />
            </div>
          )}

          {tab === 'transfer' && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-sky-400">
                  Step 4 · Why Does This Rule Work?
                </p>
                <h2 className="text-base font-bold text-slate-100 mt-1">
                  {archetype.transferCheck.question}
                </h2>
              </div>

              <div className="space-y-2">
                {archetype.transferCheck.options.map((opt, idx) => {
                  const chosen = transferPicked === idx;
                  const isCorrect = idx === archetype.transferCheck.correctIndex;
                  let cls = 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-200';
                  if (transferPicked !== null) {
                    if (isCorrect) cls = 'bg-emerald-500/15 border-emerald-400 text-emerald-100';
                    else if (chosen) cls = 'bg-amber-500/15 border-amber-400 text-amber-100';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setTransferPicked(idx)}
                      className={`w-full text-left rounded-xl border px-3.5 py-3 text-sm font-medium min-h-[44px] transition-colors ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {transferPicked !== null && (
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 flex items-start gap-2.5 text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <p dir="rtl" lang="ar-EG" className="font-arabic text-slate-200 leading-7">
                    {archetype.transferCheck.explanationAr}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
