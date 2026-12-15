import { h_flex, v_flex, Popover } from 'gpui-base';
import type { Element } from 'gpui-kit';
import { div, svg } from 'gpui-kit';

import type { Scope } from '../../lib/gh/models.js';
import { scopes } from '../../lib/gh/models.js';
import type { Colors } from '../../lib/theme.js';
import { themeColor } from '../../lib/theme.js';
import type { PanelState } from './state.js';

export function filterPill(colors: Colors, state: PanelState): Element {
  const { kind, scope } = state;
  const choices = Object.entries(scopes[kind]) as [Scope, string][];
  const current = choices.find(([id]) => id === scope)?.[1] ?? 'Filter';
  const label = kind === 'pr' ? 'Filter pull requests' : 'Filter issues';
  const trigger = h_flex()
    .id('github-filter-trigger')
    .h(24)
    .px(8)
    .gap(4)
    .rounded(6)
    .items_center()
    .cursor_pointer()
    .accessibility_label(label + ', ' + current)
    .tooltip(label)
    .bg(themeColor(colors, 'selected'))
    .text_color(themeColor(colors, 'foreground'))
    .hover((el) => el.bg(themeColor(colors, 'hover')))
    .child(current)
    .child(svg('mods/workspace-chrome/chevron-down.svg').size(12));
  const menu = v_flex()
    .w(148)
    .p(4)
    .gap(2)
    .rounded(8)
    .border_1()
    .border_color(themeColor(colors, 'border'))
    .bg(themeColor(colors, 'surface'))
    .shadow_sm()
    .text_size(12)
    .children(
      choices.map(([id, text]) =>
        h_flex()
          .id('github-filter-' + id)
          .h(28)
          .px(8)
          .rounded(5)
          .items_center()
          .accessibility_label(text)
          .cursor_pointer()
          .text_color(themeColor(colors, 'foreground'))
          .when(id === scope, (el) => el.bg(themeColor(colors, 'selected')))
          .hover((el) => el.bg(themeColor(colors, 'hover')))
          .on_click((_, cx) => {
            state.select(kind, id);
            cx.notify();
          })
          .child(text)
          .child(div().flex_1())
          .when(id === scope, (el) => el.child(svg('mods/workspace-chrome/check.svg').size(13).text_color(themeColor(colors, 'accent')))),
      ),
    );
  return Popover.new('github-filter-' + kind)
    .anchor('top_right')
    .open(state.filterOpen)
    .on_open_change((open, cx) => {
      state.filterOpen = open;
      cx.notify();
    })
    .trigger(trigger)
    .content(menu);
}
