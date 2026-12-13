import { Router } from 'express';
import { body, param, query } from 'express-validator';
import validate from '../middleware/validate.js';
import protect from '../middleware/auth.js';
import { SEVERITIES } from '../models/Runbook.js';
import * as runbookController from '../controllers/runbook.controller.js';

const router = Router();

router.use(protect);

const idParam = param('id').isMongoId().withMessage('Invalid runbook id');

const stepRules = [
  body('steps').isArray({ min: 1 }).withMessage('A runbook requires at least one step'),
  body('steps.*.title').trim().notEmpty().withMessage('Each step requires a title'),
  body('steps.*.instructions').optional({ values: 'falsy' }).isString().withMessage('Step instructions must be text'),
  body('steps.*.command').optional({ values: 'falsy' }).isString().withMessage('Step command must be text'),
];

const runbookBodyRules = [
  body('title').trim().isLength({ min: 3, max: 120 }).withMessage('Title must be between 3 and 120 characters'),
  body('description').optional({ values: 'falsy' }).isString().withMessage('Description must be text').isLength({ max: 2000 }).withMessage('Description cannot exceed 2000 characters'),
  body('severity').optional({ values: 'falsy' }).isIn(SEVERITIES).withMessage(`Severity must be one of: ${SEVERITIES.join(', ')}`),
  body('tags').optional({ values: 'falsy' }).isArray().withMessage('Tags must be an array'),
  ...stepRules,
];

const listRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('severity').optional({ values: 'falsy' }).isIn(SEVERITIES).withMessage(`Severity must be one of: ${SEVERITIES.join(', ')}`),
];

router.get('/', validate(listRules), runbookController.listRunbooks);
router.post('/', validate(runbookBodyRules), runbookController.createRunbook);

// Run statistics for a single runbook (aggregated from the Run collection).
router.get('/:id/stats', validate([idParam]), runbookController.getRunbookStats);

router.get('/:id', validate([idParam]), runbookController.getRunbook);
router.put('/:id', validate([idParam, ...runbookBodyRules]), runbookController.updateRunbook);
router.delete('/:id', validate([idParam]), runbookController.deleteRunbook);
router.post('/:id/duplicate', validate([idParam]), runbookController.duplicateRunbook);

export default router;
