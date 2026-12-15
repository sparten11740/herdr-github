export type MirrorPlan = { writes: Map<string, string>; removals: string[]; supported: boolean };
export function isMirroredFolder(path: string): boolean {
  return path.split('/').every((part) => !part.startsWith('.') && part !== 'node_modules');
}
export function isMirroredModule(path: string): boolean {
  return path.endsWith('.js') && isMirroredFolder(path);
}
export function addGithubButton(source: string): string {
  let js = source;
  function patch(before: string, after: string) {
    if (js.split(before).length !== 2) throw Error('Unsupported sheet-tabs version at ' + before);
    js = js.replace(before, after);
  }
  patch(
    'const enabled = shared("workspace.panels") ?? ["files", "changes"];',
    'const enabled = [...new Set([...(shared("workspace.panels") ?? ["files", "changes"]), "github"])];',
  );
  patch('const panelWidths = ', 'const panelWidths = 80 + ');
  patch('panel === "changes").length', 'panel === "changes" || panel === "github").length');
  const changes =
    '.when(panelIcons && enabled.includes("changes"), el => el.child(panelButton("changes", "Changes", "mods/changes/changes.svg")))';
  patch(changes, changes + '\n        .when(panelIcons, el => el.child(panelButton("github", "GitHub", "mods/github/github.svg")))');

  return js;
}
export function planMirror(upstream: ReadonlyMap<string, string>, mirror: ReadonlyMap<string, string>): MirrorPlan {
  const writes = new Map<string, string>();
  let supported = false;
  for (const [path, source] of upstream) {
    let code = source;
    if (path === 'main.js') {
      try {
        code = addGithubButton(source);
        supported = true;
      } catch {
        code = source;
      }
    }
    if (mirror.get(path) !== code) writes.set(path, code);
  }
  const removals = [...mirror.keys()].filter((path) => !upstream.has(path));
  return { writes, removals, supported };
}
