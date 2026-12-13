import mongoose from 'mongoose';

export const SEVERITIES = ['low', 'medium', 'high', 'critical'];

const stepSchema = new mongoose.Schema(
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
  },
  { _id: false }
);

const runbookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    severity: {
      type: String,
      enum: { values: SEVERITIES, message: 'Severity must be one of: low, medium, high, critical' },
      default: 'medium',
    },
    tags: {
      type: [String],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Runbook owner is required'],
      index: true,
    },
    steps: {
      type: [stepSchema],
      default: [],
    },
  },
  { timestamps: true }
);

runbookSchema.index({ tags: 1 });

runbookSchema.pre('validate', function validateSteps(next) {
  const steps = this.steps || [];

  if (steps.length === 0) {
    this.invalidate('steps', 'A runbook must contain at least one step');
    return next();
  }

  const isSequential = steps.every((step, index) => step.order === index + 1);
  if (!isSequential) {
    this.invalidate('steps', 'Step orders must be sequential starting at 1');
  }

  return next();
});

const Runbook = mongoose.model('Runbook', runbookSchema);

export default Runbook;
