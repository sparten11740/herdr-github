import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it, expect } from 'vitest';

import { installFiles } from '../scripts/install-files.ts';

it('refuses another mod and leaves unrelated scripts intact on update', () => {
  const root = mkdtempSync(join(tmpdir(), 'github-install-'));
  try {
    const installed = join(root, 'installed');
    const other = join(root, 'other');
    mkdirSync(other);
    for (const file of ['constants.js', 'mirror-plan.js']) writeFileSync(join(other, file), 'custom');
    expect(() => installFiles('mods/github', other)).toThrow(/Another mod/);
    expect(readFileSync(join(other, 'constants.js'), 'utf8')).toBe('custom');
    installFiles('mods/github', installed);
    writeFileSync(join(installed, 'custom.js'), 'custom');
    installFiles('mods/github', installed);
    expect(readFileSync(join(installed, 'custom.js'), 'utf8')).toBe('custom');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
