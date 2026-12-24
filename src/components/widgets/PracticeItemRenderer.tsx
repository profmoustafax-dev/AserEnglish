import type { PracticeItem } from '../../types/english';
import { DialogueBuilderWidget } from './DialogueBuilderWidget';
import { ClozeWordBoxWidget } from './ClozeWordBoxWidget';
import { VocabPrefixMcqWidget } from './VocabPrefixMcqWidget';
import { ComprehensionPassageWidget } from './ComprehensionPassageWidget';
import { StoryQuestionWidget } from './StoryQuestionWidget';
import { RewriteSentenceWidget } from './RewriteSentenceWidget';
import { CorrectBracketFormWidget } from './CorrectBracketFormWidget';
import { ParagraphCoachWidget } from './ParagraphCoachWidget';

interface PracticeItemRendererProps {
  item: PracticeItem;
  fadeLevel?: 3 | 2 | 1 | 0;
  initialInputs?: Record<string, string>;
  onGraded: (result: { earned: number; max: number; traps: string[]; inputs: Record<string, string> }) => void;
}

export function PracticeItemRenderer({
  item,
  fadeLevel = 2,
  initialInputs,
  onGraded,
}: PracticeItemRendererProps) {
  switch (item.kind) {
    case 'dialogue':
      return (
        <DialogueBuilderWidget
          item={item.data}
          fadeLevel={fadeLevel}
          initialInputs={initialInputs}
          onGraded={onGraded}
        />
      );
    case 'cloze':
      return <ClozeWordBoxWidget item={item.data} onGraded={onGraded} />;
    case 'vocab-mcq':
      return <VocabPrefixMcqWidget items={item.data} onGraded={onGraded} />;
    case 'comprehension':
      return <ComprehensionPassageWidget item={item.data} onGraded={onGraded} />;
    case 'story':
      return <StoryQuestionWidget item={item.data} onGraded={onGraded} />;
    case 'rewrite':
      return (
        <RewriteSentenceWidget
          items={item.data}
          fadeLevel={fadeLevel}
          onGraded={onGraded}
        />
      );
    case 'correct-form':
      return (
        <CorrectBracketFormWidget
          items={item.data}
          fadeLevel={fadeLevel}
          onGraded={onGraded}
        />
      );
    case 'paragraph':
      return (
        <ParagraphCoachWidget
          item={item.data}
          fadeLevel={fadeLevel}
          onGraded={onGraded}
        />
      );
  }
}
