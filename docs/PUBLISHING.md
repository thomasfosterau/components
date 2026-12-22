# Publishing

Releases use [Changesets](https://github.com/changesets/changesets) and `vp pm publish` (pnpm) with npm [trusted publishing](https://docs.npmjs.com/trusted-publishers) (OIDC); there is no `NPM_TOKEN`.

## Flow

1. Commit a changeset with each releasable change (`pnpm changeset`).
2. On every push to `trunk`, [`release.yml`](../.github/workflows/release.yml) opens or updates a "chore: version packages" PR while unreleased changesets exist.
3. Merging that PR runs the read-only `build` job. It builds every package and uses `changesets/action/pack` to pack the publish plan into tarballs, recording a SHA-256 integrity digest for each one. This job has no `id-token` or contents write permission.
4. The `publish` job runs in the protected `release` environment. It downloads the packed artifact into a fresh temporary directory, verifies every tarball against its recorded SHA-256 digest, and runs `vp run release` in artifact mode with dependency tasks disabled and lifecycle scripts ignored. It publishes those exact tarballs with `id-token: write`; it has no contents write permission and does not create or push tags.
5. After publishing succeeds, the separate `tag` job runs `vp run release` in tag-only mode with `contents: write`. `changesets/action/publish` pushes the tags and creates the GitHub releases. A failed publish stops before this job; a re-run publishes only what is missing. There is no publish script.

## One-time setup

1. Deploy [`alchemy.run.ts`](../alchemy.run.ts) for the `release` environment, the rulesets and the security settings (below).
2. _Settings → Actions → General_: allow GitHub Actions to create pull requests.
3. A trusted publisher on npmjs.com for each package (repository `thomasfosterau/components`, workflow `release.yml`, environment `release`). For a package not yet on npm, follow **First publish / new package** below, including the required **Allowed actions** setting and deadline.
4. Removal or equivalent protection of the unguarded `copilot` environment, by the owner.

[`alchemy.run.ts`](../alchemy.run.ts) declares the `release` environment (deployments from `trunk` only, the owner as a required reviewer), the `trunk` and release-tag rulesets, immutable releases, Dependabot alerts, private vulnerability reporting and secret scanning with push protection. The live `Default` ruleset stays beside the declared `Trunk protection` one, because it holds the Copilot code review rule, which Alchemy can't declare. The owner runs it, never CI or an agent:

```sh
vp run github:plan     # what differs from the live settings
vp run github:deploy   # applies it
```

Both need a `GITHUB_TOKEN` with admin access to this repository, and `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` for the state store, from the environment or an untracked `.env`. A later plan shows any setting changed by hand.

## First publish / new package

npm can attach a Trusted Publisher only to a package that already exists. Check out the Version Packages PR head and confirm which package versions are absent from npm. Use the repository-pinned pnpm through `vp` for installation, building and packing; use the npm CLI only for login, tarball publication and logout. Publish **only the unpublished package(s)**. Do not use the release task for this manual step: it can publish other unpublished packages and create local tags.

```sh
vp install --frozen-lockfile
vp run -r build
PACK_DIR="$PWD/.first-publish"
mkdir -p "$PACK_DIR"
(cd <package-directory> && vp pm pack --pack-destination "$PACK_DIR")
npm login
npm publish "$PACK_DIR/<tarball>" --access public
npm logout
```

Run from the repository root. Replace `<package-directory>` with only the unpublished package's directory (`.` for a root package) and `<tarball>` with the filename printed by `vp pm pack`. Repeat only the pack, login, publish and logout steps for each additional unpublished package; never republish a version already on npm.

Do not push local tags, including with `git push origin --tags`. After the Version Packages PR merges, the release workflow skips versions already on npm and creates the tags and GitHub releases.

After the first publish creates the npm package, configure its Trusted Publisher on npmjs.com for GitHub Actions: repository `thomasfosterau/components`, workflow `release.yml`, environment `release`. Under **Allowed actions**, enable **Allow `npm publish` / Direct publishing**. npm defaults new Trusted Publishers to staged publishing only; without this setting, the release workflow fails with `403 OIDC permission denied for this action`. Configure the Trusted Publisher within 2 days of running the release workflow so it does not expire; a new unused binding expires after 2 days.

## Recovery

Use `vp run release:dry-run` to inspect what the release would publish. For recovery of an already configured package, rerun the Release workflow and complete its environment approval instead of pushing release tags by hand. The only manual publish exception is the first-publish procedure above.
