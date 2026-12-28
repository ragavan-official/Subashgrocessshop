const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const { saveImageBuffer } = require('../middleware/uploadMiddleware');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseAndValidateVariants = (rawVariants) => {
  if (rawVariants === undefined || rawVariants === null || rawVariants === '') {
    return { variants: null, error: null };
  }

  let parsed = rawVariants;
  if (typeof rawVariants === 'string') {
    try {
      parsed = JSON.parse(rawVariants);
    } catch {
      return { variants: null, error: 'Invalid variants format' };
    }
  }

  if (!Array.isArray(parsed)) {
    return { variants: null, error: 'Variants must be an array' };
  }

  if (parsed.length === 0) {
    return { variants: [], error: null };
  }

  const seenUnits = new Set();
  const clean = [];
  for (let i = 0; i < parsed.length; i++) {
    const v = parsed[i] || {};
    const unit = String(v.unit || '').trim();
    const price = Number(v.price);
    const stock = Math.floor(Number(v.stock));
    const hasDiscount = v.discountPrice !== undefined && v.discountPrice !== '' && v.discountPrice !== null;
    const discountPrice = hasDiscount ? Number(v.discountPrice) : null;

    if (!unit) {
      return { variants: null, error: `Variant #${i + 1}: unit label is required (e.g., 500g, 1 kg)` };
    }
    const key = unit.toLowerCase();
    if (seenUnits.has(key)) {
      return { variants: null, error: `Duplicate unit "${unit}" is not allowed` };
    }
    seenUnits.add(key);

    if (Number.isNaN(price) || price <= 0) {
      return { variants: null, error: `Variant "${unit}": price must be greater than 0` };
    }
    if (Number.isNaN(stock) || stock < 0) {
      return { variants: null, error: `Variant "${unit}": stock must be 0 or more` };
    }
    if (
      discountPrice !== null &&
      (Number.isNaN(discountPrice) || discountPrice < 0 || discountPrice >= price)
    ) {
      return { variants: null, error: `Variant "${unit}": discount price must be less than regular price` };
    }

    clean.push({
      unit,
      price,
      discountPrice: discountPrice && discountPrice > 0 ? discountPrice : null,
      stock,
    });
  }

  return { variants: clean, error: null };
};

// @desc    Get all products (optionally filter by category name/ID and subcategory)
// @route   GET /api/products?category=Vegetables&subcategory=Leafy%20%26%20Herbs
// @access  Public
const getProducts = async (req, res, next) => {
  try {
    const filter = {};
    const { category, subcategory, sort } = req.query;

    if (category && category !== 'all' && category !== 'All') {
      if (mongoose.Types.ObjectId.isValid(category)) {
        filter.category = category;
      } else {
        const catDoc = await Category.findOne({
          name: { $regex: new RegExp(`^${escapeRegex(String(category).trim())}$`, 'i') },
        });
        if (!catDoc) {
          return res.json({ products: [] });
        }
        filter.category = catDoc._id;
      }
    }

    if (subcategory && subcategory !== 'all' && subcategory !== 'All') {
      filter.subcategory = {
        $regex: new RegExp(`^${escapeRegex(String(subcategory).trim())}$`, 'i'),
      };
    }

    let sortObj = { createdAt: 1 };
    if (sort === 'price_asc') sortObj = { price: 1 };
    else if (sort === 'price_desc') sortObj = { price: -1 };
    else if (sort === 'name') sortObj = { name: 1 };
    else if (sort === 'latest') sortObj = { createdAt: -1 };

    const products = await Product.find(filter)
      .populate('category', 'name image subcategories')
      .sort(sortObj);

    res.json({ products });
  } catch (error) {
    next(error);
  }
};

// @desc    Search products by name/description/category/subcategory
// @route   GET /api/products/search?q=apple
// @access  Public
const searchProducts = async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) {
      const products = await Product.find()
        .populate('category', 'name image subcategories')
        .sort({ createdAt: 1 });
      return res.json({ products });
    }

    const regex = new RegExp(escapeRegex(q), 'i');
    const matchedCategories = await Category.find({ name: regex }).select('_id');
    const catIds = matchedCategories.map((c) => c._id);

    const products = await Product.find({
      $or: [
        { name: regex },
        { description: regex },
        { subcategory: regex },
        ...(catIds.length ? [{ category: { $in: catIds } }] : []),
      ],
    })
      .populate('category', 'name image subcategories')
      .sort({ createdAt: 1 });

    res.json({ products });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product by ID
// @route   GET /api/products/:id
// @access  Public
const getProductById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const product = await Product.findById(req.params.id).populate('category', 'name image subcategories');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({ product });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a product
// @route   POST /api/products
// @access  Private/Admin
const createProduct = async (req, res, next) => {
  try {
    const { name, category, subcategory, price, discountPrice, unit, stock, description, isAvailable, variants } = req.body;
    const cleanSubcategory = String(subcategory || '').trim().slice(0, 50);

    const { variants: parsedVariants, error: variantError } = parseAndValidateVariants(variants);
    if (variantError) {
      return res.status(400).json({ message: variantError });
    }
    const hasVariants = Array.isArray(parsedVariants) && parsedVariants.length > 0;

    if (!name || !category || (!hasVariants && (price === undefined || stock === undefined))) {
      return res.status(400).json({ message: 'Name, category, and price/stock (or unit variants) are required' });
    }

    let categoryId = category;
    if (!mongoose.Types.ObjectId.isValid(category)) {
      const catDoc = await Category.findOne({
        name: { $regex: new RegExp(`^${escapeRegex(String(category).trim())}$`, 'i') },
      });
      if (!catDoc) {
        return res.status(400).json({ message: 'Valid category is required' });
      }
      categoryId = catDoc._id;
    } else {
      const catExists = await Category.findById(categoryId);
      if (!catExists) {
        return res.status(400).json({ message: 'Selected category does not exist' });
      }
    }

    let finalPrice = hasVariants ? parsedVariants[0].price : Number(price);
    let finalStock = hasVariants
      ? parsedVariants.reduce((sum, v) => sum + v.stock, 0)
      : Math.max(0, Math.floor(Number(stock)));
    let finalUnit = hasVariants ? parsedVariants[0].unit : String(unit || '500g').trim();
    let finalDiscount = hasVariants
      ? parsedVariants[0].discountPrice
      : discountPrice !== undefined && discountPrice !== '' && discountPrice !== null
      ? Number(discountPrice)
      : null;

    if (Number.isNaN(finalPrice) || finalPrice <= 0) {
      return res.status(400).json({ message: 'Price must be a positive number' });
    }
    if (Number.isNaN(finalStock)) {
      return res.status(400).json({ message: 'Stock must be a valid non-negative number' });
    }
    if (
      !hasVariants &&
      finalDiscount !== null &&
      (Number.isNaN(finalDiscount) || finalDiscount < 0 || finalDiscount >= finalPrice)
    ) {
      return res.status(400).json({ message: 'Discount price must be less than the regular price' });
    }

    let image = req.body.image ? String(req.body.image).trim() : '/uploads/prod-default.svg';
    if (req.file) {
      image = await saveImageBuffer(req.file);
    }

    const product = await Product.create({
      name: String(name).trim(),
      category: categoryId,
      subcategory: cleanSubcategory,
      price: finalPrice,
      discountPrice: finalDiscount && finalDiscount > 0 ? finalDiscount : null,
      unit: finalUnit,
      stock: finalStock,
      variants: hasVariants ? parsedVariants : [],
      image,
      description: String(description || '').trim(),
      isAvailable: finalStock > 0 && (isAvailable === undefined ? true : String(isAvailable) !== 'false'),
    });

    if (cleanSubcategory) {
      const catDoc = await Category.findById(categoryId);
      if (catDoc) {
        const list = Array.isArray(catDoc.subcategories) ? catDoc.subcategories : [];
        if (!list.some((s) => s.toLowerCase() === cleanSubcategory.toLowerCase())) {
          catDoc.subcategories = [...list, cleanSubcategory];
          await catDoc.save();
        }
      }
    }

    await product.populate('category', 'name image subcategories');
    res.status(201).json({ message: 'Product created successfully', product });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private/Admin
const updateProduct = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const { name, category, subcategory, price, discountPrice, unit, stock, description, isAvailable, variants } = req.body;

    if (variants !== undefined) {
      const { variants: parsedVariants, error: variantError } = parseAndValidateVariants(variants);
      if (variantError) {
        return res.status(400).json({ message: variantError });
      }
      if (Array.isArray(parsedVariants)) {
        product.variants = parsedVariants;
      }
    }

    if (name !== undefined) product.name = String(name).trim();
    if (description !== undefined) product.description = String(description).trim();
    if (subcategory !== undefined) {
      product.subcategory = String(subcategory || '').trim().slice(0, 50);
    }

    if (category !== undefined) {
      if (mongoose.Types.ObjectId.isValid(category)) {
        const catExists = await Category.findById(category);
        if (!catExists) return res.status(400).json({ message: 'Selected category does not exist' });
        product.category = catExists._id;
      } else {
        const catDoc = await Category.findOne({
          name: { $regex: new RegExp(`^${escapeRegex(String(category).trim())}$`, 'i') },
        });
        if (!catDoc) return res.status(400).json({ message: 'Selected category does not exist' });
        product.category = catDoc._id;
      }
    }

    // Apply single-unit fields when no variants array is active
    if (!product.variants || product.variants.length === 0) {
      if (unit !== undefined) product.unit = String(unit).trim();

      if (price !== undefined) {
        const parsedPrice = Number(price);
        if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
          return res.status(400).json({ message: 'Price must be a positive number' });
        }
        product.price = parsedPrice;
      }

      if (discountPrice !== undefined) {
        if (discountPrice === '' || discountPrice === null || Number(discountPrice) === 0) {
          product.discountPrice = null;
        } else {
          const parsedDiscount = Number(discountPrice);
          if (Number.isNaN(parsedDiscount) || parsedDiscount < 0 || parsedDiscount >= product.price) {
            return res.status(400).json({ message: 'Discount price must be less than the regular price' });
          }
          product.discountPrice = parsedDiscount;
        }
      } else if (product.discountPrice !== null && product.discountPrice >= product.price) {
        product.discountPrice = null;
      }

      if (stock !== undefined) {
        const parsedStock = Math.max(0, Math.floor(Number(stock)));
        if (Number.isNaN(parsedStock)) {
          return res.status(400).json({ message: 'Stock must be a valid non-negative number' });
        }
        product.stock = parsedStock;
        if (parsedStock === 0) {
          product.isAvailable = false;
        } else if (isAvailable === undefined) {
          product.isAvailable = true;
        }
      }
    }

    if (isAvailable !== undefined && product.stock > 0) {
      product.isAvailable = String(isAvailable) !== 'false' && isAvailable !== false;
    }

    if (req.file) {
      product.image = await saveImageBuffer(req.file);
    } else if (req.body.image !== undefined && String(req.body.image).trim() !== '') {
      product.image = String(req.body.image).trim();
    }

    await product.save();
    if (product.subcategory) {
      const catDoc = await Category.findById(product.category);
      if (catDoc) {
        const list = Array.isArray(catDoc.subcategories) ? catDoc.subcategories : [];
        if (!list.some((s) => s.toLowerCase() === product.subcategory.toLowerCase())) {
          catDoc.subcategories = [...list, product.subcategory];
          await catDoc.save();
        }
      }
    }
    await product.populate('category', 'name image subcategories');
    res.json({ message: 'Product updated successfully', product });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private/Admin
const deleteProduct = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  searchProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
