import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusSquare,
  Search,
  Pencil,
  Trash2,
  X,
  Loader2,
  Upload,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import PageTransition from '../../components/common/PageTransition';
import BackButton from '../../components/common/BackButton';
import UnitVariantsEditor from '../../components/admin/UnitVariantsEditor';
import { formatRs, getImageUrl } from '../../utils/format';

export default function AdminProducts() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [collapsedCats, setCollapsedCats] = useState({});
  const [editing, setEditing] = useState(null);
  const [editFile, setEditFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        api.get('/products'),
        api.get('/categories'),
      ]);
      setProducts(prodRes.data.products || []);
      setCategories(catRes.data.categories || []);
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!editing) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setEditing(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editing]);

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    try {
      await api.delete(`/products/${product._id}`);
      toast.success(`Deleted ${product.name}`);
      setProducts((prev) => prev.filter((p) => p._id !== product._id));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Delete failed');
    }
  };

  const handleQuickStock = async (product, nextStock) => {
    const cleanStock = Math.max(0, Number(nextStock));
    try {
      const { data } = await api.put(`/products/${product._id}`, {
        stock: cleanStock,
        isAvailable: cleanStock > 0,
      });
      setProducts((prev) =>
        prev.map((p) => (p._id === product._id ? data.product : p))
      );
      toast.success(`Stock updated for ${product.name}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update stock');
    }
  };

  const openEdit = (product) => {
    setEditFile(null);
    setEditing({
      _id: product._id,
      name: product.name,
      category: product.category?._id || product.category || '',
      subcategory: product.subcategory || '',
      customSubcategory: '',
      price: product.price,
      discountPrice: product.discountPrice ?? '',
      unit: product.unit,
      stock: product.stock,
      description: product.description || '',
      image: product.image,
      variants: Array.isArray(product.variants)
        ? product.variants.map((v) => ({
            unit: v.unit,
            price: String(v.price),
            discountPrice: v.discountPrice ?? '',
            stock: String(v.stock),
          }))
        : [],
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const fd = new FormData();
      fd.append('name', editing.name);
      fd.append('category', editing.category);
      const chosenSub =
        editing.subcategory === '__custom__'
          ? (editing.customSubcategory || '').trim()
          : (editing.subcategory || '').trim();
      fd.append('subcategory', chosenSub);
      fd.append('description', editing.description);

      if (editing.variants && editing.variants.length > 0) {
        fd.append(
          'variants',
          JSON.stringify(
            editing.variants.map((v) => ({
              unit: v.unit.trim(),
              price: Number(v.price),
              discountPrice: v.discountPrice === '' ? null : Number(v.discountPrice),
              stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
            }))
          )
        );
      } else {
        fd.append('variants', JSON.stringify([]));
        fd.append('price', editing.price);
        fd.append('discountPrice', editing.discountPrice);
        fd.append('unit', editing.unit);
        fd.append('stock', editing.stock);
      }
      if (editFile) fd.append('image', editFile);

      const { data } = await api.put(`/products/${editing._id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProducts((prev) =>
        prev.map((p) => (p._id === editing._id ? data.product : p))
      );
      if (data.product?.subcategory) {
        loadData();
      }
      toast.success('Product updated successfully');
      setEditing(null);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update product');
    } finally {
      setSaving(false);
    }
  };

  const categoryCounts = useMemo(() => {
    const counts = new Map();
    for (const p of products) {
      const catName = p.category?.name || 'Uncategorized';
      counts.set(catName, (counts.get(catName) || 0) + 1);
    }
    return counts;
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const catName = p.category?.name || 'Uncategorized';
      if (selectedCategory !== 'All' && catName !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q) ||
        (p.subcategory || '').toLowerCase().includes(q)
      );
    });
  }, [products, search, selectedCategory]);

  // Group filtered products strictly per category in category order
  const groupedSections = useMemo(() => {
    const grouped = new Map();
    for (const p of filtered) {
      const catName = p.category?.name || 'Uncategorized';
      if (!grouped.has(catName)) grouped.set(catName, []);
      grouped.get(catName).push(p);
    }

    const sections = [];
    for (const cat of categories) {
      const list = grouped.get(cat.name);
      if (list?.length) {
        sections.push({ key: cat._id, name: cat.name, image: cat.image, items: list });
        grouped.delete(cat.name);
      }
    }
    for (const [name, list] of grouped.entries()) {
      sections.push({ key: name, name, image: null, items: list });
    }
    return sections;
  }, [filtered, categories]);

  const toggleSection = (catName) => {
    setCollapsedCats((prev) => ({ ...prev, [catName]: !prev[catName] }));
  };

  return (
    <PageTransition>
      <div className="space-y-4 sm:space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div>
            <BackButton
              to="/admin"
              label="Back to Dashboard"
              className="mb-1 text-xs font-bold text-slate-500"
            />
            <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Manage Products</h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              {products.length} products across {categoryCounts.size} categories
            </p>
          </div>
          <Link
            to="/admin/products/add"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-bold text-white shadow-glow hover:bg-brand-700 sm:gap-2 sm:px-5 sm:py-2.5 sm:text-sm"
          >
            <PlusSquare className="h-4 w-4" /> Add Product
          </Link>
        </div>

        {/* Search + Category Filter Chips */}
        <div className="space-y-3">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name or category..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-500"
            />
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition sm:px-3.5 sm:text-xs ${
                selectedCategory === 'All'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-300'
              }`}
            >
              All ({products.length})
            </button>
            {categories.map((cat) => {
              const count = categoryCounts.get(cat.name) || 0;
              const active = selectedCategory === cat.name;
              return (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition sm:px-3.5 sm:text-xs ${
                    active
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-300'
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Category-Grouped Product Sections (Mobile Cards + Desktop Tables) */}
        {loading ? (
          <div className="glass-panel rounded-2xl px-4 py-12 text-center text-sm text-slate-400">
            Loading products...
          </div>
        ) : groupedSections.length === 0 ? (
          <div className="glass-panel rounded-2xl px-4 py-12 text-center text-sm text-slate-400">
            No matching products found.
          </div>
        ) : (
          <div className="space-y-4">
            {groupedSections.map((section) => {
              const isCollapsed = Boolean(collapsedCats[section.name]);
              return (
                <section
                  key={section.key}
                  className="glass-panel overflow-hidden rounded-2xl"
                >
                  {/* Collapsible Category Header */}
                  <button
                    type="button"
                    onClick={() => toggleSection(section.name)}
                    aria-expanded={!isCollapsed}
                    className="flex w-full items-center justify-between gap-3 border-b border-white/60 bg-white/45 px-3.5 py-3 text-left transition hover:bg-white/70 sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                      {section.image && (
                        <img
                          src={getImageUrl(section.image)}
                          alt={section.name}
                          className="h-8 w-8 shrink-0 rounded-lg bg-slate-50 object-cover ring-1 ring-slate-200/70 sm:h-9 sm:w-9"
                        />
                      )}
                      <h2 className="truncate text-sm font-extrabold text-slate-900 sm:text-base">
                        {section.name}
                      </h2>
                      <span className="shrink-0 rounded-full bg-brand-100 px-2.5 py-0.5 text-[10px] font-bold text-brand-800 sm:text-xs">
                        {section.items.length} item{section.items.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    {isCollapsed ? (
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                    )}
                  </button>

                  {!isCollapsed && (
                    <>
                      {/* Card Grid (< lg) — 1-col phone, 2-col tablet; zero horizontal scrolling */}
                      <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:gap-2.5 sm:divide-y-0 sm:p-3 lg:hidden">
                        {section.items.map((product) => {
                          const hasMultiUnits =
                            Array.isArray(product.variants) && product.variants.length > 1;
                          return (
                            <div key={product._id} className="p-3 sm:rounded-xl sm:border sm:border-slate-100 sm:bg-white/60">
                              <div className="flex items-start gap-3">
                                <img
                                  src={getImageUrl(product.image)}
                                  alt={product.name}
                                  className="h-14 w-14 shrink-0 rounded-xl bg-slate-50 object-cover ring-1 ring-slate-100"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="line-clamp-2 text-sm font-extrabold leading-snug text-slate-900">
                                      {product.name}
                                    </p>
                                    {product.stock <= 0 || !product.isAvailable ? (
                                      <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700">
                                        Out
                                      </span>
                                    ) : product.stock <= 5 ? (
                                      <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                                        Low
                                      </span>
                                    ) : (
                                      <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700">
                                        In Stock
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                                    {product.subcategory ? (
                                      <span className="mr-1.5 inline-block rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-700">
                                        {product.subcategory}
                                      </span>
                                    ) : null}
                                    {hasMultiUnits
                                      ? `${product.variants.length} units (${product.variants.map((v) => v.unit).join(', ')})`
                                      : product.unit}
                                  </p>
                                  <div className="mt-1 flex items-baseline gap-1.5">
                                    {product.discountPrice ? (
                                      <>
                                        <span className="text-sm font-extrabold text-slate-900">
                                          {formatRs(product.discountPrice)}
                                        </span>
                                        <span className="text-[11px] text-slate-400 line-through">
                                          {formatRs(product.price)}
                                        </span>
                                      </>
                                    ) : (
                                      <span className="text-sm font-extrabold text-slate-900">
                                        {formatRs(product.price)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="mt-2.5 flex items-center justify-between gap-2 pt-1">
                                <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                                  <button
                                    type="button"
                                    onClick={() => handleQuickStock(product, product.stock - 1)}
                                    disabled={product.stock <= 0}
                                    aria-label="Decrease stock"
                                    className="h-7 w-7 rounded bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                                  >
                                    -
                                  </button>
                                  <span className="min-w-[30px] text-center text-xs font-extrabold text-slate-900">
                                    {product.stock}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickStock(product, product.stock + 5)}
                                    aria-label="Add 5 stock"
                                    className="h-7 rounded bg-white px-2 text-xs font-bold text-brand-700 hover:bg-brand-50"
                                  >
                                    +5
                                  </button>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEdit(product)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                                  >
                                    <Pencil className="h-3.5 w-3.5" /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(product)}
                                    aria-label={`Delete ${product.name}`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50/70 text-red-600 hover:bg-red-100"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Desktop Table View (lg+) */}
                      <div className="hidden overflow-x-auto lg:block">
                        <table className="w-full table-auto text-left text-xs xl:text-sm">
                          <thead className="bg-slate-50/90 text-[11px] font-bold uppercase text-slate-500">
                            <tr>
                              <th className="px-3 py-2.5 xl:px-4">Product</th>
                              <th className="px-3 py-2.5 xl:px-4">Price</th>
                              <th className="px-3 py-2.5 xl:px-4">Unit</th>
                              <th className="px-3 py-2.5 xl:px-4">Stock</th>
                              <th className="px-3 py-2.5 xl:px-4">Status</th>
                              <th className="px-3 py-2.5 text-right xl:px-4">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {section.items.map((product) => (
                              <tr key={product._id} className="hover:bg-slate-50/70">
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-3">
                                    <img
                                      src={getImageUrl(product.image)}
                                      alt={product.name}
                                      className="h-11 w-11 rounded-xl bg-slate-50 object-cover ring-1 ring-slate-100"
                                    />
                                    <div className="min-w-0">
                                      <span className="block font-bold text-slate-900">{product.name}</span>
                                      {product.subcategory && (
                                        <span className="mt-0.5 inline-block rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-700">
                                          {product.subcategory}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  {product.discountPrice ? (
                                    <div>
                                      <span className="font-extrabold text-slate-900">
                                        {formatRs(product.discountPrice)}
                                      </span>
                                      <span className="ml-1.5 text-xs text-slate-400 line-through">
                                        {formatRs(product.price)}
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="font-extrabold text-slate-900">
                                      {formatRs(product.price)}
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-slate-600">
                                  {Array.isArray(product.variants) &&
                                  product.variants.length > 1 ? (
                                    <span className="inline-flex flex-col gap-0.5">
                                      <span className="font-bold text-brand-700">
                                        {product.variants.length} units
                                      </span>
                                      <span className="text-[11px] text-slate-400">
                                        {product.variants.map((v) => v.unit).join(', ')}
                                      </span>
                                    </span>
                                  ) : (
                                    product.unit
                                  )}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                                    <button
                                      type="button"
                                      onClick={() => handleQuickStock(product, product.stock - 1)}
                                      disabled={product.stock <= 0}
                                      className="h-6 w-6 rounded bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                                    >
                                      -
                                    </button>
                                    <span className="min-w-[28px] text-center text-xs font-extrabold">
                                      {product.stock}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleQuickStock(product, product.stock + 5)}
                                      className="h-6 w-6 rounded bg-white text-xs font-bold text-brand-700 hover:bg-brand-50"
                                      title="Add 5 units"
                                    >
                                      +5
                                    </button>
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  {product.stock <= 0 || !product.isAvailable ? (
                                    <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700">
                                      Out of Stock
                                    </span>
                                  ) : product.stock <= 5 ? (
                                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                                      Low Stock
                                    </span>
                                  ) : (
                                    <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700">
                                      Available
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => openEdit(product)}
                                    className="mr-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                                    title="Edit product"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(product)}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                                    title="Delete product"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {/* Edit Modal */}
        {editing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2.5 backdrop-blur-sm sm:p-4">
            <div className="glass-panel max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl p-4 sm:rounded-3xl sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">Edit Product</h2>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-full bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-slate-600">Name</label>
                    <input
                      required
                      value={editing.name}
                      onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">Category</label>
                    <select
                      value={editing.category}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          category: e.target.value,
                          subcategory: '',
                          customSubcategory: '',
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                    >
                      {categories.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">Subcategory</label>
                    <select
                      value={editing.subcategory || ''}
                      onChange={(e) => setEditing({ ...editing, subcategory: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                    >
                      <option value="">None / Unassigned</option>
                      {(
                        categories.find((c) => c._id === editing.category)?.subcategories || []
                      ).map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                      <option value="__custom__">+ Add new subcategory...</option>
                    </select>
                    {editing.subcategory === '__custom__' && (
                      <input
                        required
                        value={editing.customSubcategory || ''}
                        onChange={(e) =>
                          setEditing({ ...editing, customSubcategory: e.target.value })
                        }
                        placeholder="New subcategory name"
                        className="mt-2 w-full rounded-xl border border-brand-400 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-100"
                      />
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <UnitVariantsEditor
                      variants={editing.variants || []}
                      onChange={(nextVariants) =>
                        setEditing({ ...editing, variants: nextVariants })
                      }
                    />
                  </div>
                  {(!editing.variants || editing.variants.length === 0) && (
                    <>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-600">Unit</label>
                        <input
                          required
                          value={editing.unit}
                          onChange={(e) => setEditing({ ...editing, unit: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-600">Stock</label>
                        <input
                          required
                          type="number"
                          min="0"
                          value={editing.stock}
                          onChange={(e) => setEditing({ ...editing, stock: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-600">Price (Rs.)</label>
                        <input
                          required
                          type="number"
                          min="1"
                          step="0.01"
                          value={editing.price}
                          onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-600">Discount Price</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={editing.discountPrice}
                          onChange={(e) => setEditing({ ...editing, discountPrice: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                        />
                      </div>
                    </>
                  )}
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-slate-600">Description</label>
                    <textarea
                      rows={2}
                      value={editing.description}
                      onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-center gap-3">
                    <img
                      src={editFile ? URL.createObjectURL(editFile) : getImageUrl(editing.image)}
                      alt="Product"
                      className="h-14 w-14 rounded-xl object-cover ring-1 ring-slate-200"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-brand-300 bg-brand-50 px-4 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100">
                      <Upload className="h-4 w-4" />
                      {editFile ? editFile.name : 'Replace image'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                        onChange={(e) => setEditFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="rounded-full border border-slate-200 px-5 py-2 text-sm font-bold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-6 py-2 text-sm font-bold text-white shadow-glow"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
