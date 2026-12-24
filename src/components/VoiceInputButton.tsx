import { useRef, useState } from 'react';
import { Loader2, Mic, Square } from 'lucide-react';
import { apiUrl } from '../lib/apiConfig';

interface VoiceInputButtonProps {
  language?: 'en' | 'ar' | 'auto';
  promptHint?: string;
  disabled?: boolean;
  onTranscript: (text: string) => void;
  compact?: boolean;
}

/**
 * Checks RMS energy via WebAudio before uploading so pure silence never reaches STT.
 */
async function hasAudibleSpeech(blob: Blob): Promise<boolean> {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return blob.size > 1500;
    const ctx = new AudioCtx();
    const arr = await blob.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr);
    const channel = decoded.getChannelData(0);
    let sumSq = 0;
    for (let i = 0; i < channel.length; i += 4) {
      sumSq += channel[i] * channel[i];
    }
    const rms = Math.sqrt(sumSq / Math.max(1, channel.length / 4));
    await ctx.close();
    return rms > 0.008;
  } catch {
    return blob.size > 1200;
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = String(reader.result || '');
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function VoiceInputButton({
  language = 'en',
  promptHint = '',
  disabled = false,
  onTranscript,
  compact = false,
}: VoiceInputButtonProps) {
  const [status, setStatus] = useState<'idle' | 'recording' | 'transcribing'>('idle');
  const [note, setNote] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const stopTracks = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const handleToggle = async () => {
    if (disabled) return;
    setNote(null);

    if (status === 'recording') {
      recorderRef.current?.stop();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setNote('Mic not supported in this browser — type directly.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';

      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stopTracks();
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size < 900) {
          setStatus('idle');
          setNote('Too short — tap Speak and talk clearly.');
          return;
        }

        setStatus('transcribing');
        try {
          const audible = await hasAudibleSpeech(blob);
          if (!audible) {
            setStatus('idle');
            setNote('No speech detected — try speaking closer to mic.');
            return;
          }

          const audioBase64 = await blobToBase64(blob);
          const res = await fetch(apiUrl('/api/stt'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64,
              mimeType,
              language,
              promptHint,
            }),
          });
          const data = (await res.json()) as { text?: string; error?: string };
          if (res.ok && data.text) {
            onTranscript(data.text);
          } else {
            setNote(data.error || 'Could not hear clearly — type or retry.');
          }
        } catch {
          setNote('Dictation offline — type your answer directly.');
        } finally {
          setStatus('idle');
        }
      };

      recorder.start();
      setStatus('recording');
    } catch {
      stopTracks();
      setStatus('idle');
      setNote('Allow microphone permission to use Speak.');
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={disabled || status === 'transcribing'}
        onClick={() => void handleToggle()}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold text-xs transition-colors min-h-[44px] ${
          compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
        } ${
          status === 'recording'
            ? 'bg-red-500/20 text-red-200 border border-red-400/70'
            : 'bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700'
        } disabled:opacity-50`}
        aria-label={status === 'recording' ? 'Stop voice recording' : 'Speak answer'}
      >
        {status === 'transcribing' ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : status === 'recording' ? (
          <Square className="w-3.5 h-3.5 fill-current" />
        ) : (
          <Mic className="w-4 h-4" />
        )}
        <span>
          {status === 'recording'
            ? 'Stop'
            : status === 'transcribing'
            ? 'Listening...'
            : 'Speak'}
        </span>
      </button>
      {note && <span className="text-[11px] text-amber-300">{note}</span>}
    </div>
  );
}
