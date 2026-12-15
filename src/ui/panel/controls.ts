import { h_flex } from 'gpui-base';
import type { Context, Element } from 'gpui-kit';
import { div, svg } from 'gpui-kit';

import type { Kind } from '../../lib/gh/models.js';
import type { Colors } from '../../lib/theme.js';
import { themeColor } from '../../lib/theme.js';
import { filterPill } from './filter-pill.js';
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

function repositoryBar(colors: Colors, state: PanelState): Element {
  const { header, busy } = state;
  const name = header?.name ?? 'GitHub';
  const title = div().min_w(0).truncate().font_medium().text_size(13).child(name);
  const branch = header?.branch || 'Detached HEAD';
  const refresh = busy ? 'Refreshing GitHub' : 'Refresh GitHub';
  return h_flex()
    .flex_none()
    .items_center()
    .gap(6)
    .px(14)
    .h(32)
    .bg('#ffffff0d')
    .child(
      h_flex()
        .flex_1()
        .min_w(0)
        .items_center()
        .gap(6)
        .child(
          header
            ? title
                .id('github-repository')
                .cursor_pointer()
                .accessibility_label(`Open ${name} on GitHub`)
                .tooltip(header.url)
                .hover((el) => el.text_color(themeColor(colors, 'accent')))
                .on_click((_, cx) => cx.open_url(header.url))
            : title,
        )
        .when(Boolean(header), (line) =>
          line
            .child(svg('mods/workspace-chrome/git-branch.svg').flex_none().size(13).text_color(themeColor(colors, 'muted')))
            .child(div().min_w(0).truncate().text_color(themeColor(colors, 'muted')).tooltip(branch).child(branch)),
        ),
    )
    .child(
      h_flex()
        .id('refresh')
        .size(26)
        .flex_none()
        .items_center()
        .justify_center()
        .rounded(6)
        .cursor_pointer()
        .accessibility_label(refresh)
        .tooltip(refresh)
        .text_color(themeColor(colors, busy ? 'accent' : 'muted'))
        .hover((el) => el.bg(themeColor(colors, 'hover')).text_color(themeColor(colors, 'foreground')))
        .on_click((_, cx) => {
          if (!state.busy) {
            state.sync(cx, 'refresh');
            cx.notify();
          }
        })
        .child(
          svg('mods/github/refresh.svg')
            .size(15)
            .when(busy, (icon) => icon.spin(900)),
        ),
    );
}

export function controls(colors: Colors, state: PanelState): [Element, Element] {
  function tab(kind: Kind, label: string) {
    return button(colors, kind, label, state.kind === kind, (cx) => {
      state.select(kind);
      cx.notify();
    });
  }
  return [
    repositoryBar(colors, state),
    h_flex()
      .flex_none()
      .items_center()
      .gap(3)
      .child(tab('pr', 'Pull requests'))
      .child(tab('issue', 'Issues'))
      .child(div().flex_1())
      .child(filterPill(colors, state)),
  ];
}
