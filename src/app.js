import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import messageRoutes from './routes/messages.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(express.json({ limit: '10kb' }));

  app.get('/', (req, res) => res.json({
    name: 'Saraha anonymous messaging API',
    health: '/health',
    note: 'JSON API. The hosted instance may run without a database, in which case /api/* returns 503.',
    endpoints: ['/api/auth', '/api/users', '/api/messages']
  }));
  app.get('/health', (req, res) => res.json({ status: 'ok' }));
  // The hosted instance may run without a database. Connect lazily and answer
  // 503 on data routes instead of letting the function crash.
  app.use('/api', async (req, res, next) => {
    if (mongoose.connection.readyState === 1) return next();
    if (!process.env.MONGO_URI) {
      return res.status(503).json({
        error: 'Database not configured on this deployment',
        detail: 'This instance runs without MONGO_URI, so the data endpoints are unavailable. Run it locally with a MongoDB instance to exercise them.',
      });
    }
    try {
      await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
      return next();
    } catch (err) {
      return res.status(503).json({ error: 'Database unavailable', detail: err.message });
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/messages', messageRoutes);

  app.use((req, res) => res.status(404).json({ error: 'Not found' }));
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });
  return app;
}

// Vercel's Express preset imports the entry module and serves its default export.
const app = createApp();
export default app;
