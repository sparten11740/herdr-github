import { checking, exec } from 'herdr';
import { GithubClient } from '../../lib/gh/github.js';
import { context, panelVisible } from '../../lib/herdr/context.js';
import { readPreferences, savePreferences } from './preferences.js';
const client = new GithubClient(exec);
export class PanelState {
    preferences = readPreferences();
    serial = 0;
    last = 0;
    busy = false;
    key;
    location;
    header;
    filterOpen = false;
    data;
    error;
    get kind() {
        return this.preferences.kind;
    }
    get scope() {
        return this.preferences.filters[this.kind];
    }
    select(kind, scope) {
        this.filterOpen = false;
        this.preferences.kind = kind;
        if (scope)
            this.preferences.filters[kind] = scope;
        if (!checking())
            savePreferences(this.preferences);
    }
    show(result) {
        this.data = result;
        if (result)
            this.header = { name: result.name, branch: result.branch, url: result.url };
    }
    get due() {
        return !this.busy && Date.now() - this.last >= 60000;
    }
    sync(cx, mode = 'auto') {
        if (checking() || !panelVisible())
            return;
        const { kind, scope } = this;
        const ctx = context(scope === 'session');
        const location = JSON.stringify([ctx?.cwd, ctx?.on, ctx?.branch]);
        if (this.location !== location) {
            this.header = undefined;
            this.location = location;
            this.filterOpen = false;
        }
        const key = JSON.stringify([ctx, kind, scope]);
        if (key !== this.key) {
            this.key = key;
            this.show(ctx ? client.cached(ctx, kind, scope) : undefined);
            this.error = undefined;
            this.busy = false;
            this.serial++;
        }
        else if (this.busy || (mode === 'auto' && !this.due))
            return;
        if (!ctx)
            return;
        const serial = ++this.serial, previous = mode === 'more' ? this.data : undefined;
        this.busy = true;
        cx.spawn(async (task) => {
            try {
                const data = await client.load(ctx, kind, scope, previous, (repo, branch, cached) => {
                    if (serial !== this.serial)
                        return;
                    if (this.header?.branch === branch && this.header.url === repo.url && !cached)
                        return;
                    this.header = { name: repo.nameWithOwner, url: repo.url, branch };
                    this.data = cached;
                    task.notify();
                });
                if (serial !== this.serial)
                    return;
                this.show(data);
                this.error = undefined;
            }
            catch (error) {
                if (serial !== this.serial)
                    return;
                this.error = error instanceof Error ? error.message : String(error);
            }
            this.last = Date.now();
            this.busy = false;
            task.notify();
        });
    }
}
