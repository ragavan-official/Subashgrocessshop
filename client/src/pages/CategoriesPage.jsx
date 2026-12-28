import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  X,
  ChevronDown,
  LayoutGrid,
  ShoppingBag,
  Truck,
  RotateCcw,
  Tag,
  ShoppingCart,
  Plus,
  Minus,
  Loader2,
} from 'lucide-react';
import api from '../api/axios';
import SEO from '../components/SEO';
import { AnimatedList } from '../components/reactbits';
import ProductCard from '../components/common/ProductCard';
import { ProductSkeletonGrid } from '../components/common/SkeletonCard';
import PageTransition from '../components/common/PageTransition';
import BackButton from '../components/common/BackButton';
import { useCart } from '../context/CartContext';
import { formatRs, getImageUrl } from '../utils/format';

export default function CategoriesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { cart, addComboToCart, updateComboQuantity } = useCart();
  const initialCategory = searchParams.get('category') || 'All';
  const initialSubcategory = searchParams.get('subcategory') || '';
  const initialQuery = searchParams.get('search') || searchParams.get('q') || '';

  const [categories, setCategories] = useState([]);
  const [combos, setCombos] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedSubcategory, setSelectedSubcategory] = useState(initialSubcategory);
  const [expandedCat, setExpandedCat] = useState(
    initialCategory !== 'All' ? initialCategory : ''
  );
  const [searchText, setSearchText] = useState(initialQuery);
  const [sortBy, setSortBy] = useState('');
  const [loadingCats, setLoadingCats] = useState(true);
  const [loadingCombos, setLoadingCombos] = useState(true);
  const [loadingProds, setLoadingProds] = useState(true);
  const [busyComboId, setBusyComboId] = useState(null);

  useEffect(() => {
    const nextCat = searchParams.get('category') || 'All';
    const nextSub = searchParams.get('subcategory') || '';
    setSelectedCategory(nextCat);
    setSelectedSubcategory(nextSub);
    setSearchText(searchParams.get('search') || searchParams.get('q') || '');
    if (nextCat !== 'All') setExpandedCat(nextCat);
  }, [searchParams]);

  useEffect(() => {
    api
      .get('/categories')
      .then(({ data }) => {
        const list = data.categories || [];
        setCategories(list);
        if (initialCategory === 'All' && list.length > 0) {
          setExpandedCat(list[0].name);
        }
      })
      .finally(() => setLoadingCats(false));

    api
      .get('/posters')
      .then(({ data }) => {
        const activeCombos = (data.posters || []).filter(
          (p) => Array.isArray(p.comboItems) && p.comboItems.length > 0
        );
        setCombos(activeCombos);
      })
      .catch(() => setCombos([]))
      .finally(() => setLoadingCombos(false));
  }, []);

  const isCombosSelected = selectedCategory.toLowerCase() === 'combos';

  useEffect(() => {
    if (isCombosSelected) {
      setLoadingProds(false);
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setLoadingProds(true);
        const q = searchText.trim();
        let data;
        if (q) {
          const res = await api.get(`/products/search?q=${encodeURIComponent(q)}`, {
            signal: controller.signal,
          });
          data = res.data;
        } else {
          const params = new URLSearchParams();
          if (selectedCategory && selectedCategory !== 'All') {
            params.set('category', selectedCategory);
          }
          if (selectedSubcategory) {
            params.set('subcategory', selectedSubcategory);
          }
          if (sortBy) params.set('sort', sortBy);
          const query = params.toString();
          const res = await api.get(`/products${query ? `?${query}` : ''}`, {
            signal: controller.signal,
          });
          data = res.data;
        }

        let list = data.products || [];
        if (q && selectedCategory && selectedCategory !== 'All') {
          list = list.filter(
            (p) => p.category?.name?.toLowerCase() === selectedCategory.toLowerCase()
          );
        }
        if (q && selectedSubcategory) {
          list = list.filter(
            (p) => (p.subcategory || '').toLowerCase() === selectedSubcategory.toLowerCase()
          );
        }
        if (q && sortBy) {
          list = [...list].sort((a, b) => {
            if (sortBy === 'latest') return new Date(b.createdAt) - new Date(a.createdAt);
            if (sortBy === 'price_asc') return a.price - b.price;
            if (sortBy === 'price_desc') return b.price - a.price;
            return a.name.localeCompare(b.name);
          });
        }
        setProducts(list);
      } catch (err) {
        if (err.name !== 'CanceledError') setProducts([]);
      } finally {
        setLoadingProds(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [selectedCategory, selectedSubcategory, searchText, sortBy, isCombosSelected]);

  const filteredCombos = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return combos;
    return combos.filter((c) => {
      if ((c.title || '').toLowerCase().includes(q)) return true;
      return (c.comboItems || []).some((ci) =>
        (ci.product?.name || '').toLowerCase().includes(q)
      );
    });
  }, [combos, searchText]);

  const getComboCartQty = (posterId) => {
    const found = (cart.combos || []).find((c) => String(c.posterId) === String(posterId));
    return found ? found.quantity : 0;
  };

  const handleAddCombo = async (combo) => {
    setBusyComboId(combo._id);
    await addComboToCart(combo, true);
    setBusyComboId(null);
  };

  const handleComboQty = async (combo, nextQty) => {
    setBusyComboId(combo._id);
    await updateComboQuantity(combo._id, nextQty);
    setBusyComboId(null);
  };

  const activeCategoryObj = useMemo(
    () =>
      categories.find(
        (c) => c.name.toLowerCase() === selectedCategory.toLowerCase()
      ) || null,
    [categories, selectedCategory]
  );

  const totalProducts = useMemo(
    () => categories.reduce((sum, c) => sum + (Number(c.productCount) || 0), 0),
    [categories]
  );

  // Local fallback map so subcategory tiles always show real product images even
  // if the API response does not include subcategoryImages yet.
  const loadedSubImages = useMemo(() => {
    const map = {};
    for (const p of products) {
      const subKey = String(p.subcategory || '').trim().toLowerCase();
      const img = String(p.image || '').trim();
      if (!subKey || !img) continue;
      if (!map[subKey] || (map[subKey].includes('prod-default') && !img.includes('prod-default'))) {
        map[subKey] = img;
      }
    }
    return map;
  }, [products]);

  const resolveSubImage = (cat, subName) => {
    const fromApi = cat?.subcategoryImages?.[subName];
    const fromLoaded = loadedSubImages[String(subName || '').trim().toLowerCase()];
    if (fromApi && !fromApi.includes('prod-default')) return fromApi;
    if (fromLoaded && !fromLoaded.includes('prod-default')) return fromLoaded;
    return fromApi || fromLoaded || cat?.image;
  };

  const hasActiveFilters =
    selectedCategory !== 'All' || Boolean(selectedSubcategory) || Boolean(searchText.trim()) || Boolean(sortBy);

  const isCategorySelected = selectedCategory !== 'All' && Boolean(activeCategoryObj);
  const activeSubs = isCategorySelected && Array.isArray(activeCategoryObj?.subcategories)
    ? activeCategoryObj.subcategories
    : [];
  const showSubImageRail = isCategorySelected && activeSubs.length > 0;

  const selectCategory = (catName) => {
    const next = new URLSearchParams(searchParams);
    if (catName === 'All') {
      next.delete('category');
      next.delete('subcategory');
    } else {
      next.set('category', catName);
      next.delete('subcategory');
      setExpandedCat(catName);
    }
    next.delete('q');
    next.delete('search');
    setSearchParams(next);
  };

  const selectSubcategory = (catName, subName) => {
    const next = new URLSearchParams(searchParams);
    next.set('category', catName);
    if (!subName) next.delete('subcategory');
    else next.set('subcategory', subName);
    next.delete('q');
    next.delete('search');
    setExpandedCat(catName);
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchText('');
    setSortBy('');
    setSearchParams({});
  };

  const headingTitle = searchText.trim()
    ? `Search: "${searchText.trim()}"`
    : selectedSubcategory
    ? selectedSubcategory
    : selectedCategory === 'All'
    ? 'All Fresh Groceries'
    : selectedCategory;

  const isCatFilter = selectedCategory && selectedCategory !== 'All';
  const CATEGORY_SEO = {
    combos: {
      title: 'Combo Offers in Melapalayam | Subash Groceries Shop',
      desc: 'Save more on grocery combo packs with dal, rice, atta, masala and daily essentials at Subash Groceries Shop, Melapalayam.',
      heading: 'Combo Offers in Melapalayam',
    },
    dairy: {
      title: 'Dairy & Bakery in Melapalayam | Subash Groceries Shop',
      desc: 'Buy fresh milk, curd, paneer, butter, ghee, cheese and bakery essentials online in Melapalayam, Tirunelveli from Subash Groceries Shop.',
      heading: 'Dairy & Bakery in Melapalayam',
    },
    bakery: {
      title: 'Dairy & Bakery in Melapalayam | Subash Groceries Shop',
      desc: 'Buy breads, buns, cakes, muffins, rusks, pastries and dairy items online in Melapalayam, Tirunelveli from Subash Groceries Shop.',
      heading: 'Bakery Items in Melapalayam',
    },
    snacks: {
      title: 'Snacks & Beverages in Melapalayam | Subash Groceries Shop',
      desc: 'Buy chips, namkeen, biscuits, chocolates, dry fruits and beverages online in Melapalayam, Tirunelveli from Subash Groceries Shop.',
      heading: 'Snacks & Beverages in Melapalayam',
    },
    beverages: {
      title: 'Snacks & Beverages in Melapalayam | Subash Groceries Shop',
      desc: 'Buy juices, tea, coffee, milkshakes, soda and health drinks online in Melapalayam, Tirunelveli from Subash Groceries Shop.',
      heading: 'Beverages in Melapalayam',
    },
    household: {
      title: 'Household Essentials in Melapalayam | Subash Groceries Shop',
      desc: 'Buy cleaners, dishwash, kitchen wraps and personal care household essentials online in Melapalayam from Subash Groceries Shop.',
      heading: 'Household Essentials in Melapalayam',
    },
  };
  const isDryFruitsSub =
    selectedCategory.toLowerCase() === 'snacks' &&
    selectedSubcategory.toLowerCase() === 'dry fruits & nuts';
  const catSeo = isCatFilter ? CATEGORY_SEO[selectedCategory.toLowerCase()] : null;
  const seoTitle = isDryFruitsSub
    ? 'Dry Fruits & Nuts in Melapalayam | Subash Groceries Shop'
    : isCatFilter
    ? selectedSubcategory
      ? `${selectedSubcategory} in Melapalayam | Subash Groceries Shop`
      : catSeo?.title || `${selectedCategory} in Melapalayam | Subash Groceries Shop`
    : 'Buy Groceries Online in Melapalayam | Subash Groceries Shop';
  const seoDescription = isDryFruitsSub
    ? 'Buy almonds, cashews, pistachios, walnuts, raisins and dry fruits online in Melapalayam, Tirunelveli from Subash Groceries Shop.'
    : isCatFilter
    ? selectedSubcategory
      ? `Buy ${selectedSubcategory} online in Melapalayam from Subash Groceries Shop. Fast home delivery in Melapalayam and Tirunelveli.`
      : catSeo?.desc ||
        `Buy ${selectedCategory} online in Melapalayam from Subash Groceries Shop with fast home delivery.`
    : 'Shop dal, rice, atta, masala, spices, dairy, bakery, dry fruits, snacks, beverages and household essentials online at Subash Groceries Shop, Melapalayam.';
  const displayHeading =
    !searchText.trim() && isDryFruitsSub
      ? 'Dry Fruits & Nuts in Melapalayam'
      : !searchText.trim() && !selectedSubcategory && isCatFilter && catSeo
      ? catSeo.heading
      : headingTitle;
  const seoPath = isCatFilter
    ? `/products?category=${encodeURIComponent(selectedCategory)}`
    : '/products';
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ssgroceryshop.com/' },
      { '@type': 'ListItem', position: 2, name: 'Products', item: 'https://ssgroceryshop.com/products' },
      ...(isCatFilter
        ? [
            {
              '@type': 'ListItem',
              position: 3,
              name: selectedCategory,
              item: `https://ssgroceryshop.com/products?category=${encodeURIComponent(selectedCategory)}`,
            },
          ]
        : []),
    ],
  };

  return (
    <PageTransition>
      <SEO
        title={seoTitle}
        description={seoDescription}
        path={seoPath}
        noindex={Boolean(searchText.trim())}
        jsonLd={breadcrumbJsonLd}
      />
      <div className="mx-auto max-w-7xl px-2.5 py-4 sm:px-6 sm:py-6">
        <BackButton to="/" label="Back to Home" className="mb-3" />

        {/* Top Category Switcher Strip: always shown when a category is tapped (so users
            can switch categories in 1 tap while the left rail shows subcategory images),
            and shown on mobile when browsing All Products. */}
        <div className={`mb-3.5 sm:mb-4 ${isCategorySelected || isCombosSelected ? 'block' : 'lg:hidden'}`}>
          <div className="flex flex-wrap items-center gap-1.5 pb-1 sm:gap-2.5">
            <button
              type="button"
              onClick={() => selectCategory('All')}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-2.5 py-1.5 text-xs font-extrabold transition sm:gap-2 sm:px-4 sm:py-2 sm:text-[13px] lg:px-5 lg:py-2.5 lg:text-sm ${
                selectedCategory === 'All'
                  ? 'bg-gradient-to-r from-[#15803D] to-[#16A34A] text-white shadow-[0_8px_20px_rgba(22,163,74,0.32)]'
                  : 'border border-brand-200/90 bg-white/[0.95] text-[#123524] shadow-[0_4px_14px_rgba(18,53,36,0.08)] hover:border-brand-400 hover:bg-[#F7FDF3]'
              }`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-lg sm:h-8 sm:w-8 sm:rounded-xl ${
                  selectedCategory === 'All'
                    ? 'bg-white/20 text-white'
                    : 'bg-brand-50 text-brand-700'
                }`}
              >
                <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
              <span>All Categories</span>
              {totalProducts > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none sm:px-2 sm:text-[11px] ${
                    selectedCategory === 'All'
                      ? 'bg-white/25 text-white'
                      : 'bg-brand-50 text-brand-700'
                  }`}
                >
                  {totalProducts}
                </span>
              )}
            </button>
            {categories.map((cat) => {
              const isAct = selectedCategory.toLowerCase() === cat.name.toLowerCase();
              const catCount = Number(cat.productCount) || 0;
              return (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => selectCategory(cat.name)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl py-1 pl-1 pr-2.5 text-xs font-extrabold transition sm:gap-2.5 sm:py-1.5 sm:pl-2 sm:pr-4 sm:text-[13px] lg:py-2 lg:pl-2 lg:pr-4 lg:text-sm ${
                    isAct
                      ? 'bg-gradient-to-r from-[#15803D] to-[#16A34A] text-white shadow-[0_8px_20px_rgba(22,163,74,0.32)]'
                      : 'border border-brand-200/90 bg-white/[0.95] text-[#123524] shadow-[0_4px_14px_rgba(18,53,36,0.08)] hover:border-brand-400 hover:bg-[#F7FDF3]'
                  }`}
                >
                  <img
                    src={getImageUrl(cat.image)}
                    alt=""
                    className={`h-6 w-6 rounded-lg object-cover sm:h-8 sm:w-8 sm:rounded-xl lg:h-9 lg:w-9 ${
                      isAct ? 'bg-white/95 ring-2 ring-white/70' : 'bg-[#F0FAF3] ring-1 ring-brand-100'
                    }`}
                  />
                  <span>{cat.name}</span>
                  {catCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                        isAct
                          ? 'bg-white/25 text-white'
                          : 'bg-brand-50 text-[#355846]'
                      }`}
                    >
                      {catCount}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => selectCategory('Combos')}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-2.5 py-1.5 text-xs font-extrabold transition sm:gap-2 sm:px-4 sm:py-2 sm:text-[13px] lg:px-5 lg:py-2.5 lg:text-sm ${
                isCombosSelected
                  ? 'bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-white shadow-[0_8px_20px_rgba(245,158,11,0.35)]'
                  : 'border border-amber-200/90 bg-white/[0.95] text-[#123524] shadow-[0_4px_14px_rgba(18,53,36,0.08)] hover:border-amber-400 hover:bg-amber-50'
              }`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-lg sm:h-8 sm:w-8 sm:rounded-xl ${
                  isCombosSelected
                    ? 'bg-white/25 text-white'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                <Tag className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
              <span>Combos</span>
              {combos.length > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none sm:px-2 sm:text-[11px] ${
                    isCombosSelected
                      ? 'bg-white/25 text-white'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {combos.length}
                </span>
              )}
            </button>
          </div>
        </div>

        <div
          className={`flex items-start ${
            showSubImageRail
              ? 'flex-row gap-2 sm:gap-4 lg:gap-5'
              : 'flex-col gap-5 lg:flex-row'
          }`}
        >
          {/* MODE A: Combined Blinkit-style Subcategory Image Rail when a category is tapped */}
          {showSubImageRail ? (
            <aside
              aria-label={`${activeCategoryObj.name} subcategories`}
              className="sticky top-[6.85rem] w-[5rem] shrink-0 self-start sm:w-[6.25rem] lg:top-[8rem] lg:w-[7.5rem] xl:w-[8.25rem]"
            >
              <div className="no-scrollbar max-h-[calc(100dvh-11rem)] overflow-y-auto overscroll-contain rounded-2xl border border-white/90 bg-white/[0.95] py-1 shadow-[0_12px_32px_rgba(18,53,36,0.10),inset_0_1px_0_rgba(255,255,255,0.95)] lg:max-h-[calc(100dvh-7.75rem)] lg:rounded-[22px] lg:py-1.5">
                {/* "All in Category" Tile */}
                <button
                  type="button"
                  onClick={() => selectSubcategory(activeCategoryObj.name, '')}
                  className={`group relative flex w-full flex-col items-center px-1.5 py-1.5 text-center transition sm:px-2 sm:py-2 ${
                    !selectedSubcategory
                      ? 'bg-gradient-to-b from-[#EFFFF3] to-[#DCFCE7]'
                      : 'hover:bg-[#F7FDF3]'
                  }`}
                >
                  {!selectedSubcategory && (
                    <span className="absolute bottom-1.5 right-0 top-1.5 w-1 rounded-l-full bg-brand-600" />
                  )}
                  <span className="relative inline-flex">
                    <span
                      className={`flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-[#F0FAF3] transition sm:h-12 sm:w-12 lg:h-12 lg:w-12 lg:rounded-2xl ${
                        !selectedSubcategory
                          ? 'shadow-[0_6px_14px_rgba(22,163,74,0.22)] ring-2 ring-brand-500'
                          : 'ring-1 ring-brand-100 group-hover:ring-brand-300'
                      }`}
                    >
                      <img
                        src={getImageUrl(activeCategoryObj.image)}
                        alt={activeCategoryObj.name}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                        loading="lazy"
                      />
                    </span>
                    <span
                      className={`absolute -right-1.5 -top-1.5 hidden min-w-[18px] rounded-full px-1 py-0.5 text-center text-[9px] font-extrabold leading-none shadow-sm sm:inline-block ${
                        !selectedSubcategory
                          ? 'bg-brand-600 text-white'
                          : 'bg-white text-brand-700 ring-1 ring-brand-200'
                      }`}
                    >
                      {Number(activeCategoryObj.productCount) || 0}
                    </span>
                  </span>
                  <span
                    className={`mt-1 line-clamp-2 text-[9.5px] leading-tight sm:text-[10.5px] lg:text-[11px] ${
                      !selectedSubcategory
                        ? 'font-extrabold text-[#123524]'
                        : 'font-bold text-[#355846] group-hover:text-[#123524]'
                    }`}
                  >
                    All {activeCategoryObj.name}
                  </span>
                </button>

                <div className="mx-2 my-1 h-px bg-brand-100/90" />

                {/* Subcategory Image Tiles */}
                <ul className="space-y-0.5">
                  {activeSubs.map((sub) => {
                    const isSubAct =
                      selectedSubcategory.toLowerCase() === sub.toLowerCase();
                    const subImg = resolveSubImage(activeCategoryObj, sub);
                    const subCount = activeCategoryObj.subcategoryCounts?.[sub] || 0;

                    return (
                      <li key={sub}>
                        <button
                          type="button"
                          onClick={() => selectSubcategory(activeCategoryObj.name, sub)}
                          aria-pressed={isSubAct}
                          className={`group relative flex w-full flex-col items-center px-1.5 py-1.5 text-center transition sm:px-2 sm:py-2 ${
                            isSubAct
                              ? 'bg-gradient-to-b from-[#EFFFF3] to-[#DCFCE7]'
                              : 'hover:bg-[#F7FDF3]'
                          }`}
                        >
                          {isSubAct && (
                            <span className="absolute bottom-1.5 right-0 top-1.5 w-1 rounded-l-full bg-brand-600" />
                          )}
                          <span className="relative inline-flex">
                            <span
                              className={`flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-[#F7FDF3] transition sm:h-12 sm:w-12 lg:h-12 lg:w-12 lg:rounded-2xl ${
                                isSubAct
                                  ? 'shadow-[0_6px_14px_rgba(22,163,74,0.22)] ring-2 ring-brand-500'
                                  : 'ring-1 ring-brand-100/90 group-hover:ring-brand-300'
                              }`}
                            >
                              <img
                                src={getImageUrl(subImg)}
                                alt={sub}
                                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                loading="lazy"
                              />
                            </span>
                            {subCount > 0 && (
                              <span
                                className={`absolute -right-1.5 -top-1.5 hidden min-w-[18px] rounded-full px-1 py-0.5 text-center text-[9px] font-extrabold leading-none shadow-sm sm:inline-block ${
                                  isSubAct
                                    ? 'bg-brand-600 text-white'
                                    : 'bg-white text-[#355846] ring-1 ring-brand-200/80'
                                }`}
                              >
                                {subCount}
                              </span>
                            )}
                          </span>
                          <span
                            className={`mt-1 line-clamp-2 text-[9.5px] leading-tight sm:text-[10.5px] lg:text-[11px] ${
                              isSubAct
                                ? 'font-extrabold text-[#123524]'
                                : 'font-semibold text-[#355846] group-hover:text-[#123524]'
                            }`}
                          >
                            {sub}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </aside>
          ) : (
            /* MODE B: Desktop Left Fixed-on-Scroll Categories Card when browsing All Products */
            <aside
              aria-label="Categories and subcategories"
              className="hidden shrink-0 lg:sticky lg:top-[8rem] lg:block lg:w-64 lg:self-start xl:w-[17.5rem]"
            >
            <div className="flex max-h-[calc(100dvh-8rem)] flex-col overflow-hidden rounded-[22px] border border-white/90 bg-white/[0.95] shadow-[0_14px_38px_rgba(18,53,36,0.10),inset_0_1px_0_rgba(255,255,255,0.95)]">
              {/* Rich Fresh Gradient Sidebar Header */}
              <div className="relative shrink-0 overflow-hidden bg-gradient-to-r from-[#123524] via-[#15803D] to-[#16A34A] px-4 py-3.5 text-white">
                <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/10" />
                <div className="relative flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                      <LayoutGrid className="h-4 w-4 text-[#FDE68A]" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold uppercase tracking-[0.12em]">
                        Categories
                      </p>
                      <p className="truncate text-[11px] font-medium text-[#DCFCE7]">
                        Browse aisles &amp; types
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#FFF8E7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#123524] shadow-sm">
                    {categories.length}
                  </span>
                </div>
              </div>

              {/* All Products Row */}
              <button
                type="button"
                onClick={() => selectCategory('All')}
                className={`group relative flex w-full shrink-0 items-center justify-between border-b border-brand-100/80 px-3.5 py-2.5 text-left transition ${
                  selectedCategory === 'All'
                    ? 'bg-gradient-to-r from-[#DCFCE7] via-[#EFFFF3] to-white text-[#123524]'
                    : 'bg-white/60 text-[#355846] hover:bg-[#F7FDF3]'
                }`}
              >
                {selectedCategory === 'All' && (
                  <span className="absolute bottom-1.5 left-0 top-1.5 w-1 rounded-r-full bg-brand-600" />
                )}
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                      selectedCategory === 'All'
                        ? 'bg-gradient-to-br from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_14px_rgba(22,163,74,0.28)]'
                        : 'bg-[#F0FAF3] text-brand-700 ring-1 ring-brand-100 group-hover:bg-brand-100'
                    }`}
                  >
                    <ShoppingBag className="h-4 w-4" />
                  </span>
                  <span className="truncate text-[13px] font-extrabold">
                    All Products
                  </span>
                </span>
                {totalProducts > 0 && (
                  <span
                    className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                      selectedCategory === 'All'
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-[#6B7F72]'
                    }`}
                  >
                    {totalProducts}
                  </span>
                )}
              </button>

              {/* Scrollable Category Accordion List */}
              {loadingCats ? (
                <div className="space-y-2 p-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="skeleton h-12 rounded-xl" />
                  ))}
                </div>
              ) : (
                <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-2">
                  {categories.map((cat) => {
                    const subs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
                    const isActiveCat =
                      selectedCategory.toLowerCase() === cat.name.toLowerCase();
                    const isExpanded = expandedCat.toLowerCase() === cat.name.toLowerCase();
                    const catCount = Number(cat.productCount) || 0;

                    return (
                      <li
                        key={cat._id}
                        className={`overflow-hidden rounded-2xl border transition-colors duration-200 ${
                          isActiveCat
                            ? 'border-brand-200/90 bg-gradient-to-b from-[#EFFFF3] to-white shadow-[0_6px_16px_rgba(22,163,74,0.08)]'
                            : isExpanded
                            ? 'border-brand-100 bg-[#F7FDF3]'
                            : 'border-transparent hover:border-brand-100/80 hover:bg-[#F7FDF3]'
                        }`}
                      >
                        <div className="relative flex items-center gap-1.5 p-1.5 pr-2">
                          {isActiveCat && (
                            <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-brand-600" />
                          )}
                          <button
                            type="button"
                            onClick={() => selectCategory(cat.name)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1.5 py-1 text-left"
                          >
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl transition ${
                                isActiveCat
                                  ? 'bg-white shadow-sm ring-2 ring-brand-500/70'
                                  : 'bg-[#F0FAF3] ring-1 ring-brand-100/80'
                              }`}
                            >
                              <img
                                src={getImageUrl(cat.image)}
                                alt={cat.name}
                                className="h-full w-full object-cover"
                                loading="lazy"
                              />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span
                                className={`block truncate text-[13px] font-extrabold leading-tight ${
                                  isActiveCat ? 'text-[#123524]' : 'text-[#244032]'
                                }`}
                              >
                                {cat.name}
                              </span>
                              <span className="block truncate text-[11px] font-semibold text-[#6B7F72]">
                                {catCount} item{catCount === 1 ? '' : 's'}
                                {subs.length > 0 ? ` · ${subs.length} types` : ''}
                              </span>
                            </span>
                          </button>

                          {subs.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedCat(isExpanded ? '' : cat.name)
                              }
                              aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${cat.name} subcategories`}
                              aria-expanded={isExpanded}
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${
                                isExpanded
                                  ? 'bg-brand-600 text-white shadow-sm'
                                  : 'bg-white text-[#355846] ring-1 ring-brand-200/80 hover:bg-brand-50 hover:text-brand-700'
                              }`}
                            >
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          )}
                        </div>

                        {/* Smooth CSS Grid Accordion for Subcategories */}
                        {subs.length > 0 && (
                          <div
                            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                              isExpanded
                                ? 'grid-rows-[1fr] opacity-100'
                                : 'grid-rows-[0fr] opacity-0'
                            }`}
                          >
                            <div className="overflow-hidden">
                              <ul className="mb-2 ml-6 mr-2 space-y-0.5 border-l-2 border-brand-200/90 pl-2.5 pt-0.5">
                                {subs.map((sub) => {
                                  const isSubAct =
                                    isActiveCat &&
                                    selectedSubcategory.toLowerCase() ===
                                      sub.toLowerCase();
                                  const count = cat.subcategoryCounts?.[sub] || 0;
                                  return (
                                    <li key={sub}>
                                      <button
                                        type="button"
                                        onClick={() => selectSubcategory(cat.name, sub)}
                                        tabIndex={isExpanded ? 0 : -1}
                                        className={`group flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-bold transition ${
                                          isSubAct
                                            ? 'bg-gradient-to-r from-[#16A34A] to-[#15803D] text-white shadow-[0_4px_12px_rgba(22,163,74,0.26)]'
                                            : 'text-[#355846] hover:bg-brand-50 hover:text-[#123524]'
                                        }`}
                                      >
                                        <span className="flex min-w-0 items-center gap-2">
                                          <span
                                            className={`h-1.5 w-1.5 shrink-0 rounded-full transition ${
                                              isSubAct
                                                ? 'bg-[#FDE68A]'
                                                : 'bg-brand-300 group-hover:bg-brand-500'
                                            }`}
                                          />
                                          <span className="truncate">{sub}</span>
                                        </span>
                                        <span
                                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                                            isSubAct
                                              ? 'bg-white/25 text-white'
                                              : 'bg-white text-[#6B7F72] ring-1 ring-brand-100'
                                          }`}
                                        >
                                          {count}
                                        </span>
                                      </button>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                  {/* Combos listed last */}
                  <li>
                    <button
                      type="button"
                      onClick={() => selectCategory('Combos')}
                      className={`group relative flex w-full items-center justify-between rounded-2xl border p-2 text-left transition ${
                        isCombosSelected
                          ? 'border-amber-300 bg-gradient-to-r from-amber-100 via-[#FFF8E7] to-white text-[#123524] shadow-[0_6px_16px_rgba(245,158,11,0.14)]'
                          : 'border-transparent text-[#355846] hover:border-amber-200 hover:bg-amber-50/70'
                      }`}
                    >
                      {isCombosSelected && (
                        <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-accent-500" />
                      )}
                      <span className="flex min-w-0 items-center gap-2.5 pl-1">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                            isCombosSelected
                              ? 'bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white shadow-[0_6px_14px_rgba(245,158,11,0.32)]'
                              : 'bg-amber-100 text-amber-700 ring-1 ring-amber-200/80 group-hover:bg-amber-200'
                          }`}
                        >
                          <Tag className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-extrabold text-[#123524]">
                            Combos
                          </span>
                          <span className="block truncate text-[11px] font-semibold text-[#6B7F72]">
                            {combos.length} offer{combos.length === 1 ? '' : 's'}
                          </span>
                        </span>
                      </span>
                      {combos.length > 0 && (
                        <span
                          className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                            isCombosSelected
                              ? 'bg-accent-500 text-white'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {combos.length}
                        </span>
                      )}
                    </button>
                  </li>
                </ul>
              )}

              {/* Compact Footer Bar */}
              <div className="shrink-0 border-t border-brand-100/80 bg-[#FFF8E7] px-3.5 py-2.5">
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-accent-500/40 bg-white px-3 py-1.5 text-xs font-extrabold text-[#123524] shadow-sm transition hover:bg-amber-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-accent-600" />
                    Reset Filters
                  </button>
                ) : (
                  <div className="flex items-center gap-2 text-[11px] font-bold text-[#355846]">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
                      <Truck className="h-3.5 w-3.5" />
                    </span>
                    <span className="leading-tight">
                      Free delivery on orders above <strong className="text-[#123524]">Rs.499</strong>
                    </span>
                  </div>
                )}
              </div>
            </div>
          </aside>
          )}

          {/* Right Product Area */}
          <div className="min-w-0 flex-1">
            {/* Section Title Bar + Search & Sort */}
            <div className="glass-panel mb-3 flex flex-col gap-2.5 rounded-2xl p-3 sm:mb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:p-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-brand-700 sm:text-xs">
                  {selectedCategory !== 'All' && (
                    <button
                      type="button"
                      onClick={() => selectCategory('All')}
                      className="hover:underline"
                    >
                      All Categories
                    </button>
                  )}
                  {selectedCategory !== 'All' && selectedSubcategory && (
                    <>
                      <span className="text-slate-400">/</span>
                      <button
                        type="button"
                        onClick={() => selectCategory(selectedCategory)}
                        className="hover:underline"
                      >
                        {selectedCategory}
                      </button>
                    </>
                  )}
                </div>
                <h1 className="truncate border-l-4 border-brand-600 pl-2.5 text-base font-extrabold tracking-tight text-[#123524] sm:pl-3 sm:text-2xl">
                  {displayHeading}
                </h1>
                <p className="mt-0.5 pl-3.5 text-[11px] text-slate-500 sm:pl-4 sm:text-xs">
                  {isCombosSelected
                    ? loadingCombos
                      ? 'Loading combos...'
                      : `Showing ${filteredCombos.length} combo${filteredCombos.length === 1 ? '' : 's'}`
                    : loadingProds
                    ? 'Updating catalog...'
                    : `Showing ${products.length} item${products.length === 1 ? '' : 's'}`}
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1 sm:w-56">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearchText(val);
                      const next = new URLSearchParams(searchParams);
                      if (val.trim()) next.set('q', val);
                      else next.delete('q');
                      next.delete('search');
                      setSearchParams(next, { replace: true });
                    }}
                    placeholder="Search products..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                  {searchText && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchText('');
                        const next = new URLSearchParams(searchParams);
                        next.delete('q');
                        next.delete('search');
                        setSearchParams(next, { replace: true });
                      }}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {!isCombosSelected && (
                  <div className="relative flex items-center">
                    <SlidersHorizontal className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      aria-label="Sort products"
                      className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-7 text-sm font-semibold text-slate-700 outline-none focus:border-brand-500 sm:w-40"
                    >
                      <option value="">Sort: First Added</option>
                      <option value="latest">Sort: Latest</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                      <option value="name">Name: A to Z</option>
                    </select>
                  </div>
                )}
              </div>
            </div>

            {/* Combos Grid or Products Grid */}
            {isCombosSelected ? (
              loadingCombos ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="skeleton h-64 rounded-2xl" />
                  <div className="skeleton h-64 rounded-2xl" />
                </div>
              ) : filteredCombos.length === 0 ? (
                <div className="glass-panel rounded-3xl px-6 py-16 text-center">
                  <p className="text-lg font-bold text-slate-900">No combo offers right now</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Check back soon for fresh combo deals or browse all groceries.
                  </p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-5 rounded-full bg-brand-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
                  >
                    Browse All Products
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {filteredCombos.map((combo) => {
                    const qty = getComboCartQty(combo._id);
                    const busy = busyComboId === combo._id;
                    const outOfStock = !combo.comboInStock;
                    const hasDiscount = Number(combo.comboSavings || 0) > 0;
                    const displayPrice =
                      combo.effectiveComboPrice !== undefined
                        ? combo.effectiveComboPrice
                        : combo.regularTotal || 0;
                    return (
                      <div
                        key={combo._id}
                        className="glass-card flex flex-col overflow-hidden rounded-2xl border border-brand-200/80 bg-white"
                      >
                        <div className="relative w-full overflow-hidden">
                          <img
                            src={getImageUrl(combo.imageUrl)}
                            alt={combo.title || 'Combo Offer'}
                            className="block h-auto max-h-[280px] w-full object-cover object-center"
                            loading="lazy"
                          />
                          {hasDiscount && (
                            <span className="absolute left-3 top-3 rounded-full bg-accent-500 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-sm">
                              SAVE {formatRs(combo.comboSavings)}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col gap-3 p-3.5 sm:p-4">
                          <div className="flex flex-wrap gap-1.5">
                            {(combo.comboItems || []).map((ci) => (
                              <span
                                key={`${ci.product?._id}-${ci.selectedUnit}`}
                                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 py-0.5 pl-0.5 pr-2 text-[11px] font-bold text-slate-700"
                              >
                                <img
                                  src={getImageUrl(ci.product?.image)}
                                  alt={ci.product?.name}
                                  className="h-5 w-5 rounded-full object-cover"
                                />
                                {ci.quantity}× {ci.product?.name} ({ci.selectedUnit})
                              </span>
                            ))}
                          </div>
                          <div className="mt-auto space-y-2">
                            <div className="flex items-baseline gap-2">
                              <span className="text-xl font-extrabold text-[#123524]">
                                {formatRs(displayPrice)}
                              </span>
                              {hasDiscount && (
                                <span className="text-xs font-semibold text-slate-400 line-through">
                                  {formatRs(combo.regularTotal)}
                                </span>
                              )}
                            </div>
                            {qty > 0 && !outOfStock ? (
                              <div className="flex h-11 w-full items-center justify-between overflow-hidden rounded-xl bg-brand-600 text-white shadow-sm sm:h-12">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleComboQty(combo, qty - 1)}
                                  aria-label="Decrease combo quantity"
                                  className="flex h-full w-12 items-center justify-center hover:bg-brand-700 disabled:opacity-60"
                                >
                                  <Minus className="h-5 w-5" strokeWidth={2.8} />
                                </button>
                                <span className="flex-1 text-center text-base font-extrabold">
                                  {busy ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : qty}
                                </span>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleComboQty(combo, qty + 1)}
                                  aria-label="Increase combo quantity"
                                  className="flex h-full w-12 items-center justify-center hover:bg-brand-700 disabled:opacity-50"
                                >
                                  <Plus className="h-5 w-5" strokeWidth={2.8} />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={outOfStock || busy}
                                onClick={() => handleAddCombo(combo)}
                                className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold tracking-wide transition active:scale-95 sm:h-12 sm:text-[15px] ${
                                  outOfStock
                                    ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                                    : 'bg-brand-600 text-white shadow-glow hover:bg-brand-700'
                                }`}
                              >
                                {busy ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : outOfStock ? (
                                  'Out of Stock'
                                ) : (
                                  <>
                                    <ShoppingCart className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.5} />
                                    Add Combo
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : loadingProds ? (
              <ProductSkeletonGrid count={8} />
            ) : products.length === 0 ? (
              <div className="glass-panel rounded-3xl px-6 py-16 text-center">
                <p className="text-lg font-bold text-slate-900">No matching products</p>
                <p className="mt-1 text-sm text-slate-500">
                  Try a different subcategory, search keyword, or reset filters.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 rounded-full bg-brand-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <AnimatedList
                className={`grid grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-3 ${
                  showSubImageRail ? 'lg:grid-cols-4 xl:grid-cols-5' : 'xl:grid-cols-4'
                }`}
                staggerDelay={0.025}
              >
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </AnimatedList>
            )}

            {/* Natural internal sitelink navigation */}
            <nav
              aria-label="Browse priority grocery categories in Melapalayam"
              className="glass-panel mt-6 rounded-2xl p-4"
            >
              <h2 className="mb-2.5 text-sm font-extrabold text-[#123524]">
                Shop More at Subash Groceries Shop
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Groceries', to: '/products' },
                  { label: 'Combo Offers', to: '/products?category=Combos' },
                  { label: 'Dal, Rice & Atta', to: '/dal-rice-atta' },
                  { label: 'Masala & Spices', to: '/masala-spices' },
                  { label: 'Dairy & Bakery', to: '/products?category=Dairy' },
                  { label: 'Dry Fruits & Nuts', to: '/products?category=Snacks&subcategory=Dry%20Fruits%20%26%20Nuts' },
                  { label: 'Snacks & Beverages', to: '/products?category=Snacks' },
                  { label: 'Household Essentials', to: '/products?category=Household' },
                  { label: 'About Us', to: '/about' },
                  { label: 'Contact Us', to: '/contact' },
                  { label: 'Track Order', to: '/track-order' },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-bold text-[#123524] transition hover:border-brand-500 hover:bg-brand-50"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </nav>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
