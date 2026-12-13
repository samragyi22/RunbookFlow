import { Router } from 'express';
import { body, param, query } from 'express-validator';
import validate from '../middleware/validate.js';
import protect from '../middleware/auth.js';
import * as runController from '../controllers/run.controller.js';

const router = Router();

const idParam = param('id').isMongoId().withMessage('Invalid run id');

const startRunBodyRules = [
  body('runbookId').isMongoId().withMessage('runbookId must be a valid id'),
];

const listRules = [
  query('runbook').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid runbook id'),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(['in_progress', 'completed', 'aborted'])
    .withMessage('Status must be one of: in_progress, completed, aborted'),
  query('from').optional({ values: 'falsy' }).isISO8601().withMessage('from must be a valid ISO date'),
  query('to').optional({ values: 'falsy' }).isISO8601().withMessage('to must be a valid ISO date'),
  query('page').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional({ values: 'falsy' }).isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
];

const resolveStepRules = [
  param('order').isInt({ min: 1 }).withMessage('Step order must be a positive integer'),
  body('status')
    .optional({ values: 'falsy' })
    .isIn(['done', 'skipped'])
    .withMessage('Step status must be done or skipped'),
  body('note')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Note cannot exceed 2000 characters'),
];

const noBodyCompleteRules = [idParam];

router.use(protect);

router.post('/', validate(startRunBodyRules), runController.startRun);

router.get('/', validate(listRules), runController.listRuns);

router.get('/:id', validate([idParam]), runController.getRun);

router.patch(
  '/:id/steps/:order',
  validate([idParam, ...resolveStepRules]),
  runController.resolveStep
);

router.patch('/:id/complete', validate(noBodyCompleteRules), runController.completeRun);

router.patch('/:id/abort', validate(noBodyCompleteRules), runController.abortRun);

export default router;
