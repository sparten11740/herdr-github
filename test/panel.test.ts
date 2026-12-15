import type { Context } from 'gpui-kit';
import { afterEach, it, expect } from 'vitest';

import { context } from '../src/lib/herdr/context.ts';
import { GithubPanel } from '../src/ui/panel/panel.ts';
import type { Element } from './fakes/gpui.ts';
import { state } from './fakes/herdr.ts';

const initial = { ...state };
afterEach(() => {
  Object.assign(state, initial);
});

function panelContext() {
  const jobs: Array<() => Promise<void>> = [];
  const cx: Context = {
    timer: { every: () => undefined },
    spawn: (job) =>
      jobs.push(async () => {
        await job(cx);
      }),
    notify: () => undefined,
    open_url: () => undefined,
  };
  return { cx, jobs };
}

it('ignores a late response after switching repositories and pauses when hidden', async () => {
  const { cx, jobs } = panelContext();
  const panel = new GithubPanel();
  panel.init(undefined, cx);
  panel.render(cx);
  state.cwd = '/two';
  panel.render(cx);
  expect(jobs).toHaveLength(2);
  await jobs[1]!();
  await jobs[0]!();
  const rendered = panel.render(cx) as unknown as Element;
  expect(JSON.stringify(rendered.calls)).toContain('org/two');
  expect(JSON.stringify(rendered.calls)).not.toContain('org/one');
  state.fail = true;
  panel.state.sync(cx, 'refresh');
  await jobs[2]!();
  const stale = panel.render(cx) as unknown as Element;
  expect(JSON.stringify(stale.calls)).toContain('org/two');
  state.fail = false;
  state.hidden = true;
  panel.state.sync(cx, 'refresh');
  expect(jobs).toHaveLength(3);
});

it('routes standalone terminals by address and pane terminals by space', () => {
  expect(context(false)?.on).toBe('dev');
  state.pane = undefined;
  state.terminal = 'other/t7';
  expect(context(false)?.on).toBe('other');
  state.terminal = 't7';
  expect(context(false)?.on).toBeUndefined();
});

it('shows cached rows immediately, replaces them on success and retains them on failure', async () => {
  const { cx, jobs } = panelContext();
  state.cwd = '/cached';
  state.title = 'Earlier';
  const first = new GithubPanel();
  first.state.sync(cx);
  await jobs[0]!();
  state.title = 'Latest';
  const next = new GithubPanel();
  next.state.sync(cx);
  expect(next.state.busy).toBe(true);
  expect(next.state.data?.rows[0]?.title).toBe('Earlier');
  await jobs[1]!();
  expect(next.state.data?.rows[0]?.title).toBe('Latest');
  state.fail = true;
  const offline = new GithubPanel();
  offline.state.sync(cx);
  await jobs[2]!();
  expect(offline.state.error).toBeTruthy();
  expect(offline.state.data?.rows[0]?.title).toBe('Latest');
});

it('clears rows when the remote changes even if the new query fails', async () => {
  const { cx, jobs } = panelContext();
  state.cwd = '/original';
  const panel = new GithubPanel();
  panel.state.sync(cx);
  await jobs[0]!();
  expect(panel.state.data?.name).toBe('org/original');
  state.remote = '/changed';
  state.apiFail = true;
  panel.state.sync(cx, 'refresh');
  await jobs[1]!();
  expect(panel.state.error).toBeTruthy();
  expect(panel.state.header?.name).toBe('org/changed');
  expect(panel.state.data).toBeUndefined();
  state.branch = 'other';
  panel.state.sync(cx);
  expect(panel.state.data).toBeUndefined();
  expect(panel.state.header).toBeUndefined();
});
