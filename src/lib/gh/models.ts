export type RepoContext = { cwd: string; on?: string | null; branch?: string | null; urls?: string[] };
export type Item = {
  number: number;
  title: string;
  author?: { login: string };
  state: string;
  updatedAt: string;
  headRefName?: string;
  isDraft?: boolean;
  isCrossRepository?: boolean;
  headRefOid?: string;
  reviewDecision?: string;
  commits?: { nodes: { commit: { statusCheckRollup?: { state: string } } }[] };
};
export type Result = {
  name: string;
  url: string;
  branch: string;
  rows: Item[];
  message?: string;
  cursor?: string;
  pageCount?: number;
  warning?: string;
};
export type Kind = keyof typeof scopes;
export type Scope = keyof typeof scopes.pr | keyof typeof scopes.issue;
export const scopes = {
  pr: { branch: 'Branch', session: 'Session', all: 'All open' },
  issue: { assigned: 'Assigned', involved: 'Involved', all: 'All open' },
};

export type Repository = { nameWithOwner: string; url: string };
export type Page = { kind: Kind; scope: Scope; result: Result };
