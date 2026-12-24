import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, Pause, Play, Volume2 } from 'lucide-react';
import { audioEngine, type AudioPlayState } from '../lib/audioEngine';
import { useAserStore, type PlaybackSpeed } from '../store/useAserStore';
import type { EnglishTermPill } from '../types/english';

interface AudioTutorBarProps {
  id: string;
  label?: string;
  staticRelPath?: string;
  scriptAr: string;
  mode?: 'ar-EG-male' | 'ar-EG-rescue';
  keyTerms?: EnglishTermPill[];
  defaultTranscriptOpen?: boolean;
}

const SPEED_OPTIONS: PlaybackSpeed[] = [1.0, 1.15, 1.25, 1.5];

/**
 * Renders Cairo Arabic text while wrapping standalone English exam phrases inside
 * tap-to-pronounce <bdi dir="ltr" lang="en" translate="no"> spans.
 */
function renderBilingualText(text: string, onPronounce: (term: string) => void) {
  const parts = text.split(/([A-Za-z][A-Za-z0-9\s'’./+()-]{1,42}[A-Za-z0-9.)])/g);
  return parts.map((part, idx) => {
    if (/^[A-Za-z]/.test(part) && part.trim().length >= 2) {
      const clean = part.trim();
      return (
        <button
          key={idx}
          type="button"
          onClick={() => onPronounce(clean)}
          className="en-term-pill mx-0.5 hover:bg-sky-400/25 transition-colors cursor-pointer align-baseline"
          title={`Pronounce "${clean}"`}
        >
          <bdi dir="ltr" lang="en" translate="no">
            {clean}
          </bdi>
        </button>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function AudioTutorBar({
  id,
  label = 'Cairo Mentor Walkthrough',
  staticRelPath,
  scriptAr,
  mode = 'ar-EG-male',
  keyTerms = [],
  defaultTranscriptOpen = false,
}: AudioTutorBarProps) {
  const playbackSpeed = useAserStore((s) => s.playbackSpeed);
  const setPlaybackSpeed = useAserStore((s) => s.setPlaybackSpeed);
  const [engineState, setEngineState] = useState<{
    activeId: string | null;
    status: AudioPlayState;
    errorNote: string | null;
  }>(audioEngine.getState());
  const [showTranscript, setShowTranscript] = useState(defaultTranscriptOpen);

  useEffect(() => {
    return audioEngine.subscribe(setEngineState);
  }, []);

  const isThisActive = engineState.activeId === id;
  const status: AudioPlayState = isThisActive ? engineState.status : 'idle';

  useEffect(() => {
    if (isThisActive && status === 'transcript_only') {
      setShowTranscript(true);
    }
  }, [isThisActive, status]);

  const handlePlayToggle = () => {
    void audioEngine.playLessonAudio({
      id,
      staticRelPath,
      text: scriptAr,
      mode,
      rate: playbackSpeed,
    });
  };

  const handleSpeedSelect = (speed: PlaybackSpeed) => {
    setPlaybackSpeed(speed);
    audioEngine.setPlaybackRate(speed);
  };

  const handlePronounce = (term: string) => {
    void audioEngine.pronounceEnglishTerm(term);
  };

  return (
    <div className="rounded-xl bg-slate-900 border border-slate-700/80 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={handlePlayToggle}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm px-3.5 py-2.5 min-h-[44px] transition-colors shrink-0"
          >
            {status === 'loading' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : status === 'playing' ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
            <span>
              {status === 'loading'
                ? 'Loading...'
                : status === 'playing'
                ? 'Pause'
                : status === 'tap_to_play'
                ? 'Tap to Play'
                : 'Listen'}
            </span>
          </button>

          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-100 truncate">{label}</p>
            <p className="text-[11px] text-slate-400">
              {mode === 'ar-EG-rescue' ? '90s Tool Unlock · Cairo Male Voice' : 'Deep Walkthrough · Cairo Male Voice'}
            </p>
          </div>
        </div>

        {/* Speed Selector (defaults to 1.15x) */}
        <div
          className="inline-flex items-center rounded-lg bg-slate-950 border border-slate-800 p-0.5"
          role="group"
          aria-label="Audio playback speed"
        >
          {SPEED_OPTIONS.map((sp) => {
            const active = playbackSpeed === sp;
            return (
              <button
                key={sp}
                type="button"
                onClick={() => handleSpeedSelect(sp)}
                className={`px-2 py-1.5 text-[11px] font-mono font-semibold rounded-md transition-colors min-h-[32px] tabular-nums ${
                  active
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sp.toFixed(sp === 1 || sp === 1.5 ? 1 : 2)}×
              </button>
            );
          })}
        </div>
      </div>

      {isThisActive && engineState.errorNote && (
        <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
          {engineState.errorNote}
        </p>
      )}

      {/* Key English Exam Terms (Tap to Pronounce in en-US-GuyNeural) */}
      {keyTerms.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-400 mr-1">Tap term to hear:</span>
          {keyTerms.map((item) => (
            <button
              key={item.term}
              type="button"
              onClick={() => handlePronounce(item.term)}
              className="inline-flex items-center gap-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2 py-1 text-xs text-sky-300 transition-colors min-h-[32px]"
              title={item.glossAr}
            >
              <Volume2 className="w-3 h-3 shrink-0" />
              <bdi dir="ltr" lang="en" translate="no" className="font-mono font-medium">
                {item.term}
              </bdi>
            </button>
          ))}
        </div>
      )}

      {/* Transcript Toggle */}
      <div>
        <button
          type="button"
          onClick={() => setShowTranscript((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-sky-300 transition-colors py-1"
        >
          {showTranscript ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          <span>{showTranscript ? 'Hide Cairo Walkthrough Script' : 'Read Cairo Walkthrough Script'}</span>
        </button>

        {showTranscript && (
          <div
            dir="rtl"
            lang="ar-EG"
            className="mt-2 rounded-lg bg-slate-950/90 border border-slate-800 p-3.5 text-sm leading-7 text-slate-200 font-arabic"
          >
            {renderBilingualText(scriptAr, handlePronounce)}
          </div>
        )}
      </div>
    </div>
  );
}
