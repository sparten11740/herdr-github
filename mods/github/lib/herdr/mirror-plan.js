export function isMirroredFolder(path) {
    return path.split('/').every((part) => !part.startsWith('.') && part !== 'node_modules');
}
export function isMirroredModule(path) {
    return path.endsWith('.js') && isMirroredFolder(path);
}
export function addGithubButton(source) {
    let js = source;
    function patch(before, after) {
        if (js.split(before).length !== 2)
            throw Error('Unsupported sheet-tabs version at ' + before);
        js = js.replace(before, after);
    }
    patch('const enabled = shared("workspace.panels") ?? ["files", "changes"];', 'const enabled = [...new Set([...(shared("workspace.panels") ?? ["files", "changes"]), "github"])];');
    patch('const panelWidths = ', 'const panelWidths = 80 + ');
    patch('panel === "changes").length', 'panel === "changes" || panel === "github").length');
    const changes = '.when(panelIcons && enabled.includes("changes"), el => el.child(panelButton("changes", "Changes", "mods/changes/changes.svg")))';
    patch(changes, changes + '\n        .when(panelIcons, el => el.child(panelButton("github", "GitHub", "mods/github/github.svg")))');
    return js;
}
export function planMirror(upstream, mirror) {
    const writes = new Map();
    let supported = false;
    for (const [path, source] of upstream) {
        let code = source;
        if (path === 'main.js') {
            try {
                code = addGithubButton(source);
                supported = true;
            }
            catch {
                code = source;
            }
        }
        if (mirror.get(path) !== code)
            writes.set(path, code);
    }
    const removals = [...mirror.keys()].filter((path) => !upstream.has(path));
    return { writes, removals, supported };
}
