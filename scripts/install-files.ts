import { cpSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function installFiles(built: string, installed: string): void {
  if (existsSync(installed)) {
    const manifest = join(installed, 'mod.json');
    const identity = join(installed, 'constants.js');
    if (
      !existsSync(manifest) ||
      JSON.parse(readFileSync(manifest, 'utf8')).title !== 'GitHub' ||
      !existsSync(identity) ||
      !readFileSync(identity, 'utf8').includes("export const MOD_NAME = 'github';") ||
      !(existsSync(join(installed, 'panel.js')) || existsSync(join(installed, 'ui', 'panel', 'panel.js')))
    ) {
      throw new Error('Another mod already occupies ' + installed);
    }
  }
  cpSync(built, installed, { recursive: true });
}
