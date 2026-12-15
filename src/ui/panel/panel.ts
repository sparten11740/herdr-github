import { v_flex } from 'gpui-base';
import type { Context, AsyncContext, Element } from 'gpui-kit';
import { div, View } from 'gpui-kit';
import type { Props } from 'gpui-shell';
import { checking, theme, window } from 'herdr';

import type { Scope } from '../../lib/gh/models.js';
import { themeColor } from '../../lib/theme.js';
import { button, controls } from './controls.js';
import { row } from './row.js';
import { PanelState } from './state.js';

const empty: Record<Scope, string> = {
  branch: 'No open pull requests for this branch.',
  session: 'No PRs recorded for this session in this repository.',
  assigned: 'No open issues assigned to you.',
  involved: 'No open issues involving you.',
  all: 'Nothing open in this repository.',
};

export class GithubPanel extends View {
  readonly state = new PanelState();
  override init(_: Props | undefined, initial: AsyncContext): void {
    if (!checking())
      initial.timer.every(5000, (cx) => {
        if (window()?.visible && this.state.due) this.state.sync(cx);
      });
  }
  override render(view: Context): Element {
    const state = this.state;
    state.sync(view);
    const colors = theme();
    const { kind, scope, data } = state;
    const [header, tabs] = controls(colors, state);
    const message =
      state.error ||
      data?.warning ||
      data?.message ||
      (!data ? (state.busy ? 'Loading…' : 'Select a repository in Herdr.') : !data.rows.length ? empty[scope] : '');
    return v_flex()
      .size_full()
      .min_w(0)
      .gap(6)
      .bg(themeColor(colors, 'surface'))
      .text_color(themeColor(colors, 'foreground'))
      .text_size(12)
      .child(header)
      .child(
        v_flex()
          .flex_1()
          .min_h(0)
          .min_w(0)
          .px(8)
          .pb(8)
          .gap(6)
          .child(tabs)
          .child(div().flex_none().h(1).bg(themeColor(colors, 'border')))
          .child(
            v_flex()
              .id('github-' + scope + kind)
              .flex_1()
              .min_h(0)
              .overflow_y_scrollbar()
              .when(Boolean(message), (el) => el.child(div().p(8).text_color(themeColor(colors, 'muted')).child(message)))
              .children(data?.rows.map((item) => row(kind, colors, item, data.url)) ?? [])
              .when(Boolean(data?.cursor && !state.busy), (el) =>
                el.child(
                  button(colors, 'more', 'Load more', false, (cx) => {
                    state.sync(cx, 'more');
                    cx.notify();
                  }),
                ),
              ),
          ),
      );
  }
}
