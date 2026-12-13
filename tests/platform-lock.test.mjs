import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validatePlatformDependencies} from '../scripts/validate-lockfile.mjs';

const lockfile = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));

test('the committed lockfile includes all declared native platform dependencies', () => {
  assert.doesNotThrow(() => validatePlatformDependencies(lockfile));
});

test('rejects the missing Linux Rollup binary that broke Pages', () => {
  const broken = structuredClone(lockfile);
  delete broken.packages['node_modules/@rollup/rollup-linux-x64-gnu'];
  assert.throws(() => validatePlatformDependencies(broken), /Missing platform dependency: @rollup\/rollup-linux-x64-gnu/);
});

test('also rejects missing Linux esbuild binaries', () => {
  const broken = structuredClone(lockfile);
  delete broken.packages['node_modules/@esbuild/linux-x64'];
  assert.throws(() => validatePlatformDependencies(broken), /Missing platform dependency: @esbuild\/linux-x64/);
});

test('rejects native binaries locked at a different version', () => {
  const broken = structuredClone(lockfile);
  broken.packages['node_modules/@rollup/rollup-linux-x64-gnu'].version = '0.0.0';
  assert.throws(() => validatePlatformDependencies(broken), /Invalid platform dependency: @rollup\/rollup-linux-x64-gnu/);
});

test('platform binaries must remain optional for cross-platform installs', () => {
  const broken = structuredClone(lockfile);
  broken.packages['node_modules/@esbuild/linux-x64'].optional = false;
  assert.throws(() => validatePlatformDependencies(broken), /Invalid platform dependency: @esbuild\/linux-x64/);
});
