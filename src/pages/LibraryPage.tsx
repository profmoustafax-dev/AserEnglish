import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Wrench } from 'lucide-react';
import { ARCHETYPES, TOOL_UNLOCKS } from '../data/index';
import { useAserStore } from '../store/useAserStore';
import { useScreenContext } from '../context/ScreenContext';
import type { ExamSectionId } from '../types/english';

const SECTION_FILTERS: Array<{ id: 'ALL' | ExamSectionId; label: string }> = [
  { id: 'ALL', label: 'All (18)' },
  { id: 'Q7', label: 'Q7 Paragraph' },
  { id: 'Q6', label: 'Q6 Dialogue' },
  { id: 'Q4', label: 'Q4 Rewrite' },
  { id: 'Q5', label: 'Q5 Form' },
  { id: 'Q2', label: 'Q2 Reading' },
  { id: 'Q3', label: 'Q3 Story' },
  { id: 'Q1', label: 'Q1 Vocab' },
];

export function LibraryPage() {
  const { setScreenContext } = useScreenContext();
  const progress = useAserStore((s) => s.progress);
  const completedTools = useAserStore((s) => s.completedTools);
  const [filter, setFilter] = useState<'ALL' | ExamSectionId>('ALL');

  useEffect(() => {
    setScreenContext({
      currentScreen: 'Archetype & Tool Library',
      visibleControls: ['Section Filters', 'Archetype Mission Cards', '90s Tool Unlocks', 'Ask Tutor', 'My Plan'],
      isSealedExam: false,
    });
  }, [setScreenContext]);

  const visibleArchetypes =
    filter === 'ALL' ? ARCHETYPES : ARCHETYPES.filter((a) => a.section === filter);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-wider text-sky-400">
          Models 1–11 Blueprint Archive
        </p>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-100">
          All 18 Exam Archetypes &amp; 90s Tool Unlocks
        </h1>
        <p className="text-xs text-slate-400">
          Every archetype pairs an annotated whiteboard, Cairo voice walkthrough, Guiding Model practice, and an unseen clone.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-1.5">
        {SECTION_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-lg px-3 py-2 text-xs font-semibold border transition-colors min-h-[40px] ${
              filter === f.id
                ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Archetype Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {visibleArchetypes.map((arch) => {
          const prog = progress[arch.id];
          const statusLabel =
            prog?.status === 'mastered'
              ? 'Mastered'
              : prog?.status === 'rescue_needed'
              ? 'Rescue Ready'
              : prog?.status === 'memorization_guard'
              ? 'Transfer Check'
              : prog?.status === 'in_progress'
              ? 'In Progress'
              : 'Unstarted';
          const statusColor =
            prog?.status === 'mastered'
              ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/35'
              : prog?.status === 'rescue_needed' || prog?.status === 'memorization_guard'
              ? 'text-amber-300 bg-amber-500/15 border-amber-500/35'
              : 'text-slate-300 bg-slate-800 border-slate-700';

          return (
            <Link
              key={arch.id}
              to={`/mission/${arch.id}`}
              className="rounded-xl bg-slate-900 border border-slate-700/80 hover:border-sky-400/50 p-4 flex flex-col justify-between gap-3 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-sky-400">
                    {arch.id} · {arch.section}
                  </span>
                  <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border ${statusColor}`}>
                    {statusLabel}
                  </span>
                </div>
                <h2 className="text-sm font-bold text-slate-100 leading-snug">{arch.title}</h2>
                <p className="text-[11px] text-slate-400">
                  {arch.sectionLabel} · {arch.marksWeight}m · ~{arch.estimatedMinutes} min
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                <span className="font-mono text-slate-400 tabular-nums">
                  {(prog?.securedMarks ?? 0).toFixed(1)} / {arch.marksWeight}m
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-sky-300">
                  <span>Open</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* 90-Second Tool Unlocks Section */}
      <section className="space-y-3 pt-2">
        <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <Wrench className="w-4 h-4 text-amber-400" />
          <span>90-Second Tool Unlocks ({TOOL_UNLOCKS.length})</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {TOOL_UNLOCKS.map((tool) => {
            const done = completedTools.includes(tool.id);
            return (
              <Link
                key={tool.id}
                to={`/rescue/${tool.id}`}
                className="rounded-xl bg-slate-900 border border-slate-700/80 hover:border-amber-400/50 p-4 flex flex-col justify-between gap-2.5 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-amber-300">{tool.id}</span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {done ? 'Unlocked' : tool.durationLabel}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-100">{tool.title}</h3>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                  <span>Launch 90s Tool</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
