import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, afterEach } from 'vitest';

import { sessionUrls } from '../src/lib/gh/session.ts';

const url = 'https://github.com/org/project';
const cleanup: Array<() => void> = [];
afterEach(() => {
  for (const clean of cleanup.splice(0)) clean();
});
function scratch() {
  const path = mkdtempSync(join(tmpdir(), 'herdr-test-'));
  cleanup.push(() => rmSync(path, { recursive: true, force: true }));
  return path;
}

test('launcher records successful creations only and preserves gh failure status', () => {
  const dir = scratch();
  const env = { ...process.env, HC_TERMINAL_ID: 't5', PATH: dir + ':' + process.env.PATH, LOG: join(dir, 'labels') };
  writeFileSync(join(dir, 'hc'), '#!/bin/sh\necho "$3" >> "$LOG"\n', { mode: 0o755 });
  writeFileSync(join(dir, 'gh'), '#!/bin/sh\necho "' + url + '/pull/18"\nexit "${EXIT:-0}"\n', { mode: 0o755 });
  const out = execFileSync('./bin/github-session', ['sh', '-c', 'gh pr create; gh pr create --dry-run; gh pr view 18'], {
    env,
    encoding: 'utf8',
  });
  assert.equal(out, (url + '/pull/18\n').repeat(3));
  assert.equal(spawnSync('./bin/github-session', ['gh', 'pr', 'create'], { env: { ...env, EXIT: '5' } }).status, 5);
  const lines = readFileSync(env.LOG, 'utf8').trim().split('\n');
  assert.equal(lines.length, 3);
  assert.deepEqual(sessionUrls(Object.fromEntries(lines.slice(0, 2).map((line) => line.split('=')))), [url + '/pull/18']);
  assert.equal(lines[2]?.startsWith('github.session='), true);
});
