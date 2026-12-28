const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
const { saveImageBuffer } = require('../middleware/uploadMiddleware');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeSubcategories = (raw) => {
  if (raw === undefined || raw === null) return null;
  let arr = [];
  if (Array.isArray(raw)) {
    arr = raw;
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      arr = Array.isArray(parsed) ? parsed : trimmed.split(',');
    } catch {
      arr = trimmed.split(',');
    }
  }

  const seen = new Set();
  const clean = [];
  for (const item of arr) {
    const val = String(item || '').trim().slice(0, 50);
    if (!val) continue;
    const key = val.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push(val);
  }
  return clean;
};

// @desc    Get all categories (with product count, subcategories & subcategory counts)
// @route   GET /api/categories
// @access  Public
const getCategories = async (_req, res, next) => {
  try {
    const [categories, counts, subCounts] = await Promise.all([
      Category.find().sort({ createdAt: 1 }).lean(),
      Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      Product.aggregate([
        { $match: { subcategory: { $exists: true, $ne: '' } } },
        {
          $group: {
            _id: { category: '$category', subcategory: '$subcategory' },
            count: { $sum: 1 },
            images: { $addToSet: '$image' },
          },
        },
      ]),
    ]);

    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    const subCountMap = new Map();
    const subImageMap = new Map();
    const inferredSubsMap = new Map();

    for (const sc of subCounts) {
      const catId = String(sc._id.category);
      const subName = String(sc._id.subcategory || '').trim();
      if (!subName) continue;
      if (!subCountMap.has(catId)) subCountMap.set(catId, {});
      subCountMap.get(catId)[subName] = sc.count;

      const validImgs = (Array.isArray(sc.images) ? sc.images : [])
        .map((img) => String(img || '').trim())
        .filter(Boolean)
        .sort();
      const preferredImg =
        validImgs.find((img) => !img.includes('prod-default')) || validImgs[0] || '';
      if (preferredImg) {
        if (!subImageMap.has(catId)) subImageMap.set(catId, {});
        subImageMap.get(catId)[subName] = preferredImg;
      }

      if (!inferredSubsMap.has(catId)) inferredSubsMap.set(catId, []);
      inferredSubsMap.get(catId).push(subName);
    }

    const data = categories.map((cat) => {
      const idStr = String(cat._id);
      const mergedSubs = normalizeSubcategories([
        ...(Array.isArray(cat.subcategories) ? cat.subcategories : []),
        ...(inferredSubsMap.get(idStr) || []),
      ]);
      // Start with auto-picked product images, then override with admin's custom subcategory images
      const resolvedSubImages = { ...(subImageMap.get(idStr) || {}) };
      const customEntries = Array.isArray(cat.subcategoryImages) ? cat.subcategoryImages : [];
      for (const entry of customEntries) {
        const entryName = String(entry?.name || '').trim();
        const entryImg = String(entry?.image || '').trim();
        if (!entryName || !entryImg) continue;
        // Match exact canonical casing from mergedSubs when available
        const canonical =
          (mergedSubs || []).find((s) => s.toLowerCase() === entryName.toLowerCase()) || entryName;
        resolvedSubImages[canonical] = entryImg;
      }
      return {
        ...cat,
        subcategories: mergedSubs || [],
        subcategoryCounts: subCountMap.get(idStr) || {},
        subcategoryImages: resolvedSubImages,
        productCount: countMap.get(idStr) || 0,
      };
    });

    res.json({ categories: data });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a category
// @route   POST /api/categories
// @access  Private/Admin
const createCategory = async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) {
      return res.status(400).json({ message: 'Category name is required' });
    }

    const exists = await Category.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(name)}$`, 'i') },
    });
    if (exists) {
      return res.status(409).json({ message: 'Category already exists' });
    }

    let image = req.body.image ? String(req.body.image).trim() : '/uploads/cat-vegetables.svg';
    const catFile = req.file || req.files?.image?.[0];
    if (catFile) {
      image = await saveImageBuffer(catFile);
    }

    const uploadedSubFiles = Array.isArray(req.files?.subcategoryImages)
      ? req.files.subcategoryImages
      : [];
    const customSubEntries = [];
    const metaNames = [];

    if (req.body.subcategoryMeta) {
      try {
        const parsedMeta = JSON.parse(req.body.subcategoryMeta);
        if (Array.isArray(parsedMeta)) {
          const seenMeta = new Set();
          for (const row of parsedMeta) {
            const subName = String(row?.name || '').trim().slice(0, 50);
            if (!subName) continue;
            const key = subName.toLowerCase();
            if (seenMeta.has(key)) continue;
            seenMeta.add(key);
            metaNames.push(subName);

            const idx = row?.fileIndex;
            if (
              idx !== null &&
              idx !== undefined &&
              Number.isInteger(Number(idx)) &&
              uploadedSubFiles[Number(idx)]
            ) {
              customSubEntries.push({
                name: subName,
                image: await saveImageBuffer(uploadedSubFiles[Number(idx)]),
              });
            } else if (row?.image && String(row.image).trim()) {
              customSubEntries.push({
                name: subName,
                image: String(row.image).trim(),
              });
            }
          }
        }
      } catch {
        // Ignore invalid JSON metadata and fall back to subcategories list
      }
    }

    const subcategories = normalizeSubcategories([
      ...(metaNames.length ? metaNames : []),
      ...(normalizeSubcategories(req.body.subcategories) || []),
    ]) || [];

    const category = await Category.create({
      name,
      image,
      subcategories,
      subcategoryImages: customSubEntries,
    });
    res.status(201).json({ message: 'Category created successfully', category });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a category
// @route   PUT /api/categories/:id
// @access  Private/Admin
const updateCategory = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid category ID' });
    }

    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) {
        return res.status(400).json({ message: 'Category name cannot be empty' });
      }
      const duplicate = await Category.findOne({
        _id: { $ne: category._id },
        name: { $regex: new RegExp(`^${escapeRegex(name)}$`, 'i') },
      });
      if (duplicate) {
        return res.status(409).json({ message: 'Another category with this name already exists' });
      }
      category.name = name;
    }

    if (req.body.subcategories !== undefined) {
      category.subcategories = normalizeSubcategories(req.body.subcategories) || [];
    }

    if (req.file) {
      category.image = await saveImageBuffer(req.file);
    } else if (req.body.image !== undefined && String(req.body.image).trim() !== '') {
      category.image = String(req.body.image).trim();
    }

    await category.save();
    res.json({ message: 'Category updated successfully', category });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a subcategory under a category
// @route   POST /api/categories/:id/subcategories
// @access  Private/Admin
const addSubcategory = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid category ID' });
    }

    const subName = String(req.body.name || '').trim().slice(0, 50);
    if (!subName) {
      return res.status(400).json({ message: 'Subcategory name is required' });
    }

    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const list = Array.isArray(category.subcategories) ? category.subcategories : [];
    const exists = list.some((s) => s.toLowerCase() === subName.toLowerCase());
    if (exists) {
      return res.status(409).json({ message: `Subcategory "${subName}" already exists in ${category.name}` });
    }

    category.subcategories = [...list, subName];

    if (req.file || (req.body.image && String(req.body.image).trim())) {
      const subImg = req.file
        ? await saveImageBuffer(req.file)
        : String(req.body.image).trim();
      const existingMeta = Array.isArray(category.subcategoryImages)
        ? category.subcategoryImages.filter(
            (e) => String(e?.name || '').toLowerCase() !== subName.toLowerCase()
          )
        : [];
      category.subcategoryImages = [...existingMeta, { name: subName, image: subImg }];
    }

    await category.save();

    res.status(201).json({
      message: `Subcategory "${subName}" added to ${category.name}`,
      category,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Rename a subcategory under a category (updates linked products)
// @route   PUT /api/categories/:id/subcategories
// @access  Private/Admin
const renameSubcategory = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid category ID' });
    }

    const oldName = String(req.body.oldName || '').trim();
    const newName = String(req.body.newName || '').trim().slice(0, 50);
    if (!oldName || !newName) {
      return res.status(400).json({ message: 'Both oldName and newName are required' });
    }

    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const list = Array.isArray(category.subcategories) ? category.subcategories : [];
    const targetIdx = list.findIndex((s) => s.toLowerCase() === oldName.toLowerCase());
    if (targetIdx === -1) {
      return res.status(404).json({ message: 'Subcategory not found' });
    }

    const dup = list.some(
      (s, i) => i !== targetIdx && s.toLowerCase() === newName.toLowerCase()
    );
    if (dup) {
      return res.status(409).json({ message: `Subcategory "${newName}" already exists` });
    }

    const exactOld = list[targetIdx];
    list[targetIdx] = newName;
    category.subcategories = list;

    const existingMeta = Array.isArray(category.subcategoryImages)
      ? [...category.subcategoryImages]
      : [];
    const metaIdx = existingMeta.findIndex(
      (e) => String(e?.name || '').toLowerCase() === exactOld.toLowerCase()
    );
    const newImg = req.file
      ? await saveImageBuffer(req.file)
      : req.body.image && String(req.body.image).trim()
      ? String(req.body.image).trim()
      : null;

    if (newImg) {
      if (metaIdx >= 0) {
        existingMeta[metaIdx] = { name: newName, image: newImg };
      } else {
        existingMeta.push({ name: newName, image: newImg });
      }
      category.subcategoryImages = existingMeta;
    } else if (metaIdx >= 0 && exactOld !== newName) {
      existingMeta[metaIdx] = { name: newName, image: existingMeta[metaIdx].image };
      category.subcategoryImages = existingMeta;
    }

    await category.save();

    if (exactOld.toLowerCase() !== newName.toLowerCase() || exactOld !== newName) {
      await Product.updateMany(
        { category: category._id, subcategory: { $regex: new RegExp(`^${escapeRegex(exactOld)}$`, 'i') } },
        { $set: { subcategory: newName } }
      );
    }

    res.json({ message: `Updated "${exactOld}"${exactOld !== newName ? ` to "${newName}"` : ''}`, category });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a subcategory from a category (clears subcategory on linked products, keeps products)
// @route   DELETE /api/categories/:id/subcategories/:subName
// @access  Private/Admin
const deleteSubcategory = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid category ID' });
    }

    const subName = decodeURIComponent(String(req.params.subName || '')).trim();
    if (!subName) {
      return res.status(400).json({ message: 'Subcategory name is required' });
    }

    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const list = Array.isArray(category.subcategories) ? category.subcategories : [];
    const nextList = list.filter((s) => s.toLowerCase() !== subName.toLowerCase());
    category.subcategories = nextList;
    if (Array.isArray(category.subcategoryImages)) {
      category.subcategoryImages = category.subcategoryImages.filter(
        (e) => String(e?.name || '').toLowerCase() !== subName.toLowerCase()
      );
    }
    await category.save();

    await Product.updateMany(
      { category: category._id, subcategory: { $regex: new RegExp(`^${escapeRegex(subName)}$`, 'i') } },
      { $set: { subcategory: '' } }
    );

    res.json({ message: `Subcategory "${subName}" removed`, category });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a category
// @route   DELETE /api/categories/:id
// @access  Private/Admin
const deleteCategory = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid category ID' });
    }

    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const productCount = await Product.countDocuments({ category: category._id });
    if (productCount > 0) {
      return res.status(400).json({
        message: `Cannot delete "${category.name}" while ${productCount} product(s) belong to it. Reassign or delete those products first.`,
      });
    }

    await category.deleteOne();
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  addSubcategory,
  renameSubcategory,
  deleteSubcategory,
};
