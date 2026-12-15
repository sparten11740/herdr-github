import { expect, it, vi, beforeEach, afterEach } from 'vitest';

import { controls } from '../src/ui/panel/controls.ts';
import { PanelState } from '../src/ui/panel/state.ts';
import type { Element } from './fakes/gpui.ts';
import { children, handlerOf } from './fakes/gpui.ts';

beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key),
    setItem: (key: string, value: string) => values.set(key, value),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

function render(state: PanelState) {
  const [header, tabs] = controls({}, state) as unknown as [Element, Element];
  const [pulls, issues, , pill] = children(tabs) as [Element, Element, Element, Element];
  const menu = handlerOf(pill, 'content') as Element;
  const options = handlerOf(menu, 'children') as Element[];
  const labels = options.map((option) => handlerOf(option, 'accessibility_label'));
  return { header, pulls, issues, pill, options, labels };
}

function trigger(element: Element, event = 'on_click') {
  const action = handlerOf(element, event) as (value: boolean, cx: { notify: () => void }) => void;
  action(true, { notify: () => undefined });
}

it('keeps one refresh icon in the repository bar and spins only while loading', () => {
  const state = new PanelState();
  state.header = { name: 'org/repo', branch: 'feature', url: 'https://github.com/org/repo' };
  const header = JSON.stringify(render(state).header);
  expect(header).toContain('org/repo');
  expect(header).toContain('git-branch.svg');
  expect(header).toContain('feature');
  expect(header.match(/refresh\.svg/g)).toHaveLength(1);
  expect(header).not.toContain('"spin"');
  state.busy = true;
  expect(JSON.stringify(render(state).header)).toContain('"spin"');
});

it('switches the filter menu with the active tab and remembers each choice', () => {
  const state = new PanelState();
  const pulls = render(state);
  expect(pulls.labels).toEqual(['Branch', 'Session', 'All open']);
  trigger(pulls.pill, 'on_open_change');
  expect(state.filterOpen).toBe(true);
  trigger(pulls.options[1]!);
  expect(state.filterOpen).toBe(false);
  expect(state.scope).toBe('session');
  trigger(pulls.issues);
  const issues = render(state);
  expect(issues.labels).toEqual(['Assigned', 'Involved', 'All open']);
  expect(state.scope).toBe('assigned');
  trigger(issues.options[1]!);
  trigger(issues.pulls);
  expect(state.scope).toBe('session');
  trigger(render(state).issues);
  expect(state.scope).toBe('involved');
});

it('links only the repository name to the URL returned by GitHub CLI', () => {
  const state = new PanelState();
  const title = () => children(children(render(state).header)[0] as Element)[0] as Element;
  expect(handlerOf(title(), 'on_click')).toBeUndefined();
  state.header = { name: 'org/repo', branch: 'feature', url: 'https://github.example.com/org/repo' };
  const open = handlerOf(title(), 'on_click') as (event: unknown, cx: { open_url: (url: string) => void }) => void;
  const opened: string[] = [];
  open(undefined, { open_url: (url) => opened.push(url) });
  expect(opened).toEqual([state.header.url]);
  const branch = children(children(render(state).header)[0] as Element)[2] as Element;
  expect(handlerOf(branch, 'on_click')).toBeUndefined();
});

it('restores the selected tab and both filters in a new panel', () => {
  const state = new PanelState();
  trigger(render(state).options[1]!);
  trigger(render(state).issues);
  trigger(render(state).options[2]!);
  const reopened = new PanelState();
  expect(reopened.kind).toBe('issue');
  expect(reopened.scope).toBe('all');
  trigger(render(reopened).pulls);
  expect(reopened.scope).toBe('session');
  expect(new PanelState().kind).toBe('pr');
});
it('recovers from corrupt settings and rejects filters from the other tab', () => {
  localStorage.setItem('github.panel.preferences', '{');
  expect(new PanelState().scope).toBe('branch');
  localStorage.setItem('github.panel.preferences', JSON.stringify({ kind: 'issue', filters: { pr: 'involved', issue: 'session' } }));
  const panel = new PanelState();
  expect(panel.scope).toBe('assigned');
  panel.select('pr');
  expect(panel.scope).toBe('branch');
});
