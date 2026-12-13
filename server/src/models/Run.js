import mongoose from 'mongoose';

const RUN_STATUSES = ['in_progress', 'completed', 'aborted'];
const STEP_STATUSES = ['pending', 'done', 'skipped'];

const stepResultSchema = new mongoose.Schema(
  {
    order: {
      type: Number,
      required: [true, 'Step order is required'],
      min: [1, 'Step order must start at 1'],
    },
    title: {
      type: String,
      required: [true, 'Step title is required'],
      trim: true,
      maxlength: [200, 'Step title cannot exceed 200 characters'],
    },
    instructions: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Step instructions cannot exceed 2000 characters'],
    },
    command: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Step command cannot exceed 1000 characters'],
    },
    status: {
      type: String,
      enum: { values: STEP_STATUSES, message: 'Step status must be one of: pending, done, skipped' },
      default: 'pending',
    },
    completedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    startedAt: {
      type: Date,
    },
    completedAt: {
      type: Date,
    },
    durationSec: {
      type: Number,
      min: [0, 'Duration cannot be negative'],
    },
    note: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Note cannot exceed 2000 characters'],
    },
  },
  { _id: false }
);

const runSchema = new mongoose.Schema(
  {
    runbook: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Runbook',
      required: [true, 'Runbook is required'],
    },
    runbookTitle: {
      type: String,
      required: [true, 'Runbook title snapshot is required'],
      trim: true,
      maxlength: [120, 'Runbook title cannot exceed 120 characters'],
    },
    startedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Run starter is required'],
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: RUN_STATUSES,
        message: 'Status must be one of: in_progress, completed, aborted',
      },
      default: 'in_progress',
      index: true,
    },
    startedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    completedAt: {
      type: Date,
    },
    totalDurationSec: {
      type: Number,
      min: [0, 'Total duration cannot be negative'],
    },
    stepResults: {
      type: [stepResultSchema],
      default: [],
    },
  },
  { timestamps: true }
);

runSchema.index({ runbook: 1, startedAt: -1 });

const Run = mongoose.model('Run', runSchema);

export default Run;
