import type { Context } from 'gpui-kit';
import { it, expect } from 'vitest';

import { context } from '../src/lib/herdr/context.ts';
import { GithubPanel } from '../src/ui/panel/panel.ts';
import type { Element } from './fakes/gpui.ts';
import { state } from './fakes/herdr.ts';

it('ignores a late response after switching repositories and pauses when hidden', async () => {
  const jobs: Array<(cx: Context) => Promise<void>> = [];
  const cx: Context = {
    timer: { every: () => undefined },
    spawn: (job) =>
      jobs.push(async (task) => {
        await job(task);
      }),
    notify: () => undefined,
    open_url: () => undefined,
  };
  const panel = new GithubPanel();
  panel.init(undefined, cx);
  panel.render(cx);
  state.cwd = '/two';
  panel.render(cx);
  expect(jobs).toHaveLength(2);
  await jobs[1]?.(cx);
  await jobs[0]?.(cx);
  const rendered = panel.render(cx) as unknown as Element;
  expect(JSON.stringify(rendered.calls)).toContain('org/two');
  expect(JSON.stringify(rendered.calls)).not.toContain('org/one');
  state.fail = true;
  panel.state.sync(cx, 'refresh');
  await jobs[2]?.(cx);
  const stale = panel.render(cx) as unknown as Element;
  expect(JSON.stringify(stale.calls)).toContain('org/two');
  state.fail = false;
  state.hidden = true;
  panel.state.sync(cx, 'refresh');
  expect(jobs).toHaveLength(3);
  state.hidden = false;
});

it('routes standalone terminals by address and pane terminals by space', () => {
  expect(context(false)?.on).toBe('dev');
  state.pane = undefined;
  state.terminal = 'other/t7';
  expect(context(false)?.on).toBe('other');
  state.terminal = 't7';
  expect(context(false)?.on).toBeUndefined();
  state.pane = 'p1';
});
