export function pullSummary(item) {
    const review = item.reviewDecision?.toLowerCase().replaceAll('_', ' ');
    const state = item.commits?.nodes[0]?.commit.statusCheckRollup?.state;
    const checks = {
        SUCCESS: 'CI passed',
        FAILURE: 'CI failed',
        ERROR: 'CI error',
        PENDING: 'CI pending',
        EXPECTED: 'CI expected',
    };
    return [review, state && checks[state]].filter((value) => Boolean(value));
}
