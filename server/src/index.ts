import express from 'express';
import cors from 'cors';
import path from 'path';
import sourcesRouter from './routes/sources';
import reportsRouter from './routes/reports';
import clustersRouter from './routes/clusters';
import workersRouter from './routes/workers';
import authorityRouter from './routes/authority';
import docsRouter from './routes/docs';
import authRouter from './routes/auth';
import intelligenceRouter from './routes/intelligence';
import { authenticateToken } from './auth';

const app = express();
const PORT = process.env.PORT || 5000;

const corsOrigin =
  process.env.CORS_ORIGIN?.split(',').map((o) => o.trim()).filter(Boolean) ??
  (process.env.NODE_ENV === 'production' ? false : 'http://localhost:5173');

// Middlewares
app.use(cors({ origin: corsOrigin }));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Global authentication parser
app.use(authenticateToken);

// Request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (!req.url.startsWith('/api/docs')) {
      console.log(`[${req.method}] ${req.url} -> ${res.statusCode} (${duration}ms)`);
    }
  });
  next();
});

// Mount API routes
app.use('/api/auth', authRouter);
app.use('/api/intelligence', intelligenceRouter);
app.use('/api/sources', sourcesRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/clusters', clustersRouter);
app.use('/api/workers', workersRouter);
app.use('/api/authority', authorityRouter);
app.use('/api/docs', docsRouter);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    platform: 'JalSentry Community Water Quality Platform',
    version: '1.0.0',
    sihYear: 2026,
    problemStatement: 54,
    timestamp: new Date().toISOString(),
  });
});

// Serve frontend static files if built
const clientDist = path.join(__dirname, '../../client/dist');
app.use(express.static(clientDist));
app.get('*', (req, res, next) => {
  if (req.url.startsWith('/api')) {
    return next();
  }
  const indexPath = path.join(clientDist, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      res.status(404).send('Not Found');
    }
  });
});

app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🛡️  JalSentry SIH 2026 Engine running on port ${PORT}`);
  console.log(`📡 Healthcheck: http://localhost:${PORT}/api/health`);
  console.log(`📚 API Docs:    http://localhost:${PORT}/api/docs`);
  console.log(`🔐 Auth API:    http://localhost:${PORT}/api/auth/login`);
  console.log(`🧠 Intelligence: http://localhost:${PORT}/api/intelligence/resources`);
  console.log(`======================================================\n`);
});

export default app;
