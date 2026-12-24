import { useState } from 'react';
import { Loader2, Send, ShieldAlert, Volume2, X } from 'lucide-react';
import { useScreenContext } from '../context/ScreenContext';
import { useAserStore } from '../store/useAserStore';
import { apiUrl } from '../lib/apiConfig';
import { audioEngine } from '../lib/audioEngine';
import { VoiceInputButton } from './VoiceInputButton';

interface AskTutorDrawerProps {
  open: boolean;
  onClose: () => void;
}

interface TutorMessage {
  id: string;
  role: 'user' | 'tutor';
  text: string;
}

export function AskTutorDrawer({ open, onClose }: AskTutorDrawerProps) {
  const { ctx } = useScreenContext();
  const cloudAiEnabled = useAserStore((s) => s.cloudAiEnabled);
  const playbackSpeed = useAserStore((s) => s.playbackSpeed);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<TutorMessage[]>([]);

  if (!open) return null;

  const quickPrompts = ctx.isSealedExam
    ? [
        'What do the buttons on this exam screen do?',
        'How does the Submit Exam button work?',
      ]
    : [
        'Explain this rule in a totally different way',
        'What do the buttons on this screen do?',
        'Give me one more quick Prep 3 example',
      ];

  const sendQuestion = async (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q || loading) return;

    const userMsg: TutorMessage = { id: `u-${Date.now()}`, role: 'user', text: q };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      if (!cloudAiEnabled) {
        const offlineText = ctx.isSealedExam
          ? 'الامتحان ده Sealed Mirror — أقدر أوضحلك الزراير بس: اضغط على أرقام الأقسام فوق للتنقل، ولما تخلص اضغط Submit Exam.'
          : `الوضع الأوفلاين شغال دلوقتي يا آسر. بص على المربع الأخضر في السبورة (Exam Formula) وطبق القاعدة خطوة بخطوة، أو فعّل Cloud AI من الـ Cockpit عشان أشرحلك من زاوية تانية.`;
        setMessages((prev) => [...prev, { id: `t-${Date.now()}`, role: 'tutor', text: offlineText }]);
        return;
      }

      const res = await fetch(apiUrl('/api/coach'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestKind: 'ask_tutor',
          subjectId: 'english-prep3',
          studentAlias: 'Aser',
          question: q,
          currentScreen: ctx.currentScreen,
          currentArchetypeId: ctx.currentArchetypeId,
          currentArchetypeTitle: ctx.currentArchetypeTitle,
          currentAudioScript: ctx.currentAudioScript,
          visibleControls: ctx.visibleControls,
          isSealedExam: ctx.isSealedExam,
        }),
      });
      const data = (await res.json()) as { answerAr?: string; reply?: string; error?: string };
      const reply =
        data.answerAr ||
        data.reply ||
        'حصلت مشكلة اتصال سريعة يا آسر — جرب تسأل تاني أو راجع السبورة اللي قدامك.';
      setMessages((prev) => [...prev, { id: `t-${Date.now()}`, role: 'tutor', text: reply }]);
    } catch {
      const fallback = ctx.isSealedExam
        ? 'في الـ Sealed Mirror Exam، اضغط على أرقام الأقسام للتنقل بين Q1 لحد Q7، ولما تخلص اضغط Submit Exam.'
        : 'الشبكة فصلت لحظة يا آسر — راجع المربع الأخضر (Exam Formula) على السبورة وجرب تاني.';
      setMessages((prev) => [...prev, { id: `t-${Date.now()}`, role: 'tutor', text: fallback }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Ask Tutor Assistant"
    >
      <div className="w-full max-w-md bg-slate-900 border-l border-slate-700/80 h-full flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-100">Ask Tutor · Cairo Mentor</h2>
            <p className="text-[11px] text-slate-400">
              Screen: <span className="text-sky-300 font-medium">{ctx.currentScreen}</span>
              {ctx.currentArchetypeId ? ` · ${ctx.currentArchetypeId}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 min-w-[40px] min-h-[40px] flex items-center justify-center"
            aria-label="Close Ask Tutor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hermetic Sealed Exam Guard Banner */}
        {ctx.isSealedExam && (
          <div className="mx-4 mt-3 rounded-lg bg-amber-500/10 border border-amber-500/40 px-3 py-2.5 flex items-start gap-2 text-xs text-amber-200">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-amber-300">Sealed Exam Guard Active (UI Help Only)</p>
              <p className="text-amber-200/90 mt-0.5">
                I can explain buttons, timer, and submission controls only — no exam hints or answers during Sealed Mirrors.
              </p>
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 && (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-2.5">
              <p dir="rtl" lang="ar-EG" className="text-sm text-slate-200 font-arabic leading-relaxed">
                {ctx.isSealedExam
                  ? 'أهلاً يا آسر. إنت جوه Sealed Mirror Exam دلوقتي — اسألني عن أي زرار على الشاشة أو التايمر أو التسليم بس.'
                  : 'أهلاً يا آسر. لو فيه خطوة في الصوت أو السبورة عايزها بطريقة تانية خالص، أو عايز تعرف أي زرار بيعمل إيه، اكتب أو اضغط Speak.'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {quickPrompts.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => void sendQuestion(qp)}
                    className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-2 text-xs text-sky-300 text-left min-h-[38px]"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl p-3 text-sm ${
                m.role === 'user'
                  ? 'bg-sky-500/15 border border-sky-500/35 text-slate-100 ml-6'
                  : 'bg-slate-950 border border-slate-800 text-slate-200 mr-4 space-y-2'
              }`}
            >
              <p
                dir={m.role === 'tutor' ? 'rtl' : 'auto'}
                lang={m.role === 'tutor' ? 'ar-EG' : undefined}
                className={m.role === 'tutor' ? 'font-arabic leading-7' : 'leading-relaxed'}
              >
                {m.text}
              </p>
              {m.role === 'tutor' && !ctx.isSealedExam && (
                <button
                  type="button"
                  onClick={() =>
                    void audioEngine.playLessonAudio({
                      id: m.id,
                      text: m.text,
                      mode: 'ar-EG-male',
                      rate: playbackSpeed,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-sky-300 min-h-[32px]"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Listen</span>
                </button>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-400 px-2">
              <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
              <span>Preparing fresh explanation...</span>
            </div>
          )}
        </div>

        {/* Input Footer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(input);
          }}
          className="p-3 border-t border-slate-800 bg-slate-950/90 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              ctx.isSealedExam
                ? 'Ask about screen controls only...'
                : 'Ask in Arabic or English...'
            }
            className="flex-1 min-w-0 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400 min-h-[44px]"
          />
          {!ctx.isSealedExam && (
            <VoiceInputButton
              language="auto"
              compact
              promptHint={ctx.currentArchetypeTitle || 'Prep 3 English'}
              onTranscript={(spoken) => setInput(spoken)}
            />
          )}
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="inline-flex items-center justify-center rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-3.5 min-h-[44px] min-w-[44px] disabled:opacity-50"
            aria-label="Send question"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
