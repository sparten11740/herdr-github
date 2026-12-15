import { expect, it } from 'vitest';

import { FALLBACK_COLOR } from '../src/constants.ts';
import { themeColor } from '../src/lib/theme.ts';
it('uses a theme color and falls back for missing or invalid values', () => {
  expect(themeColor({ accent: '#ff0066' }, 'accent')).toBe('#ff0066');
  expect(themeColor({ accent: 'blue' }, 'accent')).toBe(FALLBACK_COLOR);
  expect(themeColor({}, 'dim')).toBe(FALLBACK_COLOR);
});
