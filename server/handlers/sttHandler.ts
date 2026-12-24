import type { Request, Response } from 'express';
import { isGeminiConfigured, liveAi } from './aiRouter.ts';

const WHISPER_HALLUCINATION_TAILS = [
  /thank you for watching\.?/gi,
  /thanks for watching\.?/gi,
  /subtitles by\s+[^.\n]+/gi,
  /please subscribe\.?/gi,
  /اشتركوا في القناة/g,
  /شكراً للمشاهدة/g,
  /ترجمة\s+[^\n]+/g,
];

function cleanTranscript(raw: string): string {
  let text = (raw || '').trim();
  for (const re of WHISPER_HALLUCINATION_TAILS) {
    text = text.replace(re, '');
  }
  return text.replace(/\s+/g, ' ').trim();
}

export async function handleSttRequest(req: Request, res: Response): Promise<void> {
  try {
    const {
      audioBase64,
      mimeType = 'audio/webm',
      language = 'en',
      promptHint = '',
    } = (req.body || {}) as {
      audioBase64?: string;
      mimeType?: string;
      language?: 'en' | 'ar' | 'auto';
      promptHint?: string;
    };

    if (!audioBase64 || typeof audioBase64 !== 'string') {
      res.status(400).json({ error: 'Missing audioBase64 payload' });
      return;
    }

    const audioBuffer = Buffer.from(audioBase64, 'base64');
    if (audioBuffer.length < 700) {
      res.status(200).json({ text: '', filtered: 'too_short' });
      return;
    }

    const trimmedPrompt = String(promptHint || '').slice(0, 650);

    // Primary: Groq whisper-large-v3-turbo if GROQ_API_KEY is configured
    if (process.env.GROQ_API_KEY) {
      const form = new FormData();
      const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('wav') ? 'wav' : 'webm';
      const blob = new Blob([audioBuffer], { type: mimeType });
      form.append('file', blob, `recording.${ext}`);
      form.append('model', 'whisper-large-v3-turbo');
      form.append('response_format', 'verbose_json');
      if (language === 'en' || language === 'ar') {
        form.append('language', language);
      }
      if (trimmedPrompt) {
        form.append('prompt', trimmedPrompt);
      }

      const groqRes = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: form,
      });

      if (groqRes.ok) {
        const data = (await groqRes.json()) as {
          text?: string;
          segments?: Array<{ text?: string; no_speech_prob?: number }>;
        };
        let text = data.text || '';
        if (Array.isArray(data.segments) && data.segments.length > 0) {
          text = data.segments
            .filter((s) => (s.no_speech_prob ?? 0) < 0.6)
            .map((s) => s.text || '')
            .join(' ');
        }
        res.status(200).json({ text: cleanTranscript(text), provider: 'groq-whisper' });
        return;
      }
    }

    // Secondary: Gemini gemini-3.5-transcribe
    if (!isGeminiConfigured()) {
      res.status(503).json({
        error: 'Voice dictation server is offline. Please type your answer directly.',
      });
      return;
    }

    const instruction =
      language === 'en'
        ? `Transcribe the student's spoken English answer verbatim with accurate punctuation. Context hint: ${trimmedPrompt || 'Egypt Prep 3 English exam answer'}. Return ONLY the spoken words. If there is only silence or noise, return an empty string.`
        : `Transcribe the student's spoken question verbatim (Egyptian Arabic and/or English). Context hint: ${trimmedPrompt || 'Prep 3 English study helper'}. Return ONLY the spoken words. If silence, return an empty string.`;

    const response = await liveAi.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: [
        {
          role: 'user',
          parts: [
            { text: instruction },
            {
              inlineData: {
                mimeType: mimeType.split(';')[0] || 'audio/webm',
                data: audioBase64,
              },
            },
          ],
        },
      ],
    });

    const text = cleanTranscript(response.text || '');
    res.status(200).json({ text, provider: 'gemini-3.5-transcribe' });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'STT transcription error';
    console.error('[STT Error]', msg);
    res.status(502).json({ error: msg });
  }
}
