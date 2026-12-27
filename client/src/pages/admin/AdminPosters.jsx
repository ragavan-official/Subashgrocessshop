import { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  Loader2,
  Check,
  X,
  Eye,
  EyeOff,
  ExternalLink,
  Image as ImageIcon,
} from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import PageTransition from '../../components/common/PageTransition';
import BackButton from '../../components/common/BackButton';
import { getImageUrl } from '../../utils/format';

const QUICK_LINKS = [
  { label: 'All Products', value: '/products' },
  { label: 'Dal, Rice & Atta', value: '/dal-rice-atta' },
  { label: 'Masala & Spices', value: '/masala-spices' },
  { label: 'Dairy', value: '/products?category=Dairy' },
  { label: 'Snacks', value: '/products?category=Snacks' },
  { label: 'Household', value: '/products?category=Household' },
];

const MAX_FILE_BYTES = 3 * 1024 * 1024;

function useObjectUrl(file) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!file) {
      setUrl('');
      return undefined;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}

function PosterPreview({ file, fallbackSrc, alt }) {
  const preview = useObjectUrl(file);
  return (
    <img
      src={preview || getImageUrl(fallbackSrc)}
      alt={alt}
      className="h-full w-full object-contain bg-brand-50/40"
    />
  );
}

export default function AdminPosters() {
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [posters, setPosters] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create form state
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [link, setLink] = useState('');
  const [order, setOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);
  const [imageFile, setImageFile] = useState(null);
  const [creating, setCreating] = useState(false);

  const previewUrl = useObjectUrl(imageFile);

  // Edit state
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    title: '',
    subtitle: '',
    link: '',
    order: '0',
    isActive: true,
    file: null,
  });
  const [busyId, setBusyId] = useState(null);

  const loadPosters = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/posters/admin');
      setPosters(data.posters || []);
    } catch {
      toast.error('Failed to load discount posters');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosters();
  }, []);

  const validateFile = (file) => {
    if (!file) return false;
    if (!/^image\/(jpeg|jpg|png|webp|gif)$/.test(file.type)) {
      toast.error('Please select a JPG, PNG, WebP, or GIF image');
      return false;
    }
    if (file.size > MAX_FILE_BYTES) {
      toast.error('Poster image size must be 3MB or less');
      return false;
    }
    return true;
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!imageFile) {
      toast.error('Please choose a discount poster image first');
      return;
    }
    try {
      setCreating(true);
      const fd = new FormData();
      fd.append('image', imageFile);
      fd.append('title', title.trim());
      fd.append('subtitle', subtitle.trim());
      fd.append('link', link.trim());
      fd.append('order', order === '' ? '0' : String(order));
      fd.append('isActive', String(isActive));

      await api.post('/posters', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Discount poster uploaded and saved');
      setTitle('');
      setSubtitle('');
      setLink('');
      setOrder('0');
      setIsActive(true);
      setImageFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      loadPosters();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not upload poster');
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (poster) => {
    setEditingId(poster._id);
    setEditDraft({
      title: poster.title || '',
      subtitle: poster.subtitle || '',
      link: poster.link || '',
      order: String(poster.order ?? 0),
      isActive: Boolean(poster.isActive),
      file: null,
    });
  };

  const handleUpdate = async (id) => {
    try {
      setBusyId(id);
      const fd = new FormData();
      fd.append('title', editDraft.title.trim());
      fd.append('subtitle', editDraft.subtitle.trim());
      fd.append('link', editDraft.link.trim());
      fd.append('order', editDraft.order === '' ? '0' : String(editDraft.order));
      fd.append('isActive', String(editDraft.isActive));
      if (editDraft.file) fd.append('image', editDraft.file);

      await api.put(`/posters/${id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Discount poster updated');
      setEditingId(null);
      loadPosters();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (poster) => {
    try {
      setBusyId(poster._id);
      await api.put(`/posters/${poster._id}`, { isActive: !poster.isActive });
      setPosters((prev) =>
        prev.map((p) => (p._id === poster._id ? { ...p, isActive: !poster.isActive } : p))
      );
      toast.success(
        poster.isActive ? 'Poster hidden from home page' : 'Poster is now live on home page'
      );
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update status');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (poster) => {
    const label = poster.title || 'this discount poster';
    if (!window.confirm(`Delete "${label}"?`)) return;
    try {
      setBusyId(poster._id);
      await api.delete(`/posters/${poster._id}`);
      setPosters((prev) => prev.filter((p) => p._id !== poster._id));
      toast.success('Discount poster deleted');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not delete poster');
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = posters.filter((p) => p.isActive).length;

  return (
    <PageTransition>
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <BackButton
              to="/admin"
              label="Back to Dashboard"
              className="mb-1 text-xs font-bold text-slate-500"
            />
            <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              Discount Posters
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Upload offer banners shown at the top of the home page ({activeCount} active of{' '}
              {posters.length})
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-[11px] font-bold text-brand-700">
            Saved permanently in MongoDB
          </span>
        </div>

        {/* Upload Discount Poster Form */}
        <form
          onSubmit={handleCreate}
          className="glass-panel grid grid-cols-1 gap-4 rounded-2xl p-4 lg:grid-cols-12 sm:p-5"
        >
          {/* Image Picker & Preview */}
          <div className="lg:col-span-5">
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Poster Image * (Max 3 MB · Wide banner recommended)
            </label>
            <label className="group flex aspect-[21/9] w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/50 text-center transition hover:border-brand-500 hover:bg-brand-50">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Discount poster preview"
                  className="h-full w-full bg-white object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-1.5 px-4 py-3 text-brand-700">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-brand-200">
                    <Upload className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-extrabold">Tap to upload discount poster</p>
                  <p className="text-[11px] text-slate-500">
                    JPG, PNG, WebP or GIF · Ideal ratio ~2:1 or 16:7
                  </p>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (validateFile(file)) {
                    setImageFile(file);
                  } else {
                    e.target.value = '';
                  }
                }}
                className="hidden"
              />
            </label>
            {imageFile && (
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                <span className="truncate font-semibold">{imageFile.name}</span>
                <button
                  type="button"
                  onClick={() => {
                    setImageFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="shrink-0 font-bold text-red-600 hover:underline"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          {/* Metadata Fields */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Title (optional — used for alt text)
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={80}
                placeholder="e.g., Weekend 20% Off on Rice & Dal"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Display Order (0 shows first)
              </label>
              <input
                type="number"
                value={order}
                onChange={(e) => setOrder(e.target.value)}
                min={-999}
                max={9999}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Short Note / Offer Text (optional)
              </label>
              <input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                maxLength={160}
                placeholder="e.g., Valid till Sunday · Free delivery above Rs.499"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Click Link (optional)
              </label>
              <input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                maxLength={300}
                placeholder="/products?category=Dairy or https://..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:bg-white"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {QUICK_LINKS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setLink(item.value)}
                    className="rounded-full border border-brand-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-brand-700 hover:bg-brand-50"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2 sm:pt-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                Show on home page right away
              </label>

              <button
                type="submit"
                disabled={creating || !imageFile}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700 disabled:opacity-60"
              >
                {creating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Upload Poster
              </button>
            </div>
          </div>
        </form>

        {/* Uploaded Posters Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="skeleton h-64 rounded-2xl" />
            ))}
          </div>
        ) : posters.length === 0 ? (
          <div className="glass-panel flex flex-col items-center justify-center rounded-2xl px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <ImageIcon className="h-6 w-6" />
            </div>
            <p className="mt-3 text-base font-extrabold text-slate-900">
              No discount posters uploaded yet
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500 sm:text-sm">
              Upload your first discount poster above and it will automatically appear in the top
              banner slot on the home page.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {posters.map((poster) => {
              const isEditing = editingId === poster._id;
              const busy = busyId === poster._id;

              return (
                <div
                  key={poster._id}
                  className={`glass-card flex flex-col overflow-hidden rounded-2xl border ${
                    poster.isActive ? 'border-brand-200/80' : 'border-slate-200 opacity-85'
                  }`}
                >
                  {/* Poster Image */}
                  <div className="relative aspect-[21/9] w-full bg-slate-50">
                    <PosterPreview
                      file={isEditing ? editDraft.file : null}
                      fallbackSrc={poster.imageUrl}
                      alt={poster.title || 'Discount poster'}
                    />
                    <span
                      className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold shadow-sm ${
                        poster.isActive
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-800 text-white'
                      }`}
                    >
                      {poster.isActive ? 'Live' : 'Hidden'}
                    </span>
                    <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 shadow-sm">
                      Order: {poster.order}
                    </span>
                  </div>

                  {/* Poster Details / Edit Form */}
                  <div className="flex flex-1 flex-col p-4">
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <input
                          value={editDraft.title}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, title: e.target.value }))
                          }
                          maxLength={80}
                          placeholder="Poster title (optional)"
                          className="w-full rounded-lg border border-brand-300 bg-white px-3 py-1.5 text-sm font-semibold outline-none focus:border-brand-500"
                        />
                        <input
                          value={editDraft.subtitle}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, subtitle: e.target.value }))
                          }
                          maxLength={160}
                          placeholder="Short offer note (optional)"
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-500"
                        />
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            value={editDraft.link}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, link: e.target.value }))
                            }
                            maxLength={300}
                            placeholder="Click link (/products...)"
                            className="col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-500"
                          />
                          <input
                            type="number"
                            value={editDraft.order}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, order: e.target.value }))
                            }
                            min={-999}
                            max={9999}
                            aria-label="Display order"
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand-500"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-brand-300 bg-brand-50 px-3 py-1.5 text-[11px] font-bold text-brand-700 hover:bg-brand-100">
                            <Upload className="h-3.5 w-3.5" />
                            {editDraft.file
                              ? editDraft.file.name.slice(0, 22)
                              : 'Replace Image'}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                if (validateFile(file)) {
                                  setEditDraft((prev) => ({ ...prev, file }));
                                } else {
                                  e.target.value = '';
                                }
                              }}
                              className="hidden"
                            />
                          </label>
                          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-slate-700">
                            <input
                              type="checkbox"
                              checked={editDraft.isActive}
                              onChange={(e) =>
                                setEditDraft((prev) => ({
                                  ...prev,
                                  isActive: e.target.checked,
                                }))
                              }
                              className="h-4 w-4 rounded border-slate-300 text-brand-600"
                            />
                            Live
                          </label>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1">
                        <h2 className="text-base font-extrabold text-slate-900">
                          {poster.title || 'Untitled Discount Poster'}
                        </h2>
                        {poster.subtitle && (
                          <p className="mt-0.5 text-xs text-slate-600">{poster.subtitle}</p>
                        )}
                        {poster.link ? (
                          <p className="mt-1.5 inline-flex max-w-full items-center gap-1 truncate rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-700">
                            <ExternalLink className="h-3 w-3 shrink-0" />
                            <span className="truncate">{poster.link}</span>
                          </p>
                        ) : (
                          <p className="mt-1.5 text-[11px] text-slate-400">No click link set</p>
                        )}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="mt-4 flex flex-wrap justify-end gap-1.5 border-t border-slate-100 pt-3">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleUpdate(poster._id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60"
                          >
                            {busy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
                          >
                            <X className="h-3.5 w-3.5" /> Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleActive(poster)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-brand-50 hover:text-brand-700 disabled:opacity-60"
                          >
                            {poster.isActive ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" /> Hide
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" /> Show
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => startEdit(poster)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-brand-50 hover:text-brand-700 disabled:opacity-60"
                          >
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDelete(poster)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50/60 px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-60"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
