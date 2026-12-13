import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import connectDB from '../src/config/db.js';
import User from '../src/models/User.js';
import Runbook from '../src/models/Runbook.js';
import Run from '../src/models/Run.js';

const DEMO_USER = {
  name: 'Demo Responder',
  email: 'demo@runbookflow.dev',
  password: 'Demo@1234',
};

const SALT_ROUNDS = 10;
const HOUR_MS = 60 * 60 * 1000;

const RUNBOOKS = [
  {
    title: 'Production API returning 5xx',
    description: 'Triage a spike of 5xx responses from the public API and restore service.',
    severity: 'critical',
    tags: ['api', 'production', '5xx'],
    steps: [
      {
        title: 'Confirm the alert is real',
        instructions: 'Check that the error rate is elevated across more than one pod before paging the team.',
        command: 'kubectl get pods -n production -l app=api',
      },
      {
        title: 'Check recent deployments',
        instructions: 'Rule out a bad release by looking at the rollout history for the last 30 minutes.',
        command: 'kubectl rollout history deployment/api -n production',
      },
      {
        title: 'Inspect API error logs',
        instructions: 'Look for a recurring stack trace or upstream timeout in the error stream.',
        command: 'kubectl logs -n production deploy/api --since=15m --tail=200 | grep -iE "error|5xx"',
      },
      {
        title: 'Check database connectivity',
        instructions: 'Confirm the connection pool is not saturated and queries are not queuing.',
        command: 'psql "$DATABASE_URL" -c "select count(*), state from pg_stat_activity group by state;"',
      },
      {
        title: 'Verify upstream dependencies',
        instructions: 'Probe the payments and identity health endpoints that the API depends on.',
        command: 'curl -s -o /dev/null -w "%{http_code}\\n" https://payments.internal/health',
      },
    ],
  },
  {
    title: 'Database CPU spike',
    description: 'Investigate sustained CPU saturation on the primary Postgres instance and reclaim headroom.',
    severity: 'high',
    tags: ['database', 'performance', 'postgres'],
    steps: [
      {
        title: 'Confirm sustained CPU saturation',
        instructions: 'Check that CPU has stayed above 85% for more than 10 minutes rather than a short burst.',
        command: 'kubectl top pods -n data --sort-by=cpu',
      },
      {
        title: 'Identify the top CPU queries',
        instructions: 'List the longest running active queries and note their PIDs.',
        command:
          'psql "$DATABASE_URL" -c "select pid, now() - query_start as runtime, query from pg_stat_activity where state = \'active\' order by runtime desc limit 10;"',
      },
      {
        title: 'Check for missing indexes',
        instructions: 'Look at sequential scans on the largest tables before changing anything.',
        command:
          'psql "$DATABASE_URL" -c "select relname, seq_scan, idx_scan from pg_stat_user_tables order by seq_scan desc limit 10;"',
      },
      {
        title: 'Terminate the offending session',
        instructions: 'Only kill a session once the query has been captured for the postmortem.',
        command: 'psql "$DATABASE_URL" -c "select pg_terminate_backend(48213);"',
      },
      {
        title: 'Scale read replicas',
        instructions: 'Move analytical traffic off the primary by adding a replica.',
        command: 'kubectl scale statefulset/postgres-replica -n data --replicas=4',
      },
    ],
  },
  {
    title: 'Failed deployment rollback',
    description: 'Roll back a failed production deployment and confirm the service has recovered.',
    severity: 'high',
    tags: ['deploy', 'rollback', 'kubernetes'],
    steps: [
      {
        title: 'Freeze new deploys',
        instructions: 'Pause the rollout so no other release can land while you work.',
        command: 'kubectl rollout pause deployment/api -n production',
      },
      {
        title: 'Identify the failing revision',
        instructions: 'Find the revision that was rolled out just before the incident started.',
        command: 'kubectl rollout history deployment/api -n production',
      },
      {
        title: 'Roll back to the previous revision',
        instructions: 'Undo the faulty rollout and capture the command output in the incident channel.',
        command: 'kubectl rollout undo deployment/api -n production',
      },
      {
        title: 'Verify the rollout completed',
        instructions: 'Wait for the rollout to finish and confirm all pods report ready.',
        command: 'kubectl rollout status deployment/api -n production --timeout=180s',
      },
      {
        title: 'Confirm error rate recovered',
        instructions: 'Compare the 5xx rate from the last 5 minutes against the pre-deploy baseline.',
        command: 'curl -s https://api.example.com/internal/metrics | grep http_requests_total',
      },
      {
        title: 'Run the smoke test suite',
        instructions: 'Exercise the critical checkout path before unfreezing deploys.',
        command: 'npx playwright test tests/smoke --reporter=line',
      },
    ],
  },
];

// One entry per step of the referenced runbook: status, duration and an optional note.
const RUN_SPECS = [
  {
    runbookIndex: 0,
    startedHoursAgo: 3,
    steps: [
      { status: 'done', durationSec: 95 },
      { status: 'done', durationSec: 60, note: 'Revision 41 shipped 12 minutes before the alert.' },
      { status: 'done', durationSec: 45 },
      { status: 'done', durationSec: 150, note: 'Connection pool was at 92% of the configured maximum.' },
      {
        status: 'skipped',
        durationSec: 0,
        note: 'Payments health endpoint is owned by another team; the public status page was already green.',
      },
    ],
  },
  {
    runbookIndex: 0,
    startedHoursAgo: 26,
    steps: [
      { status: 'done', durationSec: 120 },
      { status: 'done', durationSec: 75 },
      { status: 'done', durationSec: 60, note: 'Errors traced to a timeout against the identity service.' },
      { status: 'done', durationSec: 90 },
      {
        status: 'skipped',
        durationSec: 0,
        note: 'Skipped after the identity service self-recovered; dependency dashboard was green.',
      },
    ],
  },
  {
    runbookIndex: 1,
    startedHoursAgo: 9,
    steps: [
      { status: 'done', durationSec: 80 },
      { status: 'done', durationSec: 225, note: 'An unindexed report query was the main CPU consumer.' },
      { status: 'done', durationSec: 140 },
      { status: 'done', durationSec: 55, note: 'Terminated a single long-running analytics session (pid 48213).' },
      {
        status: 'skipped',
        durationSec: 0,
        note: 'Read replicas were already at 4 and CPU settled after the session was terminated.',
      },
    ],
  },
  {
    runbookIndex: 1,
    startedHoursAgo: 52,
    steps: [
      { status: 'done', durationSec: 110 },
      { status: 'done', durationSec: 180 },
      { status: 'done', durationSec: 95, note: 'Added a composite index on (account_id, created_at).' },
      { status: 'done', durationSec: 45 },
      { status: 'done', durationSec: 60, note: 'Scaled replicas to 5 to absorb the nightly batch.' },
    ],
  },
  {
    runbookIndex: 2,
    startedHoursAgo: 120,
    steps: [
      { status: 'done', durationSec: 40 },
      { status: 'done', durationSec: 55, note: 'Revision 42 removed the cache warm-up step.' },
      { status: 'done', durationSec: 90, note: 'Rolled back from revision 42 to revision 41.' },
      { status: 'done', durationSec: 180, note: 'Rollout completed in just under 3 minutes.' },
      { status: 'done', durationSec: 60, note: '5xx rate returned to the pre-deploy baseline.' },
      {
        status: 'skipped',
        durationSec: 0,
        note: 'Smoke suite was run manually; formal follow-up logged in the incident channel instead.',
      },
    ],
  },
];

const buildRun = (runbook, user, spec) => {
  let cursor = Date.now() - spec.startedHoursAgo * HOUR_MS;
  const startedAt = new Date(cursor);

  const stepResults = runbook.steps.map((step, index) => {
    const detail = spec.steps[index] || { status: 'done', durationSec: 30 };
    const stepStartedAt = new Date(cursor);
    cursor += detail.durationSec * 1000;
    const stepCompletedAt = new Date(cursor);

    return {
      order: step.order,
      title: step.title,
      instructions: step.instructions,
      command: step.command,
      status: detail.status,
      completedBy: detail.status === 'pending' ? null : user._id,
      startedAt: stepStartedAt,
      completedAt: stepCompletedAt,
      durationSec: detail.durationSec,
      note: detail.note || '',
    };
  });

  return {
    runbook: runbook._id,
    runbookTitle: runbook.title,
    startedBy: user._id,
    status: 'completed',
    startedAt,
    completedAt: new Date(cursor),
    totalDurationSec: stepResults.reduce((total, step) => total + step.durationSec, 0),
    stepResults,
  };
};

const clearDemoData = async () => {
  const existing = await User.findOne({ email: DEMO_USER.email });
  if (!existing) return;

  await Run.deleteMany({ startedBy: existing._id });
  await Runbook.deleteMany({ createdBy: existing._id });
  await User.deleteOne({ _id: existing._id });
};

const seed = async () => {
  await connectDB();
  await clearDemoData();

  const passwordHash = await bcrypt.hash(DEMO_USER.password, SALT_ROUNDS);
  const user = await User.create({
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    passwordHash,
  });

  const runbooks = [];
  for (const definition of RUNBOOKS) {
    runbooks.push(
      await Runbook.create({
        ...definition,
        createdBy: user._id,
        steps: definition.steps.map((step, index) => ({ ...step, order: index + 1 })),
      })
    );
  }

  const runs = RUN_SPECS.map((spec) => buildRun(runbooks[spec.runbookIndex], user, spec));
  await Run.insertMany(runs);

  console.log(`Seeded demo account: ${DEMO_USER.email} / ${DEMO_USER.password}`);
  console.log(`Created ${runbooks.length} runbooks and ${runs.length} completed runs.`);
};

seed()
  .then(() => mongoose.disconnect())
  .catch(async (error) => {
    console.error(`Seed failed: ${error.message}`);
    await mongoose.disconnect();
    process.exitCode = 1;
  });
