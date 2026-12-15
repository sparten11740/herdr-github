import { buildSchema, parse, validate, assertValidSchema, NoDeprecatedCustomRule, specifiedRules, Source } from 'graphql';
import { readFileSync } from 'node:fs';

import type { Operation } from '../src/lib/gh/github-queries.ts';
import { listQuery, sessionQuery } from '../src/lib/gh/github-queries.ts';
import type { Kind, Scope } from '../src/lib/gh/models.ts';
import { scopes } from '../src/lib/gh/models.ts';

const schema = buildSchema(readFileSync(new URL('../schema/github.graphql', import.meta.url), 'utf8'));
assertValidSchema(schema);
const repo = { nameWithOwner: 'owner/repo', url: 'https://github.com/owner/repo' };
let checked = 0;
function check(name: string, operation: Operation) {
  const document = parse(new Source(operation.document, name));
  const errors = validate(schema, document, [...specifiedRules, NoDeprecatedCustomRule]);
  for (const error of errors) console.error(error.toString());
  if (errors.length) process.exitCode = 1;
  checked++;
}

for (const kind of Object.keys(scopes) as Kind[]) {
  for (const scope of Object.keys(scopes[kind]) as Scope[]) {
    if (scope === 'session') continue;
    check(kind + '-' + scope, listQuery(repo, 'feature', kind, scope));
    check(kind + '-' + scope + '-next', listQuery(repo, 'feature', kind, scope, 'cursor'));
  }
}
check('detached-assigned', listQuery(repo, '', 'issue', 'assigned'));
check('session', sessionQuery(repo, ['7']));
check(
  'session-batch',
  sessionQuery(
    repo,
    Array.from({ length: 30 }, (_, index) => String(index + 1)),
  ),
);
console.log(`Checked ${checked} operations against the GitHub GraphQL schema.`);
