import { useState } from 'react';
import { Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { WhiteboardDiagramSpec } from '../types/english';

interface WhiteboardCardProps {
  spec: WhiteboardDiagramSpec;
  compact?: boolean;
}

/**
 * Word-boundary line wrapper that never truncates mid-word and strips any forbidden ^ or *.
 */
function wrapCleanLines(text: string | undefined, maxChars: number, maxLines = 2): string[] {
  if (!text) return [];
  const clean = text.replace(/\^/g, '').replace(/\*/g, '×').trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);

  if (lines.length <= maxLines) return lines;
  return lines.slice(0, maxLines);
}

function combineLines(
  line1: string | undefined,
  line2: string | undefined,
  maxChars: number,
  maxLines: number,
): string[] {
  const l1 = wrapCleanLines(line1, maxChars, Math.max(1, maxLines - (line2 ? 1 : 0)));
  const remaining = Math.max(0, maxLines - l1.length);
  const l2 = line2 && remaining > 0 ? wrapCleanLines(line2, maxChars, remaining) : [];
  return [...l1, ...l2];
}

function WhiteboardSvg({ spec }: { spec: WhiteboardDiagramSpec }) {
  const trapLines = combineLines(spec.trapBox.wrongLine1, spec.trapBox.wrongLine2, 42, 3);
  const fromLines = combineLines(spec.signalFlow.fromLine1, spec.signalFlow.fromLine2, 40, 2);
  const toLines = combineLines(spec.signalFlow.toLine1, spec.signalFlow.toLine2, 40, 2);
  const formulaLines = combineLines(spec.formulaBox.line1, spec.formulaBox.line2, 42, 3);
  const watchLines = combineLines(spec.watchOutBox.line1, spec.watchOutBox.line2, 44, 2);

  return (
    <svg
      viewBox="0 0 358 396"
      className="w-full h-auto block select-none"
      role="img"
      aria-label={`Exam Whiteboard: ${spec.title}`}
    >
      <defs>
        <marker
          id={`arrow-down-${spec.id}`}
          viewBox="0 0 10 10"
          refX="5"
          refY="8"
          markerWidth="6"
          markerHeight="6"
          orient="auto"
        >
          <path d="M 1 0 L 5 9 L 9 0 z" fill="#38BDF8" />
        </marker>
      </defs>

      {/* Slate Board Background */}
      <rect x="1" y="1" width="356" height="394" rx="12" fill="#0B1221" stroke="#334155" strokeWidth="1.2" />

      {/* 1. RED / CORAL EXAM TRAP BOX */}
      <rect
        x="12"
        y="12"
        width="334"
        height="74"
        rx="10"
        fill="#EF4444"
        fillOpacity="0.11"
        stroke="#EF4444"
        strokeWidth="1.3"
      />
      <rect x="22" y="20" width="150" height="16" rx="4" fill="#EF4444" fillOpacity="0.22" />
      <text
        x="97"
        y="31.5"
        textAnchor="middle"
        fill="#FCA5A5"
        fontSize="9"
        fontWeight="700"
        fontFamily="IBM Plex Mono, monospace"
      >
        {spec.trapBox.label.toUpperCase()}
      </text>
      {trapLines.map((line, i) => (
        <text
          key={i}
          x="179"
          y={trapLines.length === 1 ? 61 : trapLines.length === 2 ? 54 + i * 15 : 50 + i * 13}
          textAnchor="middle"
          fill="#FEE2E2"
          fontSize="10.4"
          fontWeight="600"
          fontFamily="IBM Plex Mono, monospace"
        >
          {line}
        </text>
      ))}

      {/* 2. SKY CYAN SIGNAL FLOW (VERTICAL TOP -> ARROW -> BOTTOM SO ZERO LABELS EVER CLIP!) */}
      <rect
        x="12"
        y="96"
        width="334"
        height="52"
        rx="10"
        fill="#38BDF8"
        fillOpacity="0.10"
        stroke="#38BDF8"
        strokeWidth="1.25"
      />
      <text
        x="179"
        y="110"
        textAnchor="middle"
        fill="#7DD3FC"
        fontSize="8.6"
        fontWeight="700"
        fontFamily="IBM Plex Mono, monospace"
      >
        SIGNAL / GIVEN
      </text>
      {fromLines.map((line, i) => (
        <text
          key={i}
          x="179"
          y={fromLines.length === 1 ? 131 : 124 + i * 13.5}
          textAnchor="middle"
          fill="#E0F2FE"
          fontSize="10.6"
          fontWeight="600"
          fontFamily="DM Sans, system-ui, sans-serif"
        >
          {line}
        </text>
      ))}

      {/* Vertical Arrow + Full Readable Action Pill */}
      <line
        x1="179"
        y1="148"
        x2="179"
        y2="174"
        stroke="#38BDF8"
        strokeWidth="2"
        markerEnd={`url(#arrow-down-${spec.id})`}
      />
      <rect
        x="79"
        y="151"
        width="200"
        height="17"
        rx="4"
        fill="#0F172A"
        stroke="#38BDF8"
        strokeOpacity="0.6"
        strokeWidth="0.9"
      />
      <text
        x="179"
        y="162.5"
        textAnchor="middle"
        fill="#38BDF8"
        fontSize="8.8"
        fontWeight="700"
        fontFamily="IBM Plex Mono, monospace"
      >
        {spec.signalFlow.arrowLabel}
      </text>

      <rect
        x="12"
        y="177"
        width="334"
        height="52"
        rx="10"
        fill="#38BDF8"
        fillOpacity="0.10"
        stroke="#38BDF8"
        strokeWidth="1.25"
      />
      <text
        x="179"
        y="191"
        textAnchor="middle"
        fill="#7DD3FC"
        fontSize="8.6"
        fontWeight="700"
        fontFamily="IBM Plex Mono, monospace"
      >
        EXAM TARGET
      </text>
      {toLines.map((line, i) => (
        <text
          key={i}
          x="179"
          y={toLines.length === 1 ? 212 : 205 + i * 13.5}
          textAnchor="middle"
          fill="#E0F2FE"
          fontSize="10.6"
          fontWeight="600"
          fontFamily="DM Sans, system-ui, sans-serif"
        >
          {line}
        </text>
      ))}

      {/* 3. EMERALD GREEN SECURED-MARK FORMULA BOX (3-LINE SAFE) */}
      <rect
        x="12"
        y="239"
        width="334"
        height="78"
        rx="10"
        fill="#10B981"
        fillOpacity="0.12"
        stroke="#10B981"
        strokeWidth="1.4"
      />
      <rect x="22" y="247" width="166" height="16" rx="4" fill="#10B981" fillOpacity="0.22" />
      <text
        x="105"
        y="258.5"
        textAnchor="middle"
        fill="#6EE7B7"
        fontSize="9"
        fontWeight="700"
        fontFamily="IBM Plex Mono, monospace"
      >
        {spec.formulaBox.label.toUpperCase()}
      </text>
      {formulaLines.map((line, i) => (
        <text
          key={i}
          x="179"
          y={formulaLines.length === 1 ? 289 : formulaLines.length === 2 ? 282 + i * 16 : 277 + i * 14}
          textAnchor="middle"
          fill="#ECFDF5"
          fontSize="10.4"
          fontWeight="700"
          fontFamily="IBM Plex Mono, monospace"
        >
          {line}
        </text>
      ))}

      {/* 4. AMBER WATCH-OUT BOX */}
      <rect
        x="12"
        y="327"
        width="334"
        height="58"
        rx="10"
        fill="#F59E0B"
        fillOpacity="0.10"
        stroke="#F59E0B"
        strokeWidth="1.25"
      />
      <rect x="22" y="334" width="144" height="15" rx="4" fill="#F59E0B" fillOpacity="0.22" />
      <text
        x="94"
        y="345"
        textAnchor="middle"
        fill="#FCD34D"
        fontSize="8.6"
        fontWeight="700"
        fontFamily="IBM Plex Mono, monospace"
      >
        {spec.watchOutBox.label.toUpperCase()}
      </text>
      {watchLines.map((line, i) => (
        <text
          key={i}
          x="179"
          y={watchLines.length === 1 ? 368 : 362 + i * 13.5}
          textAnchor="middle"
          fill="#FEF3C7"
          fontSize="10.3"
          fontWeight="600"
          fontFamily="DM Sans, system-ui, sans-serif"
        >
          {line}
        </text>
      ))}
    </svg>
  );
}

export function WhiteboardCard({ spec, compact = false }: WhiteboardCardProps) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const [scale, setScale] = useState(1);

  return (
    <div className="rounded-xl bg-slate-900/90 border border-slate-700/80 overflow-hidden">
      {/* Crisp HTML Header with Non-Overlapping Zoom Pill (Zero mid-word clipping!) */}
      <div className="px-3.5 py-2.5 border-b border-slate-800 bg-slate-950/80 flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <h3 className="text-xs sm:text-sm font-bold text-slate-100 leading-snug">
            {spec.title}
          </h3>
          <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
            {spec.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setScale(1);
            setZoomOpen(true);
          }}
          className="inline-flex items-center gap-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600/80 px-2.5 py-1.5 text-[11px] font-semibold text-sky-300 transition-colors min-h-[32px] shrink-0"
          aria-label="Zoom whiteboard diagram"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Zoom</span>
        </button>
      </div>

      {/* Annotated 4-Color SVG Canvas */}
      <div className="p-2.5 sm:p-3">
        <div className={compact ? 'max-w-[358px] mx-auto' : 'max-w-[440px] mx-auto'}>
          <WhiteboardSvg spec={spec} />
        </div>
      </div>

      {/* Compact 4-Color Semantic Legend Bar */}
      <div className="border-t border-slate-800 bg-slate-950/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium">
        <span className="inline-flex items-center gap-1.5 text-red-300">
          <span className="w-2.5 h-2.5 rounded-sm bg-red-500/80 shrink-0" />
          Trap
        </span>
        <span className="inline-flex items-center gap-1.5 text-sky-300">
          <span className="w-2.5 h-2.5 rounded-sm bg-sky-400/80 shrink-0" />
          Signal Flow
        </span>
        <span className="inline-flex items-center gap-1.5 text-emerald-300">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/80 shrink-0" />
          Exam Formula
        </span>
        <span className="inline-flex items-center gap-1.5 text-amber-300">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-400/80 shrink-0" />
          Watch-Out
        </span>
      </div>

      {/* Full-Screen Zoom Modal */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-sm flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label={`Zoomed Whiteboard: ${spec.title}`}
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900">
            <div className="min-w-0 pr-2">
              <h3 className="text-sm font-bold text-slate-100 truncate">{spec.title}</h3>
              <p className="text-xs text-slate-400 truncate">{spec.subtitle}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(0.85, Number((s - 0.2).toFixed(2))))}
                className="p-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 min-w-[40px] min-h-[40px] flex items-center justify-center"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono text-slate-300 tabular-nums w-10 text-center">
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(2.0, Number((s + 0.2).toFixed(2))))}
                className="p-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 min-w-[40px] min-h-[40px] flex items-center justify-center"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                className="p-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 min-w-[40px] min-h-[40px] flex items-center justify-center"
                aria-label="Close zoom modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto p-4 flex items-center justify-center">
            <div
              style={{ transform: `scale(${scale})`, transformOrigin: 'center center' }}
              className="w-full max-w-[540px] transition-transform duration-150"
            >
              <WhiteboardSvg spec={spec} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
