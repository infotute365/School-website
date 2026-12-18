// Writes a gzip JSON backup of all collections:  npm run backup   (cron-friendly). Also back up the uploads folder!
import mongoose from 'mongoose';
import fs from 'node:fs';
import { writeBackupFile } from '../src/lib/backup.js';
for (const f of ['.env.local', '.env']) {
  if (fs.existsSync(f)) for (const l of fs.readFileSync(f, 'utf8').split('\n')) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
}
if (!process.env.MONGODB_URI) { console.error('MONGODB_URI is not set.'); process.exit(1); }
await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
const r = await writeBackupFile(process.env.BACKUP_DIR || './backups', Number(process.env.BACKUP_KEEP || 14));
console.log('Backup written:', r.file, r.counts);
await mongoose.disconnect();
