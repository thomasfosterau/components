# Publishing

Releases use [Changesets](https://github.com/changesets/changesets) and `vp pm publish` (pnpm) with npm [trusted publishing](https://docs.npmjs.com/trusted-publishers) (OIDC); there is no `NPM_TOKEN`.

## Flow

1. Commit a changeset with each releasable change (`pnpm changeset`).
2. On every push to `trunk`, [`release.yml`](../.github/workflows/release.yml) opens or updates a "chore: version packages" PR while unreleased changesets exist.
3. Merging that PR runs the read-only `build` job. It builds every package and uses `changesets/action/pack` to pack the publish plan into tarballs, recording a SHA-256 integrity digest for each one. This job has no `id-token` or contents write permission.
4. The `publish` job runs in the protected `release` environment. It downloads the packed artifact into a fresh temporary directory, verifies every tarball against its recorded SHA-256 digest, and runs `vp run release` in artifact mode with dependency tasks disabled and lifecycle scripts ignored. It publishes those exact tarballs with `id-token: write`; it has no contents write permission and does not create or push tags.
5. After publishing succeeds, the separate `tag` job runs `vp run release` in tag-only mode with `contents: write`. `changesets/action/publish` pushes the tags and creates the GitHub releases. A failed publish stops before this job; a re-run publishes only what is missing. There is no publish script.

## One-time setup

1. A `release` environment, deployable from `trunk` only, with the owner as a required reviewer. The environment approval is the human gate before npm OIDC publishing.
2. _Settings → Actions → General_: allow GitHub Actions to create pull requests.
3. A trusted publisher on npmjs.com for each package (repository `thomasfosterau/components`, workflow `release.yml`, environment `release`). npm accepts one only for an existing package; the owner must complete the first-version setup for a new package before adding its publisher.
4. A `Release tags` tag ruleset protecting `v*` tags from overwrite and deletion, and removal or equivalent protection of the unguarded `copilot` environment. These repository settings require owner administration.

## Recovery

Use `vp run release:dry-run` to inspect what the release would publish. Do not publish packages or push release tags by hand; rerun the Release workflow and complete its environment approval instead.
