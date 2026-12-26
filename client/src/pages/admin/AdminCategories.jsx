import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload, Loader2, Check, X } from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import PageTransition from '../../components/common/PageTransition';
import BackButton from '../../components/common/BackButton';
import { getImageUrl } from '../../utils/format';

export default function AdminCategories() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editFile, setEditFile] = useState(null);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/categories');
      setCategories(data.categories || []);
    } catch {
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      setCreating(true);
      const fd = new FormData();
      fd.append('name', name.trim());
      if (imageFile) fd.append('image', imageFile);

      await api.post('/categories', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Category added');
      setName('');
      setImageFile(null);
      loadCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not add category');
    } finally {
      setCreating(false);
    }
  };

  const handleUpdate = async (id) => {
    if (!editName.trim()) return;
    try {
      const fd = new FormData();
      fd.append('name', editName.trim());
      if (editFile) fd.append('image', editFile);
      await api.put(`/categories/${id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Category updated');
      setEditingId(null);
      setEditFile(null);
      loadCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Update failed');
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await api.delete(`/categories/${cat._id}`);
      toast.success(`Deleted ${cat.name}`);
      setCategories((prev) => prev.filter((c) => c._id !== cat._id));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not delete category');
    }
  };

  return (
    <PageTransition>
      <div className="space-y-4 sm:space-y-6">
        <div>
          <BackButton
            to="/admin"
            label="Back to Dashboard"
            className="mb-1 text-xs font-bold text-slate-500"
          />
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Manage Categories</h1>
          <p className="text-xs text-slate-500 sm:text-sm">Organize your grocery aisles</p>
        </div>

        {/* Add Category Form */}
        <form
          onSubmit={handleCreate}
          className="glass-panel flex flex-col gap-2.5 rounded-2xl p-3.5 sm:flex-row sm:items-end sm:gap-3 sm:p-5"
        >
          <div className="flex-1">
            <label className="mb-1 block text-xs font-bold text-slate-600">Category Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Organic Spices"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
            />
          </div>

          <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-brand-300 bg-brand-50 px-4 py-2.5 text-xs font-bold text-brand-700 hover:bg-brand-100 sm:w-auto">
            <Upload className="h-4 w-4" />
            {imageFile ? imageFile.name.slice(0, 18) : 'Image (optional)'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>

          <button
            type="submit"
            disabled={creating}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-bold text-white shadow-glow hover:bg-brand-700 disabled:opacity-60 sm:w-auto"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add Category
          </button>
        </form>

        {/* Categories Grid */}
        {loading ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="skeleton h-32 rounded-2xl sm:h-40" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {categories.map((cat) => {
              const isEditing = editingId === cat._id;
              return (
                <div
                  key={cat._id}
                  className="glass-card rounded-2xl p-3 sm:p-4"
                >
                  <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
                    <img
                      src={getImageUrl(cat.image)}
                      alt={cat.name}
                      className="h-11 w-11 shrink-0 rounded-xl bg-slate-50 object-cover ring-1 ring-slate-100 sm:h-14 sm:w-14"
                    />
                    <div className="min-w-0 w-full flex-1">
                      {isEditing ? (
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full rounded-lg border border-brand-400 px-2 py-1 text-xs font-bold outline-none sm:text-sm"
                        />
                      ) : (
                        <p className="truncate text-sm font-extrabold text-slate-900 sm:text-base">
                          {cat.name}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-500 sm:text-xs">
                        {cat.productCount || 0} product(s)
                      </p>
                    </div>
                  </div>

                  {isEditing && (
                    <label className="mt-2.5 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-brand-300 bg-brand-50 py-1.5 text-[10px] font-bold text-brand-700 sm:mt-3 sm:text-[11px]">
                      <Upload className="h-3 w-3" />
                      {editFile ? editFile.name.slice(0, 14) : 'Replace image'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                        onChange={(e) => setEditFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  )}

                  <div className="mt-3 flex flex-wrap justify-end gap-1.5 border-t border-slate-100 pt-2.5 sm:mt-4 sm:gap-2 sm:pt-3">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleUpdate(cat._id)}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-brand-600 px-2 py-1.5 text-[11px] font-bold text-white sm:flex-none sm:px-3 sm:text-xs"
                        >
                          <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditFile(null);
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-[11px] font-bold text-slate-600 sm:flex-none sm:px-3 sm:text-xs"
                        >
                          <X className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(cat._id);
                            setEditName(cat.name);
                            setEditFile(null);
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-brand-50 hover:text-brand-700 sm:flex-none sm:px-2.5 sm:text-xs"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          aria-label={`Delete ${cat.name}`}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50/60 px-2 py-1.5 text-[11px] font-bold text-red-600 hover:bg-red-100 sm:flex-none sm:border-slate-200 sm:bg-transparent sm:px-2.5 sm:text-xs sm:hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" /> <span className="hidden sm:inline">Delete</span>
                        </button>
                      </>
                    )}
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
