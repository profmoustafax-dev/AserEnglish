import { Link, useLocation } from 'react-router-dom';
import { CalendarCheck2, MessageSquareText } from 'lucide-react';
import { useScreenContext } from '../context/ScreenContext';

interface TopBarProps {
  onOpenTutor: () => void;
  onOpenPlan: () => void;
}

const DESKTOP_LINKS = [
  { to: '/', label: 'Cockpit' },
  { to: '/library', label: 'Library' },
  { to: '/mock', label: 'Mock' },
  { to: '/mirrors', label: 'Mirrors' },
];

export function TopBar({ onOpenTutor, onOpenPlan }: TopBarProps) {
  const location = useLocation();
  const { ctx } = useScreenContext();

  return (
    <header className="sticky top-0 z-30 h-14 bg-slate-950/95 backdrop-blur border-b border-slate-800/90">
      <div className="max-w-6xl mx-auto h-full px-3 sm:px-5 flex items-center justify-between gap-2">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-sky-500/15 border border-sky-400/40 flex items-center justify-center shrink-0">
            <span className="font-mono text-xs font-extrabold text-sky-300">P3</span>
          </div>
          <div className="min-w-0 leading-tight">
            <span className="block text-xs sm:text-sm font-bold text-slate-100 truncate">
              Aser · Prep 3 English
            </span>
            <span className="hidden sm:block text-[10px] font-mono text-slate-400">
              30 Certificate Marks · Term 1
            </span>
          </div>
        </Link>

        {/* Desktop Primary Nav */}
        {!ctx.isSealedExam && (
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {DESKTOP_LINKS.map((item) => {
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-slate-800 text-sky-300 border border-slate-700'
                      : 'text-slate-300 hover:text-slate-100 hover:bg-slate-900'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        {/* TWO PERMANENTLY PINNED COMPACT ENGLISH AI ASSISTANTS */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenTutor}
            data-testid="pinned-ask-tutor"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-sky-400/45 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-sky-300 transition-colors min-h-[38px]"
          >
            <MessageSquareText className="w-3.5 h-3.5 shrink-0" />
            <span>Ask Tutor</span>
          </button>

          <button
            type="button"
            onClick={onOpenPlan}
            data-testid="pinned-my-plan"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/45 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-emerald-300 transition-colors min-h-[38px]"
          >
            <CalendarCheck2 className="w-3.5 h-3.5 shrink-0" />
            <span>My Plan</span>
          </button>
        </div>
      </div>
    </header>
  );
}
