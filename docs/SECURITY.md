# Security

Report vulnerabilities privately through [GitHub's advisory form](https://github.com/thomasfosterau/components/security/advisories/new), not in a public issue. Include the affected package and version and steps to reproduce.

These are UI, chart and data-import libraries that run in your app and hold no credentials. Markup injection through a prop and unsafe URLs reaching `href` or `src` are in scope.

## Supply chain

- Publishing uses `pnpm publish` with npm trusted publishing from a protected environment, so there is no long-lived token, and pnpm attaches provenance.
- The read-only build job packs tarballs and records SHA-256 digests. The isolated publish job verifies those digests before publishing the exact artifacts with `id-token: write`; tag pushing is a separate `contents: write` job.
- Release install and publish steps ignore lifecycle scripts. Elsewhere dependency build scripts run only if listed in `allowBuilds`.
- Actions are pinned to full commit SHAs; workflows default to `permissions: {}`. CI runs zizmor over the workflow configuration.
- pnpm waits 24 hours (`minimumReleaseAge`) before installing a new third-party release, and CI fails on a high-severity `pnpm audit` finding.
