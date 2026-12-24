import { ARCHETYPES } from '../data/index';
import { Archetype, ArchetypeProgress } from '../types/english';

export type CircuitBreakerAction = 'normal' | 'step_down_faded' | 'tool_unlock' | 'park_for_tomorrow';

/**
 * 2-Fail Circuit Breaker (Lock A):
 * - 0 or 1 fail -> normal practice
 * - 2 consecutive fails -> auto-step down to Faded Worked Example or 90s Tool Unlock (NEVER serve a 3rd cold try!)
 * - 3+ consecutive fails -> park cleanly for tomorrow + offer winnable exit check
 */
export function evaluateCircuitBreaker(consecutiveFails: number): CircuitBreakerAction {
  if (consecutiveFails >= 3) return 'park_for_tomorrow';
  if (consecutiveFails === 2) return 'tool_unlock';
  return 'normal';
}

/**
 * Memorization Detector & Transfer Gate:
 * Flags MEMORIZATION_ILLUSION when Guiding Model accuracy >= 0.80 collides with Unseen Clone accuracy < 0.50 (gap >= 0.40).
 */
export function detectMemorizationIllusion(
  gmAccuracy: number | null,
  cloneAccuracy: number | null,
): { flagged: boolean; transferGap: number } {
  if (gmAccuracy === null || cloneAccuracy === null) {
    return { flagged: false, transferGap: 0 };
  }
  const transferGap = Number((gmAccuracy - cloneAccuracy).toFixed(2));
  const flagged = gmAccuracy >= 0.8 && cloneAccuracy < 0.5 && transferGap >= 0.4;
  return { flagged, transferGap };
}

/**
 * Compute Marks Recoverable / Hour ROI for an archetype.
 * Prioritizes Written 70% sections (Q2B, Q3B, Q4, Q5, Q6, Q7) over pure MCQ grinding.
 */
export function computeArchetypeRoi(archetype: Archetype, prog?: ArchetypeProgress): number {
  const earned = prog?.securedMarks ?? 0;
  const remaining = Math.max(0, archetype.marksWeight - earned);
  if (remaining <= 0) return 0;

  const isWrittenPriority = archetype.section !== 'Q1';
  const writtenBonus = isWrittenPriority ? 1.2 : 0.85;
  const urgencyBonus = prog?.status === 'rescue_needed' || prog?.status === 'memorization_guard' ? 1.35 : 1.0;

  return Number(
    (((remaining * archetype.appearProbability) / archetype.estHoursToMastery) * writtenBonus * urgencyBonus).toFixed(2),
  );
}

export interface RankedMission {
  archetype: Archetype;
  roiScore: number;
  recoverableMarks: number;
  reasonTag: string;
  progress: ArchetypeProgress;
}

/**
 * Home Cockpit Anti-Overload Law:
 * Always return AT MOST 2 high-ROI 15–25 minute tactical missions so Aser chooses cleanly without overwhelm.
 */
export function computeTopMissions(
  progressMap: Record<string, ArchetypeProgress>,
  limit = 2,
): RankedMission[] {
  const candidates: RankedMission[] = [];

  for (const arch of ARCHETYPES) {
    const prog = progressMap[arch.id];
    if (!prog || prog.status === 'mastered') continue;

    const roiScore = computeArchetypeRoi(arch, prog);
    const recoverableMarks = Number(Math.max(0, arch.marksWeight - prog.securedMarks).toFixed(1));
    if (recoverableMarks <= 0) continue;

    let reasonTag = `High-ROI · +${recoverableMarks}m`;
    if (prog.status === 'rescue_needed') {
      reasonTag = `Rescue Priority · +${recoverableMarks}m`;
    } else if (prog.status === 'memorization_guard') {
      reasonTag = `Unseen Transfer Check · +${recoverableMarks}m`;
    } else if (arch.section === 'Q7' || arch.section === 'Q6' || arch.section === 'Q4') {
      reasonTag = `Written 70% Core · +${recoverableMarks}m`;
    }

    candidates.push({
      archetype: arch,
      roiScore,
      recoverableMarks,
      reasonTag,
      progress: prog,
    });
  }

  candidates.sort((a, b) => b.roiScore - a.roiScore);
  return candidates.slice(0, limit);
}

/**
 * Scale secured archetype marks cleanly onto the official 30.0 Certificate Marks tracker.
 */
export function computeSecuredCertificateMarks(progressMap: Record<string, ArchetypeProgress>): {
  secured: number;
  total: number;
  masteredCount: number;
  totalArchetypes: number;
} {
  const totalRawWeight = ARCHETYPES.reduce((acc, a) => acc + a.marksWeight, 0);
  const rawSecured = ARCHETYPES.reduce((acc, a) => {
    const p = progressMap[a.id];
    return acc + (p ? Math.min(a.marksWeight, p.securedMarks) : 0);
  }, 0);

  const scaled = totalRawWeight > 0 ? (rawSecured / totalRawWeight) * 30 : 0;
  const secured = Math.min(30, Math.round(scaled * 2) / 2);
  const masteredCount = ARCHETYPES.filter((a) => progressMap[a.id]?.status === 'mastered').length;

  return {
    secured,
    total: 30,
    masteredCount,
    totalArchetypes: ARCHETYPES.length,
  };
}

export interface DailyPlanMission {
  archetypeId: string;
  title: string;
  minutes: number;
  recoverableMarks: number;
  whyAr: string;
  actionType: 'mission' | 'rescue' | 'mirror';
  route: string;
}

export interface DailyPlanPayload {
  summaryAr: string;
  daysLeft: number;
  missions: DailyPlanMission[];
  source: 'cloud' | 'offline';
}

export function buildOfflineDailyPlan(
  progressMap: Record<string, ArchetypeProgress>,
  daysLeft: number,
): DailyPlanPayload {
  const top3 = computeTopMissions(progressMap, 3);
  const { secured } = computeSecuredCertificateMarks(progressMap);

  const missions: DailyPlanMission[] = top3.map((m) => ({
    archetypeId: m.archetype.id,
    title: `${m.archetype.id} · ${m.archetype.shortTitle}`,
    minutes: m.archetype.estimatedMinutes,
    recoverableMarks: m.recoverableMarks,
    whyAr:
      m.progress.status === 'rescue_needed'
        ? `القاعدة دي وقعت فيها قبل كده، هنصلحها بسرعة ونقفل +${m.recoverableMarks} درجة.`
        : `من أعلى الأسئلة في الامتحان — بترجع لك +${m.recoverableMarks} درجة في حوالي ${m.archetype.estimatedMinutes} دقيقة.`,
    actionType: 'mission',
    route: `/mission/${m.archetype.id}`,
  }));

  if (missions.length < 3) {
    missions.push({
      archetypeId: 'mirror-12',
      title: 'Sealed Mirror Exam · Model 12',
      minutes: 45,
      recoverableMarks: Math.max(0, 30 - secured),
      whyAr: 'وقتك تختبر نفسك على نموذج وزاري مقفول (Model 12) من غير أي مساعدة عشان تعرف مستواك الحقيقي.',
      actionType: 'mirror',
      route: '/mirror/mirror-12',
    });
  }

  return {
    summaryAr: `بص يا آسر، باقي ${daysLeft} يوم على امتحان الإنجليزي، ومعاك دلوقتي ${secured.toFixed(1)} من 30 درجة مؤمّنة. خطة النهارده مركزة على أعلى أسئلة الـ Written اللي بتقفل درجات بسرعة من غير ما تضيع وقت.`,
    daysLeft,
    missions: missions.slice(0, 3),
    source: 'offline',
  };
}
