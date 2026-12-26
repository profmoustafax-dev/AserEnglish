import { apiUrl, assetUrl } from './apiConfig';
import { iosAudioPlayer, unlockIosAudioSync } from './iosAudioPlayback';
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
        unlockIosAudioSync();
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
    iosAudioPlayer.setPlaybackRate(rate);
  }

  public stop(): void {
    this.activeRequestToken += 1;
    iosAudioPlayer.stop(true);
    this.setState({ activeId: null, status: 'idle', errorNote: null });
  }

  public togglePause(): void {
    unlockIosAudioSync();
    if (iosAudioPlayer.isPlaying()) {
      iosAudioPlayer.pause();
      this.setState({ ...this.state, status: 'paused' });
    } else if (iosAudioPlayer.isPaused()) {
      void iosAudioPlayer.resume().then((ok) => {
        if (ok) {
          this.setState({ ...this.state, status: 'playing', errorNote: null });
        } else {
          this.setState({ ...this.state, status: 'tap_to_play' });
        }
      });
    }
  }

  private async playBlobOrUrl(id: string, blob: Blob | null, staticUrl: string | null, rate: number): Promise<void> {
    const ok = await iosAudioPlayer.play({
      blob,
      staticUrl,
      playbackRate: rate,
      onPlay: () => {
        this.setState({ activeId: id, status: 'playing', errorNote: null });
      },
      onPause: () => {
        if (this.state.activeId === id && this.state.status === 'playing') {
          this.setState({ ...this.state, status: 'paused' });
        }
      },
      onEnded: () => {
        if (this.state.activeId === id) {
          this.setState({ activeId: id, status: 'idle', errorNote: null });
        }
      },
      onError: () => {
        this.setState({
          activeId: id,
          status: 'transcript_only',
          errorNote: 'Voice stream paused — full Cairo walkthrough transcript is open below.',
        });
      },
    });
    if (!ok) {
      throw new Error('Playback failed');
    }
  }

  public async playLessonAudio(params: {
    id: string;
    staticRelPath?: string;
    text: string;
    mode?: 'ar-EG-male' | 'ar-EG-rescue' | 'en-US-male';
    rate?: number;
  }): Promise<void> {
    // MUST unlock Web Audio synchronously inside user tap BEFORE any await!
    unlockIosAudioSync();
    const token = ++this.activeRequestToken;
    const rate = params.rate ?? this.playbackRate;
    this.playbackRate = rate;

    // Toggle pause/resume if clicking the exact active playing track
    if (this.state.activeId === params.id) {
      if (this.state.status === 'playing') {
        this.togglePause();
        return;
      }
      if (this.state.status === 'paused' || this.state.status === 'tap_to_play') {
        this.togglePause();
        return;
      }
    }

    this.setState({ activeId: params.id, status: 'loading', errorNote: null });

    const storageKey = params.staticRelPath || params.id;
    const staticUrl = params.staticRelPath ? assetUrl(params.staticRelPath) : null;
    const cacheKey = `${params.mode || 'ar-EG-male'}:${params.id}:${params.text.slice(0, 80)}`;

    // 0. Check in-memory cache then permanent IndexedDB offline store FIRST (0ms, iOS Safari Airplane-Mode safe!)
    const memBlob = this.clipCache.get(cacheKey) || (await getOfflineClip(storageKey));
    if (memBlob && memBlob.size >= 512 && token === this.activeRequestToken) {
      this.clipCache.set(cacheKey, memBlob);
      await this.playBlobOrUrl(params.id, memBlob, staticUrl, rate);
      return;
    }

    // 1. Try pre-generated static .m4a file first (zero latency, offline-safe)
    if (staticUrl) {
      try {
        const head = await fetch(staticUrl, { method: 'GET' });
        const ct = head.headers.get('content-type') || '';
        if (token !== this.activeRequestToken) return;
        if (head.ok && (ct.startsWith('audio/') || ct.includes('mp4') || ct.includes('mpeg') || ct.includes('octet-stream'))) {
          const blob = await head.blob();
          if (blob.size > 1000 && token === this.activeRequestToken) {
            this.clipCache.set(cacheKey, blob);
            void putOfflineClip(storageKey, blob);
            await this.playBlobOrUrl(params.id, blob, staticUrl, rate);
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
      await this.playBlobOrUrl(params.id, blob, staticUrl, rate);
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
