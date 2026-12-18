// Create (or reset) an admin user:  npm run create-admin -- --email you@school.org --name "Your Name" [--role super_admin|admin|content_editor|admission_manager]
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { AdminUser, Role } from '../src/models/index.js';
import { DEFAULT_ROLES } from '../src/lib/permissions.js';

for (const f of ['.env.local', '.env']) {
  if (fs.existsSync(f)) for (const l of fs.readFileSync(f, 'utf8').split('\n')) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
}
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : undefined; };
const email = (arg('email') || '').toLowerCase().trim();
const role = arg('role') || 'super_admin';
if (!process.env.MONGODB_URI || !/^\S+@\S+\.\S+$/.test(email)) { console.error('Usage: npm run create-admin -- --email you@school.org [--name "Name"] [--role super_admin]  (MONGODB_URI must be set)'); process.exit(1); }
await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
for (const [key, r] of Object.entries(DEFAULT_ROLES)) await Role.updateOne({ key }, { $setOnInsert: { key, name: r.name, description: r.description, permissions: r.permissions, system: true } }, { upsert: true });
if (!(await Role.exists({ key: role }))) { console.error('Unknown role: ' + role); process.exit(1); }
const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url') + '7a';
const passwordHash = await bcrypt.hash(password, 12);
const existing = await AdminUser.findOne({ email });
if (existing) { existing.passwordHash = passwordHash; existing.mustChangePassword = true; existing.active = true; existing.failedAttempts = 0; existing.lockUntil = undefined; existing.tokenVersion += 1; existing.role = role; await existing.save(); }
else await AdminUser.create({ name: arg('name') || 'Administrator', email, passwordHash, role, mustChangePassword: true });
console.log(`${existing ? 'Password reset for' : 'Created'} ${email} (${role}).\nTemporary password: ${password}\nYou will be asked to change it at first sign-in.`);
await mongoose.disconnect();
