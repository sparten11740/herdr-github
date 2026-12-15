import type { exec as execute } from 'herdr';

import type { RepoContext, Result } from './models.js';

export type Run = (command: string, args: string[]) => Promise<string>;

export function runner(exec: typeof execute, { cwd, on }: RepoContext): Run {
  return async (command, args) => {
    let result;
    try {
      result = await exec(command, args, { cwd, on, timeout: 20000 });
    } catch {
      throw new Error(`Cannot run ${command}. Check the folder and PATH on ${on || 'this machine'}.`);
    }
    if (result.code && !(args[0] === 'api' && result.stdout.trimStart().startsWith('{')))
      throw new Error(result.stderr.trim().slice(0, 240) || `${command} failed`);
    return result.stdout.trim();
  };
}

export function checkoutHashes(run: Run) {
  return Promise.all(['HEAD', '@{upstream}'].map((ref) => run('git', ['rev-parse', '--verify', ref]).catch(() => undefined)));
}

export function branchRows(result: Result, hashes: (string | undefined)[] = []): Result {
  const rows = result.rows.filter(
    (pull) => pull.headRefName === result.branch && (!pull.isCrossRepository || (pull.headRefOid && hashes.includes(pull.headRefOid))),
  );
  return { ...result, rows };
}
