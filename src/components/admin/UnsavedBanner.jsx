import { AlertCircle } from 'lucide-react';

export function UnsavedBanner({ dirty, message = 'You have unsaved changes.' }) {
  if (!dirty) return null;

  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-xl border border-gold-500/50 bg-gold-500/12 px-4 py-2.5 text-xs font-semibold text-navy-900"
    >
      <AlertCircle className="h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
