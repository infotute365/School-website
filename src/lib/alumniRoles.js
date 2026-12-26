// Alumni association roles: the list is editable in Settings → General (one role per line, highest rank first).
export const DEFAULT_ALUMNI_ROLES = 'President\nVice President\nSecretary\nJoint Secretary\nTreasurer\nExecutive Member\nMember\nAssociate\nPatron / Honorary';

export function parseRoles(text) {
  const seen = new Set();
  return String(text ?? DEFAULT_ALUMNI_ROLES).split(/\r?\n/).map((x) => x.trim().slice(0, 40)).filter((x) => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase())).slice(0, 30);
}
/** Badge colour family from the role name (works for renamed roles too). */
export function roleTone(role = '') {
  const r = role.toLowerCase();
  if (/president|chair/.test(r)) return 'gold';
  if (/secretary|treasurer/.test(r)) return 'navy';
  if (/patron|honorary|advisor|mentor/.test(r)) return 'maroon';
  if (/associate/.test(r)) return 'purple';
  return 'green';
}
export const ROLE_BADGE = { gold: 'bg-[#b7791f]', navy: 'bg-navy-800', maroon: 'bg-[#9b2c2c]', purple: 'bg-[#6b46c1]', green: 'bg-[#0e8a5f]' };
/** Sort key: position in the role list (unknown roles after known ones, no role last). */
export function roleRank(role, roles) { if (!role) return 999; const i = roles.findIndex((x) => x.toLowerCase() === role.toLowerCase()); return i < 0 ? 500 : i; }
