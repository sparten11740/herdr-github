import { parse } from 'acorn';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it, expect } from 'vitest';

import { herdrAppHome } from '../scripts/herdr-home.ts';
import { withGithub } from '../scripts/layout.ts';
import { HERDR_TABS_PATH } from '../src/constants.ts';
import { planMirror } from '../src/lib/herdr/mirror-plan.ts';
import { syncMirror } from '../src/lib/herdr/mirror-sync.ts';

it('keeps search and changes in a separate layout with both github blocks', () => {
  const original = {
    children: [
      { id: 'tabs', content: { mod: 'sheet-tabs' } },
      { id: 'panel-body', type: 'stack', children: [{ id: 'changes' }, { id: 'search' }] },
    ],
  };
  const layout = withGithub(original);
  expect(layout.children?.[0]?.content).toEqual({ mod: 'github', props: { part: 'tabs' } });
  expect(layout.children?.[1]?.children?.map((child) => child.id)).toEqual(['changes', 'search', 'github']);
  expect(original.children[0]?.content?.mod).toBe('sheet-tabs');
  expect(() => withGithub(layout)).toThrow(/Expected sheet-tabs/);
});

it('falls back to the original tabs if the button cannot be inserted', () => {
  const upstream = new Map([['main.js', 'export default class Tabs {}']]);
  const plan = planMirror(upstream, new Map([['dropped.js', '']]));
  expect(plan.supported).toBe(false);
  expect(plan.writes).toEqual(upstream);
  expect(plan.removals).toEqual(['dropped.js']);
});

const source = join(herdrAppHome(), HERDR_TABS_PATH);
it.skipIf(!existsSync(source))('updates the installed tab bar copy once and preserves valid modules', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'github-tabs-'));
  try {
    const plan = await syncMirror(source, folder);
    expect(plan.supported).toBe(true);
    const script = readFileSync(join(folder, 'main.js'), 'utf8');
    expect(script).toContain('panelButton("github", "GitHub", "mods/github/github.svg")');
    expect(script.indexOf('panelButton("github"')).toBeGreaterThan(script.indexOf('panelButton("changes"'));
    for (const code of plan.writes.values()) parse(code, { sourceType: 'module', ecmaVersion: 'latest' });
    expect((await syncMirror(source, folder)).writes.size).toBe(0);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
