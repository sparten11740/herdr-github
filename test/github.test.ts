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
function mock(branch = 'feat/new') {
  const queries: string[][] = [];
  async function exec(command: string, args: string[] = [], options?: { cwd?: string; on?: string | null }) {
    assert.equal(options?.cwd, ctx.cwd);
    assert.equal(options?.on, ctx.on);
    if (command === 'git') return { code: 0, stderr: '', stdout: args[0] === 'branch' ? branch : 'abc' };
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
  const issues = await client.load(ctx, 'issue', 'assigned');
  expect(issues.rows.map((item) => item.number)).toEqual([8, 9]);
  expect(queries).toHaveLength(1);
  expect(queries[0]).toContain('branch=feat/new');
  expect(queries[0]).toContain('search=repo:org/project is:issue is:open assignee:@me sort:updated-desc');
  const query = queries[0]?.join(' ');
  expect(query).toContain('headRefName:$branch');
  expect(query).toContain('reviewDecision');
  expect(query).toContain('statusCheckRollup');
  await client.load(ctx, 'pr', 'branch', true);
  expect(queries).toHaveLength(2);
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
  const next = await client.load(ctx, 'issue', scope, true, data);
  expect(queries[1]).toContain('cursor=after');
  expect(queries[1]?.join(' ')).toContain('after:$cursor');
  expect(next.rows.map((row) => row.number)).toEqual([8, 9, 10]);
  expect(next.cursor).toBeUndefined();
  expect(queries[1]?.join(' ').includes('involves:@me')).toBe(scope === 'involved');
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
