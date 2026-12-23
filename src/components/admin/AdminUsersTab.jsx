import { useState } from 'react';
import { KeyRound, ShieldAlert, ShieldCheck, Trash2, UserCheck, UserPlus, UserX } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { ConfirmDialog } from './ConfirmDialog';

const ROLE_OPTIONS = [
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'admin', label: 'Admin' },
  { value: 'content_manager', label: 'Content Manager' },
  { value: 'enquiry_manager', label: 'Enquiry Manager' },
];

export function AdminUsersTab({
  currentUserId,
  role,
  users,
  onAddUserByEmail,
  onUpdateUser,
  onRemoveUser,
  onNotify,
}) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [newRole, setNewRole] = useState('content_manager');
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  if (role !== 'super_admin') {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-xl font-bold text-red-900">
          Super Admin access required
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-red-800">
          Only Super Admins can view, add, update roles, deactivate, reset passwords for, or
          remove administrators. This is strictly enforced by PostgreSQL Row Level Security.
        </p>
      </div>
    );
  }

  const handleAdd = async (event) => {
    event.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try {
      const ok = await onAddUserByEmail(email.trim(), newRole, fullName.trim());
      if (ok) {
        setFullName('');
        setEmail('');
        setNewRole('content_manager');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (targetEmail) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
        redirectTo: `${window.location.origin}/admin`,
      });
      if (error) throw error;
      onNotify('success', `Password reset link sent to ${targetEmail}.`);
    } catch (error) {
      onNotify('error', `Could not send reset link: ${error.message}`);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await onRemoveUser(deleteTarget.user_id);
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
        <h2 className="font-display text-lg font-bold text-navy-900">Authorize Admin User</h2>
        <p className="mt-1 text-xs text-ink-secondary">
          First create the user&apos;s Auth account in <strong>Supabase → Authentication → Users</strong>,
          then authorize their email and role below.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-navy-900">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Team Member"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-navy-900">Email *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@eaglegroupsindia.com"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-navy-900">Role</label>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950"
            >
              <UserPlus className="h-4 w-4" /> Grant
            </button>
          </div>
        </div>
      </form>

      <section className="overflow-hidden rounded-2xl border border-line-subtle bg-white shadow-sm">
        <div className="border-b border-line-subtle px-6 py-4">
          <h3 className="font-display text-base font-bold text-navy-900">
            Administrators ({users.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line-subtle bg-surface-muted text-xs font-semibold uppercase tracking-wider text-ink-secondary">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {users.map((u) => {
                const isSelf = u.user_id === currentUserId;
                const active = u.is_active !== false;
                return (
                  <tr key={u.user_id}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className={`h-4 w-4 ${u.role === 'super_admin' ? 'text-gold-600' : 'text-slate-400'}`} />
                        <div>
                          <p className="font-semibold text-navy-900">{u.full_name || u.email}</p>
                          <p className="text-xs text-ink-secondary">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <select
                        disabled={isSelf || busy}
                        value={u.role}
                        onChange={(e) => onUpdateUser(u.user_id, { role: e.target.value })}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold disabled:opacity-60"
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        disabled={isSelf || busy}
                        onClick={() => onUpdateUser(u.user_id, { is_active: !active })}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                        } disabled:opacity-60`}
                      >
                        {active ? <><UserCheck className="h-3 w-3" /> Active</> : <><UserX className="h-3 w-3" /> Inactive</>}
                      </button>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleResetPassword(u.email)}
                          title="Send password reset email"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-navy-900 hover:border-gold-500"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Revoke admin access?"
        description={deleteTarget ? `Remove ${deleteTarget.email} from authorized administrators?` : ''}
        confirmLabel="Revoke"
        busy={busy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
