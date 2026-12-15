import { assertValidSchema, buildSchema } from 'graphql';
import { writeFileSync } from 'node:fs';

const response = await fetch('https://docs.github.com/public/fpt/schema.docs.graphql');
if (!response.ok) throw new Error(`Schema download failed with HTTP ${response.status}`);
const source = await response.text();
assertValidSchema(buildSchema(source));
writeFileSync(new URL('../schema/github.graphql', import.meta.url), source);
