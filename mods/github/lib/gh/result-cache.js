function key(context, url, branch, kind, scope) {
    return JSON.stringify([context.on, url.toLowerCase(), branch, kind, scope, scope === 'session' ? context.urls : undefined]);
}
function directory(context) {
    return JSON.stringify([context.on, context.cwd]);
}
function remember(entries, id, value) {
    if ((entries.get(id)?.request ?? 0) > value.request)
        return;
    entries.delete(id);
    entries.set(id, value);
    if (entries.size > 24)
        entries.delete(entries.keys().next().value ?? '');
}
export class ResultCache {
    repositories = new Map();
    entries = new Map();
    resolve(context, url, request) {
        remember(this.repositories, directory(context), { request, url });
    }
    get(context, kind, scope, branch = context.branch, url = this.repositories.get(directory(context))?.url) {
        if (!url || typeof branch !== 'string')
            return undefined;
        return this.entries.get(key(context, url, branch, kind, scope))?.result;
    }
    put(context, page, request) {
        const id = key(context, page.result.url, page.result.branch, page.kind, page.scope);
        remember(this.entries, id, { request, result: page.result });
    }
}
