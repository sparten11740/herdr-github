import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { herdrAppHome } from './herdr-home.ts';

const DECLARATIONS_HERDR_WRITES_ON_START = ['herdr.d.ts', 'gpui-kit.d.ts'];
const target = join(import.meta.dirname, '..', 'types', 'herdr');
const home = herdrAppHome();

const missing = DECLARATIONS_HERDR_WRITES_ON_START.filter((file) => !existsSync(join(home, file)));
if (missing.length > 0) {
  console.error(`Herdr's type declarations are missing from ${home}: ${missing.join(', ')}. Start Herdr once, or set HERDR_APP_HOME.`);
  process.exit(1);
}

mkdirSync(target, { recursive: true });
for (const file of DECLARATIONS_HERDR_WRITES_ON_START) copyFileSync(join(home, file), join(target, file));
console.log(`Copied ${DECLARATIONS_HERDR_WRITES_ON_START.join(', ')} from ${home}`);
