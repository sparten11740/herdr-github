import { h_flex } from 'gpui-base';
import type { Context, Element } from 'gpui-kit';
import { div } from 'gpui-kit';

import type { Scope } from '../../lib/gh/models.js';
import { scopes } from '../../lib/gh/models.js';
import type { Colors } from '../../lib/theme.js';
import { themeColor } from '../../lib/theme.js';
import type { PanelState } from './state.js';

export function button(colors: Colors, id: string, label: string, active: boolean, click: (cx: Context) => void): Element {
  return h_flex()
    .id(id)
    .h(26)
    .px(8)
    .rounded(6)
    .items_center()
    .cursor_pointer()
    .accessibility_label(label)
    .text_color(active ? themeColor(colors, 'foreground') : themeColor(colors, 'muted'))
    .when(active, (el) => el.bg(themeColor(colors, 'selected')).font_medium())
    .hover((el) => el.bg(themeColor(colors, 'hover')).text_color(themeColor(colors, 'foreground')))
    .on_click((_, cx) => click(cx))
    .child(label);
}

export function controls(colors: Colors, state: PanelState): Element[] {
  const { kind, scope, data } = state;
  const line = data ? data.name + '  ·  ' + (data.branch || 'Detached HEAD') : 'GitHub';

  return [
    h_flex()
      .items_center()
      .flex_none()
      .gap(4)
      .child(
        button(colors, 'pr', 'Pull requests', kind === 'pr', (cx) => {
          state.kind = 'pr';
          cx.notify();
        }),
      )
      .child(
        button(colors, 'issue', 'Issues', kind === 'issue', (cx) => {
          state.kind = 'issue';
          cx.notify();
        }),
      )
      .child(div().flex_1())
      .child(
        button(colors, 'refresh', state.busy ? '…' : 'Refresh', false, (cx) => {
          state.sync(cx, 'refresh');
          cx.notify();
        }),
      ),
    div().px(8).flex_none().truncate().tooltip(line).text_color(themeColor(colors, 'muted')).child(line),
    h_flex()
      .flex_none()
      .gap(3)
      .children(
        Object.entries(scopes[kind]).map(([id, label]) =>
          button(colors, id, label, scope === id, (cx) => {
            state.filters[kind] = id as Scope;
            cx.notify();
          }),
        ),
      ),
  ];
}
