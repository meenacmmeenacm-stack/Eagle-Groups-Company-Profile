import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  BadgeCheck,
  BookOpenCheck,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileImage,
  FileText,
  ImageUp,
  Info,
  LayoutTemplate,
  Palette,
  Pencil,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Type,
  UploadCloud,
  X,
} from 'lucide-react';
import { siteContent } from '../../data/siteContent';
import { supabase } from '../../lib/supabase';
import { VisitingCardPair } from '../VisitingCard3D';
import {
  DEFAULT_VISITING_CARD_DESIGN,
  VISITING_CARD_COLOR_THEMES,
  VISITING_CARD_FONTS,
  VISITING_CARD_TEMPLATES,
  getVisitingCardTheme,
} from '../../lib/visitingCardDesign';
import {
  resolveSideDesigns,
  defaultContactItems,
} from '../../lib/visitingCardSideDesign';
import { ConfirmDialog } from './ConfirmDialog';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ORIGINAL_TYPES = [...IMAGE_TYPES, 'application/pdf'];
const MAX_CARD_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_ORIGINAL_BYTES = 15 * 1024 * 1024;

const EMPTY_FORM = {
  company_slug: 'eagle-vision-tech',
  manager_name: '',
  designation: 'Manager',
  department: '',
  email: '',
  phone: '',
  whatsapp: '',
  sort_order: 0,
  is_published: true,
  ...DEFAULT_VISITING_CARD_DESIGN,
};

const TEMPLATE_SUGGESTED_THEMES = {
  'executive-navy': 'navy-gold',
  'clean-white': 'clean-white',
  'royal-center': 'royal-purple',
  'modern-band': 'ocean-blue',
  'photo-profile': 'teal-mint',
  'gold-premium': 'black-gold',
};

function formatBytes(bytes = 0) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function extensionFor(file) {
  const fromName = file.name.split('.').pop()?.toLowerCase();
  if (fromName && fromName.length <= 5) return fromName === 'jpeg' ? 'jpg' : fromName;
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  if (file.type === 'application/pdf') return 'pdf';
  return 'jpg';
}

function normalizedMimeType(file) {
  if (file.type === 'image/jpg') return 'image/jpeg';
  if (file.type) return file.type;
  const extension = extensionFor(file);
  return {
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    pdf: 'application/pdf',
  }[extension] || '';
}

function readImageDimensions(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const dimensions = { width: image.naturalWidth, height: image.naturalHeight };
      URL.revokeObjectURL(url);
      resolve(dimensions);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('The selected image could not be read. Please export it again as JPG or PNG.'));
    };
    image.src = url;
  });
}

async function validateCardImage(file, label) {
  if (!IMAGE_TYPES.includes(normalizedMimeType(file))) {
    throw new Error(
      `${label} must be a JPG, PNG, or WebP image. A PDF cannot be used for the 3D flip; upload the PDF in the optional Original file field and upload the front design as JPG/PNG here.`
    );
  }
  if (file.size > MAX_CARD_IMAGE_BYTES) {
    throw new Error(`${label} must be 10 MB or smaller. Current size: ${formatBytes(file.size)}.`);
  }
  const { width, height } = await readImageDimensions(file);
  const ratio = width / height;
  if (width < 500 || height < 286) {
    throw new Error(
      `${label} is too small (${width} × ${height}px). Upload at least 500 × 286px; 1050 × 600px or 2100 × 1200px is recommended for a sharp card.`
    );
  }
  if (ratio < 1.2 || ratio > 2.4) {
    throw new Error(
      `${label} has the wrong shape (${width} × ${height}px). Please upload a landscape visiting-card image, ideally 1.75:1 — for example 1050 × 600px or 2100 × 1200px.`
    );
  }
  return {
    width,
    height,
    ratio,
    warning:
      ratio < 1.55 || ratio > 1.95 || width < 1050
        ? 'Accepted. For the sharpest result, 2100 × 1200px is recommended; this image will be centre-fitted to the card.'
        : '',
  };
}

async function validateProfileImage(file, label) {
  if (!IMAGE_TYPES.includes(normalizedMimeType(file))) {
    throw new Error(`${label} must be a JPG, PNG, or WebP image.`);
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error(`${label} must be 5 MB or smaller. Current size: ${formatBytes(file.size)}.`);
  }
  const { width, height } = await readImageDimensions(file);
  if (width < 200 || height < 200) {
    throw new Error(`${label} is too small (${width} × ${height}px). Upload at least 200 × 200px; 800 × 800px is recommended.`);
  }
  return { width, height, ratio: width / height, warning: '' };
}

function validateOriginal(file) {
  if (!ORIGINAL_TYPES.includes(normalizedMimeType(file))) {
    throw new Error('Original file must be PDF, JPG, PNG, or WebP.');
  }
  if (file.size > MAX_ORIGINAL_BYTES) {
    throw new Error(`Original file must be 15 MB or smaller. Current size: ${formatBytes(file.size)}.`);
  }
}

function UploadField({
  title,
  required,
  description,
  accept,
  fileState,
  existingUrl,
  existingName,
  onSelect,
  onClear,
  previewClassName = 'aspect-[1.75/1] w-full max-w-sm object-cover',
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const previewUrl = fileState?.previewUrl || existingUrl;
  const isPdf = fileState?.file?.type === 'application/pdf' || existingName?.toLowerCase().endsWith('.pdf');

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label className="text-xs font-bold text-navy-900">
          {title} {required && <span className="text-red-600">*</span>}
        </label>
        {(fileState || existingUrl) && (
          <span className="inline-flex items-center gap-1 text-[0.68rem] font-bold uppercase tracking-wide text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Ready
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files?.[0];
          if (file) onSelect(file);
        }}
        className={`mt-2 flex min-h-36 w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed p-4 text-center transition-colors ${
          dragging
            ? 'border-gold-500 bg-gold-500/10'
            : 'border-slate-300 bg-surface-muted hover:border-gold-500 hover:bg-gold-500/5'
        }`}
      >
        {previewUrl && !isPdf ? (
          <img
            src={previewUrl}
            alt={`${title} preview`}
            className={`${previewClassName} rounded-xl shadow-md ring-1 ring-slate-200`}
          />
        ) : (
          <>
            {isPdf ? (
              <FileText className="h-9 w-9 text-red-600" />
            ) : (
              <UploadCloud className="h-9 w-9 text-gold-600" />
            )}
            <span className="mt-2 text-sm font-bold text-navy-900">
              {fileState || existingUrl ? 'Replace file' : 'Click or drag & drop'}
            </span>
          </>
        )}
        <span className="mt-3 max-w-full truncate text-xs font-semibold text-ink-secondary">
          {fileState?.file?.name || existingName || description}
        </span>
        {fileState?.meta && (
          <span className="mt-1 text-[0.68rem] font-medium text-emerald-700">
            {fileState.meta.width} × {fileState.meta.height}px · {formatBytes(fileState.file.size)} · ready
            {fileState.meta.warning ? ` · ${fileState.meta.warning}` : ' · shape approved'}
          </span>
        )}
        {fileState && !fileState.meta && (
          <span className="mt-1 text-[0.68rem] font-medium text-emerald-700">
            {formatBytes(fileState.file.size)} · ready to upload
          </span>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onSelect(file);
        }}
      />
      {fileState && (
        <button
          type="button"
          onClick={onClear}
          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
        >
          <X className="h-3.5 w-3.5" /> Remove selected file
        </button>
      )}
    </div>
  );
}

function OptionGroup({ label, value, options, onChange }) {
  return (
    <div>
      <label className="text-xs font-bold text-navy-900">{label}</label>
      <div className="mt-1.5 flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-surface-muted p-1.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              value === option.value
                ? 'bg-navy-900 text-gold-300 shadow-sm'
                : 'text-ink-secondary hover:bg-white hover:text-navy-900'
            }`}
          >
            {option.icon}
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AdminVisitingCardsTab({
  cards,
  onSaveCard,
  onToggleCard,
  onDeleteCard,
  onNotify,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState(null);
  const [files, setFiles] = useState({ front: null, back: null, original: null, photo: null, logo: null });
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [formStatus, setFormStatus] = useState(null);
  const formRef = useRef(null);
  const statusRef = useRef(null);

  const companyName =
    siteContent.companies.find((company) => company.slug === form.company_slug)?.name ||
    'Eagle Vision Tech';

  const previewCard = useMemo(
    () => ({
      ...editing,
      ...form,
      front_image_url: files.front?.previewUrl || editing?.front_image_url || '',
      back_image_url: files.back?.previewUrl || editing?.back_image_url || '',
      photo_url: files.photo?.previewUrl || editing?.photo_url || '',
      logo_url: files.logo?.previewUrl || editing?.logo_url || '',
    }),
    [editing, files.back, files.front, files.logo, files.photo, form]
  );

  const filteredCards = useMemo(() => {
    const query = search.trim().toLowerCase();
    return cards.filter((card) => {
      const matchesCompany = companyFilter === 'all' || card.company_slug === companyFilter;
      const matchesSearch =
        !query ||
        [card.manager_name, card.designation, card.department, card.employee_id, card.display_company_name, card.card_title, card.email, card.phone]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(query);
      return matchesCompany && matchesSearch;
    });
  }, [cards, companyFilter, search]);

  useEffect(
    () => () => {
      Object.values(files).forEach((item) => {
        if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    },
    // Object URLs are revoked when replaced/cleared; this handles unmount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Build side design objects from form values (Stage A)
  const sideDesigns = useMemo(() =>
    resolveSideDesigns({
      template_id: form.template_id || DEFAULT_VISITING_CARD_DESIGN.template_id,
      color_theme: form.color_theme || DEFAULT_VISITING_CARD_DESIGN.color_theme,
      primary_color: form.primary_color || DEFAULT_VISITING_CARD_DESIGN.primary_color,
      secondary_color: form.secondary_color || DEFAULT_VISITING_CARD_DESIGN.secondary_color,
      accent_color: form.accent_color || DEFAULT_VISITING_CARD_DESIGN.accent_color,
      text_color: form.text_color || DEFAULT_VISITING_CARD_DESIGN.text_color,
      gradient_angle: Number.isFinite(Number(form.gradient_angle)) ? Number(form.gradient_angle) : 135,
      font_style: form.font_style || DEFAULT_VISITING_CARD_DESIGN.font_style,
      alignment: form.alignment || DEFAULT_VISITING_CARD_DESIGN.alignment,
      logo_position: form.logo_position || DEFAULT_VISITING_CARD_DESIGN.logo_position,
      photo_shape: form.photo_shape || DEFAULT_VISITING_CARD_DESIGN.photo_shape,
      photo_position: form.photo_position || DEFAULT_VISITING_CARD_DESIGN.photo_position,
      show_logo: Boolean(form.show_logo),
      show_photo: Boolean(form.show_photo),
    }),
    [form]
  );

  // Build contact presentation references from form values
  const contactRefs = useMemo(() =>
    defaultContactItems({
      phone: form.phone || '',
      whatsapp: form.whatsapp || '',
      email: form.email || '',
      website: form.website || '',
      address: form.address || '',
    }),
    [form]
  );

  const updateForm = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const applyColorTheme = (themeId) => {
    const theme = getVisitingCardTheme(themeId);
    setForm((current) => ({
      ...current,
      color_theme: theme.id,
      primary_color: theme.primary_color,
      secondary_color: theme.secondary_color,
      accent_color: theme.accent_color,
      text_color: theme.text_color,
    }));
  };

  const applyTemplate = (templateId) => {
    const theme = getVisitingCardTheme(TEMPLATE_SUGGESTED_THEMES[templateId]);
    setForm((current) => ({
      ...current,
      template_id: templateId,
      color_theme: theme.id,
      primary_color: theme.primary_color,
      secondary_color: theme.secondary_color,
      accent_color: theme.accent_color,
      text_color: theme.text_color,
      alignment: templateId === 'royal-center' ? 'center' : current.alignment,
      logo_position: templateId === 'royal-center' ? 'center' : current.logo_position,
    }));
  };

  const updateCustomColor = (field, value) =>
    setForm((current) => ({ ...current, [field]: value, color_theme: 'custom' }));

  const clearFile = (kind) => {
    setFiles((current) => {
      if (current[kind]?.previewUrl) URL.revokeObjectURL(current[kind].previewUrl);
      return { ...current, [kind]: null };
    });
  };

  const selectFile = async (kind, file) => {
    try {
      let meta = null;
      if (kind === 'front') meta = await validateCardImage(file, 'Front side');
      if (kind === 'back') meta = await validateCardImage(file, 'Back side');
      if (kind === 'original') validateOriginal(file);
      if (kind === 'photo') meta = await validateProfileImage(file, 'Employee photo');
      if (kind === 'logo') meta = await validateProfileImage(file, 'Company logo');

      setFiles((current) => {
        if (current[kind]?.previewUrl) URL.revokeObjectURL(current[kind].previewUrl);
        return {
          ...current,
          [kind]: {
            file,
            meta,
            previewUrl: normalizedMimeType(file).startsWith('image/') ? URL.createObjectURL(file) : '',
          },
        };
      });
      const labels = {
        front: 'Front side',
        back: 'Back side',
        original: 'Original file',
        photo: 'Employee photo',
        logo: 'Company logo',
      };
      const message = `${labels[kind]} checked and ready. Check the live preview, then click “Publish visiting card”.`;
      setFormStatus({ type: 'success', message });
      onNotify('success', message);
    } catch (error) {
      setFormStatus({ type: 'error', message: error.message });
      onNotify('error', error.message);
      requestAnimationFrame(() => statusRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    }
  };

  const resetForm = () => {
    Object.values(files).forEach((item) => {
      if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    setFiles({ front: null, back: null, original: null, photo: null, logo: null });
    setEditing(null);
    setForm(EMPTY_FORM);
  };

  const startEdit = (card) => {
    resetForm();
    setFormStatus(null);
    setEditing(card);
    setForm({
      company_slug: card.company_slug || 'eagle-vision-tech',
      manager_name: card.manager_name || '',
      designation: card.designation || 'Manager',
      department: card.department || '',
      email: card.email || '',
      phone: card.phone || '',
      whatsapp: card.whatsapp || '',
      sort_order: card.sort_order || 0,
      is_published: Boolean(card.is_published),
      display_company_name: card.display_company_name || '',
      card_title: card.card_title || '',
      employee_id: card.employee_id || '',
      address: card.address || '',
      website: card.website || '',
      template_id: card.template_id || DEFAULT_VISITING_CARD_DESIGN.template_id,
      color_theme: card.color_theme || DEFAULT_VISITING_CARD_DESIGN.color_theme,
      primary_color: card.primary_color || DEFAULT_VISITING_CARD_DESIGN.primary_color,
      secondary_color: card.secondary_color || DEFAULT_VISITING_CARD_DESIGN.secondary_color,
      accent_color: card.accent_color || DEFAULT_VISITING_CARD_DESIGN.accent_color,
      text_color: card.text_color || DEFAULT_VISITING_CARD_DESIGN.text_color,
      gradient_angle: card.gradient_angle ?? DEFAULT_VISITING_CARD_DESIGN.gradient_angle,
      font_style: card.font_style || DEFAULT_VISITING_CARD_DESIGN.font_style,
      alignment: card.alignment || DEFAULT_VISITING_CARD_DESIGN.alignment,
      logo_position: card.logo_position || DEFAULT_VISITING_CARD_DESIGN.logo_position,
      photo_shape: card.photo_shape || DEFAULT_VISITING_CARD_DESIGN.photo_shape,
      photo_position: card.photo_position || DEFAULT_VISITING_CARD_DESIGN.photo_position,
      show_logo: card.show_logo !== false,
      show_photo: card.show_photo !== false,
    });
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const uploadOne = async (kind, fileState, folder) => {
    if (!fileState) return null;
    const file = fileState.file;
    const path = `visiting-cards/${form.company_slug}/${folder}/${kind}.${extensionFor(file)}`;
    const { error } = await supabase.storage.from('site-media').upload(path, file, {
      contentType: normalizedMimeType(file),
      cacheControl: '31536000',
      upsert: false,
    });
    if (error) {
      throw new Error(
        `${kind === 'original' ? 'Original file' : `${kind[0].toUpperCase()}${kind.slice(1)} image`} upload was rejected by Supabase Storage: ${error.message}`
      );
    }
    const { data } = supabase.storage.from('site-media').getPublicUrl(path);
    return { path, url: data?.publicUrl || '' };
  };

  const failSubmit = (message) => {
    setFormStatus({ type: 'error', message });
    onNotify('error', message);
    requestAnimationFrame(() => statusRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.manager_name.trim()) return failSubmit('Enter the employee name before publishing.');
    if (!form.designation.trim()) return failSubmit('Enter the designation before uploading.');
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return failSubmit('Enter a valid email address or leave the email field empty.');
    }

    setSaving(true);
    setFormStatus({ type: 'info', message: 'Checking your admin login…' });
    const uploadedPaths = [];
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData?.session) {
        throw new Error('Your admin login session has expired. Please logout, login again, and retry the upload.');
      }
      const { data: role, error: roleError } = await supabase.rpc('get_my_admin_role');
      if (roleError || !['super_admin', 'admin', 'content_manager'].includes(role)) {
        throw new Error('This login does not have content-admin permission to upload visiting cards. Please login with the Super Admin account.');
      }

      const folder = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      if (files.photo) setFormStatus({ type: 'info', message: 'Uploading employee photo…' });
      const photoUpload = await uploadOne('photo', files.photo, folder);
      if (photoUpload) uploadedPaths.push(photoUpload.path);
      if (files.logo) setFormStatus({ type: 'info', message: 'Uploading company logo…' });
      const logoUpload = await uploadOne('logo', files.logo, folder);
      if (logoUpload) uploadedPaths.push(logoUpload.path);
      if (files.front) setFormStatus({ type: 'info', message: 'Uploading front side image to Supabase Storage…' });
      const frontUpload = await uploadOne('front', files.front, folder);
      if (frontUpload) uploadedPaths.push(frontUpload.path);
      if (files.back) setFormStatus({ type: 'info', message: 'Uploading back side image…' });
      const backUpload = await uploadOne('back', files.back, folder);
      if (backUpload) uploadedPaths.push(backUpload.path);
      if (files.original) setFormStatus({ type: 'info', message: 'Uploading original downloadable file…' });
      const originalUpload = await uploadOne('original', files.original, folder);
      if (originalUpload) uploadedPaths.push(originalUpload.path);

      const payload = {
        company_slug: form.company_slug,
        manager_name: form.manager_name.trim(),
        designation: form.designation.trim(),
        department: form.department.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        whatsapp: form.whatsapp.trim(),
        sort_order: Number(form.sort_order) || 0,
        is_published: Boolean(form.is_published),
        display_company_name: form.display_company_name.trim(),
        card_title: form.card_title.trim(),
        employee_id: form.employee_id.trim(),
        address: form.address.trim(),
        website: form.website.trim(),
        photo_path: photoUpload?.path || editing?.photo_path || '',
        photo_url: photoUpload?.url || editing?.photo_url || '',
        logo_path: logoUpload?.path || editing?.logo_path || '',
        logo_url: logoUpload?.url || editing?.logo_url || '',
        template_id: form.template_id,
        color_theme: form.color_theme,
        primary_color: form.primary_color,
        secondary_color: form.secondary_color,
        accent_color: form.accent_color,
        text_color: form.text_color,
        gradient_angle: Number.isFinite(Number(form.gradient_angle)) ? Number(form.gradient_angle) : 135,
        font_style: form.font_style,
        alignment: form.alignment,
        logo_position: form.logo_position,
        photo_shape: form.photo_shape,
        photo_position: form.photo_position,
        show_logo: Boolean(form.show_logo),
        show_photo: Boolean(form.show_photo),
        front_image_path: frontUpload?.path || editing?.front_image_path || '',
        front_image_url: frontUpload?.url || editing?.front_image_url || '',
        back_image_path: backUpload?.path || editing?.back_image_path || '',
        back_image_url: backUpload?.url || editing?.back_image_url || '',
        original_file_path: originalUpload?.path || editing?.original_file_path || '',
        original_file_url: originalUpload?.url || editing?.original_file_url || '',
        original_file_name: files.original?.file?.name || editing?.original_file_name || '',
        original_file_type: files.original ? normalizedMimeType(files.original.file) : editing?.original_file_type || '',
        original_file_size_bytes: files.original?.file?.size || editing?.original_file_size_bytes || 0,
        front_design: sideDesigns.front,
        back_design: sideDesigns.back,
        contact_items: contactRefs,
      };

      setFormStatus({ type: 'info', message: form.is_published ? 'Saving and publishing the visiting card…' : 'Saving the hidden visiting-card draft…' });
      const result = await onSaveCard(editing?.id || null, payload);
      const isOk = result && (typeof result === 'object' ? result.ok !== false : Boolean(result));
      if (!isOk) {
        const dbErr = result && typeof result === 'object' ? result.error : null;
        console.error('[Visiting Card Save Failed]', {
          step: 'visiting_cards_save',
          payloadKeys: Object.keys(payload),
          error: dbErr || result,
        });
        if (uploadedPaths.length) {
          const { error: cleanupError } = await supabase.storage
            .from('site-media')
            .remove(uploadedPaths);
          if (cleanupError) {
            console.error('[Visiting Card Orphan Cleanup Error]', {
              paths: uploadedPaths,
              error: cleanupError,
            });
          }
        }
        const detailsText = dbErr
          ? [
              dbErr.message || 'Database rejected the visiting card record.',
              dbErr.code ? `Code: ${dbErr.code}` : '',
              dbErr.details ? `Details: ${dbErr.details}` : '',
              dbErr.hint ? `Hint: ${dbErr.hint}` : '',
            ]
              .filter(Boolean)
              .join(' | ')
          : 'The files reached Storage, but Supabase could not save/publish the card record.';
        failSubmit(
          `Database save failed — ${detailsText}${uploadedPaths.length ? ' (Newly uploaded files were removed so you can safely retry.)' : ''}`
        );
        return;
      }

      if (editing) {
        const replacedPaths = [
          photoUpload ? editing.photo_path : '',
          logoUpload ? editing.logo_path : '',
          frontUpload ? editing.front_image_path : '',
          backUpload ? editing.back_image_path : '',
          originalUpload ? editing.original_file_path : '',
        ].filter(Boolean);
        if (replacedPaths.length) {
          const { error: removeOldError } = await supabase.storage
            .from('site-media')
            .remove(replacedPaths);
          if (removeOldError) {
            console.warn('[Visiting Card Old File Cleanup Warning]', removeOldError);
          }
        }
      }
      const wasPublished = form.is_published;
      resetForm();
      setFormStatus({
        type: 'success',
        message: wasPublished
          ? 'Visiting card published successfully. It is now visible on the home page and the selected company page. The form is ready to add another card.'
          : 'Visiting card saved as a hidden draft. Publish it from the uploaded cards list when ready. The form is ready to add another card.',
      });
    } catch (error) {
      console.error('[Visiting Card Upload Exception]', {
        message: error?.message,
        code: error?.code,
        details: error?.details,
        hint: error?.hint,
        error,
      });
      if (uploadedPaths.length) {
        const { error: cleanupError } = await supabase.storage
          .from('site-media')
          .remove(uploadedPaths);
        if (cleanupError) {
          console.error('[Visiting Card Orphan Cleanup Error]', cleanupError);
        }
      }
      failSubmit(`Visiting card upload failed: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const deleted = await onDeleteCard(deleteTarget);
      if (deleted) {
        if (editing?.id === deleteTarget.id) resetForm();
        setDeleteTarget(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  const inputClass =
    'mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 outline-none transition-colors focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20';

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl border border-gold-500/35 bg-navy-900 text-white shadow-lg">
        <div className="grid gap-6 p-6 lg:grid-cols-[1.15fr_0.85fr] lg:p-8">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-gold-500/10 px-3 py-1.5 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-gold-300">
              <BookOpenCheck className="h-4 w-4" /> Admin upload guide — visible only in Admin Panel
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold">3D Employee Visiting Cards</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
              Design each card in the Admin Panel: custom logo and company title, employee photo,
              employee ID, address, predefined template, predefined or custom gradient colors, clean
              font style and alignment. Uploaded front/back images still take priority when present.
              You can add multiple visiting cards, one person at a time.
            </p>
            <ol className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              {[
                'Select Eagle Vision Tech (or another group company).',
                'Enter name, designation, department, employee ID, address and contact details.',
                'Choose a predefined template and color theme, or customize gradient colors and font.',
                'Upload employee photo and company logo, then set alignment and photo position/shape.',
                'Optional: upload actual front/back images or original PDF; uploaded card images take priority.',
                'Check the live 3D preview, keep Published ON, publish, then repeat to add more cards.',
              ].map((step, index) => (
                <li key={step} className="flex gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold-500 text-xs font-black text-navy-950">
                    {index + 1}
                  </span>
                  <span className="leading-relaxed text-slate-200">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-gold-300">
              <ShieldCheck className="h-5 w-5" /> Correct file specification
            </h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="rounded-2xl bg-navy-950/55 p-3.5">
                <dt className="font-bold text-white">Front & back images</dt>
                <dd className="mt-1 leading-relaxed text-slate-300">
                  JPG, PNG, or WebP · landscape · maximum 10 MB each (under 5 MB recommended)
                </dd>
              </div>
              <div className="rounded-2xl bg-navy-950/55 p-3.5">
                <dt className="font-bold text-white">Best size</dt>
                <dd className="mt-1 leading-relaxed text-slate-300">
                  <strong className="text-gold-300">2100 × 1200px</strong> for sharp display, or
                  1050 × 600px minimum recommended. Ratio: <strong className="text-gold-300">1.75:1</strong>
                  {' '}(standard 3.5 × 2 inch card at 300 DPI).
                </dd>
              </div>
              <div className="rounded-2xl bg-navy-950/55 p-3.5">
                <dt className="font-bold text-white">Original downloadable file</dt>
                <dd className="mt-1 leading-relaxed text-slate-300">
                  PDF, JPG, PNG, or WebP · maximum 15 MB. Use the print-ready PDF here if available.
                </dd>
              </div>
              <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 p-3.5 text-amber-100">
                <dt className="font-bold">Do not upload</dt>
                <dd className="mt-1 leading-relaxed">
                  Portrait images, screenshots with phone borders, blurry photos of a physical card,
                  front+back combined in one image, or text touching the edge. Keep at least 60px safe
                  margin inside a 2100 × 1200px design.
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <div ref={formRef} className="grid scroll-mt-24 gap-6 xl:grid-cols-[1.08fr_0.92fr]">
        <form onSubmit={handleSubmit} noValidate className="rounded-3xl border border-line-subtle bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-navy-900">
                {editing ? `Edit ${editing.manager_name}` : 'Add Employee Visiting Card'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                Published cards appear automatically on the home page and the selected company page.
                If no front image is uploaded, the live preview design is generated from the entered
                data and published. Hidden cards remain visible only in this Admin Panel.
              </p>
            </div>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-full border border-slate-300 px-3.5 py-2 text-xs font-bold text-navy-900 hover:border-gold-500"
              >
                Cancel editing
              </button>
            )}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-navy-900">Company *</label>
              <select
                value={form.company_slug}
                onChange={(event) => updateForm('company_slug', event.target.value)}
                className={inputClass}
              >
                {siteContent.companies.map((company) => (
                  <option key={company.slug} value={company.slug}>
                    {company.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-navy-900">Company title on card</label>
              <input
                value={form.display_company_name}
                onChange={(event) => updateForm('display_company_name', event.target.value)}
                placeholder="Blank = selected company name"
                className={inputClass}
              />
              <p className="mt-1 text-[0.68rem] text-ink-secondary">Custom title shown beside the logo.</p>
            </div>
            <div>
              <label className="text-xs font-bold text-navy-900">Card title / tagline</label>
              <input
                value={form.card_title}
                onChange={(event) => updateForm('card_title', event.target.value)}
                placeholder="e.g. CCTV · Networking · IT Solutions"
                className={inputClass}
              />
              <p className="mt-1 text-[0.68rem] text-ink-secondary">Shown under the company title.</p>
            </div>
            <div>
              <label className="text-xs font-bold text-navy-900">Employee name *</label>
              <input
                value={form.manager_name}
                onChange={(event) => updateForm('manager_name', event.target.value)}
                placeholder="e.g. A. Lingam"
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-navy-900">Designation *</label>
              <input
                value={form.designation}
                onChange={(event) => updateForm('designation', event.target.value)}
                placeholder="e.g. Business Development Manager"
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-navy-900">Department</label>
              <input
                value={form.department}
                onChange={(event) => updateForm('department', event.target.value)}
                placeholder="e.g. CCTV & Networking"
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-navy-900">Employee ID</label>
              <input
                value={form.employee_id}
                onChange={(event) => updateForm('employee_id', event.target.value)}
                placeholder="e.g. EVT-1024"
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-navy-900">Display order</label>
              <input
                type="number"
                min="0"
                value={form.sort_order}
                onChange={(event) => updateForm('sort_order', event.target.value)}
                className={inputClass}
              />
              <p className="mt-1 text-[0.68rem] text-ink-secondary">Lower number appears first.</p>
            </div>
            <div>
              <label className="text-xs font-bold text-navy-900">Phone</label>
              <input
                value={form.phone}
                onChange={(event) => updateForm('phone', event.target.value)}
                placeholder="+91 98765 43210"
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-navy-900">WhatsApp</label>
              <input
                value={form.whatsapp}
                onChange={(event) => updateForm('whatsapp', event.target.value)}
                placeholder="Same as phone if blank"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-navy-900">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(event) => updateForm('email', event.target.value)}
                placeholder="employee@eaglevisiontech.in"
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-navy-900">Website</label>
              <input
                value={form.website}
                onChange={(event) => updateForm('website', event.target.value)}
                placeholder="www.eaglegroupsindia.com"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-navy-900">Address</label>
              <textarea
                value={form.address}
                onChange={(event) => updateForm('address', event.target.value)}
                placeholder="Office address shown on the card back"
                rows={2}
                className={`${inputClass} resize-y`}
              />
            </div>
          </div>

          <section className="mt-7 rounded-3xl border border-gold-500/35 bg-gradient-to-br from-amber-50 via-white to-slate-50 p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-gold-300">
                <Palette className="h-5 w-5" />
              </span>
              <div>
                <h4 className="font-display text-base font-bold text-navy-900">Card Design Studio</h4>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                  Every change updates the live 3D preview and the published home-page card. Uploaded
                  front/back card images take priority over the generated design.
                </p>
              </div>
            </div>

            <div className="mt-5">
              <label className="flex items-center gap-2 text-xs font-bold text-navy-900">
                <LayoutTemplate className="h-4 w-4 text-gold-700" /> Predefined card templates
              </label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {VISITING_CARD_TEMPLATES.map((template) => {
                  const theme = getVisitingCardTheme(TEMPLATE_SUGGESTED_THEMES[template.id]);
                  const selected = form.template_id === template.id;
                  return (
                    <button
                      key={template.id}
                      type="button"
                      onClick={() => applyTemplate(template.id)}
                      className={`rounded-2xl border p-2.5 text-left transition-all ${
                        selected
                          ? 'border-gold-500 bg-white shadow-md ring-2 ring-gold-500/25'
                          : 'border-slate-200 bg-white/80 hover:border-gold-400'
                      }`}
                    >
                      <span
                        className="flex aspect-[1.75/1] flex-col justify-between overflow-hidden rounded-xl p-2.5"
                        style={{
                          background: `linear-gradient(135deg, ${theme.primary_color}, ${theme.secondary_color})`,
                          color: theme.text_color,
                        }}
                      >
                        <span className="flex items-center gap-1.5 text-[0.55rem] font-extrabold">
                          <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: theme.accent_color }} />
                          Eagle Vision Tech
                        </span>
                        <span>
                          <span className="block text-[0.68rem] font-extrabold">Your Name</span>
                          <span className="block text-[0.48rem] font-bold uppercase tracking-wider" style={{ color: theme.accent_color }}>
                            Designation
                          </span>
                        </span>
                      </span>
                      <span className="mt-2 block text-xs font-extrabold text-navy-900">{template.name}</span>
                      <span className="mt-0.5 block text-[0.65rem] leading-snug text-ink-secondary">{template.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5">
              <label className="text-xs font-bold text-navy-900">Predefined color templates</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {VISITING_CARD_COLOR_THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => applyColorTheme(theme.id)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold transition-all ${
                      form.color_theme === theme.id
                        ? 'border-gold-500 bg-white text-navy-900 shadow ring-2 ring-gold-500/25'
                        : 'border-slate-200 bg-white text-ink-secondary hover:border-gold-400'
                    }`}
                  >
                    <span
                      className="h-5 w-9 rounded-full ring-1 ring-black/10"
                      style={{ background: `linear-gradient(90deg, ${theme.primary_color} 0 45%, ${theme.secondary_color} 45% 75%, ${theme.accent_color} 75%)` }}
                    />
                    {theme.name}
                  </button>
                ))}
                {form.color_theme === 'custom' && (
                  <span className="inline-flex items-center rounded-full bg-navy-900 px-3 py-2 text-xs font-bold text-gold-300">
                    Custom colors active
                  </span>
                )}
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {[
                ['primary_color', 'Gradient start color'],
                ['secondary_color', 'Gradient end color'],
                ['accent_color', 'Accent / line color'],
                ['text_color', 'Text color'],
              ].map(([field, label]) => (
                <label key={field} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3">
                  <span>
                    <span className="block text-xs font-bold text-navy-900">{label}</span>
                    <span className="mt-0.5 block font-mono text-[0.68rem] uppercase text-ink-secondary">{form[field]}</span>
                  </span>
                  <input
                    type="color"
                    value={form[field]}
                    onChange={(event) => updateCustomColor(field, event.target.value)}
                    className="h-11 w-14 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                    aria-label={label}
                  />
                </label>
              ))}
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <label className="text-xs font-bold text-navy-900">Gradient direction</label>
                  <span className="rounded-full bg-navy-900 px-2.5 py-1 text-[0.68rem] font-bold text-gold-300">
                    {form.gradient_angle}°
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="360"
                  step="5"
                  value={form.gradient_angle}
                  onChange={(event) => updateForm('gradient_angle', Number(event.target.value))}
                  className="mt-2 w-full accent-[#b8912f]"
                />
                <div
                  className="mt-2 h-4 rounded-full ring-1 ring-black/10"
                  style={{ background: `linear-gradient(${form.gradient_angle}deg, ${form.primary_color}, ${form.secondary_color})` }}
                />
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="flex items-center gap-2 text-xs font-bold text-navy-900">
                  <Type className="h-4 w-4 text-gold-700" /> Font style
                </label>
                <select
                  value={form.font_style}
                  onChange={(event) => updateForm('font_style', event.target.value)}
                  className={inputClass}
                >
                  {VISITING_CARD_FONTS.map((font) => (
                    <option key={font.id} value={font.id} style={{ fontFamily: font.family }}>
                      {font.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[0.68rem] text-ink-secondary">Clean, clear fonts selected for visiting-card readability.</p>
              </div>
              <OptionGroup
                label="Card text alignment"
                value={form.alignment}
                onChange={(value) => updateForm('alignment', value)}
                options={[
                  { value: 'left', label: 'Left', icon: <AlignLeft className="h-3.5 w-3.5" /> },
                  { value: 'center', label: 'Center', icon: <AlignCenter className="h-3.5 w-3.5" /> },
                  { value: 'right', label: 'Right', icon: <AlignRight className="h-3.5 w-3.5" /> },
                ]}
              />
              <OptionGroup
                label="Logo position"
                value={form.logo_position}
                onChange={(value) => updateForm('logo_position', value)}
                options={[
                  { value: 'left', label: 'Left' },
                  { value: 'center', label: 'Center' },
                  { value: 'right', label: 'Right' },
                ]}
              />
              <OptionGroup
                label="Photo position"
                value={form.photo_position}
                onChange={(value) => updateForm('photo_position', value)}
                options={[
                  { value: 'left', label: 'Left' },
                  { value: 'right', label: 'Right' },
                ]}
              />
              <OptionGroup
                label="Photo shape"
                value={form.photo_shape}
                onChange={(value) => updateForm('photo_shape', value)}
                options={[
                  { value: 'rounded', label: 'Rounded' },
                  { value: 'circle', label: 'Circle' },
                  { value: 'square', label: 'Square' },
                ]}
              />
              <div className="grid gap-2">
                {[
                  ['show_logo', 'Show logo'],
                  ['show_photo', 'Show employee photo'],
                ].map(([field, label]) => (
                  <label key={field} className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-navy-900">
                    {label}
                    <input
                      type="checkbox"
                      checked={form[field]}
                      onChange={(event) => updateForm(field, event.target.checked)}
                      className="h-4 w-4 accent-[#b8912f]"
                    />
                  </label>
                ))}
              </div>
            </div>
          </section>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <UploadField
              title="Employee photo (optional)"
              description="JPG/PNG/WebP · square recommended · max 5 MB"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              fileState={files.photo}
              existingUrl={editing?.photo_url}
              existingName={editing?.photo_url ? 'Current employee photo' : ''}
              previewClassName="aspect-square w-36 max-w-full object-cover"
              onSelect={(file) => selectFile('photo', file)}
              onClear={() => clearFile('photo')}
            />
            <UploadField
              title="Custom company logo (optional)"
              description="Transparent PNG recommended · max 5 MB"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              fileState={files.logo}
              existingUrl={editing?.logo_url}
              existingName={editing?.logo_url ? 'Current custom logo' : ''}
              previewClassName="aspect-square w-36 max-w-full bg-white object-contain p-3"
              onSelect={(file) => selectFile('logo', file)}
              onClear={() => clearFile('logo')}
            />
            <UploadField
              title="Front side image (optional)"
              description="Optional JPG/PNG/WebP · if blank, generated from entered data"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              fileState={files.front}
              existingUrl={editing?.front_image_url}
              existingName={editing ? 'Current front side' : ''}
              onSelect={(file) => selectFile('front', file)}
              onClear={() => clearFile('front')}
            />
            <UploadField
              title="Back side image (optional)"
              description="Optional JPG/PNG/WebP · if blank, generated from contact data"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              fileState={files.back}
              existingUrl={editing?.back_image_url}
              existingName={editing?.back_image_url ? 'Current back side' : ''}
              onSelect={(file) => selectFile('back', file)}
              onClear={() => clearFile('back')}
            />
            <div className="lg:col-span-2">
              <UploadField
                title="Original downloadable file (optional)"
                description="Print-ready PDF or original JPG/PNG/WebP · max 15 MB"
                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                fileState={files.original}
                existingUrl={editing?.original_file_url}
                existingName={editing?.original_file_name}
                onSelect={(file) => selectFile('original', file)}
                onClear={() => clearFile('original')}
              />
            </div>
          </div>

          <label className="mt-6 flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-line-subtle bg-surface-muted p-4">
            <span>
              <span className="block text-sm font-bold text-navy-900">Publish on website</span>
              <span className="mt-0.5 block text-xs text-ink-secondary">
                Turn off to save as a hidden draft visible only to admins.
              </span>
            </span>
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(event) => updateForm('is_published', event.target.checked)}
              className="h-5 w-5 accent-[#d0ac51]"
            />
          </label>

          {formStatus && (
            <div
              ref={statusRef}
              role={formStatus.type === 'error' ? 'alert' : 'status'}
              className={`mt-6 flex items-start gap-2.5 rounded-2xl border px-4 py-3.5 text-sm font-semibold leading-relaxed ${
                formStatus.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : formStatus.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-gold-500/40 bg-gold-500/10 text-navy-900'
              }`}
            >
              {formStatus.type === 'error' ? (
                <Info className="mt-0.5 h-5 w-5 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              )}
              <span>{formStatus.message}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3.5 text-sm font-bold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Publishing…' : editing ? 'Save visiting card changes' : 'Publish visiting card'}
          </button>
        </form>

        <aside className="h-fit rounded-3xl border border-line-subtle bg-[radial-gradient(circle_at_top,#263d63,#101e35_58%,#0a1424)] p-6 text-white shadow-sm xl:sticky xl:top-24">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-gold-400">Live admin preview</p>
              <h3 className="mt-1 font-display text-lg font-bold">Front &amp; Back presentation</h3>
            </div>
            <BadgeCheck className="h-6 w-6 text-gold-400" />
          </div>
          <div className="mt-8 px-1 sm:px-4">
            <VisitingCardPair
              card={previewCard}
              companyName={companyName}
              className="grid grid-cols-1 gap-6"
            />
          </div>
          <div className="mt-7 space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-slate-300">
            <p className="flex gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              Front is the brand side with logo and company name only. Back is the contact side
              with employee name, designation and contact details.
            </p>
            <p className="flex gap-2">
              <FileImage className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              Template, gradient colors, font, alignment, logo and photo update here immediately.
              The same design is published on the home page and company page.
            </p>
            <p className="flex gap-2">
              <Download className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              Visitors see Front and Back side by side on desktop, stacked on mobile, and can
              download a sheet containing both sides.
            </p>
          </div>
        </aside>
      </div>

      <section className="rounded-3xl border border-line-subtle bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-navy-900">
              Visiting Cards ({cards.length})
            </h3>
            <p className="mt-1 text-xs text-ink-secondary">
              Edit details and design, replace photo/logo/front/back/original files, publish, hide, or delete cards.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search employee…"
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm text-navy-900 sm:w-56"
              />
            </label>
            <select
              value={companyFilter}
              onChange={(event) => setCompanyFilter(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy-900"
            >
              <option value="all">All companies</option>
              {siteContent.companies.map((company) => (
                <option key={company.slug} value={company.slug}>
                  {company.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredCards.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-surface-muted p-10 text-center">
            <ImageUp className="mx-auto h-10 w-10 text-gold-600" />
            <p className="mt-3 font-semibold text-navy-900">No visiting cards found.</p>
            <p className="mx-auto mt-1 max-w-xl text-sm leading-relaxed text-ink-secondary">
              Add the first employee card using the form above — uploaded images are optional because the entered data can generate the 3D card. After publishing,
              it will appear in the 3D Employee Visiting Cards gallery on the home page and the selected company page.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {filteredCards.map((card) => {
              const cardCompany =
                siteContent.companies.find((company) => company.slug === card.company_slug)?.name ||
                card.company_slug;
              return (
                <article key={card.id} className="overflow-hidden rounded-2xl border border-line-subtle bg-surface-muted">
                  <div className="bg-navy-900 p-4">
                    <VisitingCardPair
                      card={card}
                      companyName={cardCompany}
                      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="font-display font-bold text-navy-900">{card.manager_name}</h4>
                        <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-gold-700">
                          {card.designation}
                        </p>
                        <p className="mt-1 text-xs text-ink-secondary">{cardCompany}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[0.65rem] font-black uppercase tracking-wide ${
                          card.is_published
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {card.is_published ? 'Published' : 'Hidden'}
                      </span>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
                      Template: {card.template_id || 'executive-navy'} · Theme: {card.color_theme || 'navy-gold'} ·
                      Photo: {card.photo_url ? 'uploaded' : 'not uploaded'} · Logo: {card.logo_url ? 'custom' : 'Eagle default'} ·
                      Front: {card.front_image_url ? 'uploaded image' : card.back_image_url ? 'placeholder (not uploaded)' : 'generated brand design'} ·
                      Back: {card.back_image_url ? 'uploaded image' : card.front_image_url ? 'placeholder (not uploaded)' : 'generated contact design'}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(card)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-navy-900 px-3 py-2 text-xs font-bold text-white hover:bg-gold-500 hover:text-navy-950"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit / replace files
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleCard(card)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-navy-900 hover:border-gold-500"
                      >
                        {card.is_published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        {card.is_published ? 'Hide' : 'Publish'}
                      </button>
                      {(card.original_file_url || card.front_image_url) && (
                        <a
                          href={card.original_file_url || card.front_image_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-navy-900 hover:border-gold-500"
                        >
                          <Eye className="h-3.5 w-3.5" /> Open file
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(card)}
                        aria-label={`Delete ${card.manager_name} visiting card`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete visiting card?"
        description={
          deleteTarget
            ? `Delete ${deleteTarget.manager_name}'s photo, logo, front, back, and original files from Storage? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete card"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
