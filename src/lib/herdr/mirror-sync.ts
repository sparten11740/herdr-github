import * as fs from 'fs/promises';
import { writeTextFile } from 'herdr';

import type { MirrorPlan } from './mirror-plan.js';
import { isMirroredFolder, isMirroredModule, planMirror } from './mirror-plan.js';

async function readModules(root: string, folder = ''): Promise<Map<string, string>> {
  const entries = await fs.readdir(folder ? `${root}/${folder}` : root, { withFileTypes: true });
  const found = await Promise.all(
    entries.map(async (entry): Promise<[string, string][]> => {
      const path = folder ? `${folder}/${entry.name}` : entry.name;
      if (entry.isDirectory()) return isMirroredFolder(path) ? Array.from(await readModules(root, path)) : [];
      return isMirroredModule(path) ? [[path, await fs.readFile(`${root}/${path}`, 'utf8')]] : [];
    }),
  );
  return new Map(found.flat());
}

async function readUpstream(upstreamDir: string): Promise<Map<string, string>> {
  const upstream = await readModules(upstreamDir).catch((error: unknown) => {
    throw new Error(`Herdr's tab bar can't be read at ${upstreamDir}`, { cause: error });
  });
  if (!upstream.has('main.js')) throw new Error(`Herdr's tab bar at ${upstreamDir} has no main.js`);
  return upstream;
}

async function readMirrorOrNothing(mirrorDir: string): Promise<Map<string, string>> {
  return readModules(mirrorDir).catch(() => new Map<string, string>());
}

async function readTextOrNothing(file: string): Promise<string | undefined> {
  return fs.readFile(file, 'utf8').catch(() => undefined);
}

async function replaceModule(file: string, code: string, previous: string | undefined): Promise<void> {
  await fs.mkdir(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  await writeTextFile(file, code, previous ?? null).catch(async (staleOrFailed: unknown) => {
    if ((await readTextOrNothing(file)) !== code) throw staleOrFailed;
  });
}

async function removeDroppedModule(file: string): Promise<void> {
  await fs.unlink(file).catch(() => undefined);
}

export async function syncMirror(upstreamDir: string, mirrorDir: string): Promise<MirrorPlan> {
  const mirror = await readMirrorOrNothing(mirrorDir);
  const plan = planMirror(await readUpstream(upstreamDir), mirror);
  await Promise.all([...plan.writes].map(([path, code]) => replaceModule(`${mirrorDir}/${path}`, code, mirror.get(path))));
  await Promise.all(plan.removals.map((path) => removeDroppedModule(`${mirrorDir}/${path}`)));
  return plan;
}
