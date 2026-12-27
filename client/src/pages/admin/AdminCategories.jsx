import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload, Loader2, Check, X, Layers } from 'lucide-react';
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
  const [subInput, setSubInput] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editFile, setEditFile] = useState(null);

  // Per-category subcategory add & rename states
  const [newSubDraft, setNewSubDraft] = useState({});
  const [subBusyId, setSubBusyId] = useState(null);
  const [renamingSub, setRenamingSub] = useState(null); // { catId, oldName, newName }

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
      if (subInput.trim()) fd.append('subcategories', subInput.trim());
      if (imageFile) fd.append('image', imageFile);

      await api.post('/categories', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Category added');
      setName('');
      setSubInput('');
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

  const handleAddSubcategory = async (e, cat) => {
    e.preventDefault();
    const val = (newSubDraft[cat._id] || '').trim();
    if (!val) return;
    try {
      setSubBusyId(cat._id);
      await api.post(`/categories/${cat._id}/subcategories`, { name: val });
      toast.success(`Added subcategory "${val}" to ${cat.name}`);
      setNewSubDraft((prev) => ({ ...prev, [cat._id]: '' }));
      loadCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not add subcategory');
    } finally {
      setSubBusyId(null);
    }
  };

  const handleRenameSubcategory = async () => {
    if (!renamingSub || !renamingSub.newName.trim()) return;
    const { catId, oldName, newName } = renamingSub;
    if (oldName.toLowerCase() === newName.trim().toLowerCase()) {
      setRenamingSub(null);
      return;
    }
    try {
      setSubBusyId(catId);
      await api.put(`/categories/${catId}/subcategories`, {
        oldName,
        newName: newName.trim(),
      });
      toast.success(`Renamed "${oldName}" to "${newName.trim()}"`);
      setRenamingSub(null);
      loadCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not rename subcategory');
    } finally {
      setSubBusyId(null);
    }
  };

  const handleDeleteSubcategory = async (cat, subName) => {
    const count = cat.subcategoryCounts?.[subName] || 0;
    const note = count
      ? `Remove subcategory "${subName}" from ${cat.name}? (${count} product(s) will stay in ${cat.name} with no subcategory.)`
      : `Remove subcategory "${subName}" from ${cat.name}?`;
    if (!window.confirm(note)) return;
    try {
      setSubBusyId(cat._id);
      await api.delete(
        `/categories/${cat._id}/subcategories/${encodeURIComponent(subName)}`
      );
      toast.success(`Removed subcategory "${subName}"`);
      loadCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not remove subcategory');
    } finally {
      setSubBusyId(null);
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
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
            Manage Categories & Subcategories
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Organize grocery aisles and add subcategories inside each category
          </p>
        </div>

        {/* Add Category Form */}
        <form
          onSubmit={handleCreate}
          className="glass-panel grid grid-cols-1 gap-2.5 rounded-2xl p-3.5 sm:grid-cols-12 sm:items-end sm:gap-3 sm:p-5"
        >
          <div className="sm:col-span-4">
            <label className="mb-1 block text-xs font-bold text-slate-600">Category Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Atta, Rice & Dal"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Subcategories <span className="font-normal text-slate-400">(comma-separated, optional)</span>
            </label>
            <input
              value={subInput}
              onChange={(e) => setSubInput(e.target.value)}
              placeholder="e.g., Atta, Dals, Rice, Rava"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
            />
          </div>

          <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-brand-300 bg-brand-50 px-3 py-2.5 text-xs font-bold text-brand-700 hover:bg-brand-100 sm:col-span-2">
            <Upload className="h-4 w-4 shrink-0" />
            <span className="truncate">{imageFile ? imageFile.name.slice(0, 14) : 'Image'}</span>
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
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-glow hover:bg-brand-700 disabled:opacity-60 sm:col-span-2"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add
          </button>
        </form>

        {/* Categories & Subcategories Cards */}
        {loading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton h-48 rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {categories.map((cat) => {
              const isEditing = editingId === cat._id;
              const subs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
              const busy = subBusyId === cat._id;
              return (
                <div
                  key={cat._id}
                  className="glass-card flex flex-col rounded-2xl p-3.5 sm:p-4"
                >
                  {/* Category Header */}
                  <div className="flex items-center gap-3">
                    <img
                      src={getImageUrl(cat.image)}
                      alt={cat.name}
                      className="h-12 w-12 shrink-0 rounded-xl bg-slate-50 object-cover ring-1 ring-slate-100 sm:h-14 sm:w-14"
                    />
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full rounded-lg border border-brand-400 px-2 py-1 text-sm font-bold outline-none"
                        />
                      ) : (
                        <p className="truncate text-base font-extrabold text-slate-900">
                          {cat.name}
                        </p>
                      )}
                      <p className="text-xs text-slate-500">
                        {cat.productCount || 0} product(s) · {subs.length} subcategor{subs.length === 1 ? 'y' : 'ies'}
                      </p>
                    </div>
                  </div>

                  {isEditing && (
                    <label className="mt-2.5 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-brand-300 bg-brand-50 py-1.5 text-[11px] font-bold text-brand-700">
                      <Upload className="h-3 w-3" />
                      {editFile ? editFile.name.slice(0, 18) : 'Replace image'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                        onChange={(e) => setEditFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  )}

                  {/* Subcategories Section */}
                  <div className="mt-3 flex-1 rounded-xl border border-brand-100 bg-brand-50/40 p-2.5">
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-800">
                      <Layers className="h-3.5 w-3.5 text-brand-600" />
                      Subcategories
                    </p>

                    {subs.length === 0 ? (
                      <p className="mb-2 text-[11px] text-slate-500">No subcategories yet.</p>
                    ) : (
                      <div className="mb-2.5 flex flex-wrap gap-1.5">
                        {subs.map((subName) => {
                          const isRenamingThis =
                            renamingSub &&
                            renamingSub.catId === cat._id &&
                            renamingSub.oldName === subName;
                          const count = cat.subcategoryCounts?.[subName] || 0;

                          if (isRenamingThis) {
                            return (
                              <div
                                key={subName}
                                className="inline-flex items-center gap-1 rounded-lg border border-brand-400 bg-white px-1.5 py-0.5"
                              >
                                <input
                                  autoFocus
                                  value={renamingSub.newName}
                                  onChange={(e) =>
                                    setRenamingSub({ ...renamingSub, newName: e.target.value })
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleRenameSubcategory();
                                    } else if (e.key === 'Escape') {
                                      setRenamingSub(null);
                                    }
                                  }}
                                  className="w-28 bg-transparent text-xs font-semibold text-slate-800 outline-none"
                                />
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={handleRenameSubcategory}
                                  aria-label="Save subcategory name"
                                  className="rounded p-0.5 text-brand-700 hover:bg-brand-100"
                                >
                                  <Check className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRenamingSub(null)}
                                  aria-label="Cancel rename"
                                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            );
                          }

                          return (
                            <span
                              key={subName}
                              className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-sm"
                            >
                              <span>{subName}</span>
                              <span className="text-[10px] font-semibold text-slate-400">
                                ({count})
                              </span>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  setRenamingSub({
                                    catId: cat._id,
                                    oldName: subName,
                                    newName: subName,
                                  })
                                }
                                title={`Rename ${subName}`}
                                aria-label={`Rename ${subName}`}
                                className="ml-0.5 rounded-full p-0.5 text-slate-400 hover:bg-brand-50 hover:text-brand-700"
                              >
                                <Pencil className="h-2.5 w-2.5" />
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteSubcategory(cat, subName)}
                                title={`Remove ${subName}`}
                                aria-label={`Remove ${subName}`}
                                className="rounded-full p-0.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Inline Add Subcategory Form */}
                    <form
                      onSubmit={(e) => handleAddSubcategory(e, cat)}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={newSubDraft[cat._id] || ''}
                        onChange={(e) =>
                          setNewSubDraft((prev) => ({
                            ...prev,
                            [cat._id]: e.target.value,
                          }))
                        }
                        placeholder="Add subcategory..."
                        aria-label={`Add subcategory to ${cat.name}`}
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand-500"
                      />
                      <button
                        type="submit"
                        disabled={busy || !(newSubDraft[cat._id] || '').trim()}
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-brand-600 px-2.5 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50"
                      >
                        {busy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                        Add
                      </button>
                    </form>
                  </div>

                  {/* Category Edit/Delete Actions */}
                  <div className="mt-3 flex flex-wrap justify-end gap-1.5 border-t border-slate-100 pt-2.5">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleUpdate(cat._id)}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white sm:flex-none"
                        >
                          <Check className="h-3.5 w-3.5" /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditFile(null);
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 sm:flex-none"
                        >
                          <X className="h-3.5 w-3.5" /> Cancel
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
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-brand-50 hover:text-brand-700 sm:flex-none"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          aria-label={`Delete ${cat.name}`}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50/60 px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100 sm:flex-none sm:border-slate-200 sm:bg-transparent sm:hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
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
