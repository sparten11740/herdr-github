# GitHub GraphQL schema

The initial snapshot in `github.graphql` comes from the GitHub plugin bundled with IntelliJ IDEA (`intellij.vcs.github.jar`, entry `schema.graphql`). The plugin does not specify the date of the snapshot.

Run `pnpm schema:update` to replace it with [GitHub’s public schema](https://docs.github.com/en/graphql/overview/public-schema) and check the queries. Review the diff before committing it.

`pnpm lint:graphql` validates the operations produced by `src/lib/gh/github-queries.ts` offline, including cursor pagination, detached HEAD and session batches. GraphQL.js checks the schema, operation syntax, field and argument types, variables and deprecated selections. The same check runs in `pnpm lint` and CI. The mod ships without the schema or GraphQL.js.
