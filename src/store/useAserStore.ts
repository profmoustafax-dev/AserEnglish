import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ARCHETYPES } from '../data/index';
import {
  ArchetypeProgress,
  MirrorExamResult,
  RescueCheckpoint,
} from '../types/english';
import { detectMemorizationIllusion, evaluateCircuitBreaker } from '../engine/adaptive';

function buildInitialProgress(): Record<string, ArchetypeProgress> {
  const map: Record<string, ArchetypeProgress> = {};
  for (const arch of ARCHETYPES) {
    map[arch.id] = {
      archetypeId: arch.id,
      securedMarks: 0,
      maxMarks: arch.marksWeight,
      status: 'unstarted',
      consecutiveFails: 0,
      fadeLevel: 2,
      gmAccuracy: null,
      cloneAccuracy: null,
      unseenPassStreak: 0,
      lastPracticedAt: null,
      nextReviewAt: null,
      recentTraps: [],
      competency: {
        conceptualPrereq: 50,
        proceduralExecution: 45,
        examEnglishPhrasing: 55,
      },
    };
  }
  return map;
}

export type PlaybackSpeed = 1.0 | 1.15 | 1.25 | 1.5;

interface AserState {
  progress: Record<string, ArchetypeProgress>;
  completedTools: string[];
  rescueCheckpoint: RescueCheckpoint | null;
  mirrorHistory: MirrorExamResult[];
  ifThenCue: string;
  playbackSpeed: PlaybackSpeed;
  cloudAiEnabled: boolean;
  paperDrillCompletedDate: string | null;

  recordPracticeAttempt: (params: {
    archetypeId: string;
    isUnseenClone: boolean;
    earned: number;
    max: number;
    traps?: string[];
  }) => {
    circuitBreaker: ReturnType<typeof evaluateCircuitBreaker>;
    memorizationFlagged: boolean;
  };
  completeToolUnlock: (toolId: string, archetypeId?: string) => void;
  saveRescueCheckpoint: (cp: RescueCheckpoint) => void;
  clearRescueCheckpoint: () => void;
  recordMirrorResult: (result: MirrorExamResult) => void;
  setIfThenCue: (cue: string) => void;
  setPlaybackSpeed: (speed: PlaybackSpeed) => void;
  setCloudAiEnabled: (enabled: boolean) => void;
  markPaperDrillDone: () => void;
  resetAllProgress: () => void;
}

export const useAserStore = create<AserState>()(
  persist(
    (set, get) => ({
      progress: buildInitialProgress(),
      completedTools: [],
      rescueCheckpoint: null,
      mirrorHistory: [],
      ifThenCue: 'After Maghrib — 1 high-ROI mission (20 min)',
      playbackSpeed: 1.15,
      cloudAiEnabled: true,
      paperDrillCompletedDate: null,

      recordPracticeAttempt: ({ archetypeId, isUnseenClone, earned, max, traps = [] }) => {
        const currentMap = get().progress;
        const prev = currentMap[archetypeId] || buildInitialProgress()[archetypeId];
        const accuracy = max > 0 ? earned / max : 0;
        const passed = accuracy >= 0.75;

        const consecutiveFails = passed ? 0 : prev.consecutiveFails + 1;
        const circuitBreaker = evaluateCircuitBreaker(consecutiveFails);

        const gmAccuracy = isUnseenClone ? prev.gmAccuracy : accuracy;
        const cloneAccuracy = isUnseenClone ? accuracy : prev.cloneAccuracy;
        const { flagged: memorizationFlagged } = detectMemorizationIllusion(gmAccuracy, cloneAccuracy);

        const unseenPassStreak = isUnseenClone
          ? passed
            ? prev.unseenPassStreak + 1
            : 0
          : prev.unseenPassStreak;

        let status: ArchetypeProgress['status'] = prev.status;
        if (memorizationFlagged) {
          status = 'memorization_guard';
        } else if (circuitBreaker === 'tool_unlock' || circuitBreaker === 'park_for_tomorrow') {
          status = 'rescue_needed';
        } else if (isUnseenClone && passed) {
          status = 'mastered';
        } else if (passed) {
          status = prev.status === 'mastered' ? 'mastered' : 'in_progress';
        } else {
          status = 'in_progress';
        }

        // Only independent unseen mastery unlocks full securedMarks (anti-memorization lock!)
        let nextSecured = prev.securedMarks;
        if (status === 'memorization_guard') {
          nextSecured = Math.min(prev.securedMarks, Number((prev.maxMarks * 0.4).toFixed(1)));
        } else if (isUnseenClone && passed) {
          nextSecured = prev.maxMarks;
        } else if (!isUnseenClone && passed) {
          nextSecured = Math.max(prev.securedMarks, Number((prev.maxMarks * 0.65).toFixed(1)));
        } else if (accuracy > 0) {
          nextSecured = Math.max(prev.securedMarks, Number((prev.maxMarks * accuracy * 0.5).toFixed(1)));
        }

        const nextFade: 3 | 2 | 1 | 0 = passed
          ? (Math.max(0, prev.fadeLevel - 1) as 3 | 2 | 1 | 0)
          : (Math.min(3, prev.fadeLevel + 1) as 3 | 2 | 1 | 0);

        const now = new Date();
        const nextReview = new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString();

        const updated: ArchetypeProgress = {
          ...prev,
          securedMarks: nextSecured,
          status,
          consecutiveFails,
          fadeLevel: nextFade,
          gmAccuracy,
          cloneAccuracy,
          unseenPassStreak,
          lastPracticedAt: now.toISOString(),
          nextReviewAt: nextReview,
          recentTraps: [...new Set([...traps, ...prev.recentTraps])].slice(0, 6),
          competency: {
            conceptualPrereq: Math.min(100, Math.max(15, prev.competency.conceptualPrereq + (passed ? 14 : -8))),
            proceduralExecution: Math.min(100, Math.max(15, prev.competency.proceduralExecution + (passed ? 16 : -10))),
            examEnglishPhrasing: Math.min(100, Math.max(20, prev.competency.examEnglishPhrasing + (passed ? 10 : -4))),
          },
        };

        set({
          progress: {
            ...currentMap,
            [archetypeId]: updated,
          },
        });

        return { circuitBreaker, memorizationFlagged };
      },

      completeToolUnlock: (toolId, archetypeId) => {
        const prevTools = get().completedTools;
        const nextTools = prevTools.includes(toolId) ? prevTools : [...prevTools, toolId];
        const currentMap = { ...get().progress };

        if (archetypeId && currentMap[archetypeId]) {
          const prev = currentMap[archetypeId];
          currentMap[archetypeId] = {
            ...prev,
            consecutiveFails: 0,
            status: prev.status === 'rescue_needed' ? 'in_progress' : prev.status,
            competency: {
              ...prev.competency,
              conceptualPrereq: Math.min(100, prev.competency.conceptualPrereq + 20),
            },
          };
        }

        set({ completedTools: nextTools, progress: currentMap });
      },

      saveRescueCheckpoint: (cp) => set({ rescueCheckpoint: cp }),
      clearRescueCheckpoint: () => set({ rescueCheckpoint: null }),

      recordMirrorResult: (result) => {
        set((state) => ({
          mirrorHistory: [result, ...state.mirrorHistory].slice(0, 12),
        }));
      },

      setIfThenCue: (cue) => set({ ifThenCue: cue }),
      setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),
      setCloudAiEnabled: (enabled) => set({ cloudAiEnabled: enabled }),
      markPaperDrillDone: () => set({ paperDrillCompletedDate: new Date().toISOString().slice(0, 10) }),

      resetAllProgress: () =>
        set({
          progress: buildInitialProgress(),
          completedTools: [],
          rescueCheckpoint: null,
          mirrorHistory: [],
        }),
    }),
    {
      name: 'aser-english-prep3-v1',
    },
  ),
);
