import { ActivityLog } from '@/models/index.js';

export async function logActivity({ user, action, resource, docId, summary, ip }) {
  try {
    await ActivityLog.create({
      user: user?.id, userName: user?.name || 'System', action, resource,
      docId: docId ? String(docId) : undefined, summary: String(summary || '').slice(0, 300), ip,
    });
  } catch (e) {
    console.error('[audit] failed to write log:', e.message);
  }
}
