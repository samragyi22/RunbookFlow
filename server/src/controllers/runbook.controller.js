import asyncHandler from '../utils/asyncHandler.js';
import * as runbookService from '../services/runbook.service.js';

export const createRunbook = asyncHandler(async (req, res) => {
  const runbook = await runbookService.createRunbook(req.user._id, req.body);
  res.status(201).json({ success: true, data: runbook });
});

export const listRunbooks = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;

  const { items, total } = await runbookService.listRunbooks(req.user._id, {
    page,
    limit,
    search: req.query.search,
    severity: req.query.severity,
    tag: req.query.tag,
  });

  res.status(200).json({
    success: true,
    data: items,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 0,
    },
  });
});

export const getRunbook = asyncHandler(async (req, res) => {
  const runbook = await runbookService.getRunbook(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: runbook });
});

export const updateRunbook = asyncHandler(async (req, res) => {
  const runbook = await runbookService.updateRunbook(req.user._id, req.params.id, req.body);
  res.status(200).json({ success: true, data: runbook });
});

export const deleteRunbook = asyncHandler(async (req, res) => {
  await runbookService.deleteRunbook(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: { _id: req.params.id } });
});

export const duplicateRunbook = asyncHandler(async (req, res) => {
  const runbook = await runbookService.duplicateRunbook(req.user._id, req.params.id);
  res.status(201).json({ success: true, data: runbook });
});

export const getRunbookStats = asyncHandler(async (req, res) => {
  const stats = await runbookService.getRunbookStats(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: stats });
});
