import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import Run from '../src/models/Run.js';

// Regression test for the run-endpoint hang.
//
// run.service.js once called `.populate('completedBy', 'name _id')` at the top
// level of a Run query. `completedBy` only exists inside the stepResults
// subdocument, not on the Run schema, so with Mongoose 8 (strictPopulate on)
// the query threw StrictPopulateError and the request never got a response.
//
// This test reads the service source, extracts every populate() path it uses,
// and asserts each one resolves to a real path on the Run schema. Adding a
// populate() for an unknown path fails the test instead of hanging at runtime.
describe('run.service populate paths', () => {
  it('only populates paths that exist on the Run schema', () => {
    const source = readFileSync(
      new URL('../src/services/run.service.js', import.meta.url),
      'utf8',
    );

    const populatePaths = [...source.matchAll(/\.populate\(\s*['"]([^'"]+)['"]/g)].map(
      (match) => match[1],
    );

    assert.ok(
      populatePaths.length > 0,
      'expected to find populate() calls in run.service.js',
    );

    for (const path of populatePaths) {
      const schemaType = Run.schema.path(path);
      assert.ok(
        schemaType,
        `"${path}" is populated in run.service.js but is not a path on the Run schema`,
      );
    }
  });
});
