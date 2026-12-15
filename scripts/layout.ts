import { MOD_NAME } from '../src/constants.ts';

export type LayoutNode = {
  id?: string;
  type?: string;
  title?: string;
  cloned_from?: unknown;
  content?: { mod?: string; props?: Record<string, unknown> };
  children?: LayoutNode[];
};

function find(node: LayoutNode, id: string): LayoutNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
}

export function withGithub(original: LayoutNode): LayoutNode {
  const layout = structuredClone(original);
  const body = find(layout, 'panel-body'),
    tabs = find(layout, 'tabs');
  if (
    tabs?.content?.mod !== 'sheet-tabs' ||
    body?.type !== 'stack' ||
    !body.children?.some((child) => child.id === 'changes') ||
    find(layout, 'github')
  ) {
    throw new Error('Expected sheet-tabs and a panel-body stack with Changes and no GitHub panel.');
  }
  tabs.content.mod = MOD_NAME;
  tabs.content.props = { ...tabs.content.props, part: 'tabs' };
  body.children.push({ id: 'github', type: 'block', content: { mod: MOD_NAME } });
  layout.title = (layout.title ?? 'Herdr') + ' + GitHub';
  delete layout.cloned_from;
  return layout;
}
