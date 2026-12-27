import { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Upload,
  Loader2,
  Eye,
  EyeOff,
  Image as ImageIcon,
} from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import PageTransition from '../../components/common/PageTransition';
import BackButton from '../../components/common/BackButton';
import { getImageUrl } from '../../utils/format';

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

export default function AdminPosters() {
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [posters, setPosters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [imageFile, setImageFile] = useState(null);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const previewUrl = useObjectUrl(imageFile);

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

      await api.post('/posters', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Discount poster uploaded');
      setImageFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      loadPosters();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not upload poster');
    } finally {
      setCreating(false);
    }
  };

  const handleReplaceImage = async (posterId, file) => {
    if (!validateFile(file)) return;
    try {
      setBusyId(posterId);
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await api.put(`/posters/${posterId}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPosters((prev) =>
        prev.map((p) => (p._id === posterId ? data.poster : p))
      );
      toast.success('Poster image updated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update image');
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
    if (!window.confirm('Delete this discount poster?')) return;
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
              Upload poster images to show on the home page ({activeCount} live of{' '}
              {posters.length})
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-[11px] font-bold text-brand-700">
            Saved permanently in MongoDB
          </span>
        </div>

        {/* Simple Poster Upload Only */}
        <form
          onSubmit={handleCreate}
          className="glass-panel flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5"
        >
          <label className="group flex aspect-[21/9] w-full flex-1 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/50 text-center transition hover:border-brand-500 hover:bg-brand-50 sm:max-h-[240px]">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Discount poster preview"
                className="h-full w-full bg-white object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-1.5 px-4 py-4 text-brand-700">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-brand-200">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="text-xs font-extrabold sm:text-sm">
                  Tap to choose discount poster image
                </p>
                <p className="text-[11px] text-slate-500">
                  JPG, PNG, WebP or GIF · Max 3 MB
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

          <div className="flex shrink-0 flex-row items-center gap-2 sm:flex-col sm:items-stretch">
            <button
              type="submit"
              disabled={creating || !imageFile}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700 disabled:opacity-60 sm:flex-none"
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Upload Poster
            </button>
            {imageFile && (
              <button
                type="button"
                onClick={() => {
                  setImageFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-red-600 hover:bg-red-50 sm:h-9"
              >
                Clear
              </button>
            )}
          </div>
        </form>

        {/* Uploaded Posters Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="skeleton h-52 rounded-2xl" />
            ))}
          </div>
        ) : posters.length === 0 ? (
          <div className="glass-panel flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <ImageIcon className="h-6 w-6" />
            </div>
            <p className="mt-3 text-base font-extrabold text-slate-900">
              No discount posters uploaded yet
            </p>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Upload a poster image above and it will show on the home page right away.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {posters.map((poster) => {
              const busy = busyId === poster._id;

              return (
                <div
                  key={poster._id}
                  className={`glass-card flex flex-col overflow-hidden rounded-2xl border ${
                    poster.isActive ? 'border-brand-200/80' : 'border-slate-200 opacity-85'
                  }`}
                >
                  <div className="relative aspect-[21/9] w-full bg-white">
                    <img
                      src={getImageUrl(poster.imageUrl)}
                      alt={poster.title || 'Discount poster'}
                      className="h-full w-full object-contain"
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
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 p-3">
                    <label
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100 ${
                        busy ? 'pointer-events-none opacity-60' : ''
                      }`}
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      Replace
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) handleReplaceImage(poster._id, file);
                        }}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleActive(poster)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-brand-50 hover:text-brand-700 disabled:opacity-60"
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
                      onClick={() => handleDelete(poster)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50/60 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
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
