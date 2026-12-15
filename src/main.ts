import type { AsyncContext, Context, Element, Entity, ViewClass } from 'gpui-kit';
import { View, div } from 'gpui-kit';
import type { Props } from 'gpui-shell';
import { appHome, checking, notify, props as blockProps } from 'herdr';

import { HERDR_TABS_PATH, MIRROR_PATH, MIRROR_FOLDER } from './constants.js';
import { syncMirror } from './lib/herdr/mirror-sync.js';
import { GithubPanel } from './ui/panel/panel.js';

const entry = `./${MIRROR_FOLDER}/main.js`;

async function loadTabs(): Promise<ViewClass> {
  try {
    const mirror = await syncMirror(`${appHome()}/${HERDR_TABS_PATH}`, `${appHome()}/${MIRROR_PATH}`);
    if (!mirror.supported)
      notify({
        title: 'GitHub tab unavailable',
        body: 'This version of sheet-tabs has changed. Showing the original tab bar.',
        level: 'warning',
      });
  } catch (error) {
    notify({ title: 'Could not refresh the GitHub tab bar', body: String(error), level: 'warning' });
  }
  const module = (await import(entry)) as { default: ViewClass };
  return module.default;
}

export default class Github extends View {
  private content?: View;
  private failure?: string;
  override init(given: Props | undefined, cx: AsyncContext): void {
    const props: Props | undefined = given ?? blockProps();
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
      } catch (error) {
        this.failure = String(error);
      }
      task.notify();
    });
  }
  override render(cx: Context): Element | Entity | string {
    if (this.content) return this.content.render(cx);
    return div()
      .size_full()
      .child(this.failure ?? '');
  }
  override close(cx: AsyncContext): void | Promise<void> {
    return this.content?.close?.(cx);
  }
}
