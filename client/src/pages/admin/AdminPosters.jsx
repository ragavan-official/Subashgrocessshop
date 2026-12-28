import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Upload,
  Loader2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  PackagePlus,
  X,
  Check,
  Tag,
} from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import PageTransition from '../../components/common/PageTransition';
import BackButton from '../../components/common/BackButton';
import { formatRs, getEffectivePrice, getImageUrl } from '../../utils/format';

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

const getUnitPrice = (product, selectedUnit) => {
  if (!product) return 0;
  if (Array.isArray(product.variants) && product.variants.length > 0) {
    const match = product.variants.find(
      (v) => String(v.unit).toLowerCase() === String(selectedUnit || '').toLowerCase()
    );
    return getEffectivePrice(match || product.variants[0]);
  }
  return getEffectivePrice(product);
};

function ComboItemsEditor({ products, items, onChange, comboPrice, onComboPriceChange }) {
  const [selectedProdId, setSelectedProdId] = useState('');
  const [selectedUnit, setSelectedUnit] = useState('');
  const [qty, setQty] = useState('1');

  const activeProduct = useMemo(
    () => products.find((p) => String(p._id) === String(selectedProdId)) || null,
    [products, selectedProdId]
  );

  const variants = Array.isArray(activeProduct?.variants) ? activeProduct.variants : [];

  useEffect(() => {
    if (!activeProduct) {
      setSelectedUnit('');
      return;
    }
    if (variants.length > 0) {
      setSelectedUnit(variants[0].unit);
    } else {
      setSelectedUnit(activeProduct.unit || '');
    }
  }, [activeProduct]);

  const regularSum = useMemo(
    () =>
      items.reduce(
        (sum, row) => sum + getUnitPrice(row.product, row.selectedUnit) * (row.quantity || 1),
        0
      ),
    [items]
  );

  const handleAddRow = () => {
    if (!activeProduct) return;
    const count = Math.min(99, Math.max(1, Math.floor(Number(qty) || 1)));
    const unit = selectedUnit || activeProduct.unit || '';
    const existingIdx = items.findIndex(
      (i) =>
        String(i.product._id) === String(activeProduct._id) &&
        String(i.selectedUnit || '').toLowerCase() === String(unit).toLowerCase()
    );
    if (existingIdx > -1) {
      const next = items.map((row, idx) =>
        idx === existingIdx
          ? { ...row, quantity: Math.min(99, row.quantity + count) }
          : row
      );
      onChange(next);
    } else {
      onChange([
        ...items,
        {
          product: activeProduct,
          selectedUnit: unit,
          quantity: count,
        },
      ]);
    }
    setQty('1');
  };

  const handleRemoveRow = (idx) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  const numericComboPrice = Number(comboPrice);
  const savings =
    Number.isFinite(numericComboPrice) && numericComboPrice > 0 && numericComboPrice < regularSum
      ? Number((regularSum - numericComboPrice).toFixed(2))
      : 0;

  return (
    <div className="space-y-2.5 rounded-xl border border-brand-100 bg-brand-50/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#123524]">
          <PackagePlus className="h-4 w-4 text-brand-600" />
          Combo Products (optional)
        </p>
        {items.length > 0 && (
          <span className="text-[11px] font-bold text-slate-600">
            Items Total: {formatRs(regularSum)}
          </span>
        )}
      </div>

      {products.length === 0 ? (
        <p className="text-[11px] text-slate-500">
          Add products in Manage Products first, then attach them to this combo poster.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
          <select
            value={selectedProdId}
            onChange={(e) => setSelectedProdId(e.target.value)}
            aria-label="Choose product for combo"
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-brand-500 sm:col-span-5"
          >
            <option value="">Select existing product...</option>
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} ({p.unit}) — {formatRs(getEffectivePrice(p))}
              </option>
            ))}
          </select>

          {variants.length > 1 ? (
            <select
              value={selectedUnit}
              onChange={(e) => setSelectedUnit(e.target.value)}
              aria-label="Choose unit"
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-800 outline-none focus:border-brand-500 sm:col-span-3"
            >
              {variants.map((v) => (
                <option key={v.unit} value={v.unit}>
                  {v.unit} — {formatRs(getEffectivePrice(v))}
                </option>
              ))}
            </select>
          ) : (
            <div className="hidden h-9 items-center rounded-lg border border-slate-100 bg-slate-50 px-2.5 text-xs font-semibold text-slate-500 sm:col-span-3 sm:flex">
              {activeProduct ? activeProduct.unit : 'Unit'}
            </div>
          )}

          <input
            type="number"
            min={1}
            max={99}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            aria-label="Quantity"
            placeholder="Qty"
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-800 outline-none focus:border-brand-500 sm:col-span-2"
          />

          <button
            type="button"
            disabled={!activeProduct}
            onClick={handleAddRow}
            className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-brand-600 px-3 text-xs font-extrabold text-white hover:bg-brand-700 disabled:opacity-50 sm:col-span-2"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>
      )}

      {/* Selected Combo Products Chips */}
      {items.length > 0 && (
        <>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {items.map((row, idx) => (
              <span
                key={`${row.product._id}-${row.selectedUnit}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white py-1 pl-1 pr-2 text-[11px] font-bold text-slate-800 shadow-sm"
              >
                <img
                  src={getImageUrl(row.product.image)}
                  alt={row.product.name}
                  className="h-5 w-5 rounded-full object-cover"
                />
                <span>
                  {row.quantity}× {row.product.name}{' '}
                  <span className="text-slate-500">({row.selectedUnit})</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveRow(idx)}
                  aria-label={`Remove ${row.product.name}`}
                  className="rounded-full p-0.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-brand-100 pt-2">
            <label className="text-[11px] font-bold text-slate-700">
              Combo Offer Price (optional Rs.):
            </label>
            <input
              type="number"
              min={1}
              step="0.01"
              value={comboPrice}
              onChange={(e) => onComboPriceChange(e.target.value)}
              placeholder={`Normal: ${regularSum}`}
              className="h-8 w-32 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-extrabold text-slate-900 outline-none focus:border-brand-500"
            />
            {savings > 0 && (
              <span className="rounded-full bg-accent-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                Customer saves {formatRs(savings)}
              </span>
            )}
            {Number.isFinite(numericComboPrice) &&
              numericComboPrice > 0 &&
              numericComboPrice > regularSum && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                  Higher than items total ({formatRs(regularSum)}) — will charge{' '}
                  {formatRs(numericComboPrice)}
                </span>
              )}
          </div>
        </>
      )}
    </div>
  );
}

export default function AdminPosters() {
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [posters, setPosters] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create form state
  const [imageFile, setImageFile] = useState(null);
  const [newComboItems, setNewComboItems] = useState([]);
  const [newComboPrice, setNewComboPrice] = useState('');
  const [creating, setCreating] = useState(false);

  // Per-poster combo edit state
  const [editingComboId, setEditingComboId] = useState(null);
  const [editComboItems, setEditComboItems] = useState([]);
  const [editComboPrice, setEditComboPrice] = useState('');
  const [busyId, setBusyId] = useState(null);

  const previewUrl = useObjectUrl(imageFile);

  const loadData = async () => {
    try {
      setLoading(true);
      const [posterRes, prodRes] = await Promise.all([
        api.get('/posters/admin'),
        api.get('/products'),
      ]);
      setPosters(posterRes.data.posters || []);
      setProducts(prodRes.data.products || []);
    } catch {
      toast.error('Failed to load discount posters');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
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

  const serializeDraftItems = (items) =>
    items.map((row) => ({
      product: row.product._id,
      quantity: row.quantity,
      selectedUnit: row.selectedUnit,
    }));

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
      if (newComboItems.length > 0) {
        fd.append('comboItems', JSON.stringify(serializeDraftItems(newComboItems)));
        if (newComboPrice !== '') fd.append('comboPrice', String(newComboPrice));
      }

      await api.post('/posters', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(
        newComboItems.length > 0 ? 'Discount combo uploaded' : 'Discount poster uploaded'
      );
      setImageFile(null);
      setNewComboItems([]);
      setNewComboPrice('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not upload poster');
    } finally {
      setCreating(false);
    }
  };

  const startComboEdit = (poster) => {
    setEditingComboId(poster._id);
    setEditComboItems(
      (poster.comboItems || [])
        .filter((ci) => ci?.product?._id)
        .map((ci) => ({
          product: ci.product,
          selectedUnit: ci.selectedUnit || ci.product.unit || '',
          quantity: ci.quantity || 1,
        }))
    );
    setEditComboPrice(
      poster.comboPrice !== null && poster.comboPrice !== undefined && poster.comboPrice > 0
        ? String(poster.comboPrice)
        : ''
    );
  };

  const handleSaveCombo = async (posterId) => {
    try {
      setBusyId(posterId);
      const { data } = await api.put(`/posters/${posterId}`, {
        comboItems: serializeDraftItems(editComboItems),
        comboPrice: editComboItems.length > 0 && editComboPrice !== '' ? editComboPrice : null,
      });
      setPosters((prev) =>
        prev.map((p) => (p._id === posterId ? data.poster : p))
      );
      setEditingComboId(null);
      toast.success('Combo products saved');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save combo');
    } finally {
      setBusyId(null);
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
        poster.isActive ? 'Hidden from home page' : 'Now live on home page'
      );
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update status');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (poster) => {
    if (!window.confirm('Delete this discount poster/combo?')) return;
    try {
      setBusyId(poster._id);
      await api.delete(`/posters/${poster._id}`);
      setPosters((prev) => prev.filter((p) => p._id !== poster._id));
      toast.success('Deleted');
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
              Discount Posters & Combos
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Upload combo posters and link existing products so customers can add the full combo
              in one tap ({activeCount} live of {posters.length})
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-[11px] font-bold text-brand-700">
            Saved permanently in MongoDB
          </span>
        </div>

        {/* Upload New Discount Poster / Combo */}
        <form onSubmit={handleCreate} className="glass-panel space-y-3.5 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <label className="group flex aspect-[21/9] w-full flex-1 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/50 text-center transition hover:border-brand-500 hover:bg-brand-50 sm:max-h-[220px]">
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
                {newComboItems.length > 0 ? 'Upload Combo' : 'Upload Poster'}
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
          </div>

          <ComboItemsEditor
            products={products}
            items={newComboItems}
            onChange={setNewComboItems}
            comboPrice={newComboPrice}
            onComboPriceChange={setNewComboPrice}
          />
        </form>

        {/* Uploaded Posters / Combos Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="skeleton h-64 rounded-2xl" />
            ))}
          </div>
        ) : posters.length === 0 ? (
          <div className="glass-panel flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <ImageIcon className="h-6 w-6" />
            </div>
            <p className="mt-3 text-base font-extrabold text-slate-900">
              No discount combos uploaded yet
            </p>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Upload a poster above and attach existing products to make it a buyable combo.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {posters.map((poster) => {
              const busy = busyId === poster._id;
              const isEditingCombo = editingComboId === poster._id;
              const comboItems = Array.isArray(poster.comboItems) ? poster.comboItems : [];
              const hasDiscount = Number(poster.comboSavings || 0) > 0;

              return (
                <div
                  key={poster._id}
                  className={`glass-card flex flex-col overflow-hidden rounded-2xl border ${
                    poster.isActive ? 'border-brand-200/80' : 'border-slate-200 opacity-85'
                  }`}
                >
                  <div className="relative w-full overflow-hidden">
                    <img
                      src={getImageUrl(poster.imageUrl)}
                      alt={poster.title || 'Discount combo poster'}
                      className="block h-auto w-full"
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
                    {comboItems.length > 0 && (
                      <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-extrabold text-brand-700 shadow-sm">
                        {formatRs(poster.effectiveComboPrice)}
                        {hasDiscount ? ` · Save ${formatRs(poster.comboSavings)}` : ''}
                      </span>
                    )}
                  </div>

                  {/* Combo Items Preview or Inline Editor */}
                  <div className="flex-1 space-y-2.5 p-3">
                    {isEditingCombo ? (
                      <ComboItemsEditor
                        products={products}
                        items={editComboItems}
                        onChange={setEditComboItems}
                        comboPrice={editComboPrice}
                        onComboPriceChange={setEditComboPrice}
                      />
                    ) : comboItems.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Tag className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                        {comboItems.map((ci) => (
                          <span
                            key={`${ci.product._id}-${ci.selectedUnit}`}
                            className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50/70 py-0.5 pl-0.5 pr-2 text-[11px] font-bold text-slate-700"
                          >
                            <img
                              src={getImageUrl(ci.product.image)}
                              alt={ci.product.name}
                              className="h-4 w-4 rounded-full object-cover"
                            />
                            {ci.quantity}× {ci.product.name} ({ci.selectedUnit})
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs font-medium text-slate-400">
                        No products attached yet — click <strong>Combo Products</strong> below to
                        link store items.
                      </p>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 p-3">
                    {isEditingCombo ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleSaveCombo(poster._id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-brand-700 disabled:opacity-60"
                        >
                          {busy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          Save Combo
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingComboId(null)}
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
                          onClick={() => startComboEdit(poster)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-brand-600 bg-brand-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-brand-700 disabled:opacity-60"
                        >
                          <PackagePlus className="h-3.5 w-3.5" />
                          Combo Products
                        </button>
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
