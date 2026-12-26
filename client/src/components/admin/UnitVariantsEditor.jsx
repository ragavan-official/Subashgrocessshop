import { Plus, Trash2, Scale } from 'lucide-react';

const PRESET_UNITS = ['250g', '500g', '1 kg', '2 kg', '500ml', '1 L', '6 pcs', '12 pcs'];

export default function UnitVariantsEditor({ variants, onChange }) {
  const addVariant = (presetUnit = '') => {
    onChange([
      ...variants,
      { unit: presetUnit, price: '', discountPrice: '', stock: '20' },
    ]);
  };

  const updateRow = (idx, field, value) => {
    const next = variants.map((row, i) => (i === idx ? { ...row, [field]: value } : row));
    onChange(next);
  };

  const removeRow = (idx) => {
    onChange(variants.filter((_, i) => i !== idx));
  };

  const totalStock = variants.reduce(
    (sum, v) => sum + Math.max(0, Math.floor(Number(v.stock) || 0)),
    0
  );

  return (
    <div className="rounded-2xl border border-brand-200/80 bg-brand-50/45 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
            <Scale className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-slate-900">
              Multiple Units / Sizes &amp; Prices <span className="font-normal text-slate-500">(Optional)</span>
            </p>
            <p className="text-[11px] text-slate-500">
              Set different prices &amp; stock for 250g, 500g, 1 kg, 1 L, etc.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => addVariant('')}
          className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-3.5 w-3.5" /> Add Unit
        </button>
      </div>

      {/* Quick preset chips */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
          Quick add:
        </span>
        {PRESET_UNITS.map((preset) => {
          const exists = variants.some(
            (v) => v.unit.trim().toLowerCase() === preset.toLowerCase()
          );
          return (
            <button
              key={preset}
              type="button"
              disabled={exists}
              onClick={() => addVariant(preset)}
              className="rounded-full border border-brand-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              + {preset}
            </button>
          );
        })}
      </div>

      {/* Variant Rows */}
      {variants.length > 0 && (
        <div className="mt-3 space-y-2.5">
          {variants.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-12 items-end gap-2 rounded-xl border border-white/90 bg-white/90 p-2.5 shadow-sm"
            >
              <div className="col-span-6 sm:col-span-3">
                <label className="mb-1 block text-[10px] font-bold text-slate-500">
                  Unit / Weight *
                </label>
                <input
                  required
                  value={row.unit}
                  onChange={(e) => updateRow(idx, 'unit', e.target.value)}
                  placeholder="500g / 1 kg"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-brand-500 focus:bg-white"
                />
              </div>
              <div className="col-span-6 sm:col-span-3">
                <label className="mb-1 block text-[10px] font-bold text-slate-500">
                  Price (Rs.) *
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  step="0.01"
                  value={row.price}
                  onChange={(e) => updateRow(idx, 'price', e.target.value)}
                  placeholder="45"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-brand-500 focus:bg-white"
                />
              </div>
              <div className="col-span-5 sm:col-span-3">
                <label className="mb-1 block text-[10px] font-bold text-slate-500">
                  Offer Price (Rs.)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={row.discountPrice}
                  onChange={(e) => updateRow(idx, 'discountPrice', e.target.value)}
                  placeholder="38"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-brand-500 focus:bg-white"
                />
              </div>
              <div className="col-span-5 sm:col-span-2">
                <label className="mb-1 block text-[10px] font-bold text-slate-500">
                  Stock *
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  value={row.stock}
                  onChange={(e) => updateRow(idx, 'stock', e.target.value)}
                  placeholder="20"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-brand-500 focus:bg-white"
                />
              </div>
              <div className="col-span-2 sm:col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeRow(idx)}
                  aria-label="Remove unit option"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-semibold text-brand-800">
            <span>
              {variants.length} unit option{variants.length === 1 ? '' : 's'} active · Total stock:{' '}
              <strong>{totalStock}</strong>
            </span>
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-slate-500 underline hover:text-red-600"
            >
              Switch to single unit
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
