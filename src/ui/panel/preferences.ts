import type { Kind, Scope } from '../../lib/gh/models.js';
import { scopes } from '../../lib/gh/models.js';

export type Preferences = { kind: Kind; filters: Record<Kind, Scope> };
const key = 'github.panel.preferences';

function filter(kind: Kind, value: unknown, fallback: Scope): Scope {
  return typeof value === 'string' && Object.hasOwn(scopes[kind], value) ? (value as Scope) : fallback;
}

export function readPreferences(): Preferences {
  let saved: Partial<Preferences> | undefined;
  try {
    saved = JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<Preferences>;
  } catch {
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

export function savePreferences(preferences: Preferences): void {
  try {
    localStorage.setItem(key, JSON.stringify(preferences));
  } catch {
    return;
  }
}
