import { scopes } from '../../lib/gh/models.js';
const key = 'github.panel.preferences';
function filter(kind, value, fallback) {
    return typeof value === 'string' && Object.hasOwn(scopes[kind], value) ? value : fallback;
}
export function readPreferences() {
    let saved;
    try {
        saved = JSON.parse(localStorage.getItem(key) ?? '{}');
    }
    catch {
        saved = undefined;
    }
    return {
        kind: saved?.kind === 'issue' ? 'issue' : 'pr',
        filters: {
            pr: filter('pr', saved?.filters?.pr, 'branch'),
            issue: filter('issue', saved?.filters?.issue, 'assigned'),
        },
    };
}
export function savePreferences(preferences) {
    try {
        localStorage.setItem(key, JSON.stringify(preferences));
    }
    catch {
        return;
    }
}
