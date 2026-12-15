import { focused, layout, panes, spaces, terminals } from 'herdr';

import type { RepoContext } from '../gh/models.js';
import { sessionUrls } from '../gh/session.js';

type LayoutNode = { id?: string; children?: LayoutNode[]; hidden?: boolean; active?: string };
function find(node: LayoutNode | undefined, id: string): LayoutNode | undefined {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
}

export function context(session: boolean): RepoContext | undefined {
  const space = spaces().find((spaceInfo) => spaceInfo.active);
  if (!space) return undefined;
  const focus = focused();
  const standalone = focus && !focus.pane;
  const address = focus?.terminal;
  const machine = standalone ? (address?.includes('/') ? address.slice(0, address.indexOf('/')) : undefined) : space.machine;
  const cwd = focus?.cwd || (!standalone ? space.folder : undefined);
  if (!cwd) return undefined;
  const pane = panes().find((paneInfo) => paneInfo.terminal === focus?.terminal);
  const terminal = session && focus?.terminal ? terminals().find((terminalInfo) => terminalInfo.address === focus.terminal) : undefined;
  return {
    cwd,
    on: machine,
    branch: pane?.branch ?? (standalone ? undefined : space.branch),
    urls: session ? sessionUrls(terminal?.labels) : undefined,
  };
}

export function panelVisible(): boolean {
  const root = layout() as LayoutNode;
  return !find(root, 'panel')?.hidden && find(root, 'panel-body')?.active === 'github';
}
