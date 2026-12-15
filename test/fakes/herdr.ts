import { writeFile } from 'node:fs/promises';

export const state = {
  cwd: '/one',
  pane: 'p1' as string | undefined,
  terminal: 't1',
  machine: 'dev',
  fail: false,
  hidden: false,
  checking: false,
};
export const checking = () => state.checking;
export const layout = () => ({
  children: [
    { id: 'panel', hidden: state.hidden },
    { id: 'panel-body', active: 'github' },
  ],
});
export const spaces = () => [{ active: true, machine: state.machine }];
export const panes = () => [];
export const focused = () => ({ cwd: state.cwd, pane: state.pane, terminal: state.terminal });
export const terminals = () => [];
export const window = () => ({ visible: true });
export const theme = () => ({});
export const notify = () => undefined;
export const appHome = () => '';
export const exec = async (cmd: string, args: string[], options: { cwd: string }) => {
  if (state.fail) throw new Error('offline');
  const stdout =
    cmd === 'git'
      ? 'main'
      : args[0] === 'repo'
        ? JSON.stringify({ url: 'https://github.com/org' + options.cwd, nameWithOwner: 'org' + options.cwd })
        : JSON.stringify({ data: { repository: { pulls: { nodes: [], pageInfo: { hasNextPage: false } } } } });
  return { code: 0, stdout, stderr: '' };
};
export async function writeTextFile(path: string, contents: string) {
  await writeFile(path, contents);
}
