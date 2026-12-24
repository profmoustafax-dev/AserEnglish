import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, RefreshCw, X } from 'lucide-react';
import { ARCHETYPES } from '../data/index';
import { useAserStore } from '../store/useAserStore';
import { buildOfflineDailyPlan, computeSecuredCertificateMarks } from '../engine/adaptive';
import { apiUrl, getDaysUntilExam } from '../lib/apiConfig';

interface MyPlanDrawerProps {
  open: boolean;
  onClose: () => void;
}

interface DailyPlanMission {
  archetypeId: string;
  title: string;
  reasonAr: string;
  durationMin: number;
  expectedMarks: number;
}

interface DailyPlanState {
  summaryAr: string;
  missions: DailyPlanMission[];
  refreshedAt: string;
}

function mapOfflineMissions(offline: ReturnType<typeof buildOfflineDailyPlan>): DailyPlanMission[] {
  return offline.missions.map((m) => ({
    archetypeId: m.archetypeId,
    title: m.title,
    reasonAr: m.whyAr,
    durationMin: m.minutes,
    expectedMarks: m.recoverableMarks,
  }));
}

export function MyPlanDrawer({ open, onClose }: MyPlanDrawerProps) {
  const navigate = useNavigate();
  const progress = useAserStore((s) => s.progress);
  const cloudAiEnabled = useAserStore((s) => s.cloudAiEnabled);

  const [plan, setPlan] = useState<DailyPlanState>(() => {
    const offline = buildOfflineDailyPlan(progress, getDaysUntilExam());
    return {
      summaryAr: offline.summaryAr,
      missions: mapOfflineMissions(offline),
      refreshedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  });
  const [loading, setLoading] = useState(false);

  const refreshPlan = useCallback(async () => {
    const daysUntilExam = getDaysUntilExam();
    const { secured: securedMarks } = computeSecuredCertificateMarks(progress);
    const offline = buildOfflineDailyPlan(progress, daysUntilExam);
    const offlineMissions = mapOfflineMissions(offline);

    if (!cloudAiEnabled) {
      setPlan({
        summaryAr: offline.summaryAr,
        missions: offlineMissions,
        refreshedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      return;
    }

    setLoading(true);
    try {
      const weakArchetypes = ARCHETYPES.filter((a) => {
        const p = progress[a.id];
        return p && (p.status === 'rescue_needed' || p.status === 'memorization_guard' || (p.gmAccuracy !== null && p.gmAccuracy < 0.75));
      }).map((a) => ({
        id: a.id,
        title: a.shortTitle,
        marks: a.marksWeight,
        accuracy: progress[a.id]?.cloneAccuracy ?? progress[a.id]?.gmAccuracy ?? 0,
      }));

      const unstudiedArchetypes = ARCHETYPES.filter((a) => !progress[a.id] || progress[a.id].status === 'unstarted').map(
        (a) => ({
          id: a.id,
          title: a.shortTitle,
          marks: a.marksWeight,
          priority: Math.round((a.marksWeight * a.appearProbability) / a.estHoursToMastery),
        }),
      );

      const res = await fetch(apiUrl('/api/coach'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestKind: 'daily_plan',
          subjectId: 'english-prep3',
          studentAlias: 'Aser',
          daysUntilExam,
          securedMarks,
          totalMarks: 30,
          weakArchetypes,
          unstudiedArchetypes,
        }),
      });

      const data = (await res.json()) as {
        plan?: { summaryAr?: string; missions?: DailyPlanMission[] };
        summaryAr?: string;
        missions?: DailyPlanMission[];
      };

      const missions = data.plan?.missions ?? data.missions ?? offlineMissions;
      const summaryAr = data.plan?.summaryAr ?? data.summaryAr ?? offline.summaryAr;

      setPlan({
        summaryAr,
        missions: missions.length > 0 ? missions : offlineMissions,
        refreshedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } catch {
      setPlan({
        summaryAr: offline.summaryAr,
        missions: offlineMissions,
        refreshedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } finally {
      setLoading(false);
    }
  }, [cloudAiEnabled, progress]);

  // Auto-refresh on fresh app open once on mount
  useEffect(() => {
    void refreshPlan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="My Plan Adaptive Study Planner"
    >
      <div className="w-full max-w-md bg-slate-900 border-l border-slate-700/80 h-full flex flex-col">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-100">My Plan · Today’s ROI Missions</h2>
            <p className="text-[11px] font-mono text-slate-400">
              {getDaysUntilExam()} days to Mon 18 Jan · Updated {plan.refreshedAt}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void refreshPlan()}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-2 text-xs font-semibold text-emerald-300 min-h-[40px]"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 min-w-[40px] min-h-[40px] flex items-center justify-center"
              aria-label="Close My Plan"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="rounded-xl bg-slate-950 border border-emerald-500/30 p-3.5">
            <p className="text-[11px] font-mono uppercase tracking-wide text-emerald-400 mb-1">
              Strategic Brief
            </p>
            <p dir="rtl" lang="ar-EG" className="text-sm text-slate-200 font-arabic leading-7">
              {plan.summaryAr}
            </p>
          </div>

          <div className="space-y-3">
            {plan.missions.map((m, idx) => (
              <div
                key={`${m.archetypeId}-${idx}`}
                className="rounded-xl bg-slate-950/90 border border-slate-700/80 p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-sky-400">
                      #{idx + 1} · {m.archetypeId}
                    </span>
                    <h3 className="text-sm font-bold text-slate-100">{m.title}</h3>
                  </div>
                  <span className="rounded-md bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 text-[11px] font-mono font-bold text-emerald-300 shrink-0 tabular-nums">
                    +{m.expectedMarks}m · {m.durationMin}m
                  </span>
                </div>

                <p dir="rtl" lang="ar-EG" className="text-xs text-slate-300 font-arabic leading-6">
                  {m.reasonAr}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(`/mission/${m.archetypeId}`);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs py-2.5 min-h-[44px] transition-colors"
                >
                  <span>Start Mission</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
