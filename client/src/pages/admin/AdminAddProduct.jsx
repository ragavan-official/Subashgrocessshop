import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Loader2 } from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import PageTransition from '../../components/common/PageTransition';
import BackButton from '../../components/common/BackButton';
import UnitVariantsEditor from '../../components/admin/UnitVariantsEditor';
import { useSmartBack } from '../../hooks/useSmartBack';

export default function AdminAddProduct() {
  const navigate = useNavigate();
  const goBack = useSmartBack('/admin/products');
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [variants, setVariants] = useState([]);

  const [form, setForm] = useState({
    name: '',
    category: '',
    subcategory: '',
    customSubcategory: '',
    price: '',
    discountPrice: '',
    unit: '1 kg',
    stock: '25',
    description: '',
  });

  useEffect(() => {
    api.get('/categories').then(({ data }) => {
      const list = data.categories || [];
      setCategories(list);
      if (list.length > 0) {
        setForm((prev) => ({ ...prev, category: prev.category || list[0]._id }));
      }
    });
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const hasVariants = variants.length > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('category', form.category);
      const chosenSub =
        form.subcategory === '__custom__'
          ? form.customSubcategory.trim()
          : form.subcategory.trim();
      if (chosenSub) fd.append('subcategory', chosenSub);
      fd.append('description', form.description.trim());

      if (hasVariants) {
        fd.append(
          'variants',
          JSON.stringify(
            variants.map((v) => ({
              unit: v.unit.trim(),
              price: Number(v.price),
              discountPrice: v.discountPrice === '' ? null : Number(v.discountPrice),
              stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
            }))
          )
        );
      } else {
        fd.append('price', form.price);
        if (form.discountPrice) fd.append('discountPrice', form.discountPrice);
        fd.append('unit', form.unit.trim());
        fd.append('stock', form.stock);
      }

      if (imageFile) {
        fd.append('image', imageFile);
      }

      await api.post('/products', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Product added successfully!');
      navigate('/admin/products');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add product');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-3xl space-y-4 sm:space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <BackButton
              fallback="/admin/products"
              label="Back to products"
              className="mb-1 text-xs font-bold text-slate-500"
            />
            <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Add New Product</h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="glass-panel space-y-4 rounded-2xl p-4 sm:space-y-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-600">Product Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Fresh Green Capsicum"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Category *</label>
              <select
                required
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value, subcategory: '', customSubcategory: '' })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-brand-500 focus:bg-white"
              >
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Subcategory <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <select
                value={form.subcategory}
                onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-brand-500 focus:bg-white"
              >
                <option value="">None / Unassigned</option>
                {(
                  categories.find((c) => c._id === form.category)?.subcategories || []
                ).map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
                <option value="__custom__">+ Add new subcategory...</option>
              </select>
              {form.subcategory === '__custom__' && (
                <input
                  required
                  value={form.customSubcategory}
                  onChange={(e) => setForm({ ...form, customSubcategory: e.target.value })}
                  placeholder="Enter new subcategory name"
                  className="mt-2 w-full rounded-xl border border-brand-400 bg-white px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-100"
                />
              )}
            </div>

            {/* Multiple Unit / Weight / Price Builder */}
            <div className="sm:col-span-2">
              <UnitVariantsEditor variants={variants} onChange={setVariants} />
            </div>

            {/* Single-unit fallback fields when no multi-unit options are added */}
            {!hasVariants && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Unit *</label>
                  <input
                    required
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="500g / 1 kg / 1 L / 6 pcs"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Stock Quantity *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    placeholder="25"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Regular Price (Rs.) *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="80"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Discount Price (Rs.) <span className="font-normal text-slate-400">(Optional)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.discountPrice}
                    onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
                    placeholder="65"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
                  />
                </div>
              </>
            )}

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-600">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Freshly sourced grocery description..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-2 block text-xs font-bold text-slate-600">
                Product Image (PNG, JPG, WEBP, GIF · max 5MB)
              </label>
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-300 bg-brand-50/50 px-4 py-3.5 text-xs font-bold text-brand-700 transition hover:bg-brand-50 sm:w-auto sm:px-5 sm:py-4 sm:text-sm">
                  <Upload className="h-4 w-4 sm:h-5 sm:w-5" />
                  <span className="truncate">{imageFile ? imageFile.name : 'Upload product image'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>

                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="h-20 w-20 rounded-xl object-cover ring-2 ring-brand-200"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
            <button
              type="button"
              onClick={() => goBack()}
              className="w-full rounded-full border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50 sm:w-auto"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-7 py-2.5 text-sm font-extrabold text-white shadow-glow transition hover:bg-brand-700 disabled:opacity-60 sm:w-auto"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Product
            </button>
          </div>
        </form>
      </div>
    </PageTransition>
  );
}
