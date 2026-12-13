import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export function validatePlatformDependencies(lockfile) {
  const errors = [];
  for (const [parent, scope] of [['rollup', '@rollup/'], ['esbuild', '@esbuild/']]) {
    const dependencies = lockfile.packages?.[`node_modules/${parent}`]?.optionalDependencies;
    const platforms = Object.entries(dependencies ?? {}).filter(([name]) => name.startsWith(scope));
    if (!platforms.length) {
      errors.push(`Missing optional platform dependency declarations for ${parent}`);
    }
    for (const [name, version] of platforms) {
      const entry = lockfile.packages[`node_modules/${name}`];
      if (!entry) {
        errors.push(`Missing platform dependency: ${name}@${version}`);
      } else if (entry.version !== version || entry.optional !== true) {
        errors.push(`Invalid platform dependency: ${name} must be optional at version ${version}`);
      }
    }
  }
  if (errors.length) {
    throw new Error(`${errors.join('\n')}\nRegenerate package-lock.json without an existing node_modules tree; see README.`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  validatePlatformDependencies(JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8')));
  console.log('Rollup and esbuild optional platform dependencies are complete.');
}
