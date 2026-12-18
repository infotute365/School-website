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
  return g.__mongo.conn;
}

export default mongoose;
