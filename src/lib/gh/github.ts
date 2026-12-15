import type { exec as execute } from 'herdr';

import type { Operation } from './github-queries.js';
import { listQuery, sessionQuery } from './github-queries.js';
import type { Repository, RepoContext, Kind, Scope, Item, Result, Page } from './models.js';
import type { Run } from './repository.js';
import { runner, branchRows } from './repository.js';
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
  const pulls = results.find((page) => page.scope === 'branch');
  if (pulls) pulls.result.rows = await branchRows(run, branch, pulls.result.rows);
  if (!results.some((page) => page.kind === kind && page.scope === scope)) throw new Error(warning || 'Incomplete response from GitHub.');
  return results;
}

export class GithubClient {
  private readonly cache = new ResultCache();
  constructor(private readonly exec: typeof execute) {}
  async load(context: RepoContext, kind: Kind, scope: Scope, refresh = false, previous?: Result): Promise<Result> {
    const run = runner(this.exec, context);
    const branch = await run('git', ['branch', '--show-current']);

    const cached = this.cache.get(context, branch, kind, scope);
    if (!refresh && !previous && cached) return cached;
    const repo = await resolveRepository(run);
    const prior = previous?.url === repo.url && previous.branch === branch ? previous : undefined;
    const time = Date.now();
    const found =
      scope === 'session'
        ? [
            {
              kind,
              scope,
              result: await sessionPulls(run, repo, context.urls, { name: repo.nameWithOwner, url: repo.url, branch, rows: [] }),
            },
          ]
        : await pages(run, repo, branch, kind, scope, prior?.cursor);
    for (const page of found) {
      if (prior?.cursor) page.result.rows = [...new Map([...prior.rows, ...page.result.rows].map((item) => [item.number, item])).values()];

      this.cache.put(context, page, time);
    }
    const selected = found.find((page) => page.kind === kind && page.scope === scope);
    if (!selected) throw new Error('Missing GitHub results.');
    return selected.result;
  }
}
