import mongoose from 'mongoose';
import { createApp } from '../src/app.js';

const app = createApp();
let conn = null;
let dbError = null;

export default async function handler(req, res) {
  const needsDb = req.url.startsWith('/api/');

  if (needsDb && !conn && !dbError) {
    try {
      conn = await mongoose.connect(process.env.MONGO_URI);
    } catch (err) {
      dbError = err.message;
    }
  }

  if (needsDb && dbError) {
    return res.status(503).json({
      error: 'Database not configured on this deployment',
      detail: 'This instance runs without MONGO_URI, so the data endpoints are unavailable. Run it locally with a MongoDB instance to exercise them.'
    });
  }

  return app(req, res);
}
