import { checking, exec } from 'herdr';
import { GithubClient } from '../../lib/gh/github.js';
import { context, panelVisible } from '../../lib/herdr/context.js';
export class PanelState {
    kind = 'pr';
    filters = { pr: 'branch', issue: 'assigned' };
    client = new GithubClient(exec);
    serial = 0;
    last = 0;
    busy = false;
    key;
    data;
    error;
    get scope() {
        return this.filters[this.kind];
    }
    get due() {
        return !this.busy && Date.now() - this.last >= 60000;
    }
    sync(cx, mode = 'auto') {
        if (checking() || !panelVisible())
            return;
        const { kind, scope } = this;
        const ctx = context(scope === 'session');
        const key = JSON.stringify([ctx, kind, scope]);
        if (key !== this.key) {
            this.key = key;
            this.data = undefined;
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
                const data = await this.client.load(ctx, kind, scope, mode !== 'auto', previous);
                if (serial !== this.serial)
                    return;
                this.data = data;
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
