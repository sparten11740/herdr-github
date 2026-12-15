import { FALLBACK_COLOR } from '../constants.js';
const isColor = (value) => value?.startsWith('#') ?? false;
export function themeColor(colors, name) {
    const value = colors[name];
    return isColor(value) ? value : FALLBACK_COLOR;
}
