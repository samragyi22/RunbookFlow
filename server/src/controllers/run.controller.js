import asyncHandler from '../utils/asyncHandler.js';
import * as runService from '../services/run.service.js';

export const startRun = asyncHandler(async (req, res) => {
  const { runbookId } = req.body;
  const userId = req.user._id;

  const result = await runService.startRun(userId, runbookId);
  res.status(201).json({ success: true, data: result });
});

export const listRuns = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, runbook, status, from, to } = req.query;

  const result = await runService.listRuns(req.user._id, { page, limit, runbook, status, from, to });
  res.status(200).json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
});

export const getRun = asyncHandler(async (req, res) => {
  const { id: runId } = req.params;

  const result = await runService.getRun(req.user._id, runId);
  res.status(200).json({ success: true, data: result });
});

export const resolveStep = asyncHandler(async (req, res) => {
  const { id, order } = req.params;
  const { status, note } = req.body;

  const result = await runService.resolveStep(req.user._id, id, Number(order), { status, note });
  res.status(200).json({ success: true, data: result });
});

export const completeRun = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await runService.completeRun(req.user._id, id);
  res.status(200).json({ success: true, data: result });
});

export const abortRun = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await runService.abortRun(req.user._id, id);
  res.status(200).json({ success: true, data: result });
});
