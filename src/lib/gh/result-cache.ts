import type { RepoContext, Kind, Scope, Result, Page } from './models.js';

function key(context: RepoContext, branch: string, kind: Kind, scope: Scope) {
  return JSON.stringify([context.on, context.cwd, branch, kind, scope, scope === 'session' ? context.urls : undefined]);
}

export class ResultCache {
  private readonly entries = new Map<string, { time: number; result: Result }>();

  get(context: RepoContext, branch: string, kind: Kind, scope: Scope): Result | undefined {
    const cached = this.entries.get(key(context, branch, kind, scope));
    return cached && Date.now() - cached.time < 60000 ? cached.result : undefined;
  }

  put(context: RepoContext, page: Page, time: number) {
    const id = key(context, page.result.branch, page.kind, page.scope);
    if ((this.entries.get(id)?.time ?? 0) > time) return;
    this.entries.delete(id);
    this.entries.set(id, { time, result: page.result });
    if (this.entries.size > 24) this.entries.delete(this.entries.keys().next().value ?? '');
  }
}
