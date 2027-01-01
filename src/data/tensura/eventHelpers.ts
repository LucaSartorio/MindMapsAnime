import type { TimelineEvent } from '@/types';

/**
 * Default comuni agli eventi di That Time I Got Reincarnated as a Slime: canone del manga e
 * `needs_verification` salvo override (i capitoli sono ricavati dai titoli e dalle trame degli
 * episodi, non dal manga letto).
 */
export const ev = (
  e: Omit<TimelineEvent, 'worldId' | 'canonStatus' | 'referenceStatus' | 'canon'> &
    Partial<Pick<TimelineEvent, 'canon' | 'referenceStatus'>>,
): TimelineEvent => {
  const canon = e.canon ?? 'canon';
  return {
    worldId: 'world-tensura',
    referenceStatus: 'needs_verification',
    ...e,
    canon,
    canonStatus: canon,
  };
};
