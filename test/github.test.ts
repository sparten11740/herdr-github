import assert from 'node:assert/strict';
import { test, expect } from 'vitest';

import { GithubClient } from '../src/lib/gh/github.ts';
import { sessionUrls } from '../src/lib/gh/session.ts';
import { pullSummary } from '../src/ui/panel/pull-summary.ts';

const url = 'https://github.com/org/project';
const ctx = { cwd: '/tmp/example', on: 'dev' };
const response = (value: unknown) => ({ code: 0, stderr: '', stdout: JSON.stringify(value) });
function connection(numbers: number[], cursor?: string) {
  return { nodes: numbers.map((number) => ({ number })), pageInfo: { hasNextPage: Boolean(cursor), endCursor: cursor } };
}
function mock(branch = 'feat/new', location = ctx, head = () => 'abc') {
  const queries: string[][] = [];
  async function exec(command: string, args: string[] = [], options?: { cwd?: string; on?: string | null }) {
    assert.equal(options?.cwd, location.cwd);
    assert.equal(options?.on, ctx.on);
    if (command === 'git') return { code: 0, stderr: '', stdout: args[0] === 'branch' ? branch : head() };
    assert.equal(command, 'gh');
    if (args[0] === 'repo') return response({ url, nameWithOwner: 'org/project' });
    assert.deepEqual(args.slice(0, 4), ['api', 'graphql', '--hostname', 'github.com']);
    queries.push(args);
    const query = args.find((arg) => arg.startsWith('query=')) ?? '';
    const pulls = {
      nodes: [
        { number: 1, headRefName: branch },
        { number: 2, headRefName: branch, isCrossRepository: true, headRefOid: 'xyz' },
        { number: 3, headRefName: branch, isCrossRepository: true, headRefOid: 'abc' },
        { number: 4, headRefName: 'other' },
      ],
      pageInfo: { hasNextPage: false },
    };
    const issues = args.includes('cursor=after') ? connection([9, 10]) : connection([8, 9], 'after');
    const sessions = Object.fromEntries(
      [...query.matchAll(/pr(\d+):pullRequest/g)].map(([, id]) => [
        'pr' + id,
        { number: Number(id), headRefName: 'other', state: 'MERGED', updatedAt: '2026-01-01' },
      ]),
    );
    return response({
      data: {
        repository: {
          ...sessions,
          pulls: query.includes('pulls:') ? pulls : undefined,
          issues: query.includes('issues(') ? issues : undefined,
        },
        assigned: query.includes('assigned:') ? issues : undefined,
        involved: query.includes('involved:') ? issues : undefined,
      },
    });
  }
  return { client: new GithubClient(exec), queries };
}

test('loads branch PRs with reviews, CI and assigned issues in one query and skips unrelated forks', async () => {
  const { client, queries } = mock();
  const data = await client.load(ctx, 'pr', 'branch');
  expect(data.rows.map((item) => item.number)).toEqual([1, 3]);
  const issues = client.cached({ ...ctx, branch: 'feat/new' }, 'issue', 'assigned');
  expect(issues?.rows.map((item) => item.number)).toEqual([8, 9]);
  expect(queries).toHaveLength(1);
  expect(queries[0]).toContain('branch=feat/new');
  expect(queries[0]).toContain('search=repo:org/project is:issue is:open assignee:@me sort:updated-desc');
  const query = queries[0]?.join(' ');
  expect(query).toContain('headRefName:$branch');
  expect(query).toContain('reviewDecision');
  expect(query).toContain('statusCheckRollup');
  await client.load(ctx, 'pr', 'branch');
  expect(queries).toHaveLength(2);
});

test('shares cached rows across directories once gh resolves the same repository', async () => {
  const location = { ...ctx, branch: 'feat/new' };
  const { client } = mock(location.branch, location);
  const first = await client.load(location, 'pr', 'branch');
  location.cwd += '/src';
  expect(client.cached(location, 'pr', 'branch')).toBeUndefined();
  let hit;
  await client.load(location, 'pr', 'branch', undefined, (_repo, _branch, cached) => {
    hit = cached;
  });
  expect(hit).toEqual(first);
  expect(client.cached(location, 'pr', 'all')).toBeUndefined();
  expect(client.cached({ ...location, branch: 'main' }, 'pr', 'branch')).toBeUndefined();
});

test('rechecks cached fork PRs against the active checkout before displaying them', async () => {
  const location = { ...ctx, branch: 'feat/new' };
  const { client } = mock(location.branch, location, () => (location.cwd === ctx.cwd ? 'abc' : 'xyz'));
  await client.load(location, 'pr', 'branch');
  location.cwd = '/clone';
  let numbers;
  await client.load(location, 'pr', 'branch', undefined, (_repo, _branch, cached) => {
    numbers = cached?.rows.map((row) => row.number);
  });
  expect(numbers).toEqual([1, 2]);
  expect(client.cached(location, 'pr', 'branch')?.rows.map((row) => row.number)).toEqual([1]);
});

test('formats CI and review outcomes', () => {
  expect(
    pullSummary({
      number: 1,
      title: 'Example',
      updatedAt: '',
      state: 'OPEN',
      reviewDecision: 'CHANGES_REQUESTED',
      commits: { nodes: [{ commit: { statusCheckRollup: { state: 'FAILURE' } } }] },
    }),
  ).toEqual(['changes requested', 'CI failed']);
});

test('detached HEAD does not silently show all PRs', async () => {
  const { client, queries } = mock('');
  expect((await client.load(ctx, 'pr', 'branch')).message).toMatch(/Detached/);
  expect(queries).toHaveLength(0);
  await client.load(ctx, 'issue', 'assigned');
  expect(queries[0]?.join(' ')).not.toContain('pullRequests');
});

test('batches merged PRs from other branches and excludes other repos, sessions and malformed numbers', async () => {
  const urls = sessionUrls({
    'github.session': 'x',
    'github.pr.x.a': url + '/pull/4',
    'github.pr.x.b': url + '2/pull/42',
    'github.pr.y.c': url + '/pull/5',
    'github.pr.x.d': url + '/pull/9',
    'github.pr.x.e': url + '/pull/1){}',
  });
  const { client, queries } = mock();
  const result = await client.load({ ...ctx, urls }, 'pr', 'session');
  expect(result.rows.map((row) => row.number)).toEqual([4, 9]);
  expect(result.rows[0]?.state).toBe('MERGED');
  expect(queries).toHaveLength(1);
  expect(queries[0]?.join(' ')).not.toContain('1){}');
  expect(sessionUrls()).toBeUndefined();
});

test.each(['assigned', 'involved', 'all'] as const)('paginates %s issues with an opaque cursor and deduplicates items', async (scope) => {
  const { client, queries } = mock();
  const data = await client.load(ctx, 'issue', scope);
  expect(data.cursor).toBe('after');
  const next = await client.load(ctx, 'issue', scope, data);
  expect(queries[1]).toContain('cursor=after');
  expect(queries[1]?.join(' ')).toContain('after:$cursor');
  expect(next.rows.map((row) => row.number)).toEqual([8, 9, 10]);
  expect(next.cursor).toBeUndefined();
  const refreshed = await client.load(ctx, 'issue', scope);
  expect(refreshed.rows).toEqual(next.rows);
  expect(queries[1]?.join(' ').includes('involves:@me')).toBe(scope === 'involved');
});

test('rebuilds the loaded pages if another panel changed the cursor', async () => {
  const { client, queries } = mock();
  const current = await client.load(ctx, 'issue', 'all');
  const stale = { ...current, cursor: 'obsolete', rows: [{ number: 7, title: 'Old', state: 'OPEN', updatedAt: '' }] };
  const next = await client.load(ctx, 'issue', 'all', stale);
  expect(queries[1]?.some((arg) => arg.startsWith('cursor='))).toBe(false);
  expect(queries[2]).toContain('cursor=after');
  expect(next.rows.map((row) => row.number)).toEqual([8, 9, 10]);
});

test('all open PRs omit the branch filter', async () => {
  const { client, queries } = mock();
  const data = await client.load(ctx, 'pr', 'all');
  expect(data.rows).toHaveLength(4);
  expect(queries[0]?.join(' ')).not.toContain('$branch');
});

test('reports GraphQL failures without treating them as empty lists', async () => {
  const client = new GithubClient(async (command, args) => {
    if (command === 'git') return { code: 0, stdout: 'main', stderr: '' };
    if (args?.[0] === 'repo') return response({ url, nameWithOwner: 'org/project' });
    return { ...response({ errors: [{ message: 'Rate limit exceeded' }] }), code: 1 };
  });
  await expect(client.load(ctx, 'issue', 'all')).rejects.toThrow('Rate limit exceeded');
});
