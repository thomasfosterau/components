# AGENTS.md

Read [README.md](README.md) and [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) first; they apply to agents too. Each package's own `AGENTS.md` covers its boundary and invariants.

## Process

- You may open PRs in this repository; follow the workflow in docs/CONTRIBUTING.md. Out-of-scope work you spot becomes an issue, not a detour.
- Use the GitHub MCP tools or `gh`, whichever is available. Write only to `thomasfosterau/components`.
- If a gate can't run in your session (no matching Chromium, no network), say so in the PR body rather than implying it ran. A run against a different Chromium revision is evidence, not the gate.
- Never `git stash`: the stash is shared across worktrees. Use a WIP commit.
- Never publish by hand: the Release workflow runs `vp run release` (`vp pm publish -r`, then `changeset git-tag`); there is no publish script. `vp run release:dry-run` is safe to run.

## Pitfalls

- In Effect code, use Effect v4's own modules rather than re-inventing them (docs/CONTRIBUTING.md § Effect). File an issue for non-idiomatic code you can't fix trivially.

- Several catalog entries are npm aliases or exact lockstep pins (`vite`, `typescript`, `@typescript/native`, `vitest`, `@effect/tsgo`): read their comments in `pnpm-workspace.yaml` before moving any.
- On a fresh checkout, `vp run -r sync` before `vp check`: the type-aware lint reads the tsconfig `svelte-kit sync` generates.
- In a `.ts` browser test, `render(Component, props)` can't take a prop named `anchor`, `target`, `props`, `events`, `context` or `intro` (Svelte's mount options); nest those under `props:`.

## Git hooks

- **`VP_GIT_HOOKS=0` is the recommended way to skip Git hooks.** Use it only when a hook fails for a reason unrelated to the changes being made or committed, such as a sandbox or tooling failure. If a hook fails because of those changes, fix the changes and rerun the hook instead of skipping it.

## Tests

Follow the shared [testing policy](https://github.com/thomasfosterau/create/blob/trunk/docs/testing.md): lints and type checks first; unit tests only for what they can't check, and never trivial; integration tests with mocked collaborators before end-to-end tests. Say in the PR which level a new test belongs to.

## Pull requests

- **Write the PR body with the `pr` skill** from Matt Pocock's skills (`mattpocock-skills:pr`), filling in the repository's pull request template where there is one.
- **Size PRs by judgment, not rules.** Fewer PRs are better: each one costs a CI run and can conflict with others, so don't slice a change into many small PRs. But don't hold back work that's ready to merge while a small remaining piece is finished: open it, and follow up. Keep each PR reviewable. An issue or a thread can take one PR or several, and one PR can cover several issues; do what makes sense.
- **Resolve merge conflicts before you hand a PR over.** Rebase onto `origin/trunk` and push; a PR that conflicts with `trunk` isn't finished.
- **Mark the PR ready for review before CI runs.** As soon as the initial implementation is pushed, undraft the PR — do not wait for CI to finish, for reviews, or for the owner to do it.
- **Watch the PR through to merge.** Monitor CI runs and review activity without being prompted. Fix CI failures, resolve merge conflicts, and address review findings yourself. The task is not done until the PR is merged or explicitly closed; do not stop at "opened a draft and waited."
- **Identify yourself as an agent.** End every PR body and issue you open with a footer line: `— Opened by <agent name> (AI agent)`.

## Fallow

The pre-commit hook runs `vp run fallow:audit`, which runs the test suites for coverage first, so commits are slow; don't bypass it because it is slow. Fix what it reports rather than working around it.

The `fallow` agent skill is linked into `.claude/skills/` and `.agents/skills/` from the installed package after `vp install`.
