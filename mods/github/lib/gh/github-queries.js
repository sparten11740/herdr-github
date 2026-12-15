const fields = 'number title author { login } state updatedAt';
const prFields = `${fields} headRefName headRefOid isDraft isCrossRepository reviewDecision
 commits(last:1) { nodes { commit { statusCheckRollup { state } } } }`;
const pageInfo = 'pageInfo { hasNextPage endCursor }';
const repository = 'repository(owner:$owner,name:$name)';
function operation(repo, selection, variables = {}) {
    const [host, owner, name] = repo.url.slice(8).split('/');
    if (!host || !owner || !name)
        throw new Error('Invalid repository URL.');
    const values = { owner, name, ...variables };
    const declarations = Object.keys(values)
        .map((key) => `$${key}:String!`)
        .join(',');
    const query = `query HerdrGithub(${declarations}) { ${selection} }`;
    return { document: query, variables: values };
}
export function sessionQuery(repo, numbers) {
    const selection = numbers.map((id) => `pr${id}:pullRequest(number:${id}) { ${prFields} }`).join('\n');
    return operation(repo, `${repository} { ${selection} }`);
}
export function listQuery(repo, branch, kind, scope, cursor) {
    const paired = !cursor && (scope === 'branch' || scope === 'assigned');
    const variables = {};
    const after = cursor ? ',after:$cursor' : '';
    if (cursor)
        variables.cursor = cursor;
    const options = `first:30${after},states:[OPEN],orderBy:{field:UPDATED_AT,direction:DESC}`;
    const selections = ['nameWithOwner'];
    let search = '';
    if (kind === 'pr' || (paired && branch)) {
        const filter = scope === 'all' ? '' : ',headRefName:$branch';
        if (filter)
            variables.branch = branch;
        selections.push(`pulls:pullRequests(${options}${filter}) { ${pageInfo} nodes { ${prFields} } }`);
    }
    if (kind === 'issue' && scope === 'all') {
        selections.push(`issues(${options}) { ${pageInfo} nodes { ${fields} } }`);
    }
    else if (kind === 'issue' || paired) {
        const involved = scope === 'involved';
        variables.search = `repo:${repo.nameWithOwner} is:issue is:open ${involved ? 'involves' : 'assignee'}:@me sort:updated-desc`;
        search = `${involved ? 'involved' : 'assigned'}:search(type:ISSUE,query:$search,first:30${after}) { ${pageInfo} nodes { ... on Issue { ${fields} } } }`;
    }
    return operation(repo, `${repository} { ${selections.join('\n')} } ${search}`, variables);
}
