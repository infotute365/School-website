'use client';
import { RESOURCES } from '@/lib/resources.js';
import { can } from '@/lib/permissions.js';
import { useEditor } from './EditorProvider.jsx';
import { cn } from '@/lib/utils.js';

// Small pencil shown on a record's card / page while Editing Mode is on. Parent must be position:relative.
export function EditRecord({ resource, id, className, label }) {
  const ed = useEditor();
  const cfg = RESOURCES[resource];
  if (!ed.editMode || !cfg || !can(ed.me, cfg.module)) return null;
  return (
    <button
      type="button" data-edit-ui
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); ed.openPanel({ kind: 'record', resource, id }); }}
      className={cn('absolute right-2 top-2 z-20 rounded-full bg-gold-400 px-3 py-1.5 text-xs font-bold text-navy-950 shadow-lg ring-2 ring-white transition hover:bg-gold-300', className)}
      aria-label={`Edit ${cfg.label}`}
    >✎ {label || 'Edit'}</button>
  );
}

export function AddRecord({ resource, label, className }) {
  const ed = useEditor();
  const cfg = RESOURCES[resource];
  if (!ed.editMode || !cfg || !can(ed.me, cfg.module)) return null;
  return (
    <button type="button" data-edit-ui onClick={() => ed.openPanel({ kind: 'record', resource, id: null })} className={cn('btn btn-gold btn-sm', className)}>
      ＋ {label || `Add ${cfg.label.toLowerCase()}`}
    </button>
  );
}

// Opens a settings group (menu, footer, contact…) in the side panel
export function EditSettings({ group, label, className }) {
  const ed = useEditor();
  if (!ed.editMode || !can(ed.me, 'settings')) return null;
  return (
    <button type="button" data-edit-ui onClick={(e) => { e.preventDefault(); e.stopPropagation(); ed.openPanel({ kind: 'settings', group }); }} className={cn('rounded-full bg-gold-400 px-3 py-1 text-xs font-bold text-navy-950 shadow ring-2 ring-white hover:bg-gold-300', className)}>
      ✎ {label}
    </button>
  );
}
