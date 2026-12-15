import { FALLBACK_COLOR } from '../constants.js';

export type Color = `#${string}`;
export type Colors = Readonly<Record<string, string>>;

const isColor = (value: string | undefined): value is Color => value?.startsWith('#') ?? false;

export function themeColor(colors: Colors, name: string): Color {
  const value = colors[name];
  return isColor(value) ? value : FALLBACK_COLOR;
}
