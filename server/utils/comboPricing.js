// Shared server-side combo discount calculator (never trusts client prices)
const normalizeUnit = (val) => String(val || '').trim().toLowerCase();

const getEffectiveUnitPrice = (itemOrProd) => {
  if (!itemOrProd) return 0;
  if (
    itemOrProd.discountPrice !== null &&
    itemOrProd.discountPrice !== undefined &&
    Number(itemOrProd.discountPrice) > 0 &&
    Number(itemOrProd.discountPrice) < Number(itemOrProd.price)
  ) {
    return Number(itemOrProd.discountPrice);
  }
  return Number(itemOrProd.price || 0);
};

const resolveUnitForProduct = (product, selectedUnit) => {
  if (!product) return '';
  if (Array.isArray(product.variants) && product.variants.length > 0) {
    const target = normalizeUnit(selectedUnit);
    if (target) {
      const exact = product.variants.find((v) => normalizeUnit(v.unit) === target);
      if (exact) return exact.unit;
    }
    return product.variants[0].unit;
  }
  return product.unit || '';
};

const resolvePriceForProduct = (product, selectedUnit) => {
  if (!product) return 0;
  if (Array.isArray(product.variants) && product.variants.length > 0) {
    const target = normalizeUnit(selectedUnit);
    const variant =
      (target && product.variants.find((v) => normalizeUnit(v.unit) === target)) ||
      product.variants[0];
    return getEffectiveUnitPrice(variant);
  }
  return getEffectiveUnitPrice(product);
};

/**
 * Matches active discount combos (posters with comboItems and comboPrice > 0)
 * against current cart/order line items greedily by highest per-bundle savings.
 *
 * @param {Array<{productId: string, selectedUnit?: string, quantity: number, unitPrice: number}>} lineItems
 * @param {Array<Object>} activePosters - populated with comboItems.product
 * @returns {{ comboDiscount: number, appliedCombos: Array<{posterId: string, title: string, count: number, saving: number}> }}
 */
function computeComboSavings(lineItems, activePosters) {
  if (!Array.isArray(lineItems) || lineItems.length === 0 || !Array.isArray(activePosters)) {
    return { comboDiscount: 0, appliedCombos: [] };
  }

  const remaining = new Map();
  const unitPrices = new Map();
  for (const li of lineItems) {
    const key = `${String(li.productId)}::${normalizeUnit(li.selectedUnit)}`;
    remaining.set(key, (remaining.get(key) || 0) + Math.max(0, Number(li.quantity) || 0));
    unitPrices.set(key, Number(li.unitPrice) || 0);
  }

  // Evaluate candidate combos with valid populated items and genuine discount
  const candidates = [];
  for (const poster of activePosters) {
    const price = Number(poster.comboPrice);
    if (!Number.isFinite(price) || price <= 0) continue;
    const rawItems = Array.isArray(poster.comboItems) ? poster.comboItems : [];
    const valid = rawItems.filter((ci) => ci && ci.product && ci.product._id);
    if (valid.length === 0) continue;

    // Merge duplicate (productId, unit) requirements inside the same combo
    const reqMap = new Map();
    let regularSum = 0;
    for (const ci of valid) {
      const prod = ci.product;
      const unit = resolveUnitForProduct(prod, ci.selectedUnit);
      const qty = Math.max(1, Math.floor(Number(ci.quantity) || 1));
      const key = `${String(prod._id)}::${normalizeUnit(unit)}`;
      reqMap.set(key, (reqMap.get(key) || 0) + qty);
      regularSum += resolvePriceForProduct(prod, unit) * qty;
    }

    const saving = Number((regularSum - price).toFixed(2));
    if (saving > 0) {
      candidates.push({
        posterId: String(poster._id),
        title: poster.title || 'Discount Combo',
        saving,
        requirements: Array.from(reqMap.entries()),
      });
    }
  }

  // Prefer bigger savings first for deterministic customer-friendly matching
  candidates.sort((a, b) => b.saving - a.saving);

  let totalDiscount = 0;
  const appliedCombos = [];

  for (const combo of candidates) {
    let matches = Infinity;
    for (const [key, reqQty] of combo.requirements) {
      const avail = remaining.get(key) || 0;
      matches = Math.min(matches, Math.floor(avail / reqQty));
    }
    if (matches > 0 && Number.isFinite(matches)) {
      for (const [key, reqQty] of combo.requirements) {
        remaining.set(key, (remaining.get(key) || 0) - reqQty * matches);
      }
      const savingTotal = Number((combo.saving * matches).toFixed(2));
      totalDiscount += savingTotal;
      appliedCombos.push({
        posterId: combo.posterId,
        title: combo.title,
        count: matches,
        saving: savingTotal,
      });
    }
  }

  return {
    comboDiscount: Number(totalDiscount.toFixed(2)),
    appliedCombos,
  };
}

module.exports = { computeComboSavings };
