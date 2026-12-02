import mongoose from 'mongoose';
import { createApp } from '../src/app.js';

let conn = null;
const app = createApp();

export default async function handler(req, res) {
  if (!conn) {
    conn = await mongoose.connect(process.env.MONGO_URI);
  }
  return app(req, res);
}
