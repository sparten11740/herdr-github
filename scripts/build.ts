import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { MOD_NAME } from '../src/constants.ts';

const root = join(import.meta.dirname, '..');
const built = join(root, 'mods', MOD_NAME);

rmSync(built, { recursive: true, force: true });
execFileSync(join(root, 'node_modules', '.bin', 'tsc'), ['-p', join(root, 'tsconfig.mod.json')], { stdio: 'inherit' });
for (const asset of ['mod.json', 'issue.svg', 'pull.svg', 'github.svg', 'LICENSE-OCTICONS', 'refresh.svg'])
  copyFileSync(join(root, 'src', asset), join(built, asset));
cpSync(join(root, 'bin'), join(built, 'bin'), { recursive: true });
console.log(`Built ${built}`);
