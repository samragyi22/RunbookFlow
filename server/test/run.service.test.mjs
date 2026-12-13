import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import Runbook from '../src/models/Runbook.js';
import Run from '../src/models/Run.js';
import * as runService from '../src/services/run.service.js';

// Mock only the model methods used by startRun; no DB connection needed.
const originalFindOne = Runbook.findOne;
const originalCreate = Run.create;

function makeRunbookDoc() {
  return {
    _id: 'rb999',
    title: 'My Runbook',
    createdBy: 'user123',
    steps: [
      { title: 'Step 1', instructions: 'Do thing', command: 'echo hi' },
      { title: 'Step 2', instructions: 'Do other', command: 'ls' },
    ],
  };
}

describe('run.service startRun ownership', () => {
  it('starts a run from the caller\'s own runbook (query includes createdBy)', async (t) => {
    const doc = makeRunbookDoc();
    let capturedFilter = null;

    Runbook.findOne = async (filter) => {
      capturedFilter = filter;
      // Simulate mongoose: only matches when createdBy matches the owner.
      return String(filter.createdBy) === String(doc.createdBy) ? doc : null;
    };
    t.after(() => {
      Runbook.findOne = originalFindOne;
    });

    Run.create = async (payload) => ({
      ...payload,
      populate: async () => payload,
      _id: 'run1',
      startedAt: payload.startedAt,
      stepResults: payload.stepResults,
      runbookTitle: payload.runbookTitle,
      startedBy: payload.startedBy,
    });
    t.after(() => {
      Run.create = originalCreate;
    });

    const run = await runService.startRun('user123', 'rb999');

    assert.equal(String(capturedFilter._id), 'rb999');
    assert.equal(String(capturedFilter.createdBy), 'user123');
    assert.equal(run.runbookTitle, 'My Runbook');
    assert.equal(String(run.startedBy), 'user123');
    assert.equal(run.stepResults.length, 2);
    assert.equal(run.stepResults[0].order, 1);
    assert.equal(run.stepResults[0].status, 'pending');
    // Timing rule: step 1's startedAt is the run's startedAt at creation.
    assert.equal(run.stepResults[0].startedAt.getTime(), run.startedAt.getTime());
  });

  it('throws 404 and reveals nothing when the runbook belongs to another user', async (t) => {
    const doc = makeRunbookDoc(); // createdBy is user123, never the caller below
    Runbook.findOne = async (filter) =>
      String(filter.createdBy) === String(doc.createdBy) ? doc : null;
    t.after(() => {
      Runbook.findOne = originalFindOne;
    });

    // Must not be reached: no run is created for other users' runbooks.
    Run.create = async () => {
      throw new Error('Run.create must not be called');
    };
    t.after(() => {
      Run.create = originalCreate;
    });

    await assert.rejects(
      runService.startRun('attacker9', 'rb999'),
      (error) => {
        assert.equal(error.statusCode, 404);
        assert.equal(error.message, 'Runbook not found');
        assert.equal(error.isOperational, true);
        return true;
      },
    );
  });

  it('throws 404 when the runbook does not exist at all', async (t) => {
    Runbook.findOne = async () => null;
    t.after(() => {
      Runbook.findOne = originalFindOne;
    });

    await assert.rejects(
      runService.startRun('user123', 'rb999'),
      (error) => {
        assert.equal(error.statusCode, 404);
        assert.equal(error.message, 'Runbook not found');
        return true;
      },
    );
  });
});
