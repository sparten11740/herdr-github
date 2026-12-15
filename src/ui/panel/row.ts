import { h_flex, v_flex } from 'gpui-base';
import type { Element } from 'gpui-kit';
import { svg, div } from 'gpui-kit';

import type { Item, Kind } from '../../lib/gh/models.js';
import type { Colors } from '../../lib/theme.js';
import { themeColor } from '../../lib/theme.js';
import { pullSummary } from './pull-summary.js';

export function row(kind: Kind, colors: Colors, item: Item, repoUrl: string): Element {
  const pr = kind === 'pr';
  const status = item.state !== 'OPEN' ? item.state.toLowerCase() : item.isDraft ? 'draft' : '';
  const detail = [`#${item.number}`, status, ...pullSummary(item), item.author?.login, item.headRefName].filter(Boolean).join('  ·  ');
  const url = repoUrl + (pr ? '/pull/' : '/issues/') + item.number;
  return h_flex()
    .id(`${kind}-${item.number}`)
    .flex_none()
    .items_center()
    .p(8)
    .gap(9)
    .rounded(7)
    .cursor_pointer()
    .hover((el) => el.bg(themeColor(colors, 'hover')))
    .tooltip(item.title + '\n' + detail)
    .accessibility_label(`Open #${item.number} ${item.title}`)
    .on_click((_, cx) => cx.open_url(url))
    .child(
      svg(`mods/github/${pr ? 'pull' : 'issue'}.svg`)
        .size(15)
        .flex_none()
        .text_color(status ? themeColor(colors, 'dim') : themeColor(colors, 'accent')),
    )
    .child(
      v_flex()
        .flex_1()
        .min_w(0)
        .gap(3)
        .child(div().truncate().font_medium().text_size(13).child(item.title))
        .child(div().truncate().text_size(11.5).text_color(themeColor(colors, 'muted')).child(detail)),
    );
}
