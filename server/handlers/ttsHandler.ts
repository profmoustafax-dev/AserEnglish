import dns from 'node:dns';
import type { Request, Response } from 'express';
import { Modality, ThinkingLevel } from '@google/genai';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { isGeminiConfigured, liveAi } from './aiRouter.ts';

// Ensure IPv4-first DNS resolution for msedge-tts reliability
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore on older runtimes
}

const SAMPLE_RATE = 24000;
const BYTES_PER_SAMPLE = 2; // 16-bit signed LE mono
const INTER_CHUNK_GAP_BYTES = Math.round(SAMPLE_RATE * BYTES_PER_SAMPLE * 0.2); // 200ms
const TRAILING_SILENCE_BYTES = Math.round(SAMPLE_RATE * BYTES_PER_SAMPLE * 0.45); // 450ms

export function sanitizeSpeechText(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/[*_`#~]/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 3500);
}

export function splitSpeechChunks(text: string, maxLen = 150): string[] {
  const clean = sanitizeSpeechText(text);
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const rawSentences = clean
    .split(/(?<=[.!?؟،\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = '';

  for (const sentence of rawSentences) {
    if (sentence.length > maxLen) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      const words = sentence.split(/\s+/);
      let part = '';
      for (const word of words) {
        if ((part + ' ' + word).trim().length > maxLen) {
          if (part) chunks.push(part.trim());
          part = word;
        } else {
          part = (part + ' ' + word).trim();
        }
      }
      if (part) chunks.push(part.trim());
      continue;
    }

    if ((current + ' ' + sentence).trim().length <= maxLen) {
      current = (current + ' ' + sentence).trim();
    } else {
      if (current) chunks.push(current.trim());
      current = sentence;
    }
  }
  if (current) chunks.push(current.trim());
  return chunks;
}

export function wrapPcmAsWav(pcmBuffer: Buffer, sampleRate = SAMPLE_RATE): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

async function synthesizeSingleChunkPcm(
  chunk: string,
  voiceName: 'Orus' | 'Charon',
): Promise<Buffer> {
  const systemText =
    voiceName === 'Charon'
      ? 'You are a calm, sharp 24-year-old Cairo Egyptian male mentor coaching your 16-year-old brother Aser. Read ONLY the exact text inside <read>...</read> verbatim at a brisk, clear, energetic Cairo Egyptian Arabic pace (hard Egyptian ج, natural Cairo Masri rhythm, crisp English pronunciation for English exam words). Do NOT add greetings, comments, or extra words. Read every single word to the end without rushing or cutting off the last word.'
      : 'You are a sharp, engaging 24-year-old Cairo Egyptian engineering student mentoring your 16-year-old brother Aser for his Prep 3 English exam. Read ONLY the exact text inside <read>...</read> verbatim at a lively, brisk, natural Cairo Egyptian Arabic pace (hard Egyptian ج, authentic Cairo Masri, crisp English pronunciation for English terms). Never add extra words before or after. Finish every word cleanly.';

  return new Promise<Buffer>((resolve, reject) => {
    const audioParts: Buffer[] = [];
    let settled = false;
    let sessionRef: { close?: () => void; sendClientContent?: (arg: unknown) => void } | null = null;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try {
          sessionRef?.close?.();
        } catch {
          // ignore
        }
        if (audioParts.length > 0) {
          resolve(Buffer.concat(audioParts));
        } else {
          reject(new Error('Gemini Live TTS chunk timeout'));
        }
      }
    }, 18000);

    liveAi.live
      .connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MINIMAL,
          },
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName,
              },
            },
          },
          systemInstruction: {
            parts: [{ text: systemText }],
          },
        },
        callbacks: {
          onmessage: (msg: unknown) => {
            const m = msg as {
              serverContent?: {
                modelTurn?: {
                  parts?: Array<{
                    inlineData?: { data?: string; mimeType?: string };
                  }>;
                };
                turnComplete?: boolean;
              };
            };
            const parts = m?.serverContent?.modelTurn?.parts;
            if (Array.isArray(parts)) {
              for (const part of parts) {
                if (part?.inlineData?.data) {
                  audioParts.push(Buffer.from(part.inlineData.data, 'base64'));
                }
              }
            }
            if (m?.serverContent?.turnComplete && !settled) {
              settled = true;
              clearTimeout(timer);
              try {
                sessionRef?.close?.();
              } catch {
                // ignore
              }
              resolve(Buffer.concat(audioParts));
            }
          },
          onerror: (err: unknown) => {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              reject(err instanceof Error ? err : new Error(String(err)));
            }
          },
          onclose: () => {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              resolve(Buffer.concat(audioParts));
            }
          },
        },
      })
      .then((session) => {
        sessionRef = session as unknown as { close?: () => void; sendClientContent?: (arg: unknown) => void };
        session.sendClientContent({
          turns: [
            {
              role: 'user',
              parts: [{ text: `<read>${chunk}</read>` }],
            },
          ],
          turnComplete: true,
        });
      })
      .catch((err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(err);
        }
      });
  });
}

export async function synthesizeCairoPcm(
  text: string,
  voiceName: 'Orus' | 'Charon' = 'Orus',
): Promise<Buffer> {
  const chunks = splitSpeechChunks(text, 150);
  if (chunks.length === 0) {
    throw new Error('Empty speech text');
  }

  const buffers: Buffer[] = [];
  const gap = Buffer.alloc(INTER_CHUNK_GAP_BYTES);

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const minExpectedBytes = Math.max(12000, Math.round(chunk.length * 1050));
    let bestBuf: Buffer = Buffer.alloc(0);

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const candidate = await synthesizeSingleChunkPcm(chunk, voiceName);
        if (candidate.length > bestBuf.length) {
          bestBuf = candidate;
        }
        if (candidate.length >= minExpectedBytes) {
          break;
        }
      } catch (err) {
        if (attempt === 2 && bestBuf.length === 0) {
          throw err;
        }
      }
    }

    if (bestBuf.length > 0) {
      buffers.push(bestBuf);
      if (i < chunks.length - 1) {
        buffers.push(gap);
      }
    }
  }

  if (buffers.length === 0) {
    throw new Error('No PCM audio generated');
  }

  buffers.push(Buffer.alloc(TRAILING_SILENCE_BYTES));
  return Buffer.concat(buffers);
}

async function synthesizeEnglishTermMp3(text: string): Promise<Buffer> {
  const clean = sanitizeSpeechText(text).slice(0, 260);
  const tts = new MsEdgeTTS();
  await tts.setMetadata('en-US-GuyNeural', OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(clean, { rate: '-6%' });
  return new Promise<Buffer>((resolve, reject) => {
    const parts: Buffer[] = [];
    const timer = setTimeout(() => reject(new Error('msedge-tts timeout')), 12000);
    audioStream.on('data', (chunk: Buffer) => parts.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    audioStream.on('end', () => {
      clearTimeout(timer);
      resolve(Buffer.concat(parts));
    });
    audioStream.on('error', (err: Error) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

export async function handleTtsRequest(req: Request, res: Response): Promise<void> {
  try {
    const { text, mode = 'ar-EG-male', voice } = (req.body || {}) as {
      text?: string;
      mode?: 'ar-EG-male' | 'ar-EG-rescue' | 'en-US-male';
      voice?: 'Orus' | 'Charon';
    };

    if (!text || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Missing text for TTS synthesis' });
      return;
    }

    if (mode === 'en-US-male') {
      const mp3 = await synthesizeEnglishTermMp3(text);
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.status(200).send(mp3);
      return;
    }

    if (!isGeminiConfigured()) {
      res.status(503).json({
        error: 'Live Cairo voice requires GEMINI_API_KEY on server. Transcript mode active.',
      });
      return;
    }

    const voiceName: 'Orus' | 'Charon' =
      voice === 'Charon' || mode === 'ar-EG-rescue' ? 'Charon' : 'Orus';

    const pcm = await synthesizeCairoPcm(text, voiceName);
    const wav = wrapPcmAsWav(pcm, SAMPLE_RATE);

    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(wav);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'TTS synthesis error';
    console.error('[TTS Error]', msg);
    res.status(502).json({ error: msg });
  }
}
