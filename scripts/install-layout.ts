import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { MOD_NAME, HERDR_TABS_PATH } from '../src/constants.ts';
import { addGithubButton } from '../src/lib/herdr/mirror-plan.ts';
import { herdrAppHome } from './herdr-home.ts';
import { withGithub } from './layout.ts';

const home = herdrAppHome();
const shared = join(home, 'shared.json');
const base = process.argv[2] ?? (existsSync(shared) ? JSON.parse(readFileSync(shared, 'utf8')).layout : undefined) ?? 'main';
const name = 'herdr-github';
const source = join(home, 'layouts', base + '.json');
const destination = join(home, 'layouts', name + '.json');
if (!existsSync(join(home, 'mods', MOD_NAME, 'main.js'))) throw new Error('Run pnpm mod:install first.');
addGithubButton(readFileSync(join(home, HERDR_TABS_PATH, 'main.js'), 'utf8'));
const layout = withGithub(JSON.parse(readFileSync(source, 'utf8')));
writeFileSync(destination, JSON.stringify(layout, undefined, 2) + '\n', { flag: 'wx' });
console.log(`Created ${destination}. Select ${base} in the layout picker to switch back.`);
execFileSync('herdr-app', ['do', 'layout.switch', JSON.stringify({ name })], { stdio: 'inherit' });
