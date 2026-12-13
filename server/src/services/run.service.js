import Runbook from '../models/Runbook.js';
import Run from '../models/Run.js';
import ApiError from '../utils/ApiError.js';

const RUN_STATUSES = ['in_progress', 'completed', 'aborted'];
const STEP_STATUSES = ['pending', 'done', 'skipped'];

const STATUSES_THAT_CAN_RESOLVE = ['in_progress'];
const STATUSES_THAT_CAN_COMPLETE = ['in_progress'];

function secondsBetween(start, end) {
  const ms = end.getTime() - start.getTime();
  return Math.floor(ms / 1000);
}

function findStepByOrder(run, order) {
  return run.stepResults.find((step) => step.order === order);
}

function getNextPendingStep(run) {
  return run.stepResults.find((step) => step.status === 'pending');
}

function allStepsResolved(run) {
  return run.stepResults.every((step) => step.status === 'done' || step.status === 'skipped');
}

function prepareRunSnapshot(runbook) {
  return {
    runbook: runbook._id,
    runbookTitle: runbook.title,
    stepResults: runbook.steps.map((step, index) => ({
      order: index + 1,
      title: step.title,
      instructions: step.instructions,
      command: step.command,
      status: 'pending',
    })),
  };
}

function validateRunCanModify(run, action) {
  if (run.status === 'completed') {
    throw ApiError.conflict(`Cannot ${action} a completed run`);
  }
  if (run.status === 'aborted') {
    throw ApiError.conflict(`Cannot ${action} an aborted run`);
  }
}

function validateStepCanResolve(run, order) {
  const step = findStepByOrder(run, order);
  if (!step) {
    throw ApiError.notFound(`Step ${order} not found`);
  }
  if (step.status === 'done' || step.status === 'skipped') {
    throw ApiError.conflict(`Step ${order} is already ${step.status} and cannot be changed`);
  }
  const nextPending = getNextPendingStep(run);
  if (nextPending && nextPending.order !== order) {
    throw ApiError.conflict(`Steps must be resolved in order. Resolve step ${nextPending.order} first`);
  }
  return step;
}

function applyStepResolution(run, order, status, note, userId, now) {
  const step = validateStepCanResolve(run, order);

  step.status = status;
  step.completedBy = userId;
  step.startedAt = step.startedAt || now;
  step.completedAt = now;
  step.durationSec = secondsBetween(step.startedAt, now);
  if (note) step.note = note;

  // Set next pending step's startedAt to this step's completedAt
  const nextPending = getNextPendingStep(run);
  if (nextPending) {
    nextPending.startedAt = now;
  }
}

function applyRunCompletion(run, now) {
  if (!allStepsResolved(run)) {
    const pendingSteps = run.stepResults.filter((s) => s.status === 'pending');
    throw ApiError.conflict(
      `Cannot complete run: ${pendingSteps.length} step(s) still pending`
    );
  }
  run.status = 'completed';
  run.completedAt = now;
  run.totalDurationSec = secondsBetween(run.startedAt, now);
}

function applyRunAbort(run, now) {
  run.status = 'aborted';
  run.completedAt = now;
  run.totalDurationSec = secondsBetween(run.startedAt, now);
}

function buildListFilter(userId, { runbook, status, from, to }) {
  const filter = { startedBy: userId };

  if (runbook) filter.runbook = runbook;
  if (status) filter.status = status;
  if (from || to) {
    filter.startedAt = {};
    if (from) filter.startedAt.$gte = from;
    if (to) filter.startedAt.$lte = to;
  }
  return filter;
}

export const startRun = async (userId, runbookId) => {
  // Scope by owner so another user's runbook id is indistinguishable from a
  // nonexistent one (404), revealing nothing about runbooks we don't own.
  const runbook = await Runbook.findOne({ _id: runbookId, createdBy: userId });
  if (!runbook) {
    throw ApiError.notFound('Runbook not found');
  }

  const snapshot = prepareRunSnapshot(runbook);
  const startedAt = new Date();
  if (snapshot.stepResults[0]) {
    snapshot.stepResults[0].startedAt = startedAt;
  }
  const run = await Run.create({
    ...snapshot,
    startedBy: userId,
    startedAt,
  });

  return run.populate('startedBy', 'name _id');
};

export const listRuns = async (
  userId,
  { page = 1, limit = 10, runbook, status, from, to },
) => {
  const parsedPage = Number(page) || 1;
  const parsedLimit = Number(limit) || 10;
  const filter = buildListFilter(userId, { runbook, status, from, to });
  const skip = (parsedPage - 1) * parsedLimit;

  const [items, total] = await Promise.all([
    Run.find(filter)
      .populate('startedBy', 'name _id')
      .populate('completedBy', 'name _id')
      .populate('stepResults.completedBy', 'name _id')
      .sort({ startedAt: -1 })
      .skip(skip)
      .limit(parsedLimit),
    Run.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: parsedPage,
      limit: parsedLimit,
      total,
      pages: Math.ceil(total / parsedLimit) || 0,
    },
  };
};

export const getRun = async (userId, runId) => {
  const run = await Run.findOne({ _id: runId, startedBy: userId })
    .populate('startedBy', 'name _id')
    .populate('completedBy', 'name _id')
    .populate('stepResults.completedBy', 'name _id');
  if (!run) {
    throw ApiError.notFound('Run not found');
  }
  return run;
};

export const resolveStep = async (userId, runId, order, { status = 'done', note = '' }) => {
  const run = await Run.findOne({ _id: runId, startedBy: userId });
  if (!run) {
    throw ApiError.notFound('Run not found');
  }

  validateRunCanModify(run, 'resolve step');

  const now = new Date();
  applyStepResolution(run, order, status, note, userId, now);

  await run.save();

  return run.populate('startedBy', 'name _id').populate('completedBy', 'name _id');
};

export const completeRun = async (userId, runId) => {
  const run = await Run.findOne({ _id: runId, startedBy: userId });
  if (!run) {
    throw ApiError.notFound('Run not found');
  }

  validateRunCanModify(run, 'complete');

  const now = new Date();
  applyRunCompletion(run, now);

  await run.save();

  return run.populate('startedBy', 'name _id').populate('completedBy', 'name _id');
};

export const abortRun = async (userId, runId) => {
  const run = await Run.findOne({ _id: runId, startedBy: userId });
  if (!run) {
    throw ApiError.notFound('Run not found');
  }

  validateRunCanModify(run, 'abort');

  const now = new Date();
  applyRunAbort(run, now);

  await run.save();

  return run.populate('startedBy', 'name _id').populate('completedBy', 'name _id');
};

export { secondsBetween, findStepByOrder, getNextPendingStep, allStepsResolved, prepareRunSnapshot, validateRunCanModify, validateStepCanResolve, applyStepResolution, applyRunCompletion, applyRunAbort, buildListFilter };