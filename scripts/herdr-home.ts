import { homedir } from 'node:os';
import { join } from 'node:path';

export function herdrAppHome(): string {
  return process.env['HERDR_APP_HOME'] ?? join(homedir(), '.config', 'herdr-app');
}
