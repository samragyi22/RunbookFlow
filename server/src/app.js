import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env, isProduction } from './config/env.js';
import authRoutes from './routes/auth.routes.js';
import runbookRoutes from './routes/runbook.routes.js';
import runRoutes from './routes/run.routes.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(morgan(isProduction ? 'combined' : 'dev'));
app.use(
  rateLimit({
    windowMs: env.rateLimitWindowMs,
    max: env.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please try again later' },
  })
);

app.get('/api/health', (req, res) => {
  res.status(200).json({ success: true, data: { status: 'ok', uptime: process.uptime() } });
});

app.use('/api/auth', authRoutes);
app.use('/api/runbooks', runbookRoutes);
app.use('/api/runs', runRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
