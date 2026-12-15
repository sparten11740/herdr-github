import type { RepoContext, Kind, Scope, Result, Page } from './models.js';

function key(context: RepoContext, url: string, branch: string, kind: Kind, scope: Scope) {
  return JSON.stringify([context.on, url.toLowerCase(), branch, kind, scope, scope === 'session' ? context.urls : undefined]);
}

function directory(context: RepoContext) {
  return JSON.stringify([context.on, context.cwd]);
}

function remember<Value extends { request: number }>(entries: Map<string, Value>, id: string, value: Value) {
  if ((entries.get(id)?.request ?? 0) > value.request) return;
  entries.delete(id);
  entries.set(id, value);
  if (entries.size > 24) entries.delete(entries.keys().next().value ?? '');
}

export class ResultCache {
  private readonly repositories = new Map<string, { request: number; url: string }>();
  private readonly entries = new Map<string, { request: number; result: Result }>();

  resolve(context: RepoContext, url: string, request: number) {
    remember(this.repositories, directory(context), { request, url });
  }

  get(
    context: RepoContext,
    kind: Kind,
    scope: Scope,
    branch = context.branch,
    url = this.repositories.get(directory(context))?.url,
  ): Result | undefined {
    if (!url || typeof branch !== 'string') return undefined;
    return this.entries.get(key(context, url, branch, kind, scope))?.result;
  }

  put(context: RepoContext, page: Page, request: number) {
    const id = key(context, page.result.url, page.result.branch, page.kind, page.scope);
    remember(this.entries, id, { request, result: page.result });
  }
}
