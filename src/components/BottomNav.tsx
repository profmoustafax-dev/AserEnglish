import { Link, useLocation } from 'react-router-dom';
import { Compass, Layers, ClipboardCheck, ShieldCheck } from 'lucide-react';
import { useScreenContext } from '../context/ScreenContext';

const ITEMS = [
  { to: '/', label: 'Cockpit', icon: Compass },
  { to: '/library', label: 'Library', icon: Layers },
  { to: '/mock', label: 'Mock', icon: ClipboardCheck },
  { to: '/mirrors', label: 'Mirrors', icon: ShieldCheck },
];

export function BottomNav() {
  const location = useLocation();
  const { ctx } = useScreenContext();

  if (ctx.isSealedExam) return null;

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-slate-950/95 backdrop-blur border-t border-slate-800"
    >
      <div className="grid grid-cols-4 h-full max-w-md mx-auto">
        {ITEMS.map(({ to, label, icon: Icon }) => {
          const active = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                active ? 'text-sky-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
