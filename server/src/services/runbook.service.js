import ApiError from '../utils/ApiError.js';
import Runbook from '../models/Runbook.js';
import Run from '../models/Run.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeTags = (tags = []) =>
  [...new Set(tags.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean))];

const normalizeSteps = (steps = []) =>
  steps.map((step, index) => ({
    order: index + 1,
    title: step.title,
    instructions: step.instructions || '',
    command: step.command || '',
  }));

const buildFilter = (userId, { search, severity, tag }) => {
  const filter = { createdBy: userId };

  if (severity) {
    filter.severity = severity;
  }

  if (tag) {
    filter.tags = String(tag).trim().toLowerCase();
  }

  if (search) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { tags: regex }];
  }

  return filter;
};

export const createRunbook = async (userId, payload) =>
  Runbook.create({
    title: payload.title,
    description: payload.description || '',
    severity: payload.severity || 'medium',
    tags: normalizeTags(payload.tags),
    createdBy: userId,
    steps: normalizeSteps(payload.steps),
  });

export const listRunbooks = async (userId, { page, limit, search, severity, tag }) => {
  const filter = buildFilter(userId, { search, severity, tag });
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Runbook.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Runbook.countDocuments(filter),
  ]);

  return { items, total };
};

export const getRunbook = async (userId, runbookId) => {
  const runbook = await Runbook.findOne({ _id: runbookId, createdBy: userId });
  if (!runbook) {
    throw ApiError.notFound('Runbook not found');
  }
  return runbook;
};

export const updateRunbook = async (userId, runbookId, payload) => {
  const runbook = await getRunbook(userId, runbookId);

  runbook.title = payload.title;
  runbook.description = payload.description || '';
  runbook.severity = payload.severity || 'medium';
  runbook.tags = normalizeTags(payload.tags);
  runbook.steps = normalizeSteps(payload.steps);

  await runbook.save();
  return runbook;
};

export const deleteRunbook = async (userId, runbookId) => {
  const runbook = await getRunbook(userId, runbookId);
  await runbook.deleteOne();
};

export const duplicateRunbook = async (userId, runbookId) => {
  const source = await getRunbook(userId, runbookId);

  return Runbook.create({
    title: `${source.title} (Copy)`.slice(0, 120),
    description: source.description,
    severity: source.severity,
    tags: [...source.tags],
    createdBy: userId,
    steps: source.steps.map((step, index) => ({
      order: index + 1,
      title: step.title,
      instructions: step.instructions,
      command: step.command,
    })),
  });
};

const round = (value) => Math.round(value ?? 0);

const toStepSummary = (step) => ({
  order: step._id,
  title: step.title,
});

export const getRunbookStats = async (userId, runbookId) => {
  const runbook = await getRunbook(userId, runbookId);

  const [facets] = await Run.aggregate([
    { $match: { runbook: runbook._id } },
    {
      $facet: {
        totals: [{ $group: { _id: null, totalRuns: { $sum: 1 } } }],
        completed: [
          { $match: { status: 'completed' } },
          {
            $group: {
              _id: null,
              completedRuns: { $sum: 1 },
              avgDurationSec: { $avg: '$totalDurationSec' },
            },
          },
        ],
        slowestStep: [
          { $unwind: '$stepResults' },
          { $match: { 'stepResults.status': 'done', 'stepResults.durationSec': { $ne: null } } },
          {
            $group: {
              _id: '$stepResults.order',
              title: { $first: '$stepResults.title' },
              avgDurationSec: { $avg: '$stepResults.durationSec' },
            },
          },
          { $sort: { avgDurationSec: -1, _id: 1 } },
          { $limit: 1 },
        ],
        mostSkippedStep: [
          { $unwind: '$stepResults' },
          { $match: { 'stepResults.status': 'skipped' } },
          {
            $group: {
              _id: '$stepResults.order',
              title: { $first: '$stepResults.title' },
              skipCount: { $sum: 1 },
            },
          },
          { $sort: { skipCount: -1, _id: 1 } },
          { $limit: 1 },
        ],
      },
    },
  ]);

  const totals = facets?.totals?.[0];
  const completed = facets?.completed?.[0];
  const slowest = facets?.slowestStep?.[0];
  const mostSkipped = facets?.mostSkippedStep?.[0];

  return {
    totalRuns: totals?.totalRuns ?? 0,
    completedRuns: completed?.completedRuns ?? 0,
    avgDurationSec: round(completed?.avgDurationSec),
    slowestStep: slowest
      ? { ...toStepSummary(slowest), avgDurationSec: round(slowest.avgDurationSec) }
      : null,
    mostSkippedStep: mostSkipped
      ? { ...toStepSummary(mostSkipped), skipCount: mostSkipped.skipCount }
      : null,
  };
};
