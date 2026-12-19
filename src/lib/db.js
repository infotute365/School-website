import mongoose from 'mongoose';
import { env } from './env.js';

const g = globalThis;
g.__mongo ||= { conn: null, promise: null };

export async function connectDB() {
  if (g.__mongo.conn) return g.__mongo.conn;
  if (!g.__mongo.promise) {
    mongoose.set('strictQuery', true);
    g.__mongo.promise = mongoose
      .connect(env.MONGODB_URI, { bufferCommands: false, serverSelectionTimeoutMS: 8000 })
      .catch((e) => {
        g.__mongo.promise = null;
        throw e;
      });
  }
  g.__mongo.conn = await g.__mongo.promise;
  if (!g.__leadersChecked) {
    g.__leadersChecked = true;
    try { await (await import('./leaders.js')).migrateLegacyLeaders(); } catch (e) { g.__leadersChecked = false; console.error('[leaders] migration skipped:', e.message); }
  }
  return g.__mongo.conn;
}

export default mongoose;
