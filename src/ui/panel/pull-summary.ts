import type { Item } from '../../lib/gh/models.js';

export function pullSummary(item: Item): string[] {
  const review = item.reviewDecision?.toLowerCase().replaceAll('_', ' ');
  const state = item.commits?.nodes[0]?.commit.statusCheckRollup?.state;
  const checks: Record<string, string> = {
    SUCCESS: 'CI passed',
    FAILURE: 'CI failed',
    ERROR: 'CI error',
    PENDING: 'CI pending',
    EXPECTED: 'CI expected',
  };
  return [review, state && checks[state]].filter((value): value is string => Boolean(value));
}
