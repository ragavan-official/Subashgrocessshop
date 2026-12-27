import { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  Loader2,
  Check,
  X,
  Layers,
  ImagePlus,
} from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import PageTransition from '../../components/common/PageTransition';
import BackButton from '../../components/common/BackButton';
import { getImageUrl } from '../../utils/format';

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

function SubRowDraft({ row, onChange, onRemove, canRemove }) {
  const preview = useObjectUrl(row.file);
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-brand-100 bg-brand-50/40 p-2 sm:flex-nowrap">
      <label
        title="Upload subcategory image"
        className="relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-brand-300 bg-white text-brand-700 transition hover:border-brand-500 hover:bg-brand-50"
      >
        {preview ? (
          <img src={preview} alt="Preview" className="h-full w-full object-cover" />
        ) : (
          <ImagePlus className="h-4 w-4" />
        )}
        <input
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
          onChange={(e) => onChange({ ...row, file: e.target.files?.[0] || null })}
          className="hidden"
        />
      </label>

      <input
        type="text"
        value={row.name}
        onChange={(e) => onChange({ ...row, name: e.target.value })}
        placeholder="Subcategory name (e.g., Atta)"
        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-brand-500 sm:text-sm"
      />

      <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-brand-200 bg-white px-2.5 py-2 text-[11px] font-bold text-brand-700 transition hover:bg-brand-50">
        <Upload className="h-3.5 w-3.5" />
        <span className="max-w-[90px] truncate">{row.file ? row.file.name : 'Sub Image'}</span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
          onChange={(e) => onChange({ ...row, file: e.target.files?.[0] || null })}
          className="hidden"
        />
      </label>

      {canRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove subcategory row"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function InlineFilePreview({ file, fallbackSrc, alt }) {
  const preview = useObjectUrl(file);
  return (
    <img
      src={preview || getImageUrl(fallbackSrc)}
      alt={alt}
      className="h-full w-full object-cover"
    />
  );
}

export default function AdminCategories() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create category form
  const [name, setName] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [subRows, setSubRows] = useState([{ id: 1, name: '', file: null }]);
  const [creating, setCreating] = useState(false);

  const catPreviewUrl = useObjectUrl(imageFile);

  // Edit category
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editFile, setEditFile] = useState(null);

  // Per-category subcategory add (name + optional image) & rename/image-edit states
  const [newSubDraft, setNewSubDraft] = useState({}); // { [catId]: { name, file } }
  const [subBusyId, setSubBusyId] = useState(null);
  const [renamingSub, setRenamingSub] = useState(null); // { catId, oldName, newName, file, currentImg }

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

  const addSubRow = () => {
    setSubRows((prev) => [...prev, { id: Date.now() + Math.random(), name: '', file: null }]);
  };

  const updateSubRow = (id, updated) => {
    setSubRows((prev) => prev.map((r) => (r.id === id ? updated : r)));
  };

  const removeSubRow = (id) => {
    setSubRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      setCreating(true);
      const fd = new FormData();
      fd.append('name', name.trim());
      if (imageFile) fd.append('image', imageFile);

      const meta = [];
      let fileIdx = 0;
      for (const row of subRows) {
        const subName = String(row.name || '').trim();
        if (!subName) continue;
        if (row.file) {
          fd.append('subcategoryImages', row.file);
          meta.push({ name: subName, fileIndex: fileIdx });
          fileIdx += 1;
        } else {
          meta.push({ name: subName, fileIndex: null });
        }
      }
      if (meta.length > 0) {
        fd.append('subcategoryMeta', JSON.stringify(meta));
      }

      await api.post('/categories', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Category added');
      setName('');
      setImageFile(null);
      setSubRows([{ id: Date.now(), name: '', file: null }]);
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
    const draft = newSubDraft[cat._id] || { name: '', file: null };
    const val = (draft.name || '').trim();
    if (!val) return;
    try {
      setSubBusyId(cat._id);
      const fd = new FormData();
      fd.append('name', val);
      if (draft.file) fd.append('image', draft.file);
      await api.post(`/categories/${cat._id}/subcategories`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(`Added subcategory "${val}" to ${cat.name}`);
      setNewSubDraft((prev) => ({ ...prev, [cat._id]: { name: '', file: null } }));
      loadCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not add subcategory');
    } finally {
      setSubBusyId(null);
    }
  };

  const handleRenameSubcategory = async () => {
    if (!renamingSub || !renamingSub.newName.trim()) return;
    const { catId, oldName, newName, file } = renamingSub;
    if (oldName === newName.trim() && !file) {
      setRenamingSub(null);
      return;
    }
    try {
      setSubBusyId(catId);
      const fd = new FormData();
      fd.append('oldName', oldName);
      fd.append('newName', newName.trim());
      if (file) fd.append('image', file);
      await api.put(`/categories/${catId}/subcategories`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(`Updated subcategory "${newName.trim()}"`);
      setRenamingSub(null);
      loadCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update subcategory');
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
            Upload category & subcategory images and organize aisles
          </p>
        </div>

        {/* Add New Category Form (Category Name + Image + Subcategory Name & Image rows) */}
        <form
          onSubmit={handleCreate}
          className="glass-panel space-y-4 rounded-2xl p-4 sm:p-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-6">
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Category Name *
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Atta, Rice & Dal"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Category Image
              </label>
              <label className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-dashed border-brand-300 bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-brand-200">
                  {catPreviewUrl ? (
                    <img src={catPreviewUrl} alt="Preview" className="h-full w-full object-cover" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                </span>
                <span className="truncate">
                  {imageFile ? imageFile.name : 'Upload Image'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>

            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={creating}
                className="inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white shadow-glow hover:bg-brand-700 disabled:opacity-60"
              >
                {creating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Add Category
              </button>
            </div>
          </div>

          {/* Initial Subcategories (Name + Image) */}
          <div className="rounded-xl border border-brand-100 bg-white/70 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-800">
                <Layers className="h-3.5 w-3.5 text-brand-600" />
                Subcategories <span className="font-normal normal-case text-slate-400">(optional — add name &amp; image)</span>
              </p>
              <button
                type="button"
                onClick={addSubRow}
                className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700 hover:bg-brand-100"
              >
                <Plus className="h-3 w-3" /> Add Another Subcategory
              </button>
            </div>

            <div className="space-y-2">
              {subRows.map((row) => (
                <SubRowDraft
                  key={row.id}
                  row={row}
                  onChange={(updated) => updateSubRow(row.id, updated)}
                  onRemove={() => removeSubRow(row.id)}
                  canRemove={subRows.length > 1}
                />
              ))}
            </div>
          </div>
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
              const draft = newSubDraft[cat._id] || { name: '', file: null };

              return (
                <div
                  key={cat._id}
                  className="glass-card flex flex-col rounded-2xl p-3.5 sm:p-4"
                >
                  {/* Category Header */}
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-50 ring-1 ring-slate-100 sm:h-14 sm:w-14">
                      <InlineFilePreview
                        file={isEditing ? editFile : null}
                        fallbackSrc={cat.image}
                        alt={cat.name}
                      />
                    </div>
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
                        {cat.productCount || 0} product(s) · {subs.length} subcategor
                        {subs.length === 1 ? 'y' : 'ies'}
                      </p>
                    </div>
                  </div>

                  {isEditing && (
                    <label className="mt-2.5 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-brand-300 bg-brand-50 py-1.5 text-[11px] font-bold text-brand-700 hover:bg-brand-100">
                      <Upload className="h-3 w-3" />
                      {editFile ? editFile.name.slice(0, 24) : 'Replace category image'}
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
                      <div className="mb-2.5 space-y-1.5">
                        {subs.map((subName) => {
                          const isRenamingThis =
                            renamingSub &&
                            renamingSub.catId === cat._id &&
                            renamingSub.oldName === subName;
                          const count = cat.subcategoryCounts?.[subName] || 0;
                          const subImg = cat.subcategoryImages?.[subName] || cat.image;

                          if (isRenamingThis) {
                            return (
                              <div
                                key={subName}
                                className="flex items-center gap-2 rounded-xl border border-brand-400 bg-white p-1.5"
                              >
                                <label
                                  title="Change subcategory image"
                                  className="relative h-8 w-8 shrink-0 cursor-pointer overflow-hidden rounded-lg bg-brand-50 ring-1 ring-brand-200"
                                >
                                  <InlineFilePreview
                                    file={renamingSub.file}
                                    fallbackSrc={subImg}
                                    alt={subName}
                                  />
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                                    onChange={(e) =>
                                      setRenamingSub({
                                        ...renamingSub,
                                        file: e.target.files?.[0] || null,
                                      })
                                    }
                                    className="hidden"
                                  />
                                </label>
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
                                  className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-slate-800 outline-none"
                                />
                                <label
                                  title="Upload new image"
                                  className="cursor-pointer rounded-md border border-brand-200 bg-brand-50 p-1 text-brand-700 hover:bg-brand-100"
                                >
                                  <ImagePlus className="h-3.5 w-3.5" />
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                                    onChange={(e) =>
                                      setRenamingSub({
                                        ...renamingSub,
                                        file: e.target.files?.[0] || null,
                                      })
                                    }
                                    className="hidden"
                                  />
                                </label>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={handleRenameSubcategory}
                                  aria-label="Save subcategory"
                                  className="rounded-md bg-brand-600 p-1 text-white hover:bg-brand-700"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRenamingSub(null)}
                                  aria-label="Cancel edit"
                                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={subName}
                              className="flex items-center gap-2 rounded-xl border border-brand-200/80 bg-white px-2 py-1.5 shadow-sm"
                            >
                              <img
                                src={getImageUrl(subImg)}
                                alt={subName}
                                className="h-7 w-7 shrink-0 rounded-lg bg-[#F0FAF3] object-cover ring-1 ring-brand-100"
                              />
                              <span className="min-w-0 flex-1 truncate text-xs font-bold text-slate-700">
                                {subName}{' '}
                                <span className="text-[10px] font-semibold text-slate-400">
                                  ({count})
                                </span>
                              </span>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  setRenamingSub({
                                    catId: cat._id,
                                    oldName: subName,
                                    newName: subName,
                                    file: null,
                                    currentImg: subImg,
                                  })
                                }
                                title={`Edit ${subName} name & image`}
                                aria-label={`Edit ${subName}`}
                                className="rounded-full p-1 text-slate-400 hover:bg-brand-50 hover:text-brand-700"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteSubcategory(cat, subName)}
                                title={`Remove ${subName}`}
                                aria-label={`Remove ${subName}`}
                                className="rounded-full p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Inline Add Subcategory Form (Name + Image) */}
                    <form
                      onSubmit={(e) => handleAddSubcategory(e, cat)}
                      className="flex items-center gap-1.5"
                    >
                      <label
                        title="Subcategory image (optional)"
                        className="relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-brand-300 bg-white text-brand-700 hover:bg-brand-50"
                      >
                        {draft.file ? (
                          <InlineFilePreview file={draft.file} fallbackSrc="" alt="Preview" />
                        ) : (
                          <ImagePlus className="h-3.5 w-3.5" />
                        )}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                          onChange={(e) =>
                            setNewSubDraft((prev) => ({
                              ...prev,
                              [cat._id]: {
                                ...draft,
                                file: e.target.files?.[0] || null,
                              },
                            }))
                          }
                          className="hidden"
                        />
                      </label>
                      <input
                        type="text"
                        value={draft.name || ''}
                        onChange={(e) =>
                          setNewSubDraft((prev) => ({
                            ...prev,
                            [cat._id]: { ...draft, name: e.target.value },
                          }))
                        }
                        placeholder="Add subcategory..."
                        aria-label={`Add subcategory to ${cat.name}`}
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand-500"
                      />
                      <button
                        type="submit"
                        disabled={busy || !(draft.name || '').trim()}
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
