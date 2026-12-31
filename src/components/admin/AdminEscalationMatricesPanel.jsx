import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Edit3,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Layers,
  Mail,
  Phone,
  Plus,
  Save,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { supabase, supabasePublishableKey, supabaseUrl } from '../../lib/supabase';
import { uploadFileToStorage } from '../../lib/resumableUpload';
import { formatFileSize } from '../../lib/uploadLimits';
import {
  isMissingEscalationTableError,
  validateLevelInput,
  validateMatrixInput,
} from '../../lib/escalationValidation';
import { ConfirmDialog } from './ConfirmDialog';

const STORAGE_FOLDER = 'brochures/escalation-matrix';
const ACCEPTED_EXTS = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'webp'];
const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp'];
const MAX_SIZE_BYTES = 50 * 1024 * 1024;
const MIME_MAP = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function getExt(name = '') {
  const clean = String(name).split('?')[0].split('#')[0];
  const parts = clean.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
}

function sanitizeFilename(name = 'escalation-matrix.pdf') {
  return name.toLowerCase().replace(/[^a-z0-9.\-_]+/g, '-').replace(/-+/g, '-');
}

const EMPTY_MATRIX_FORM = {
  id: '',
  title: '',
  description: '',
  is_active: true,
  file_path: '',
  public_url: '',
  original_file_name: '',
  file_size_bytes: 0,
};

const EMPTY_LEVEL_FORM = {
  id: '',
  matrix_id: '',
  level_number: '1',
  contact_name: '',
  designation: '',
  phone: '',
  email: '',
  response_time: '',
};

export function AdminEscalationMatricesPanel({ showToast, logActivity }) {
  const [matrices, setMatrices] = useState([]);
  const [levelsByMatrix, setLevelsByMatrix] = useState({});
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [expandedId, setExpandedId] = useState('');
  const [matrixForm, setMatrixForm] = useState(EMPTY_MATRIX_FORM);
  const [showMatrixForm, setShowMatrixForm] = useState(false);
  const [matrixErrors, setMatrixErrors] = useState({});
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [levelForm, setLevelForm] = useState(EMPTY_LEVEL_FORM);
  const [levelErrors, setLevelErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null); // { type: 'success' | 'error', text }
  const [deleteTarget, setDeleteTarget] = useState(null); // { kind: 'matrix' | 'level', item }
  const fileInputRef = useRef(null);

  const notify = useCallback(
    (type, text) => {
      setStatusMsg({ type, text });
      showToast?.(type, text);
    },
    [showToast]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, lRes] = await Promise.all([
        supabase
          .from('escalation_matrices')
          .select('*')
          .order('display_order', { ascending: true })
          .order('created_at', { ascending: true }),
        supabase
          .from('escalation_matrix_levels')
          .select('*')
          .order('display_order', { ascending: true })
          .order('level_number', { ascending: true })
          .order('created_at', { ascending: true }),
      ]);

      if (mRes.error || lRes.error) {
        const err = mRes.error || lRes.error;
        if (isMissingEscalationTableError(err)) {
          setTableMissing(true);
          setMatrices([]);
          setLevelsByMatrix({});
          return;
        }
        throw err;
      }

      setTableMissing(false);
      const loadedMatrices = Array.isArray(mRes.data) ? mRes.data : [];
      const grouped = {};
      (Array.isArray(lRes.data) ? lRes.data : []).forEach((lvl) => {
        if (!grouped[lvl.matrix_id]) grouped[lvl.matrix_id] = [];
        grouped[lvl.matrix_id].push(lvl);
      });

      setMatrices(loadedMatrices);
      setLevelsByMatrix(grouped);
      setExpandedId((prev) =>
        prev && loadedMatrices.some((m) => m.id === prev)
          ? prev
          : loadedMatrices[0]?.id || ''
      );
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err?.message || 'Unable to load escalation matrices.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const ensureAdminSession = async () => {
    const { data } = await supabase.auth.getSession();
    if (!data?.session?.access_token) {
      throw new Error('Your admin session has expired. Please sign in again.');
    }
  };

  // ---------- Matrix File Selection (Drag & Drop + Browse File) ----------
  const acceptMatrixFile = useCallback((file) => {
    if (!file) return;
    const ext = getExt(file.name);
    if (!ACCEPTED_EXTS.includes(ext)) {
      setMatrixErrors((prev) => ({
        ...prev,
        file: 'Unsupported file type. Please choose a PDF, DOC, DOCX, JPG, PNG, or WebP file.',
      }));
      return;
    }
    if (file.size <= 0 || file.size > MAX_SIZE_BYTES) {
      setMatrixErrors((prev) => ({
        ...prev,
        file: `File is ${formatFileSize(file.size)}. Maximum allowed size is 50 MB.`,
      }));
      return;
    }
    setMatrixErrors((prev) => ({ ...prev, file: undefined }));
    setSelectedFile(file);
    setMatrixForm((prev) => ({
      ...prev,
      title: prev.title.trim() ? prev.title : file.name.replace(/\.[^.]+$/, ''),
    }));
  }, []);

  const handleMatrixDrop = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      const file = e.dataTransfer?.files?.[0];
      acceptMatrixFile(file);
    },
    [acceptMatrixFile]
  );

  // ---------- Matrix CRUD ----------
  const openAddMatrix = () => {
    setMatrixErrors({});
    setSelectedFile(null);
    setUploadPct(0);
    setIsDragging(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setMatrixForm({ ...EMPTY_MATRIX_FORM, is_active: true });
    setShowMatrixForm(true);
    setStatusMsg(null);
  };

  const openEditMatrix = (matrix) => {
    setMatrixErrors({});
    setSelectedFile(null);
    setUploadPct(0);
    setIsDragging(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setMatrixForm({
      id: matrix.id,
      title: matrix.title || '',
      description: matrix.description || '',
      is_active: Boolean(matrix.is_active),
      file_path: matrix.file_path || '',
      public_url: matrix.public_url || '',
      original_file_name: matrix.original_file_name || '',
      file_size_bytes: matrix.file_size_bytes || 0,
    });
    setShowMatrixForm(true);
    setStatusMsg(null);
  };

  const handleSaveMatrix = async (e) => {
    e.preventDefault();
    const errs = validateMatrixInput(matrixForm);
    setMatrixErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    setUploadPct(0);
    let newlyUploadedPath = '';
    try {
      await ensureAdminSession();
      const isEdit = Boolean(matrixForm.id);
      const existingRow = isEdit ? matrices.find((m) => m.id === matrixForm.id) : null;
      const oldPath = existingRow?.file_path || '';
      const nextOrder =
        matrices.length > 0
          ? Math.max(...matrices.map((m) => Number(m.display_order) || 0)) + 1
          : 1;

      const payload = {
        title: matrixForm.title.trim(),
        description: matrixForm.description.trim(),
        is_active: Boolean(matrixForm.is_active),
        ...(isEdit ? {} : { display_order: nextOrder }),
      };

      const fileRemoved = isEdit && oldPath && !matrixForm.file_path && !selectedFile;

      if (selectedFile) {
        const ext = getExt(selectedFile.name);
        const contentType = MIME_MAP[ext] || selectedFile.type || 'application/octet-stream';
        const destPath = `${STORAGE_FOLDER}/${Date.now()}-${sanitizeFilename(selectedFile.name)}`;
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData?.session?.access_token;
        if (!accessToken) throw new Error('Your admin session has expired. Please sign in again.');

        const task = uploadFileToStorage({
          file: selectedFile,
          bucket: 'site-media',
          filePath: destPath,
          contentType,
          supabaseUrl,
          publishableKey: supabasePublishableKey,
          accessToken,
          onProgress: (pct) => setUploadPct(pct),
        });
        await task.promise;
        newlyUploadedPath = destPath;
        const { data: urlData } = supabase.storage.from('site-media').getPublicUrl(destPath);
        payload.file_path = destPath;
        payload.public_url = urlData?.publicUrl || '';
        payload.original_file_name = selectedFile.name;
        payload.file_size_bytes = selectedFile.size;
      } else if (fileRemoved) {
        payload.file_path = '';
        payload.public_url = '';
        payload.original_file_name = '';
        payload.file_size_bytes = 0;
      }

      const { data: saved, error } = isEdit
        ? await supabase
            .from('escalation_matrices')
            .update(payload)
            .eq('id', matrixForm.id)
            .select('*')
            .single()
        : await supabase
            .from('escalation_matrices')
            .insert([payload])
            .select('*')
            .single();

      if (error) {
        if (newlyUploadedPath) {
          await supabase.storage.from('site-media').remove([newlyUploadedPath]).catch(() => {});
        }
        if (/file_path|public_url|original_file_name|file_size_bytes|42703|PGRST204/i.test(error.message || '')) {
          throw new Error(
            'Run supabase/migrations/020_escalation_matrix_file_columns.sql once in Supabase SQL Editor to enable file attachments on matrices.'
          );
        }
        throw error;
      }

      if ((newlyUploadedPath || fileRemoved) && oldPath && oldPath !== newlyUploadedPath) {
        await supabase.storage.from('site-media').remove([oldPath]).catch(() => {});
      }

      await logActivity?.(
        isEdit ? 'Updated escalation matrix' : 'Created escalation matrix',
        'escalation_matrices',
        saved?.id || '',
        payload.title
      );
      setShowMatrixForm(false);
      setMatrixForm(EMPTY_MATRIX_FORM);
      setSelectedFile(null);
      setUploadPct(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadData();
      if (saved?.id) setExpandedId(saved.id);
      notify('success', isEdit ? 'Matrix updated successfully.' : 'Matrix added successfully.');
    } catch (err) {
      notify('error', err?.message || 'Unable to save escalation matrix.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMatrixActive = async (matrix) => {
    setSaving(true);
    try {
      await ensureAdminSession();
      const nextActive = !matrix.is_active;
      const { error } = await supabase
        .from('escalation_matrices')
        .update({ is_active: nextActive })
        .eq('id', matrix.id);
      if (error) throw error;

      await logActivity?.(
        nextActive ? 'Activated escalation matrix' : 'Deactivated escalation matrix',
        'escalation_matrices',
        matrix.id,
        matrix.title
      );
      await loadData();
      notify(
        'success',
        nextActive
          ? `“${matrix.title}” is now active on the website.`
          : `“${matrix.title}” is now inactive and hidden from the website.`
      );
    } catch (err) {
      notify('error', err?.message || 'Unable to update matrix status.');
    } finally {
      setSaving(false);
    }
  };

  const handleMoveMatrix = async (idx, delta) => {
    const swapIdx = idx + delta;
    if (swapIdx < 0 || swapIdx >= matrices.length) return;
    setSaving(true);
    try {
      await ensureAdminSession();
      const nextList = [...matrices];
      const [moved] = nextList.splice(idx, 1);
      nextList.splice(swapIdx, 0, moved);

      await Promise.all(
        nextList.map((m, orderIdx) =>
          supabase
            .from('escalation_matrices')
            .update({ display_order: orderIdx + 1 })
            .eq('id', m.id)
        )
      );

      await loadData();
      notify('success', 'Matrix display order updated.');
    } catch (err) {
      notify('error', err?.message || 'Unable to reorder matrices.');
    } finally {
      setSaving(false);
    }
  };

  // ---------- Level CRUD ----------
  const openAddLevel = (matrixId) => {
    const currentLevels = levelsByMatrix[matrixId] || [];
    const nextLevelNum =
      currentLevels.length > 0
        ? Math.max(...currentLevels.map((l) => Number(l.level_number) || 0)) + 1
        : 1;
    setLevelErrors({});
    setLevelForm({
      ...EMPTY_LEVEL_FORM,
      matrix_id: matrixId,
      level_number: String(nextLevelNum),
    });
    setExpandedId(matrixId);
    setStatusMsg(null);
  };

  const openEditLevel = (level) => {
    setLevelErrors({});
    setLevelForm({
      id: level.id,
      matrix_id: level.matrix_id,
      level_number: String(level.level_number ?? 1),
      contact_name: level.contact_name || '',
      designation: level.designation || '',
      phone: level.phone || '',
      email: level.email || '',
      response_time: level.response_time || '',
    });
    setExpandedId(level.matrix_id);
    setStatusMsg(null);
  };

  const handleSaveLevel = async (e) => {
    e.preventDefault();
    const errs = validateLevelInput(levelForm);
    setLevelErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      await ensureAdminSession();
      const isEdit = Boolean(levelForm.id);
      const currentLevels = levelsByMatrix[levelForm.matrix_id] || [];
      const nextOrder =
        currentLevels.length > 0
          ? Math.max(...currentLevels.map((l) => Number(l.display_order) || 0)) + 1
          : 1;

      const payload = {
        matrix_id: levelForm.matrix_id,
        level_number: Number(levelForm.level_number),
        contact_name: levelForm.contact_name.trim(),
        designation: levelForm.designation.trim(),
        phone: levelForm.phone.trim(),
        email: levelForm.email.trim(),
        response_time: levelForm.response_time.trim(),
        ...(isEdit ? {} : { display_order: nextOrder }),
      };

      const { data: saved, error } = isEdit
        ? await supabase
            .from('escalation_matrix_levels')
            .update(payload)
            .eq('id', levelForm.id)
            .select('*')
            .single()
        : await supabase
            .from('escalation_matrix_levels')
            .insert([payload])
            .select('*')
            .single();

      if (error) throw error;

      await logActivity?.(
        isEdit ? 'Updated escalation level' : 'Added escalation level',
        'escalation_matrix_levels',
        saved?.id || '',
        `Level ${payload.level_number} — ${payload.contact_name}`
      );
      setLevelForm(EMPTY_LEVEL_FORM);
      await loadData();
      notify('success', isEdit ? 'Level updated successfully.' : 'Level added successfully.');
    } catch (err) {
      notify('error', err?.message || 'Unable to save escalation level.');
    } finally {
      setSaving(false);
    }
  };

  const handleMoveLevel = async (matrixId, idx, delta) => {
    const list = levelsByMatrix[matrixId] || [];
    const swapIdx = idx + delta;
    if (swapIdx < 0 || swapIdx >= list.length) return;
    setSaving(true);
    try {
      await ensureAdminSession();
      const nextList = [...list];
      const [moved] = nextList.splice(idx, 1);
      nextList.splice(swapIdx, 0, moved);

      await Promise.all(
        nextList.map((lvl, orderIdx) =>
          supabase
            .from('escalation_matrix_levels')
            .update({ display_order: orderIdx + 1 })
            .eq('id', lvl.id)
        )
      );

      await loadData();
      notify('success', 'Level order updated.');
    } catch (err) {
      notify('error', err?.message || 'Unable to reorder levels.');
    } finally {
      setSaving(false);
    }
  };

  // ---------- Delete Confirmation ----------
  const handleConfirmDelete = async () => {
    const target = deleteTarget;
    setDeleteTarget(null);
    if (!target) return;

    setSaving(true);
    try {
      await ensureAdminSession();
      if (target.kind === 'matrix') {
        const { error } = await supabase
          .from('escalation_matrices')
          .delete()
          .eq('id', target.item.id);
        if (error) throw error;
        if (target.item.file_path) {
          await supabase.storage.from('site-media').remove([target.item.file_path]).catch(() => {});
        }
        await logActivity?.(
          'Deleted escalation matrix',
          'escalation_matrices',
          target.item.id,
          target.item.title
        );
        notify('success', `Deleted matrix “${target.item.title}”.`);
      } else {
        const { error } = await supabase
          .from('escalation_matrix_levels')
          .delete()
          .eq('id', target.item.id);
        if (error) throw error;
        await logActivity?.(
          'Deleted escalation level',
          'escalation_matrix_levels',
          target.item.id,
          `Level ${target.item.level_number} — ${target.item.contact_name}`
        );
        notify('success', `Deleted Level ${target.item.level_number}.`);
      }
      await loadData();
    } catch (err) {
      notify('error', err?.message || 'Delete failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-navy-900">
              Multiple Escalation Matrices
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Create and organize department matrices (Sales, Service, Accounts, etc.) with
              multi-level escalation contacts displayed live on{' '}
              <a
                href="/escalation-matrix"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-navy-900 underline decoration-gold-500 underline-offset-2 hover:text-gold-700"
              >
                /escalation-matrix
              </a>
              .
            </p>
          </div>
          {!tableMissing && (
            <button
              type="button"
              onClick={openAddMatrix}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Matrix
            </button>
          )}
        </div>

        {statusMsg && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
              statusMsg.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <p>{statusMsg.text}</p>
          </div>
        )}

        {tableMissing && (
          <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <p className="font-bold">Database migration required</p>
            <p className="mt-1 text-xs leading-relaxed">
              Run <code>supabase/migrations/019_multiple_escalation_matrices.sql</code> in the{' '}
              <strong>Supabase SQL Editor</strong> to create the{' '}
              <code>escalation_matrices</code> and <code>escalation_matrix_levels</code> tables with
              admin-only RLS policies, then click refresh below.
            </p>
            <button
              type="button"
              onClick={loadData}
              className="mt-3 rounded-lg bg-navy-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-gold-500 hover:text-navy-950"
            >
              Check Again
            </button>
          </div>
        )}
      </div>

      {/* Add / Edit Matrix Form */}
      {showMatrixForm && !tableMissing && (
        <form
          onSubmit={handleSaveMatrix}
          noValidate
          className="rounded-2xl border border-gold-500/40 bg-[#FAF9F5] p-6 shadow-sm"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
            <h3 className="font-display text-base font-bold text-navy-900">
              {matrixForm.id ? 'Edit Matrix' : 'Add New Matrix'}
            </h3>
            <button
              type="button"
              onClick={() => setShowMatrixForm(false)}
              aria-label="Close matrix form"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-navy-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="esc-m-title" className="block text-xs font-semibold text-navy-900">
                Title <span className="text-red-600">*</span>
              </label>
              <input
                id="esc-m-title"
                type="text"
                value={matrixForm.title}
                onChange={(e) => {
                  setMatrixForm((prev) => ({ ...prev, title: e.target.value }));
                  setMatrixErrors((prev) => ({ ...prev, title: undefined }));
                }}
                placeholder="e.g. Sales, Service, Accounts"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-500/35"
              />
              {matrixErrors.title && (
                <p className="mt-1 text-xs font-medium text-red-600">{matrixErrors.title}</p>
              )}
            </div>

            <div>
              <label htmlFor="esc-m-desc" className="block text-xs font-semibold text-navy-900">
                Short Description
              </label>
              <input
                id="esc-m-desc"
                type="text"
                value={matrixForm.description}
                onChange={(e) =>
                  setMatrixForm((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Contacts for billing, invoicing, and payment queries"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-500/35"
              />
            </div>
          </div>

          {/* Escalation File — Drag & Drop + Browse File */}
          <div className="mt-4">
            <label className="block text-xs font-semibold text-navy-900">
              Escalation File <span className="font-normal text-slate-500">(optional)</span>
            </label>

            <input
              ref={fileInputRef}
              id="esc-matrix-file-input"
              type="file"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
              onChange={(e) => {
                acceptMatrixFile(e.target.files?.[0]);
                e.target.value = '';
              }}
              className="hidden"
            />

            <div
              onDragEnter={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (e.currentTarget === e.target) setIsDragging(false);
              }}
              onDrop={handleMatrixDrop}
              className={`mt-1.5 flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-6 text-center transition-colors ${
                isDragging
                  ? 'border-gold-500 bg-gold-500/12'
                  : 'border-slate-300 bg-white hover:border-gold-500/70'
              }`}
            >
              {selectedFile || matrixForm.public_url ? (
                <div className="flex w-full flex-col items-center justify-between gap-3 sm:flex-row sm:text-left">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-gold-400">
                      {IMAGE_EXTS.includes(
                        getExt(selectedFile?.name || matrixForm.original_file_name || matrixForm.public_url)
                      ) ? (
                        <ImageIcon className="h-5 w-5" />
                      ) : (
                        <FileText className="h-5 w-5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-navy-900">
                        {selectedFile?.name || matrixForm.original_file_name || 'Attached file'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatFileSize(selectedFile?.size || matrixForm.file_size_bytes || 0)}
                        {selectedFile ? ' · Ready to upload on Save' : ' · Currently attached'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-navy-900 hover:border-gold-500 hover:bg-gold-500/10"
                    >
                      Replace File
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setMatrixForm((prev) => ({
                          ...prev,
                          file_path: '',
                          public_url: '',
                          original_file_name: '',
                          file_size_bytes: 0,
                        }));
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-gold-500/40 bg-gold-500/12 text-gold-700">
                    <Upload className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="mt-2.5 text-sm font-semibold text-navy-900">
                    {isDragging
                      ? 'Drop your escalation file here'
                      : 'Drag & drop your escalation file here'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Supports PDF, DOC, DOCX, JPG, PNG, and WebP (max 50 MB)
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-gold-500 hover:text-navy-950"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    Browse File
                  </button>
                </>
              )}
            </div>

            {matrixErrors.file && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{matrixErrors.file}</p>
            )}

            {saving && uploadPct > 0 && uploadPct < 100 && (
              <div className="mt-2.5">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full bg-gold-500 transition-all duration-200"
                    style={{ width: `${uploadPct}%` }}
                  />
                </div>
                <p className="mt-1 text-xs font-medium text-navy-900">Uploading… {uploadPct}%</p>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-navy-900">
              <input
                type="checkbox"
                checked={matrixForm.is_active}
                onChange={(e) =>
                  setMatrixForm((prev) => ({ ...prev, is_active: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-gold-500"
              />
              Active (visible on the public website)
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMatrixForm(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:border-navy-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-5 py-2 text-xs font-bold text-white hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving…' : matrixForm.id ? 'Update Matrix' : 'Save Matrix'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Matrices List */}
      {loading ? (
        <div className="rounded-2xl border border-line-subtle bg-white p-8 text-center text-sm text-ink-secondary">
          Loading escalation matrices…
        </div>
      ) : !tableMissing && matrices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Layers className="mx-auto h-9 w-9 text-gold-600/80" aria-hidden="true" />
          <p className="mt-3 font-display text-base font-bold text-navy-900">
            No escalation matrices added yet
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            Click &ldquo;Add Matrix&rdquo; to create your first department matrix (e.g. Sales or
            Service).
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {matrices.map((matrix, mIdx) => {
            const levels = levelsByMatrix[matrix.id] || [];
            const isExpanded = expandedId === matrix.id;
            const editingLevelHere = levelForm.matrix_id === matrix.id;

            return (
              <div
                key={matrix.id}
                className="overflow-hidden rounded-2xl border border-line-subtle bg-white shadow-sm"
              >
                {/* Matrix Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/75 px-5 py-4">
                  <button
                    type="button"
                    onClick={() => setExpandedId((prev) => (prev === matrix.id ? '' : matrix.id))}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-gold-700" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-display text-base font-bold text-navy-900">
                          {matrix.title}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            matrix.is_active
                              ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border border-slate-200 bg-slate-100 text-slate-600'
                          }`}
                        >
                          {matrix.is_active ? 'Active' : 'Inactive'}
                        </span>
                        <span className="rounded-full bg-navy-900/8 px-2 py-0.5 text-[10px] font-semibold text-navy-900">
                          {levels.length} {levels.length === 1 ? 'level' : 'levels'}
                        </span>
                        {matrix.public_url && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-gold-500/40 bg-gold-500/12 px-2 py-0.5 text-[10px] font-bold text-navy-900">
                            <FileText className="h-2.5 w-2.5 text-gold-700" />
                            File attached
                          </span>
                        )}
                      </div>
                      {matrix.description && (
                        <p className="mt-0.5 truncate text-xs text-ink-secondary">
                          {matrix.description}
                        </p>
                      )}
                    </div>
                  </button>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={saving || mIdx === 0}
                      onClick={() => handleMoveMatrix(mIdx, -1)}
                      aria-label={`Move ${matrix.title} up`}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-gold-500 hover:text-navy-900 disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={saving || mIdx === matrices.length - 1}
                      onClick={() => handleMoveMatrix(mIdx, 1)}
                      aria-label={`Move ${matrix.title} down`}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-gold-500 hover:text-navy-900 disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleToggleMatrixActive(matrix)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-navy-900 hover:border-gold-500"
                    >
                      {matrix.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => openEditMatrix(matrix)}
                      aria-label={`Edit ${matrix.title}`}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-navy-900 hover:border-gold-500"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setDeleteTarget({ kind: 'matrix', item: matrix })}
                      aria-label={`Delete ${matrix.title}`}
                      className="rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Expanded Levels Area */}
                {isExpanded && (
                  <div className="space-y-4 border-t border-slate-200 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold-700">
                        Escalation Levels
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {matrix.public_url && (
                          <a
                            href={matrix.public_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-navy-900 hover:border-gold-500"
                          >
                            <ExternalLink className="h-3.5 w-3.5 text-gold-700" />
                            Open File
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openAddLevel(matrix.id)}
                          disabled={saving}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500/60 bg-gold-500/12 px-3 py-1.5 text-xs font-bold text-navy-900 hover:bg-gold-500 hover:text-navy-950"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Add Level
                        </button>
                      </div>
                    </div>

                    {/* Inline Add / Edit Level Form */}
                    {editingLevelHere && (
                      <form
                        onSubmit={handleSaveLevel}
                        noValidate
                        className="rounded-xl border border-gold-500/40 bg-[#FAF9F5] p-4"
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <h4 className="font-display text-sm font-bold text-navy-900">
                            {levelForm.id ? 'Edit Level' : `Add Level to ${matrix.title}`}
                          </h4>
                          <button
                            type="button"
                            onClick={() => {
                              setLevelForm(EMPTY_LEVEL_FORM);
                              setLevelErrors({});
                            }}
                            aria-label="Cancel level form"
                            className="rounded p-1 text-slate-500 hover:bg-white hover:text-navy-900"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        {levelErrors.contact && (
                          <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                            {levelErrors.contact}
                          </p>
                        )}

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-navy-900">
                              Level # <span className="text-red-600">*</span>
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={levelForm.level_number}
                              onChange={(e) => {
                                setLevelForm((p) => ({ ...p, level_number: e.target.value }));
                                setLevelErrors((p) => ({ ...p, level_number: undefined }));
                              }}
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-navy-900 focus:outline-none"
                            />
                            {levelErrors.level_number && (
                              <p className="mt-1 text-[11px] text-red-600">
                                {levelErrors.level_number}
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-navy-900">
                              Contact Name <span className="text-red-600">*</span>
                            </label>
                            <input
                              type="text"
                              value={levelForm.contact_name}
                              onChange={(e) => {
                                setLevelForm((p) => ({ ...p, contact_name: e.target.value }));
                                setLevelErrors((p) => ({ ...p, contact_name: undefined }));
                              }}
                              placeholder="Full name"
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-navy-900 focus:outline-none"
                            />
                            {levelErrors.contact_name && (
                              <p className="mt-1 text-[11px] text-red-600">
                                {levelErrors.contact_name}
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-navy-900">
                              Designation
                            </label>
                            <input
                              type="text"
                              value={levelForm.designation}
                              onChange={(e) =>
                                setLevelForm((p) => ({ ...p, designation: e.target.value }))
                              }
                              placeholder="e.g. Support Manager"
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-navy-900 focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-navy-900">
                              Phone
                            </label>
                            <input
                              type="tel"
                              value={levelForm.phone}
                              onChange={(e) => {
                                setLevelForm((p) => ({ ...p, phone: e.target.value }));
                                setLevelErrors((p) => ({
                                  ...p,
                                  phone: undefined,
                                  contact: undefined,
                                }));
                              }}
                              placeholder="+91 98765 43210"
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-navy-900 focus:outline-none"
                            />
                            {levelErrors.phone && (
                              <p className="mt-1 text-[11px] text-red-600">{levelErrors.phone}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-navy-900">
                              Email
                            </label>
                            <input
                              type="email"
                              value={levelForm.email}
                              onChange={(e) => {
                                setLevelForm((p) => ({ ...p, email: e.target.value }));
                                setLevelErrors((p) => ({
                                  ...p,
                                  email: undefined,
                                  contact: undefined,
                                }));
                              }}
                              placeholder="name@eaglegroupsindia.com"
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-navy-900 focus:outline-none"
                            />
                            {levelErrors.email && (
                              <p className="mt-1 text-[11px] text-red-600">{levelErrors.email}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-navy-900">
                              Response / Escalation Time
                            </label>
                            <input
                              type="text"
                              value={levelForm.response_time}
                              onChange={(e) =>
                                setLevelForm((p) => ({ ...p, response_time: e.target.value }))
                              }
                              placeholder="e.g. Within 4 hours"
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-navy-900 focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="mt-4 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setLevelForm(EMPTY_LEVEL_FORM);
                              setLevelErrors({});
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-xs font-bold text-white hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
                          >
                            <Save className="h-3.5 w-3.5" />
                            {saving ? 'Saving…' : levelForm.id ? 'Update Level' : 'Save Level'}
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Levels Table */}
                    {levels.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-xs text-ink-secondary">
                        No levels added to this matrix yet. Click &ldquo;Add Level&rdquo; above.
                      </p>
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full min-w-[680px] text-left text-xs">
                          <thead className="bg-navy-900 text-white">
                            <tr>
                              <th className="px-3.5 py-2.5 font-semibold">Level</th>
                              <th className="px-3.5 py-2.5 font-semibold">Name</th>
                              <th className="px-3.5 py-2.5 font-semibold">Designation</th>
                              <th className="px-3.5 py-2.5 font-semibold">Phone</th>
                              <th className="px-3.5 py-2.5 font-semibold">Email</th>
                              <th className="px-3.5 py-2.5 font-semibold">Response Time</th>
                              <th className="px-3.5 py-2.5 text-right font-semibold">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 bg-white">
                            {levels.map((lvl, lIdx) => (
                              <tr key={lvl.id} className="hover:bg-slate-50">
                                <td className="px-3.5 py-2.5 font-bold text-gold-700">
                                  L{lvl.level_number}
                                </td>
                                <td className="px-3.5 py-2.5 font-semibold text-navy-900">
                                  {lvl.contact_name}
                                </td>
                                <td className="px-3.5 py-2.5 text-slate-600">
                                  {lvl.designation || '—'}
                                </td>
                                <td className="px-3.5 py-2.5 text-slate-700">
                                  {lvl.phone ? (
                                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                      <Phone className="h-3 w-3 text-gold-700" />
                                      {lvl.phone}
                                    </span>
                                  ) : (
                                    '—'
                                  )}
                                </td>
                                <td className="px-3.5 py-2.5 text-slate-700">
                                  {lvl.email ? (
                                    <span className="inline-flex items-center gap-1">
                                      <Mail className="h-3 w-3 text-gold-700" />
                                      {lvl.email}
                                    </span>
                                  ) : (
                                    '—'
                                  )}
                                </td>
                                <td className="px-3.5 py-2.5 text-slate-600">
                                  {lvl.response_time ? (
                                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                      <Clock className="h-3 w-3 text-gold-700" />
                                      {lvl.response_time}
                                    </span>
                                  ) : (
                                    '—'
                                  )}
                                </td>
                                <td className="px-3.5 py-2.5">
                                  <div className="flex items-center justify-end gap-1">
                                    <button
                                      type="button"
                                      disabled={saving || lIdx === 0}
                                      onClick={() => handleMoveLevel(matrix.id, lIdx, -1)}
                                      aria-label={`Move level ${lvl.level_number} up`}
                                      className="rounded border border-slate-200 p-1 text-slate-600 hover:border-gold-500 disabled:opacity-35"
                                    >
                                      <ArrowUp className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={saving || lIdx === levels.length - 1}
                                      onClick={() => handleMoveLevel(matrix.id, lIdx, 1)}
                                      aria-label={`Move level ${lvl.level_number} down`}
                                      className="rounded border border-slate-200 p-1 text-slate-600 hover:border-gold-500 disabled:opacity-35"
                                    >
                                      <ArrowDown className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={saving}
                                      onClick={() => openEditLevel(lvl)}
                                      aria-label={`Edit level ${lvl.level_number}`}
                                      className="rounded border border-slate-200 p-1 text-navy-900 hover:border-gold-500"
                                    >
                                      <Edit3 className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={saving}
                                      onClick={() => setDeleteTarget({ kind: 'level', item: lvl })}
                                      aria-label={`Delete level ${lvl.level_number}`}
                                      className="rounded border border-red-200 p-1 text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.kind === 'matrix'
            ? `Delete “${deleteTarget?.item?.title}” matrix?`
            : `Delete Level ${deleteTarget?.item?.level_number}?`
        }
        message={
          deleteTarget?.kind === 'matrix'
            ? 'This permanently removes this matrix and all of its escalation levels from the website.'
            : `This permanently removes ${deleteTarget?.item?.contact_name || 'this contact'} from the escalation matrix.`
        }
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
