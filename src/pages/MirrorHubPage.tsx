import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Lock, ShieldCheck } from 'lucide-react';
import { SEALED_MIRROR_EXAMS } from '../data/index';
import { useAserStore } from '../store/useAserStore';
import { useScreenContext } from '../context/ScreenContext';

export function MirrorHubPage() {
  const { setScreenContext } = useScreenContext();
  const mirrorHistory = useAserStore((s) => s.mirrorHistory);

  useEffect(() => {
    setScreenContext({
      currentScreen: 'Sealed Mirror Exams Hub',
      visibleControls: ['Model 12 Exam', 'Model 13 Exam', 'Model 14 Exam', 'History Scores', 'Ask Tutor', 'My Plan'],
      isSealedExam: false,
    });
  }, [setScreenContext]);

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-0.5 text-xs font-mono font-bold text-emerald-300">
          <ShieldCheck className="w-3.5 h-3.5" />
          Layer 4 · Hermetic Certificate Simulation
        </span>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-100">
          Sealed Guiding-Model Mirror Exams
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
          Models 12, 13, and 14 are held back from all lessons and mocks. 120 minutes, 30 marks, 100% English paper, zero hints, zero Arabic voice. Submit when done for an instant ROI Debrief.
        </p>
      </div>

      {/* 3 Held-Out Sealed Models */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SEALED_MIRROR_EXAMS.map((exam) => {
          const past = mirrorHistory.find((h) => h.examId === exam.id);
          return (
            <div
              key={exam.id}
              className="rounded-2xl bg-slate-900 border border-slate-700/80 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 border border-slate-700 px-2 py-0.5 text-[11px] font-mono text-sky-300">
                    <Lock className="w-3 h-3" />
                    Model {exam.modelNumber}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400">
                    <Clock className="w-3 h-3" />
                    {exam.durationMinutes} min
                  </span>
                </div>

                <h2 className="text-base font-bold text-slate-100">{exam.title}</h2>
                <p className="text-xs text-slate-400 leading-relaxed">{exam.subtitle}</p>

                <div className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs font-mono text-slate-300 flex items-center justify-between">
                  <span>Full 7 Sections (Q1–Q7)</span>
                  <span className="text-emerald-400 font-bold">{exam.totalMarks} Marks</span>
                </div>

                {past && (
                  <p className="text-xs font-mono text-sky-300">
                    Last Score: {past.earnedMarks.toFixed(1)} / {past.totalMarks} ({past.percentage}%)
                  </p>
                )}
              </div>

              <Link
                to={`/mirrors/${exam.id}`}
                data-testid={`start-${exam.id}`}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm py-2.5 min-h-[44px] transition-colors"
              >
                <span>Begin Sealed Exam</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          );
        })}
      </div>

      {/* Governorate & Rubric Honesty Note */}
      <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-4 text-xs text-slate-400 leading-relaxed">
        <strong className="text-slate-200">Blueprint Honesty Note:</strong> Prep 3 Certificate exams are authored per Egyptian governorate to the national MOE 2026–2027 Term 1 specification. Mirror scores measure verified unseen transfer on this named blueprint — not a guaranteed exam grade.
      </div>
    </div>
  );
}
