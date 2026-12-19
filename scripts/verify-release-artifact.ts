/** Verify the packed release before the OIDC job publishes any tarball. */

import { createHash } from 'node:crypto';
import { lstat, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

interface TarballMetadata {
  path: string;
  integrity: string;
}

interface Release {
  kind: string;
  name: string;
  version: string;
  tarball?: TarballMetadata;
}

interface PublishPlan {
  version: number;
  plan: Release[][];
}

const packDir = process.argv[2];
if (packDir === undefined)
  throw new Error('Usage: node scripts/verify-release-artifact.ts <pack-dir>');

const root = path.resolve(packDir);
const plan = JSON.parse(
  await readFile(path.join(root, 'publish-plan.json'), 'utf8'),
) as PublishPlan;
if (plan.version !== 1 || !Array.isArray(plan.plan)) {
  throw new Error('Invalid packed release publish plan');
}

const releases = plan.plan.flat().filter((release) => release.kind === 'publish');
if (releases.length === 0) throw new Error('The packed release contains no tarballs to verify');

const expected = new Set<string>();
for (const release of releases) {
  const tarball = release.tarball;
  if (!release.name || !release.version || !tarball) {
    throw new Error('A publish release is missing its package or tarball metadata');
  }
  const relativePath = tarball.path;
  if (
    typeof relativePath !== 'string' ||
    typeof tarball.integrity !== 'string' ||
    !relativePath.startsWith('packages/') ||
    path.posix.isAbsolute(relativePath) ||
    path.posix.normalize(relativePath) !== relativePath ||
    relativePath.includes('\\') ||
    relativePath.split('/').includes('..')
  ) {
    throw new Error(`Invalid tarball path for ${release.name}@${release.version}`);
  }
  if (expected.has(relativePath)) throw new Error(`Duplicate tarball path: ${relativePath}`);

  const absolutePath = path.resolve(root, relativePath);
  const relativeToRoot = path.relative(root, absolutePath);
  if (
    relativeToRoot === '..' ||
    relativeToRoot.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativeToRoot)
  ) {
    throw new Error(`Tarball escapes the artifact directory: ${relativePath}`);
  }
  if (!(await lstat(absolutePath)).isFile())
    throw new Error(`Tarball is not a regular file: ${relativePath}`);

  const actualIntegrity = `sha256-${createHash('sha256')
    .update(await readFile(absolutePath))
    .digest('base64')}`;
  if (actualIntegrity !== tarball.integrity) {
    throw new Error(`SHA-256 mismatch for ${release.name}@${release.version}: ${relativePath}`);
  }
  expected.add(relativePath);
}

const entries = await readdir(path.join(root, 'packages'), { withFileTypes: true });
const actual = entries
  .filter((entry) => entry.name.endsWith('.tgz'))
  .map((entry) => `packages/${entry.name}`);
if (actual.length !== expected.size || actual.some((file) => !expected.has(file))) {
  throw new Error('The artifact contains missing or unverified tarballs');
}

console.log(
  `Verified ${expected.size} release tarball(s) against their SHA-256 integrity metadata.`,
);
