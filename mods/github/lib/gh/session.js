export function sessionUrls(labels = {}) {
    const session = labels?.['github.session'];
    if (!session)
        return undefined;
    return Object.entries(labels)
        .filter(([key]) => key.startsWith(`github.pr.${session}.`))
        .map(([, url]) => url);
}
export function sessionNumbers(url, urls) {
    const prefix = url.toLowerCase() + '/pull/';
    return [
        ...new Set(urls
            .filter((link) => link.toLowerCase().startsWith(prefix))
            .map((link) => link.slice(prefix.length))
            .filter((id) => /^[1-9]\d*$/.test(id))),
    ];
}
