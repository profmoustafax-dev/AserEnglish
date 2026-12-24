import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Wrench } from 'lucide-react';
import { getToolUnlockById } from '../data/index';
import { useAserStore } from '../store/useAserStore';
import { useScreenContext } from '../context/ScreenContext';
import { WhiteboardCard } from '../components/WhiteboardCard';
import { AudioTutorBar } from '../components/AudioTutorBar';

export function RescuePage() {
  const { toolId } = useParams<{ toolId: string }>();
  const navigate = useNavigate();
  const { setScreenContext } = useScreenContext();

  const tool = getToolUnlockById(toolId || 'T01') || getToolUnlockById('T01')!;
  const rescueCheckpoint = useAserStore((s) => s.rescueCheckpoint);
  const completeToolUnlock = useAserStore((s) => s.completeToolUnlock);

  const [picks, setPicks] = useState<Record<string, number>>({});

  useEffect(() => {
    setScreenContext({
      currentScreen: `Tool Unlock ${tool.id}`,
      currentArchetypeId: tool.id,
      currentArchetypeTitle: tool.title,
      currentAudioScript: tool.audioScriptAr,
      visibleControls: ['Zoom Whiteboard', '90s Audio Walkthrough', 'Contrast Example', '2 Micro-Checks', 'Return to Mission'],
      isSealedExam: false,
    });
  }, [tool, setScreenContext]);

  const allPassed = tool.microChecks.every((mc) => picks[mc.id] === mc.correctIndex);

  const handleFinish = () => {
    completeToolUnlock(tool.id, rescueCheckpoint?.archetypeId);
    if (rescueCheckpoint) {
      navigate(`/mission/${rescueCheckpoint.archetypeId}`);
    } else {
      navigate('/library');
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <Link
          to={rescueCheckpoint ? `/mission/${rescueCheckpoint.archetypeId}` : '/library'}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-sky-300"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{rescueCheckpoint ? `Return to ${rescueCheckpoint.archetypeId}` : 'Back to Library'}</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 border border-amber-400/40 px-2 py-0.5 text-xs font-mono font-bold text-amber-300">
            <Wrench className="w-3.5 h-3.5" />
            {tool.id} · {tool.durationLabel}
          </span>
          <span className="text-xs font-mono text-slate-400">Tool Unlock</span>
        </div>
        <h1 className="text-lg sm:text-2xl font-extrabold text-slate-100">{tool.title}</h1>
      </div>

      {/* 15s Exam-Marks Link */}
      <div className="rounded-xl bg-sky-500/10 border border-sky-400/35 p-3.5">
        <p className="text-[11px] font-mono uppercase tracking-wider text-sky-300 mb-1">
          Why This Unlocks Certificate Marks
        </p>
        <p dir="rtl" lang="ar-EG" className="text-sm text-slate-100 font-arabic leading-7">
          {tool.examMarksLinkAr}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-4">
          <WhiteboardCard spec={tool.whiteboard} />
          <AudioTutorBar
            id={`tool:${tool.id}`}
            label={`${tool.id} · ${tool.title}`}
            staticRelPath={tool.audioClipRelPath}
            scriptAr={tool.audioScriptAr}
            mode="ar-EG-rescue"
          />
        </div>

        <div className="lg:col-span-7 space-y-4">
          {/* 35s Worked Contrast Example */}
          <div className="rounded-2xl bg-slate-900 border border-slate-700/80 p-4 space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Contrast Check (Trap vs Secured Mark)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-red-500/10 border border-red-500/35 p-3">
                <p className="text-[10px] font-mono uppercase text-red-300 mb-1">Exam Trap</p>
                <p className="text-sm font-mono text-red-100">{tool.contrastExample.wrong}</p>
              </div>
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/35 p-3">
                <p className="text-[10px] font-mono uppercase text-emerald-300 mb-1">Exam Answer</p>
                <p className="text-sm font-mono text-emerald-100">{tool.contrastExample.right}</p>
              </div>
            </div>
            <p dir="rtl" lang="ar-EG" className="text-xs text-slate-200 font-arabic leading-6">
              {tool.contrastExample.whyAr}
            </p>
          </div>

          {/* 40s Two Quick Micro-Checks */}
          <div className="rounded-2xl bg-slate-900 border border-slate-700/80 p-4 space-y-4">
            <h2 className="text-xs font-mono uppercase tracking-wider text-sky-400">
              2 Quick Micro-Checks (40s)
            </h2>

            {tool.microChecks.map((mc, idx) => {
              const picked = picks[mc.id];
              const ok = picked === mc.correctIndex;
              return (
                <div key={mc.id} className="space-y-2">
                  <p className="text-sm font-semibold text-slate-100">
                    <span className="font-mono text-sky-400 mr-1.5">{idx + 1}.</span>
                    {mc.prompt}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {mc.options.map((opt, optIdx) => {
                      const isSel = picked === optIdx;
                      let cls = 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-200';
                      if (picked !== undefined) {
                        if (optIdx === mc.correctIndex) cls = 'bg-emerald-500/15 border-emerald-400 text-emerald-100';
                        else if (isSel) cls = 'bg-amber-500/15 border-amber-400 text-amber-100';
                      }
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => setPicks((p) => ({ ...p, [mc.id]: optIdx }))}
                          className={`rounded-lg border px-3 py-2.5 text-left text-xs font-mono min-h-[44px] transition-colors ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {picked !== undefined && (
                    <p
                      dir="rtl"
                      lang="ar-EG"
                      className={`text-xs font-arabic px-3 py-2 rounded-lg ${
                        ok
                          ? 'bg-emerald-500/10 text-emerald-200 border border-emerald-500/30'
                          : 'bg-amber-500/10 text-amber-200 border border-amber-500/30'
                      }`}
                    >
                      {mc.feedbackAr}
                    </p>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={handleFinish}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-lg font-bold text-sm py-3 min-h-[44px] transition-colors ${
                allPassed
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {rescueCheckpoint
                  ? `Unlock Tool & Restore ${rescueCheckpoint.archetypeId} Checkpoint`
                  : 'Complete Tool Unlock'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
