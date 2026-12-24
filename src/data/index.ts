import { ARCHETYPES_PART_1 } from './archetypesPart1';
import { ARCHETYPES_PART_2 } from './archetypesPart2';
import { TOOL_UNLOCKS } from './toolUnlocks';
import { SEALED_MIRROR_EXAMS } from './sealedMirrors';
import { Archetype, ToolUnlockRescue, SealedMirrorExam } from '../types/english';

export const ARCHETYPES: Archetype[] = [...ARCHETYPES_PART_1, ...ARCHETYPES_PART_2];
export { TOOL_UNLOCKS, SEALED_MIRROR_EXAMS };

export function getArchetypeById(id: string): Archetype | undefined {
  return ARCHETYPES.find((a) => a.id === id);
}

export function getToolById(id: string): ToolUnlockRescue | undefined {
  return TOOL_UNLOCKS.find((t) => t.id === id);
}

export const getToolUnlockById = getToolById;

export function getSealedMirrorById(id: string): SealedMirrorExam | undefined {
  return SEALED_MIRROR_EXAMS.find((m) => m.id === id);
}

/**
 * Layer 3 Scaffolded Mock Practice Blueprint (strictly drawn from Models 1–11, NEVER touching Models 12–14).
 */
export const SCAFFOLDED_MOCK_ITEMS = {
  id: 'mock-l3-prep3',
  title: 'Layer 3 Scaffolded Mock · Prep 3 Certificate Practice',
  subtitle: 'Built strictly from Models 1–11 · Priced Step Unlocks · Voice Dictation Enabled',
  authority: 'practice-estimate' as const,
  totalMarks: 30,
  archetypeMap: {
    Q1: ['E04', 'E05'],
    Q2: ['E06', 'E07'],
    Q3: ['E08', 'E09'],
    Q4: ['E10', 'E11', 'E13'],
    Q5: ['E12', 'E14', 'E15'],
    Q6: ['E01', 'E02'],
    Q7: ['E17'],
  },
};

export const LAYER3_MOCK_ARCHETYPES: Archetype[] = [
  'E04',
  'E06',
  'E08',
  'E10',
  'E12',
  'E01',
  'E17',
]
  .map((id) => getArchetypeById(id))
  .filter((a): a is Archetype => Boolean(a));

