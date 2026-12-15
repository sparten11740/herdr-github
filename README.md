# Herdr GitHub

Open **GitHub** next to **Files** and **Changes** to see pull requests and issues for the active repository. The panel follows your focused terminal. Click a title to open it on GitHub.

## Install

Install Git and the [GitHub CLI](https://cli.github.com/) on each machine where you work. Sign in with `gh auth login`.

Paste this into your coding agent in Herdr.

```text
Read ~/.config/herdr-app/AGENTS.md, then install this mod from https://github.com/sparten11740/herdr-github
Follow the installation steps under “Built from” in the repository’s RECIPE.md. Add the prebuilt mod to a copy of my active layout and switch to the copy.
```

To return to your original layout, press **Ctrl-Shift-L** and select it.

Use the filter pill to the right of **Pull requests** and **Issues**. Herdr remembers the last tab and each tab’s filter across restarts.

## Pull requests

Each pull request shows its review decision and CI status when available. Hover over a row to see the full details.

- **Branch** (default) shows open pull requests from your current branch.
- **Session** shows pull requests your agent created during this launch, across all branches in the repository. It includes merged and closed pull requests. [Enable session tracking](#track-a-session) before starting your agent.
- **All open** shows every open pull request in the repository.

## Issues

- **Assigned** (default) shows open issues assigned to you.
- **Involved** also includes open issues you opened, commented on or were mentioned in.
- **All open** shows every open issue in the repository.

When you return to a view, the panel shows cached results while it checks GitHub for updates. Results stay in memory until Herdr closes or the cache fills. The panel refreshes all loaded pages about once a minute while open. Click the refresh icon beside the branch to update it immediately or **Load more** to see the next 30 results.

## Track a session

Start your agent from a Herdr terminal in your repository. For Codex, run

```sh
~/.config/herdr-app/mods/github/bin/github-session codex
```

Replace `codex` with your agent’s command if you use another agent. The launcher needs a POSIX shell, `uuidgen`, `hc` and `gh` on the agent’s machine.

Keep that terminal focused and choose **Pull requests → Session**. Each launch starts a new list. Switching threads in the same agent process keeps the same list.

The launcher records successful `gh pr create` calls. It can miss pull requests created through a browser, a direct API call or an agent that bypasses the launcher. It cannot recover earlier pull requests.

Recorded pull request URLs are stored in Herdr terminal labels. They can remain visible to connected Herdr clients after the agent exits.

## License

Licensed under either the [Apache License, Version 2.0](LICENSE-APACHE) or the [MIT license](LICENSE-MIT) at your option.
