# Herdr GitHub

A GitHub button after Files and Changes opens a right-hand panel for the active repository.

## What you see

Use the native tab bar’s selected and hover styling, with the 14 px GitHub mark from Primer Octicons. Use a full-width 32 px header with a 5% white overlay and square corners. Inset the repository, branch and refresh icon by 14 px horizontally. The refresh icon spins during requests. Keep an 8 px side inset below the header. Below, place Pull requests and Issues on the left and a filter pill with a 6 px corner radius on the right. The pill opens a dropdown for the active tab and marks the selected filter with a check. Show a scrollable list with 15 px icons, 13 px titles and smaller metadata including number, author, branch and draft or closed status.

## How it behaves

Click GitHub again to close. Click the repository name to open the URL returned by GitHub CLI. Follow the active terminal across spaces. Save the active tab and both filter choices in localStorage so they survive restarts. Default to Branch and Assigned. Session includes all recorded PRs for this launch in the repository. Involved includes comments and mentions. Both views offer All open. Hover for full titles, click to open the browser. Refresh manually or once per minute while shown.

## Built from

Copy `mods/github` into Herdr’s mods folder, preserving the executable bits on both scripts in bin. In a copy of the active layout change the tabs block’s content from `{"mod":"sheet-tabs"}` to `{"mod":"github","props":{"part":"tabs"}}`. Append `{"id":"github","type":"block","content":{"mod":"github"}}` to the children of the panel-body stack.

On load, the tabs view mirrors the installed sheet-tabs JavaScript into `mods/github/.upstream` using fs/promises and writeTextFile. Extend the enabled list, reserve 80 px for the label or 32 px in compact mode, and append the GitHub button after Changes. Use the original tab bar with a warning if the expected code has changed. Leave Herdr’s assets and overflow popup in place. Preserve other children and use the tab bar’s own space and panel logic. Run Git and GitHub CLI with exec on the space machine. Resolve the repository with `gh repo view`. Use `gh api graphql` with the repository host and separate variables. Let the CLI handle authentication. Batch the first page of branch pull requests, their review decisions and latest CI results with assigned issues. Cache up to 24 results in memory by machine, GitHub host and owner/repo, branch, tab and filter. Use the last repository resolved for a directory for immediate lookups and verify it on refresh. Show cached rows immediately while refreshing in the background. Keep the rows on a failed request and display the error. Include the tracked URLs in the session cache key. Fetch session PRs by number in batches of 30. Use focused, spaces, panes and terminals to track changes. The optional github-session launcher records successful gh pr create URLs with hc label and an independent launch ID.

## Watch out

A matching author and timestamp cannot establish which agent opened a PR. Scope records by terminal, launch, host and repository. Ignore stale responses after a context change. Check fork commits for same-name branches. Use pageInfo and endCursor to fetch the next 30 results and remove duplicates by number. Keep detached HEAD, missing session tracking, errors and empty lists distinct.

## Done when

Run `herdr-app check` on the installed github folder. The check exercises the panel without making network calls or writing the mirror. In a running window verify the existing buttons, compact icon mode, branch changes, issue filters and browser links. Create PRs on two branches with a tracked agent and verify both appear under Session. Confirm another launch cannot see them under its own Session filter.
