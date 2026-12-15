import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { MOD_NAME } from '../src/constants.ts';
import { herdrAppHome } from './herdr-home.ts';
import { installFiles } from './install-files.ts';

const built = join(import.meta.dirname, '..', 'mods', MOD_NAME);
const installed = join(herdrAppHome(), 'mods', MOD_NAME);

if (!existsSync(join(built, 'main.js'))) {
  console.error(`Nothing built at ${built}: run pnpm build first.`);
  process.exit(1);
}

installFiles(built, installed);
console.log(`Installed ${MOD_NAME} into ${installed}`);

execFileSync('herdr-app', ['check', installed], { stdio: 'inherit' });
console.log('Use github with props { "part": "tabs" } for the tab bar and github without props for the panel.');
