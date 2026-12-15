import type { exec as execute } from 'herdr';

import type { Operation } from './github-queries.js';
import { listQuery, sessionQuery } from './github-queries.js';
import type { Repository, RepoContext, Kind, Scope, Item, Result, Page } from './models.js';
import type { Run } from './repository.js';
import { runner, branchRows, checkoutHashes } from './repository.js';
import { ResultCache } from './result-cache.js';
import { sessionNumbers } from './session.js';

type Connection = { nodes: Item[]; pageInfo: { hasNextPage: boolean; endCursor?: string } };
type Payload = {
  repository?: { pulls?: Connection; issues?: Connection } & Record<string, unknown>;
  assigned?: Connection;
  involved?: Connection;
};
type Envelope = { data?: Payload; errors?: { message: string }[] };

async function resolveRepository(run: Run): Promise<Repository> {
  const repo = JSON.parse(await run('gh', ['repo', 'view', '--json', 'nameWithOwner,url'])) as Repository;
  if (!/^https:\/\/[\w.:-]+\/[\w.-]+\/[\w.-]+$/.test(repo.url)) throw new Error('Unexpected GitHub repository URL.');

  return repo;
}

async function graphql(run: Run, repo: Repository, operation: Operation) {
  const host = repo.url.slice(8).split('/')[0];
  if (!host) throw new Error('Invalid repository URL.');
  const { document: query, variables: values } = operation;
  const args = ['api', 'graphql', '--hostname', host, '-f', `query=${query}`];
  for (const [key, value] of Object.entries(values)) args.push('-f', `${key}=${value}`);
  const response = JSON.parse(await run('gh', args)) as Envelope;
  const warning = response.errors?.[0]?.message;
  if (!response.data?.repository) throw new Error(warning || 'GitHub could not load this repository.');
  return { data: response.data, warning };
}

async function sessionPulls(run: Run, repo: Repository, urls: string[] | undefined, result: Result) {
  if (!urls) return { ...result, message: 'Start your agent with github-session to track PRs.' };

  const ids = sessionNumbers(repo.url, urls);
  async function batch(offset: number): Promise<void> {
    const numbers = ids.slice(offset, offset + 30);
    if (!numbers.length) return;

    const { data, warning } = await graphql(run, repo, sessionQuery(repo, numbers));
    result.warning ??= warning;
    for (const id of numbers) {
      const item = data.repository?.['pr' + id] as Item | undefined;
      if (item) result.rows.push(item);
    }
    if (offset + 30 < ids.length) await batch(offset + 30);
  }
  await batch(0);
  result.rows.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  return result;
}

async function pages(run: Run, repo: Repository, branch: string, kind: Kind, scope: Scope, cursor?: string): Promise<Page[]> {
  const base = { name: repo.nameWithOwner, url: repo.url, branch };
  if (scope === 'branch' && !branch)
    return [{ kind, scope, result: { ...base, rows: [], message: 'Detached HEAD. Choose Session or All open.' } }];

  const { data, warning } = await graphql(run, repo, listQuery(repo, branch, kind, scope, cursor));
  const results: Page[] = [];
  function add(view: Kind, filter: Scope, connection?: Connection) {
    if (!connection) return;
    const { pageInfo: info, nodes } = connection;
    results.push({
      kind: view,
      scope: filter,
      result: { ...base, rows: nodes.filter((node) => node?.number), cursor: info.hasNextPage ? info.endCursor : undefined, warning },
    });
  }
  add('pr', scope === 'all' ? 'all' : 'branch', data.repository?.pulls);
  add('issue', 'all', data.repository?.issues);
  add('issue', 'assigned', data.assigned);
  add('issue', 'involved', data.involved);
  return results;
}

function append(previous: Result, next: Result): Result {
  const rows = new Map([...previous.rows, ...next.rows].map((item) => [item.number, item]));
  return { ...next, rows: [...rows.values()], pageCount: (previous.pageCount ?? 1) + 1, warning: previous.warning ?? next.warning };
}

export class GithubClient {
  private readonly cache = new ResultCache();
  private request = 0;
  constructor(private readonly exec: typeof execute) {}
  cached(context: RepoContext, kind: Kind, scope: Scope): Result | undefined {
    const result = this.cache.get(context, kind, scope);
    return scope === 'branch' && result ? branchRows(result) : result;
  }

  async load(
    context: RepoContext,
    kind: Kind,
    scope: Scope,
    previous?: Result,
    onResolved?: (repo: Repository, branch: string, cached?: Result) => void,
  ): Promise<Result> {
    const request = ++this.request;
    const run = runner(this.exec, context);
    const branch = await run('git', ['branch', '--show-current']);

    const repo = await resolveRepository(run);
    this.cache.resolve(context, repo.url, request);
    const cached = this.cache.get(context, kind, scope, branch, repo.url);
    let hashes: (string | undefined)[] | undefined;
    async function visibleRows(result: Result) {
      if (scope !== 'branch') return result;
      if (result.rows.some((row) => row.isCrossRepository)) hashes ??= await checkoutHashes(run);
      return branchRows(result, hashes);
    }
    onResolved?.(repo, branch, cached && (await visibleRows(cached)));
    if (scope === 'session') {
      const result = await sessionPulls(run, repo, context.urls, { name: repo.nameWithOwner, url: repo.url, branch, rows: [] });
      this.cache.put(context, { kind, scope, result }, request);
      return result;
    }

    const prior = previous?.url === repo.url && previous.branch === branch ? previous : undefined;
    const start = prior?.cursor && prior.cursor === cached?.cursor ? cached : undefined;
    const count = start ? 1 : prior ? (prior.pageCount ?? 1) + 1 : (cached?.pageCount ?? 1);
    const fetchPages = async (remaining: number, result?: Result): Promise<Result> => {
      const batch = await pages(run, repo, branch, kind, scope, result?.cursor);
      const selected = batch.find((page) => page.kind === kind && page.scope === scope);
      if (!selected) throw new Error('Incomplete response from GitHub.');
      for (const page of batch) {
        if (page !== selected && !this.cache.get(context, page.kind, page.scope, branch, repo.url)?.pageCount)
          this.cache.put(context, page, request);
      }
      const next = result ? append(result, selected.result) : selected.result;
      return remaining > 1 && next.cursor ? fetchPages(remaining - 1, next) : next;
    };
    const result = await fetchPages(count, start);
    this.cache.put(context, { kind, scope, result }, request);
    return visibleRows(result);
  }
}
