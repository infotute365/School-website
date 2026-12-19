// One-time migration: the former fixed Chairman / Principal messages become entries of the dynamic "Leadership messages" list.
// Relative imports only (called from db.js). Safe to run repeatedly: a marker document makes it run once per database.
import { Leader, ChairmanMessage, PrincipalMessage, Counter } from '../models/index.js';

export async function migrateLegacyLeaders() {
  if (await Counter.exists({ key: 'leaders-migrated' })) return;
  if ((await Leader.estimatedDocumentCount()) === 0) {
    const [chairman, principal] = await Promise.all([
      ChairmanMessage.findOne().sort({ updatedAt: -1 }).lean(),
      PrincipalMessage.findOne().sort({ updatedAt: -1 }).lean(),
    ]);
    const rows = [[chairman, 'chairman', 'Chairman', 0], [principal, 'principal', 'Principal', 1]].filter(([d]) => d);
    for (const [d, slug, role, order] of rows) {
      await Leader.create({ name: d.name, slug, designation: d.designation || role, photo: d.photo || '', message: d.message, order, published: d.published !== false, showOnHome: true });
    }
  }
  await Counter.updateOne({ key: 'leaders-migrated' }, { $setOnInsert: { key: 'leaders-migrated', seq: 1 } }, { upsert: true });
}
