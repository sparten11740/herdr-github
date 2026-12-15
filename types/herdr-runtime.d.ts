declare module 'gpui-shell' {
  export type Props = Record<string, unknown>;
}

declare module 'gpui-kit' {
  import type { Props } from 'gpui-shell';

  export type Color = `#${string}`;

  export type Entity = {
    set_props(props?: Props): void;
    release(): boolean;
  };

  export type Element = {
    trigger(element: Element): Element;
    content(element: Element): Element;
    anchor(value: 'top_right'): Element;
    open(value: boolean): Element;
    on_open_change(handler: (value: boolean, cx: Context) => void): Element;
    w(value: number): Element;
    border_1(): Element;
    border_color(color: Color): Element;
    shadow_sm(): Element;
    spin(ms: number): Element;
    gap(value: number): Element;
    font_medium(): Element;
    truncate(): Element;
    overflow_y_scrollbar(): Element;
    accessibility_label(text: string): Element;
    when(condition: boolean, apply: (element: Element) => Element): Element;
    children(elements: Element[]): Element;
    id(name: string): Element;
    size(value: number): Element;
    size_full(): Element;
    h(value: number): Element;
    min_h(value: number): Element;
    min_w(value: number): Element;
    p(value: number): Element;
    pb(value: number): Element;
    px(value: number): Element;
    flex_1(): Element;
    flex_none(): Element;
    items_center(): Element;
    justify_center(): Element;
    justify_end(): Element;
    rounded(value: number): Element;
    bg(color: Color): Element;
    text_size(size: number): Element;
    text_color(color: Color): Element;
    hover(declare: (element: Element) => Element | void): Element;
    cursor_pointer(): Element;
    tooltip(text: string): Element;
    on_click(handler: (event: unknown, cx: Context) => void): Element;
    child(child: Element | Entity | string): Element;
  };

  export type Context = {
    timer: { every(interval: number, callback: (cx: AsyncContext) => void): unknown };
    open_url(url: string): void;
    notify(target?: Entity): void;
    spawn(body: (cx: AsyncContext) => unknown): unknown;
  };

  export type AsyncContext = Context;

  export abstract class View {
    constructor(props?: Props);
    init?(props: Props | undefined, cx: AsyncContext): void;
    abstract render(cx: Context): Element | Entity | string;
    close?(cx: AsyncContext): void | Promise<void>;
  }

  export type ViewClass = new (props?: Props) => View;

  export function div(): Element;
  export function svg(path: string): Element;
}

declare module 'gpui-base' {
  import type { Element } from 'gpui-kit';

  export const Popover: { new: (id: string) => Element };
  export function h_flex(): Element;
  export function v_flex(): Element;
}

declare module 'herdr' {
  export type ExecResult = { code: number; stdout: string; stderr: string };
  export function exec(
    command: string,
    args?: string[],
    options?: { cwd?: string; on?: string | null; timeout?: number },
  ): Promise<ExecResult>;
  export function spaces(): { active: boolean; folder: string; branch: string | null; machine: string | null }[];
  export function panes(): { terminal: string | null; branch: string | null }[];
  export function focused(): { pane: string | null; terminal: string | null; cwd: string | null } | null;
  export function terminals(): { address: string; labels?: Record<string, string> }[];
  export function layout(): unknown;
  export function window(): { visible: boolean } | null;
  export function props(): Record<string, unknown> | undefined;
  export function appHome(): string;
  export function checking(): boolean;
  export function theme(): Record<string, string>;
  export function writeTextFile(path: string, text: string, expected: string | null): Promise<null>;

  export function notify(notification: {
    title: string;
    body?: string;
    level?: 'info' | 'success' | 'warning' | 'error';
    timeout?: number;
  }): string;
}

declare module 'fs/promises' {
  export type Dirent = { name: string; isDirectory(): boolean };
  export function readFile(path: string, encoding: 'utf8'): Promise<string>;
  export function writeFile(path: string, contents: string): Promise<void>;
  export function readdir(path: string, options: { withFileTypes: true }): Promise<Dirent[]>;
  export function unlink(path: string): Promise<void>;
  export function mkdir(path: string, options?: { recursive?: boolean }): Promise<void>;
}

declare const localStorage: {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};
