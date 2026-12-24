import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  PenTool,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { useAserStore } from '../store/useAserStore';
import {
  computeSecuredCertificateMarks,
  computeTopMissions,
} from '../engine/adaptive';
import { getDaysUntilExam } from '../lib/apiConfig';
import { useScreenContext } from '../context/ScreenContext';
import { OfflineAudioCard } from '../components/OfflineAudioCard';

const IF_THEN_CUES = [
  'After Maghrib — 1 high-ROI mission (20 min)',
  'After Dinner — 1 written mission + 1 paragraph drill',
  'After School Rest — 15 min Grammar Rewrite sprint',
  'Before Sleep — 10 min Story & Vocab quick check',
];

export function CockpitPage() {
  const { setScreenContext } = useScreenContext();
  const progress = useAserStore((s) => s.progress);
  const mirrorHistory = useAserStore((s) => s.mirrorHistory);
  const ifThenCue = useAserStore((s) => s.ifThenCue);
  const setIfThenCue = useAserStore((s) => s.setIfThenCue);
  const cloudAiEnabled = useAserStore((s) => s.cloudAiEnabled);
  const setCloudAiEnabled = useAserStore((s) => s.setCloudAiEnabled);
  const paperDrillCompletedDate = useAserStore((s) => s.paperDrillCompletedDate);
  const markPaperDrillDone = useAserStore((s) => s.markPaperDrillDone);

  useEffect(() => {
    setScreenContext({
      currentScreen: 'Exam Cockpit',
      visibleControls: [
        'Mark-Rescue Tracker',
        'Top 2 ROI Missions',
        'Daily Paper Drill',
        'If-Then Study Cue',
        'Ask Tutor',
        'My Plan',
        'Library',
        'Mock',
        'Mirrors',
      ],
      isSealedExam: false,
    });
  }, [setScreenContext]);

  const { secured: securedMarks } = computeSecuredCertificateMarks(progress);
  const securedPct = Math.min(100, Math.round((securedMarks / 30) * 100));
  const daysLeft = getDaysUntilExam();
  // Anti-Overload Lock: Strictly at most 2 high-ROI missions on Home Cockpit
  const topMissions = computeTopMissions(progress, 2);
  const todayStr = new Date().toISOString().slice(0, 10);
  const paperDoneToday = paperDrillCompletedDate === todayStr;
  const latestMirror = mirrorHistory[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Top Hero Grid: Mark-Rescue Tracker + Exam Readiness */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-2xl bg-slate-900 border border-slate-700/80 p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-sky-400">
                Mark-Rescue Tracker · Egypt Prep 3
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-100 mt-1">
                English Exam Cockpit
              </h1>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2 flex sm:flex-col items-center sm:items-end justify-between gap-2">
              <p className="text-[11px] font-mono text-slate-400">Mon 18 Jan 2027</p>
              <p className="text-sm sm:text-base font-mono font-bold text-sky-300 tabular-nums">
                {daysLeft} Days Left
              </p>
            </div>
          </div>

          {/* Main 30-Mark Bar */}
          <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-4 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-3xl sm:text-4xl font-mono font-extrabold text-emerald-400 tabular-nums whitespace-nowrap">
                  {securedMarks.toFixed(1)}
                </span>
                <span className="text-sm sm:text-base font-mono text-slate-400 tabular-nums whitespace-nowrap">
                  / 30.0 Marks
                </span>
              </div>
              <span className="text-xs font-mono font-semibold text-slate-300 tabular-nums whitespace-nowrap">
                {securedPct}% Verified
              </span>
            </div>

            <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${Math.max(2, securedPct)}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pt-1">
              <span>70%+ of marks come from Written Sections (Q2–Q7).</span>
              <span className="font-mono text-slate-300">120 Minutes · 7 Sections</span>
            </div>
          </div>
        </div>

        {/* Right Readiness Card: Latest Sealed Mirror + Fast Jumps */}
        <div className="lg:col-span-4 rounded-2xl bg-slate-900 border border-slate-700/80 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Sealed Mirror Status
              </span>
              <span className="text-[11px] font-mono text-sky-300">Models 12–14</span>
            </div>
            {latestMirror ? (
              <div>
                <p className="text-2xl font-mono font-extrabold text-slate-100 tabular-nums">
                  {latestMirror.earnedMarks.toFixed(1)} / {latestMirror.totalMarks}{' '}
                  <span className="text-sm text-sky-400">({latestMirror.percentage}%)</span>
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Model {latestMirror.modelNumber} · Measured on official blueprint
                </p>
              </div>
            ) : (
              <div>
                <p className="text-base font-bold text-slate-100">3 Held-Out Exams Ready</p>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Models 12, 13, and 14 stay sealed until you test unseen exam transfer under real 120-min rules.
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/mock"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-2.5 text-xs font-bold text-slate-100 min-h-[44px]"
            >
              <ClipboardCheck className="w-4 h-4 text-sky-400 shrink-0" />
              <span>L3 Mock</span>
            </Link>
            <Link
              to="/mirrors"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-emerald-500/40 px-3 py-2.5 text-xs font-bold text-emerald-300 min-h-[44px]"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Mirrors</span>
            </Link>
          </div>
        </div>
      </section>

      {/* CORE ANTI-OVERLOAD SECTION: AT MOST 2 HIGH-ROI TACTICAL MISSIONS */}
      <section className="space-y-3" aria-labelledby="missions-heading">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 id="missions-heading" className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
              <Target className="w-5 h-5 text-sky-400" />
              <span>Today’s High-ROI Missions (Pick 1)</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Ranked by Marks Recoverable / Hour · 15–25 min each
            </p>
          </div>
          <Link
            to="/library"
            className="text-xs font-semibold text-sky-300 hover:text-sky-200 underline underline-offset-4"
          >
            All 18 Archetypes
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="cockpit-missions-grid">
          {topMissions.map(({ archetype, recoverableMarks, roiScore, progress: prog }) => (
            <div
              key={archetype.id}
              data-testid="cockpit-mission-card"
              className="rounded-2xl bg-slate-900 border border-slate-700/80 p-5 flex flex-col justify-between gap-4 hover:border-sky-400/50 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-sky-500/15 border border-sky-400/35 px-2 py-0.5 text-[11px] font-mono font-bold text-sky-300">
                    {archetype.id} · {archetype.section}
                  </span>
                  <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                    +{recoverableMarks.toFixed(1)}m · {roiScore} m/hr
                  </span>
                </div>

                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-100">
                    {archetype.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {archetype.sectionLabel} · ~{archetype.estimatedMinutes} min ·{' '}
                    <span className="text-slate-300">{archetype.authority === 'official' ? 'Official Spec' : 'Practice Est.'}</span>
                  </p>
                </div>

                {prog.status === 'rescue_needed' && (
                  <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                    90s Tool Unlock ready to clear recent trap
                  </p>
                )}
                {prog.status === 'memorization_guard' && (
                  <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                    Unseen clone verification required to lock full marks
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="text-xs font-mono text-slate-400 tabular-nums">
                  Secured: <span className="text-slate-200">{prog.securedMarks.toFixed(1)}/{prog.maxMarks}m</span>
                </div>
                <Link
                  to={`/mission/${archetype.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm px-4 py-2.5 min-h-[44px] transition-colors"
                >
                  <span>Start Mission</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Row: Paper-Readiness Drill + If-Then Implementation Plan */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-slate-900 border border-slate-700/80 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <PenTool className="w-4 h-4 text-sky-400" />
              <span>Daily Booklet Paper Drill</span>
            </h3>
            <span className="text-[11px] font-mono text-slate-400">Handwriting Lock</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Write 1 full Q7 110-word paragraph or 3 Q4 Rewrites on real ruled paper today, then check your work against the MOE Model.
          </p>
          <button
            type="button"
            onClick={markPaperDrillDone}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-bold min-h-[44px] transition-colors ${
              paperDoneToday
                ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                : 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{paperDoneToday ? 'Logged Paper Drill for Today' : 'Mark Today’s Paper Drill Done'}</span>
          </button>
        </div>

        <div className="rounded-2xl bg-slate-900 border border-slate-700/80 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-emerald-400" />
              <span>If-Then Session Cue</span>
            </h3>
            <label className="inline-flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={cloudAiEnabled}
                onChange={(e) => setCloudAiEnabled(e.target.checked)}
                className="accent-sky-400 w-4 h-4"
              />
              <span>Cloud AI</span>
            </label>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {IF_THEN_CUES.map((cue) => {
              const active = ifThenCue === cue;
              return (
                <button
                  key={cue}
                  type="button"
                  onClick={() => setIfThenCue(cue)}
                  className={`text-left rounded-lg border px-3 py-2 text-xs font-medium transition-colors min-h-[40px] ${
                    active
                      ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                      : 'bg-slate-950/70 hover:bg-slate-800 border-slate-800 text-slate-400'
                  }`}
                >
                  {cue}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Permanent IndexedDB Offline Audio Download for iPhone / PWA */}
      <OfflineAudioCard />
    </div>
  );
}
