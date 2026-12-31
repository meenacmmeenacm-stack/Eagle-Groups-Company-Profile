import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  ExternalLink,
  Eye,
  EyeOff,
  Handshake,
  ImagePlus,
  Layers,
  Loader2,
  MessageSquareQuote,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { validateWebsiteUrl } from '../../lib/contactUtils';
import { supabase } from '../../lib/supabase';
import { AdvancedBulkUploadModal } from './AdvancedBulkUploadModal';
import { BulkLogoUploadModal } from './BulkLogoUploadModal';
import { ConfirmDialog } from './ConfirmDialog';
import { CopyPasteLogosModal } from './CopyPasteLogosModal';

const PAGE_SIZE = 8;
const ALLOWED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const TABS = [
  { id: 'clients', label: 'Clients', table: 'clients', folder: 'clients/logos', icon: Building2 },
  { id: 'industries', label: 'Industries', table: 'client_industries', folder: 'clients/industries', icon: Layers },
  { id: 'partners', label: 'Business Partners', table: 'business_partners', folder: 'clients/partners', icon: Handshake },
  { id: 'testimonials', label: 'Testimonials', table: 'client_testimonials', folder: 'clients/testimonials', icon: MessageSquareQuote },
];

function isMissingTableError(err) {
  const code = err?.code || '';
  const msg = String(err?.message || '').toLowerCase();
  return code === '42P01' || code === 'PGRST205' || msg.includes('does not exist') || msg.includes('could not find the table');
}

function emptyFormFor(tabId) {
  if (tabId === 'clients') {
    return {
      name: '',
      logo_url: '',
      logo_path: '',
      website_url: '',
      description: '',
      is_published: true,
      sort_order: 1,
    };
  }
  if (tabId === 'industries') {
    return {
      name: '',
      description: '',
      image_url: '',
      image_path: '',
      is_published: true,
      sort_order: 1,
    };
  }
  if (tabId === 'partners') {
    return {
      name: '',
      logo_url: '',
      logo_path: '',
      website_url: '',
      is_published: true,
      sort_order: 1,
    };
  }
  return {
    client_name: '',
    company_name: '',
    designation: '',
    photo_url: '',
    photo_path: '',
    testimonial: '',
    rating: 5,
    is_published: true,
    sort_order: 1,
  };
}

function getImageFields(tabId) {
  if (tabId === 'industries') return { urlKey: 'image_url', pathKey: 'image_path', label: 'Industry Image' };
  if (tabId === 'testimonials') return { urlKey: 'photo_url', pathKey: 'photo_path', label: 'Client Photo or Logo' };
  return { urlKey: 'logo_url', pathKey: 'logo_path', label: tabId === 'partners' ? 'Partner Logo' : 'Client Logo' };
}

function sanitizeFileName(name = 'image') {
  return name.toLowerCase().replace(/[^a-z0-9.-]+/g, '-').replace(/^-+|-+$/g, '') || 'image';
}

export function AdminOurClientsTab({ showToast, onLogActivity }) {
  const [subTab, setSubTab] = useState('clients');
  const [loading, setLoading] = useState(true);
  const [migrationMissing, setMigrationMissing] = useState(false);

  const [clients, setClients] = useState([]);
  const [industries, setIndustries] = useState([]);
  const [partners, setPartners] = useState([]);
  const [testimonials, setTestimonials] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => emptyFormFor('clients'));
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [sheetCropperOpen, setSheetCropperOpen] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const activeTabMeta = TABS.find((t) => t.id === subTab) || TABS[0];
  const imgFields = getImageFields(subTab);

  const fetchAll = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [clRes, inRes, paRes, teRes] = await Promise.all([
        supabase.from('clients').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
        supabase.from('client_industries').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
        supabase.from('business_partners').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
        supabase.from('client_testimonials').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
      ]);

      const missing =
        isMissingTableError(clRes.error) ||
        isMissingTableError(inRes.error) ||
        isMissingTableError(paRes.error) ||
        isMissingTableError(teRes.error);
      setMigrationMissing(missing);

      if (!clRes.error) setClients(clRes.data || []);
      if (!inRes.error) setIndustries(inRes.data || []);
      if (!paRes.error) setPartners(paRes.data || []);
      if (!teRes.error) setTestimonials(teRes.data || []);
    } catch {
      setMigrationMissing(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    setPage(1);
    setSearch('');
    setStatusFilter('all');
    setSelectedIds([]);
  }, [subTab]);

  const currentRows = useMemo(() => {
    if (subTab === 'industries') return industries;
    if (subTab === 'partners') return partners;
    if (subTab === 'testimonials') return testimonials;
    return clients;
  }, [subTab, clients, industries, partners, testimonials]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return currentRows.filter((row) => {
      if (statusFilter === 'published' && row.is_published === false) return false;
      if (statusFilter === 'hidden' && row.is_published !== false) return false;
      if (!q) return true;
      const haystack = [
        row.name,
        row.client_name,
        row.company_name,
        row.designation,
        row.description,
        row.testimonial,
        row.website_url,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [currentRows, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openAddModal = () => {
    const nextOrder = currentRows.length + 1;
    setEditingId(null);
    setForm({ ...emptyFormFor(subTab), sort_order: nextOrder });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (row) => {
    setEditingId(row.id);
    setForm({ ...emptyFormFor(subTab), ...row });
    setFormError('');
    setModalOpen(true);
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !supabase) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFormError('Please select a PNG, JPG, WebP, or SVG image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFormError('Image size must be 5 MB or smaller.');
      return;
    }

    setUploading(true);
    setFormError('');
    try {
      const storagePath = `${activeTabMeta.folder}/${Date.now()}-${sanitizeFileName(file.name)}`;
      const { error: uploadErr } = await supabase.storage
        .from('site-media')
        .upload(storagePath, file, { contentType: file.type, upsert: false });
      if (uploadErr) throw uploadErr;

      const { data: pubData } = supabase.storage.from('site-media').getPublicUrl(storagePath);
      setForm((prev) => ({
        ...prev,
        [imgFields.urlKey]: pubData?.publicUrl || '',
        [imgFields.pathKey]: storagePath,
      }));
      showToast?.('success', 'Image uploaded successfully.');
    } catch (err) {
      setFormError(err?.message || 'Unable to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = () => {
    setForm((prev) => ({
      ...prev,
      [imgFields.urlKey]: '',
      [imgFields.pathKey]: '',
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!supabase) return;

    let payload;
    if (subTab === 'testimonials') {
      if (!form.client_name?.trim()) {
        setFormError('Client name is required.');
        return;
      }
      if (!form.testimonial?.trim()) {
        setFormError('Testimonial message is required.');
        return;
      }
      payload = {
        client_name: form.client_name.trim(),
        company_name: form.company_name?.trim() || '',
        designation: form.designation?.trim() || '',
        photo_url: form.photo_url?.trim() || '',
        photo_path: form.photo_path?.trim() || '',
        testimonial: form.testimonial.trim(),
        rating: form.rating ? Math.min(5, Math.max(1, Number(form.rating))) : null,
        is_published: form.is_published !== false,
        sort_order: Number(form.sort_order) || 1,
      };
    } else if (subTab === 'industries') {
      if (!form.name?.trim()) {
        setFormError('Industry name is required.');
        return;
      }
      payload = {
        name: form.name.trim(),
        description: form.description?.trim() || '',
        image_url: form.image_url?.trim() || '',
        image_path: form.image_path?.trim() || '',
        is_published: form.is_published !== false,
        sort_order: Number(form.sort_order) || 1,
      };
    } else {
      if (!form.name?.trim()) {
        setFormError(`${subTab === 'partners' ? 'Partner' : 'Client'} name is required.`);
        return;
      }
      const urlCheck = validateWebsiteUrl(form.website_url || '');
      if (!urlCheck.valid) {
        setFormError(urlCheck.error);
        return;
      }
      payload = {
        name: form.name.trim(),
        logo_url: form.logo_url?.trim() || '',
        logo_path: form.logo_path?.trim() || '',
        website_url: urlCheck.url,
        ...(subTab === 'clients' ? { description: form.description?.trim() || '' } : {}),
        is_published: form.is_published !== false,
        sort_order: Number(form.sort_order) || 1,
      };
    }

    setSaving(true);
    setFormError('');
    try {
      const query = editingId
        ? supabase.from(activeTabMeta.table).update(payload).eq('id', editingId)
        : supabase.from(activeTabMeta.table).insert(payload);
      const { error } = await query;
      if (error) throw error;

      const label = payload.name || payload.client_name || 'Record';
      await onLogActivity?.(
        editingId ? `Updated ${activeTabMeta.label}` : `Added ${activeTabMeta.label}`,
        activeTabMeta.table,
        editingId || '',
        label
      );
      showToast?.('success', `${label} saved successfully.`);
      setModalOpen(false);
      await fetchAll();
    } catch (err) {
      setFormError(err?.message || 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (row) => {
    if (!supabase) return;
    const nextState = row.is_published === false;
    try {
      const { error } = await supabase
        .from(activeTabMeta.table)
        .update({ is_published: nextState })
        .eq('id', row.id);
      if (error) throw error;
      showToast?.('success', nextState ? 'Published on website.' : 'Hidden from website.');
      await fetchAll();
    } catch (err) {
      showToast?.('error', err?.message || 'Unable to update visibility.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !supabase) return;
    setDeleting(true);
    try {
      const { error } = await supabase
        .from(activeTabMeta.table)
        .delete()
        .eq('id', deleteTarget.id);
      if (error) throw error;

      const storagePath = deleteTarget[imgFields.pathKey];
      if (storagePath) {
        await supabase.storage.from('site-media').remove([storagePath]).catch(() => {});
      }

      const label = deleteTarget.name || deleteTarget.client_name || 'item';
      await onLogActivity?.(`Deleted ${activeTabMeta.label}`, activeTabMeta.table, deleteTarget.id, label);
      showToast?.('success', `${label} deleted.`);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      setDeleteTarget(null);
      await fetchAll();
    } catch (err) {
      showToast?.('error', err?.message || 'Unable to delete item.');
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allVisibleSelected =
    pagedRows.length > 0 && pagedRows.every((row) => selectedIds.includes(row.id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(pagedRows.map((r) => r.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pagedRows.map((r) => r.id)])));
    }
  };

  const handleBulkVisibility = async (publishState) => {
    if (!supabase || selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const { error } = await supabase
        .from(activeTabMeta.table)
        .update({ is_published: publishState })
        .in('id', selectedIds);
      if (error) throw error;
      showToast?.(
        'success',
        `${selectedIds.length} item(s) ${publishState ? 'published' : 'hidden'}.`
      );
      setSelectedIds([]);
      await fetchAll();
    } catch (err) {
      showToast?.('error', err?.message || 'Bulk update failed.');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkDeleteConfirm = async () => {
    if (!supabase || selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const rowsToRemove = currentRows.filter((r) => selectedIds.includes(r.id));
      const { error } = await supabase
        .from(activeTabMeta.table)
        .delete()
        .in('id', selectedIds);
      if (error) throw error;

      const paths = rowsToRemove.map((r) => r[imgFields.pathKey]).filter(Boolean);
      if (paths.length > 0) {
        await supabase.storage.from('site-media').remove(paths).catch(() => {});
      }

      await onLogActivity?.(
        `Bulk Deleted ${activeTabMeta.label}`,
        activeTabMeta.table,
        '',
        `Deleted ${selectedIds.length} item(s)`
      );
      showToast?.('success', `Deleted ${selectedIds.length} item(s).`);
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      await fetchAll();
    } catch (err) {
      showToast?.('error', err?.message || 'Bulk delete failed.');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleMoveOrder = async (row, delta) => {
    if (!supabase) return;
    const idx = currentRows.findIndex((r) => r.id === row.id);
    const swapIdx = idx + delta;
    if (idx < 0 || swapIdx < 0 || swapIdx >= currentRows.length) return;

    const neighbor = currentRows[swapIdx];
    const rowOrder = Number(row.sort_order) || idx + 1;
    const neighborOrder = Number(neighbor.sort_order) || swapIdx + 1;
    const nextRowOrder = rowOrder === neighborOrder ? swapIdx + 1 : neighborOrder;
    const nextNeighborOrder = rowOrder === neighborOrder ? idx + 1 : rowOrder;

    try {
      const [r1, r2] = await Promise.all([
        supabase.from(activeTabMeta.table).update({ sort_order: nextRowOrder }).eq('id', row.id),
        supabase.from(activeTabMeta.table).update({ sort_order: nextNeighborOrder }).eq('id', neighbor.id),
      ]);
      if (r1.error) throw r1.error;
      if (r2.error) throw r2.error;
      await fetchAll();
    } catch (err) {
      showToast?.('error', err?.message || 'Unable to reorder items.');
    }
  };

  const inputClass =
    'mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-500/35';

  const stats = [
    { label: 'Total Clients', count: clients.length, pub: clients.filter((r) => r.is_published !== false).length, icon: Building2 },
    { label: 'Total Business Partners', count: partners.length, pub: partners.filter((r) => r.is_published !== false).length, icon: Handshake },
    { label: 'Total Industries', count: industries.length, pub: industries.filter((r) => r.is_published !== false).length, icon: Layers },
    { label: 'Total Testimonials', count: testimonials.length, pub: testimonials.filter((r) => r.is_published !== false).length, icon: MessageSquareQuote },
  ];

  return (
    <div className="space-y-6">
      {migrationMissing && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <div>
            <p className="font-semibold">Database setup required (Migration 016)</p>
            <p className="mt-0.5 text-xs text-amber-800">
              Run <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">supabase/migrations/016_our_clients_module.sql</code> in your Supabase SQL Editor to enable saving clients, industries, partners, and testimonials.
            </p>
          </div>
        </div>
      )}

      {/* KPI Overview */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="rounded-2xl border border-line-subtle bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  {s.pub} live
                </span>
              </div>
              <p className="mt-4 font-display text-2xl font-extrabold text-navy-900">{s.count}</p>
              <p className="mt-0.5 text-xs font-medium text-ink-secondary">{s.label}</p>
            </div>
          );
        })}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = t.id === subTab;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                active
                  ? 'bg-navy-900 text-gold-400 shadow-sm'
                  : 'border border-line-subtle bg-white text-ink-secondary hover:border-gold-500 hover:text-navy-900'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Toolbar: Search, Filter & Add */}
      <div className="rounded-2xl border border-line-subtle bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder={`Search ${activeTabMeta.label.toLowerCase()}…`}
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-500/35"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-500/35"
            >
              <option value="all">All statuses</option>
              <option value="published">Published only</option>
              <option value="hidden">Hidden only</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {subTab === 'clients' && (
              <>
                <button
                  type="button"
                  disabled={migrationMissing}
                  onClick={() => setPasteModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-navy-900/20 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 transition-colors hover:border-gold-500 hover:bg-gold-500/10 disabled:opacity-50"
                >
                  <ClipboardPaste className="h-4 w-4 text-gold-700" aria-hidden="true" />
                  Copy &amp; Paste Logos
                </button>
                <button
                  type="button"
                  disabled={migrationMissing}
                  onClick={() => setBulkModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-gold-500 px-4 py-2.5 text-sm font-bold text-navy-950 transition-colors hover:bg-gold-400 disabled:opacity-50"
                >
                  <UploadCloud className="h-4 w-4" aria-hidden="true" />
                  Bulk Upload Logos
                </button>
              </>
            )}
            <button
              type="button"
              disabled={migrationMissing}
              onClick={openAddModal}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add {subTab === 'partners' ? 'Partner' : subTab === 'industries' ? 'Industry' : subTab === 'testimonials' ? 'Testimonial' : 'Client'}
            </button>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-500/40 bg-gold-500/10 px-4 py-2.5 text-xs">
            <span className="font-bold text-navy-900">{selectedIds.length} item(s) selected</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkVisibility(true)}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Publish Selected
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkVisibility(false)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-50"
              >
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> Hide Selected
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => setBulkDeleteOpen(true)}
                className="inline-flex items-center gap-1 rounded-md bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete Selected
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-2 py-1 font-semibold text-slate-600 hover:text-navy-900"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Listing Table */}
        <div className="mt-5 overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-sm text-ink-secondary">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Loading {activeTabMeta.label.toLowerCase()}…
            </div>
          ) : pagedRows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-[#FAF9F5] py-12 text-center text-sm text-ink-secondary">
              No {activeTabMeta.label.toLowerCase()} found. Click “Add” to create one.
            </div>
          ) : (
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line-subtle text-xs font-bold uppercase tracking-wider text-ink-secondary">
                  <th className="w-10 py-3 pr-2">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      aria-label="Select all visible rows"
                      className="h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-gold-500"
                    />
                  </th>
                  <th className="py-3 pr-3">Preview</th>
                  <th className="py-3 pr-3">{subTab === 'testimonials' ? 'Client / Quote' : 'Name & Details'}</th>
                  <th className="py-3 pr-3">Order</th>
                  <th className="py-3 pr-3">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedRows.map((row) => {
                  const thumb = row[imgFields.urlKey];
                  const title = subTab === 'testimonials' ? row.client_name : row.name;
                  const globalIdx = currentRows.findIndex((r) => r.id === row.id);
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-2">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(row.id)}
                          onChange={() => toggleSelectRow(row.id)}
                          aria-label={`Select ${title}`}
                          className="h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-gold-500"
                        />
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex h-12 w-16 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-[#FAF9F5] p-1">
                          {thumb ? (
                            <img src={thumb} alt={title} className="max-h-full max-w-full object-contain" />
                          ) : (
                            <ImagePlus className="h-4 w-4 text-slate-300" aria-hidden="true" />
                          )}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-navy-900">{title}</p>
                        {subTab === 'testimonials' ? (
                          <>
                            <p className="text-xs text-ink-secondary">
                              {[row.designation, row.company_name].filter(Boolean).join(' · ') || '—'}
                            </p>
                            <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-slate-500">
                              {row.testimonial}
                            </p>
                            {row.rating && (
                              <span className="mt-1 inline-flex items-center gap-0.5 text-[11px] font-semibold text-gold-700">
                                <Star className="h-3 w-3 fill-[#d0ac51] text-[#d0ac51]" aria-hidden="true" />
                                {row.rating}/5
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            {row.description && (
                              <p className="line-clamp-1 max-w-md text-xs text-slate-500">{row.description}</p>
                            )}
                            {row.website_url && (
                              <a
                                href={row.website_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-gold-700 hover:underline"
                              >
                                {row.website_url}
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                            )}
                          </>
                        )}
                      </td>
                      <td className="py-3 pr-3 font-numeric text-xs font-semibold text-slate-600">
                        <div className="inline-flex items-center gap-1">
                          <span className="w-5 text-center">{row.sort_order ?? 1}</span>
                          <button
                            type="button"
                            disabled={globalIdx <= 0}
                            onClick={() => handleMoveOrder(row, -1)}
                            aria-label={`Move ${title} up`}
                            className="rounded border border-slate-200 p-0.5 text-slate-500 hover:border-gold-500 hover:text-navy-900 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={globalIdx < 0 || globalIdx >= currentRows.length - 1}
                            onClick={() => handleMoveOrder(row, 1)}
                            aria-label={`Move ${title} down`}
                            className="rounded border border-slate-200 p-0.5 text-slate-500 hover:border-gold-500 hover:text-navy-900 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <button
                          type="button"
                          onClick={() => handleTogglePublished(row)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            row.is_published !== false
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                          }`}
                        >
                          {row.is_published !== false ? (
                            <>
                              <Eye className="h-3 w-3" aria-hidden="true" /> Published
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3 w-3" aria-hidden="true" /> Hidden
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(row)}
                            aria-label={`Edit ${title}`}
                            className="rounded-lg border border-slate-200 p-2 text-navy-900 hover:border-gold-500 hover:text-gold-700"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(row)}
                            aria-label={`Delete ${title}`}
                            className="rounded-lg border border-slate-200 p-2 text-red-600 hover:border-red-300 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {filteredRows.length > PAGE_SIZE && (
          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-ink-secondary">
            <span>
              Page {safePage} of {totalPages} ({filteredRows.length} items)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-navy-900 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-navy-900 disabled:opacity-40"
              >
                Next <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[65] flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90svh] w-full max-w-xl overflow-y-auto rounded-2xl border border-line-subtle bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-line-subtle pb-4">
              <h3 className="font-display text-lg font-bold text-navy-900">
                {editingId ? 'Edit' : 'Add'} {activeTabMeta.label.replace(/s$/, '')}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              {formError && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {formError}
                </div>
              )}

              {/* Image Upload & Preview */}
              <div>
                <label className="block text-sm font-semibold text-navy-900">{imgFields.label}</label>
                <div className="mt-2 flex flex-wrap items-center gap-4">
                  <div className="flex h-20 w-28 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-[#FAF9F5] p-2">
                    {form[imgFields.urlKey] ? (
                      <img src={form[imgFields.urlKey]} alt="Preview" className="max-h-full max-w-full object-contain" />
                    ) : (
                      <ImagePlus className="h-6 w-6 text-slate-300" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-navy-900/20 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:border-gold-500 hover:bg-gold-500/10">
                      {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
                      {uploading ? 'Uploading…' : 'Upload Image'}
                      <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={handleImageUpload} className="hidden" disabled={uploading} />
                    </label>
                    {form[imgFields.urlKey] && (
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-1 text-[11px] text-ink-secondary">PNG, JPG, WebP, or SVG — max 5 MB.</p>
              </div>

              {subTab === 'testimonials' ? (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-semibold text-navy-900">Client Name *</label>
                      <input type="text" required value={form.client_name || ''} onChange={(e) => setForm({ ...form, client_name: e.target.value })} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-navy-900">Company Name</label>
                      <input type="text" value={form.company_name || ''} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className={inputClass} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-semibold text-navy-900">Designation</label>
                      <input type="text" value={form.designation || ''} onChange={(e) => setForm({ ...form, designation: e.target.value })} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-navy-900">Rating (Optional)</label>
                      <select value={form.rating ?? ''} onChange={(e) => setForm({ ...form, rating: e.target.value ? Number(e.target.value) : '' })} className={inputClass}>
                        <option value="">No rating</option>
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>{n} {n === 1 ? 'Star' : 'Stars'}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-navy-900">Testimonial *</label>
                    <textarea rows={4} required value={form.testimonial || ''} onChange={(e) => setForm({ ...form, testimonial: e.target.value })} className={inputClass} />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-navy-900">Name *</label>
                    <input type="text" required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
                  </div>
                  {(subTab === 'clients' || subTab === 'partners') && (
                    <div>
                      <label className="block text-sm font-semibold text-navy-900">Website URL</label>
                      <input type="text" inputMode="url" placeholder="https://example.com" value={form.website_url || ''} onChange={(e) => setForm({ ...form, website_url: e.target.value })} className={inputClass} />
                    </div>
                  )}
                  {(subTab === 'clients' || subTab === 'industries') && (
                    <div>
                      <label className="block text-sm font-semibold text-navy-900">Description</label>
                      <textarea rows={3} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClass} />
                    </div>
                  )}
                </>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-navy-900">Display Order</label>
                  <input type="number" min={1} value={form.sort_order ?? 1} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} className={inputClass} />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-navy-900">
                    <input
                      type="checkbox"
                      checked={form.is_published !== false}
                      onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-gold-500"
                    />
                    Published on website
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-line-subtle pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-2 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
                >
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name || deleteTarget?.client_name || 'item'}?`}
        description="This will permanently remove this record from Supabase and cannot be undone."
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        title={`Delete ${selectedIds.length} selected item(s)?`}
        description="This will permanently remove all selected records and their uploaded images from Supabase."
        confirmLabel={`Delete ${selectedIds.length}`}
        busy={bulkBusy}
        onConfirm={handleBulkDeleteConfirm}
        onCancel={() => setBulkDeleteOpen(false)}
      />

      <AdvancedBulkUploadModal
        open={bulkModalOpen}
        entity="clients"
        startingOrder={clients.length + 1}
        existingNames={clients.map((c) => c.name)}
        onOpenSheetCropper={() => setSheetCropperOpen(true)}
        onClose={() => setBulkModalOpen(false)}
        onComplete={fetchAll}
        showToast={showToast}
        onLogActivity={onLogActivity}
      />

      <BulkLogoUploadModal
        open={sheetCropperOpen}
        startingOrder={clients.length + 1}
        onClose={() => setSheetCropperOpen(false)}
        onComplete={fetchAll}
        showToast={showToast}
        onLogActivity={onLogActivity}
      />

      <CopyPasteLogosModal
        open={pasteModalOpen}
        startingOrder={clients.length + 1}
        onClose={() => setPasteModalOpen(false)}
        onComplete={fetchAll}
        showToast={showToast}
        onLogActivity={onLogActivity}
      />
    </div>
  );
}
