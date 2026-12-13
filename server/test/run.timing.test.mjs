import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  secondsBetween,
  validateStepCanResolve,
  applyStepResolution,
  applyRunCompletion,
  validateRunCanModify,
} from '../src/services/run.service.js';

// Fixed timestamps for deterministic assertions.
const T0 = new Date('2024-01-01T10:00:00.000Z');
const T1 = new Date('2024-01-01T10:00:03.000Z');
const T2 = new Date('2024-01-01T10:00:07.500Z');
const T3 = new Date('2024-01-01T10:00:10.000Z');

const makeStep = (order, status = 'pending', startedAt = undefined) => ({
  order,
  title: `Step ${order}`,
  status,
  startedAt,
});

const makeRun = (steps) => ({ stepResults: steps });

describe('secondsBetween', () => {
  it('returns whole seconds between two dates', () => {
    assert.equal(secondsBetween(T0, T1), 3);
    assert.equal(secondsBetween(T0, new Date(T0.getTime() + 2500)), 2);
  });
});

describe('validateStepCanResolve', () => {
  it('rejects resolving a later step while an earlier one is still pending (409)', () => {
    const run = makeRun([makeStep(1), makeStep(2)]);
    assert.throws(() => validateStepCanResolve(run, 2), (error) => {
      assert.equal(error.statusCode, 409);
      assert.match(error.message, /Steps must be resolved in order/);
      return true;
    });
  });

  it('rejects resolving an already-resolved step (409)', () => {
    const run = makeRun([makeStep(1, 'done'), makeStep(2)]);
    assert.throws(() => validateStepCanResolve(run, 1), (error) => {
      assert.equal(error.statusCode, 409);
      assert.match(error.message, /already/);
      return true;
    });
  });
});

describe('applyStepResolution', () => {
  it('sets completedAt, completedBy, durationSec, and starts the next step at the same time', () => {
    const run = makeRun([
      makeStep(1, 'pending', T0),
      makeStep(2, 'pending', undefined),
    ]);

    applyStepResolution(run, 1, 'done', 'first step done', 'userA', T1);

    const step1 = run.stepResults[0];
    assert.equal(step1.status, 'done');
    assert.equal(step1.completedBy, 'userA');
    assert.equal(step1.completedAt.getTime(), T1.getTime());
    assert.equal(step1.durationSec, 3);
    assert.equal(step1.note, 'first step done');

    // Next pending step's startedAt is set to the completedAt of the resolved step.
    assert.equal(run.stepResults[1].startedAt.getTime(), T1.getTime());
  });

  it('resolves step 2 only after step 1 is resolved', () => {
    const run = makeRun([
      makeStep(1, 'done', T0),
      makeStep(2, 'pending', T1),
    ]);

    assert.doesNotThrow(() => validateStepCanResolve(run, 2));

    applyStepResolution(run, 2, 'done', null, 'userB', T2);

    const step2 = run.stepResults[1];
    assert.equal(step2.status, 'done');
    assert.equal(step2.completedBy, 'userB');
    assert.equal(step2.completedAt.getTime(), T2.getTime());
    assert.equal(step2.durationSec, 4); // T2 - T1 = 4s (4.5s -> floor 4? T1=3s, T2=7.5s => 4s)
  });
});

describe('applyRunCompletion', () => {
  it('sets status=completed, completedAt and totalDurationSec', () => {
    const run = makeRun([
      makeStep(1, 'done', T0),
      makeStep(2, 'skipped', T1),
    ]);
    run.startedAt = T0;

    applyRunCompletion(run, T3);

    assert.equal(run.status, 'completed');
    assert.equal(run.completedAt.getTime(), T3.getTime());
    assert.equal(run.totalDurationSec, 10); // T3 - T0 = 10s
  });

  it('refuses to complete while a step is still pending (409)', () => {
    const run = makeRun([
      makeStep(1, 'done', T0),
      makeStep(2, 'pending', T1),
    ]);
    run.startedAt = T0;

    assert.throws(() => applyRunCompletion(run, T3), (error) => {
      assert.equal(error.statusCode, 409);
      assert.match(error.message, /pending/);
      return true;
    });
  });
});

describe('validateRunCanModify', () => {
  it('refuses to modify a completed run (409)', () => {
    const run = { status: 'completed' };
    assert.throws(() => validateRunCanModify(run, 'resolve step'), (error) => {
      assert.equal(error.statusCode, 409);
      assert.match(error.message, /completed/);
      return true;
    });
  });

  it('refuses to modify an aborted run (409)', () => {
    const run = { status: 'aborted' };
    assert.throws(() => validateRunCanModify(run, 'complete'), (error) => {
      assert.equal(error.statusCode, 409);
      assert.match(error.message, /aborted/);
      return true;
    });
  });

  it('allows modification while in_progress', () => {
    const run = { status: 'in_progress' };
    assert.doesNotThrow(() => validateRunCanModify(run, 'complete'));
  });
});
