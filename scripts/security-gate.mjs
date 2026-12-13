import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';

const require = createRequire(import.meta.url);
const patches = require('./security-patches.json');
const { bracesChecks, sprintfChecks } = require('./security-regressions.cjs');
const checks = { braces: bracesChecks, 'sprintf-js': sprintfChecks };
const { packages } = require('../package-lock.json');
const modules = realpathSync('node_modules') + sep;

// Validate every locked copy even when the registry reports no advisory.
// The independent npm audit step has no exceptions for patched packages.
for (const [name, regression] of Object.entries(checks)) {
  const suffix = 'node_modules/' + name;
  const paths = Object.keys(packages).filter(
    (path) => path === suffix || path.endsWith('/' + suffix)
  );
  assert.ok(paths.length > 0, 'Review obsolete patches when a dependency disappears');
  const patch = patches[name];
  for (const path of paths) {
    const location = realpathSync(path);
    assert.ok(location.startsWith(modules), 'Unexpected package location');
    const pkg = JSON.parse(readFileSync(resolve(location, 'package.json'), 'utf8'));
    assert.equal(pkg.name, name);
    assert.equal(packages[path].version, patch.version);
    assert.equal(pkg.version, patch.version);
    const file = realpathSync(resolve(location, patch.file));
    assert.ok(file.startsWith(location + sep), 'Unexpected patch location');
    const hash = createHash('sha256').update(readFileSync(file)).digest('hex');
    assert.equal(hash, patch.sha256, 'Missing or altered local patch');
    regression(require(location));
  }
  console.log(`Verified ${paths.length} installation(s) of ${name}.`);
}
