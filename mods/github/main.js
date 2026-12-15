import { View, div } from 'gpui-kit';
import { appHome, checking, notify, props as blockProps } from 'herdr';
import { HERDR_TABS_PATH, MIRROR_PATH, MIRROR_FOLDER } from './constants.js';
import { syncMirror } from './lib/herdr/mirror-sync.js';
import { GithubPanel } from './ui/panel/panel.js';
const entry = `./${MIRROR_FOLDER}/main.js`;
async function loadTabs() {
    try {
        const mirror = await syncMirror(`${appHome()}/${HERDR_TABS_PATH}`, `${appHome()}/${MIRROR_PATH}`);
        if (!mirror.supported)
            notify({
                title: 'GitHub tab unavailable',
                body: 'This version of sheet-tabs has changed. Showing the original tab bar.',
                level: 'warning',
            });
    }
    catch (error) {
        notify({ title: 'Could not refresh the GitHub tab bar', body: String(error), level: 'warning' });
    }
    const module = (await import(entry));
    return module.default;
}
export default class Github extends View {
    content;
    failure;
    init(given, cx) {
        const props = given ?? blockProps();
        if (props?.part !== 'tabs' || checking()) {
            this.content = new GithubPanel(props);
            this.content.init?.(props, cx);
            return;
        }
        cx.spawn(async (task) => {
            try {
                const Tabs = await loadTabs();
                const tabs = new Tabs(props);
                tabs.init?.(props, task);
                this.content = tabs;
            }
            catch (error) {
                this.failure = String(error);
            }
            task.notify();
        });
    }
    render(cx) {
        if (this.content)
            return this.content.render(cx);
        return div()
            .size_full()
            .child(this.failure ?? '');
    }
    close(cx) {
        return this.content?.close?.(cx);
    }
}
