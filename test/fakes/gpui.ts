export type Call = readonly [method: string, args: readonly unknown[]];
export type Element = { readonly calls: Call[]; readonly kind: string; readonly [method: string]: unknown };

export function element(kind: string): Element {
  const calls: Call[] = [];
  const recorder: Element = new Proxy({ calls, kind } as Element, {
    get(target, property) {
      if (typeof property !== 'string' || property in target) return Reflect.get(target, property);
      return (...args: unknown[]) => {
        calls.push([property, args]);
        return recorder;
      };
    },
  });
  return recorder;
}

export function children(of: Element): unknown[] {
  return of.calls.filter(([method]) => method === 'child').map(([, args]) => args[0]);
}

export function handlerOf(of: Element, method: string): unknown {
  return of.calls.find(([name]) => name === method)?.[1][0];
}

export class View {
  constructor(readonly props?: unknown) {}
}

export const div = (): Element => element('div');
export const svg = (path: string): Element => element(`svg:${path}`);
export const h_flex = (): Element => element('h_flex');
export const v_flex = (): Element => element('v_flex');
