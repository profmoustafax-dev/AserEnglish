import { apiUrl, assetUrl } from './apiConfig';
import { getOfflineClip, putOfflineClip } from './offlineAudioDb';

export type AudioPlayState = 'idle' | 'loading' | 'playing' | 'paused' | 'tap_to_play' | 'transcript_only';

interface AudioControllerState {
  activeId: string | null;
  status: AudioPlayState;
  errorNote: string | null;
}

type Listener = (state: AudioControllerState) => void;

class SingleAudioEngine {
  private audio: HTMLAudioElement | null = null;
  private currentBlobUrl: string | null = null;
  private state: AudioControllerState = {
    activeId: null,
    status: 'idle',
    errorNote: null,
  };
  private listeners = new Set<Listener>();
  private unlocked = false;
  private playbackRate = 1.15;
  private activeRequestToken = 0;
  private clipCache = new Map<string, Blob>();

  constructor() {
    if (typeof window !== 'undefined') {
      const unlockOnce = () => {
        this.ensureAudio();
        this.unlocked = true;
        window.removeEventListener('pointerdown', unlockOnce);
      };
      window.addEventListener('pointerdown', unlockOnce, { passive: true });
    }
  }

  private ensureAudio(): HTMLAudioElement {
    if (!this.audio) {
      const el = new Audio();
      el.preload = 'auto';
      // Preserve pitch cleanly when playing at 1.15x / 1.25x / 1.5x
      (el as HTMLAudioElement & { preservesPitch?: boolean; webkitPreservesPitch?: boolean }).preservesPitch = true;
      (el as HTMLAudioElement & { webkitPreservesPitch?: boolean }).webkitPreservesPitch = true;

      el.addEventListener('ended', () => {
        this.setState({ activeId: this.state.activeId, status: 'idle', errorNote: null });
      });

      el.addEventListener('pause', () => {
        if (!el.ended && this.state.status === 'playing') {
          this.setState({ ...this.state, status: 'paused' });
        }
      });

      el.addEventListener('playing', () => {
        el.playbackRate = this.playbackRate;
        this.setState({ ...this.state, status: 'playing', errorNote: null });
      });

      this.audio = el;
    }
    return this.audio;
  }

  private setState(next: AudioControllerState): void {
    this.state = next;
    for (const fn of this.listeners) {
      fn(this.state);
    }
  }

  public getState(): AudioControllerState {
    return this.state;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public setPlaybackRate(rate: number): void {
    this.playbackRate = rate;
    if (this.audio) {
      this.audio.playbackRate = rate;
      (this.audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;
    }
  }

  public stop(): void {
    this.activeRequestToken += 1;
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
    }
    this.setState({ activeId: null, status: 'idle', errorNote: null });
  }

  public togglePause(): void {
    if (!this.audio) return;
    if (this.audio.paused) {
      this.audio.playbackRate = this.playbackRate;
      this.audio.play().catch((err: unknown) => {
        const isAutoplayBlocked =
          err instanceof DOMException && err.name === 'NotAllowedError';
        this.setState({
          ...this.state,
          status: isAutoplayBlocked ? 'tap_to_play' : 'transcript_only',
        });
      });
    } else {
      this.audio.pause();
    }
  }

  private revokeBlob(): void {
    if (this.currentBlobUrl) {
      URL.revokeObjectURL(this.currentBlobUrl);
      this.currentBlobUrl = null;
    }
  }

  private async playSourceUrl(id: string, src: string, rate: number): Promise<void> {
    const audio = this.ensureAudio();
    audio.pause();
    audio.src = src;
    audio.playbackRate = rate;
    (audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;

    try {
      await audio.play();
      audio.playbackRate = rate;
      this.setState({ activeId: id, status: 'playing', errorNote: null });
    } catch (err) {
      const isNotAllowed = err instanceof DOMException && err.name === 'NotAllowedError';
      if (isNotAllowed) {
        this.setState({ activeId: id, status: 'tap_to_play', errorNote: null });
      } else {
        throw err;
      }
    }
  }

  public async playLessonAudio(params: {
    id: string;
    staticRelPath?: string;
    text: string;
    mode?: 'ar-EG-male' | 'ar-EG-rescue' | 'en-US-male';
    rate?: number;
  }): Promise<void> {
    const token = ++this.activeRequestToken;
    const rate = params.rate ?? this.playbackRate;
    this.playbackRate = rate;

    // Toggle pause/resume if clicking the exact active playing track
    if (this.state.activeId === params.id && this.audio && this.audio.src) {
      if (this.state.status === 'playing') {
        this.audio.pause();
        return;
      }
      if (this.state.status === 'paused' || this.state.status === 'tap_to_play') {
        this.togglePause();
        return;
      }
    }

    this.setState({ activeId: params.id, status: 'loading', errorNote: null });

    const storageKey = params.staticRelPath || params.id;
    const cacheKey = `${params.mode || 'ar-EG-male'}:${params.id}:${params.text.slice(0, 80)}`;

    // 0. Check in-memory cache then permanent IndexedDB offline store FIRST (0ms, iOS Safari Airplane-Mode safe!)
    const memBlob = this.clipCache.get(cacheKey) || (await getOfflineClip(storageKey));
    if (memBlob && memBlob.size >= 512 && token === this.activeRequestToken) {
      this.clipCache.set(cacheKey, memBlob);
      this.revokeBlob();
      this.currentBlobUrl = URL.createObjectURL(memBlob);
      await this.playSourceUrl(params.id, this.currentBlobUrl, rate);
      return;
    }

    // 1. Try pre-generated static .m4a file first (zero latency, offline-safe)
    if (params.staticRelPath) {
      try {
        const staticUrl = assetUrl(params.staticRelPath);
        const head = await fetch(staticUrl, { method: 'GET' });
        const ct = head.headers.get('content-type') || '';
        if (token !== this.activeRequestToken) return;
        if (head.ok && (ct.startsWith('audio/') || ct.includes('mp4') || ct.includes('mpeg'))) {
          const blob = await head.blob();
          if (blob.size > 1000 && token === this.activeRequestToken) {
            this.clipCache.set(cacheKey, blob);
            void putOfflineClip(storageKey, blob);
            this.revokeBlob();
            this.currentBlobUrl = URL.createObjectURL(blob);
            await this.playSourceUrl(params.id, this.currentBlobUrl, rate);
            return;
          }
        }
      } catch {
        // Fall through cleanly to live TTS endpoint
      }
    }

    // 2. Fallback to live server /api/tts with 90s timeout (multi-chunk uncapped walkthroughs) and strict audio/* check
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);

    try {
      const res = await fetch(apiUrl('/api/tts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: params.text,
          mode: params.mode || 'ar-EG-male',
        }),
        signal: controller.signal,
      });

      window.clearTimeout(timeoutId);
      if (token !== this.activeRequestToken) return;

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.startsWith('audio/')) {
        throw new Error('Live audio unavailable — Cairo transcript ready below.');
      }

      const blob = await res.blob();
      if (token !== this.activeRequestToken) return;
      if (blob.size < 512) {
        throw new Error('Empty audio stream');
      }

      this.clipCache.set(cacheKey, blob);
      void putOfflineClip(storageKey, blob);
      this.revokeBlob();
      this.currentBlobUrl = URL.createObjectURL(blob);
      await this.playSourceUrl(params.id, this.currentBlobUrl, rate);
    } catch {
      window.clearTimeout(timeoutId);
      if (token !== this.activeRequestToken) return;
      this.setState({
        activeId: params.id,
        status: 'transcript_only',
        errorNote: 'Voice stream paused — full Cairo walkthrough transcript is open below.',
      });
    }
  }

  public async pronounceEnglishTerm(term: string): Promise<void> {
    const clean = term.trim();
    if (!clean) return;
    await this.playLessonAudio({
      id: `term:${clean}`,
      text: clean,
      mode: 'en-US-male',
      rate: 1.0,
    });
  }
}

export const audioEngine = new SingleAudioEngine();
