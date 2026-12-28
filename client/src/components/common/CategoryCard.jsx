import { memo } from 'react';
import { getImageUrl } from '../../utils/format';

function CategoryCard({ category, active = false, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex h-full w-full cursor-pointer flex-col items-center rounded-xl p-1.5 text-center transition-[box-shadow,border-color,background-color] duration-200 sm:rounded-2xl sm:p-2.5 ${
        active ? 'glass-card-active ring-2 ring-brand-300/60' : 'glass-card hover:border-brand-300'
      }`}
    >
      <div className="aspect-square w-full overflow-hidden rounded-lg bg-white/60 ring-1 ring-white/70 sm:rounded-xl">
        <img
          src={getImageUrl(category.image)}
          alt={`${category.name} in Melapalayam - Subash Groceries Shop`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </div>
      <p
        className={`mt-1.5 line-clamp-1 text-[10px] font-bold leading-tight sm:mt-2 sm:text-sm ${
          active ? 'text-brand-800' : 'text-slate-800'
        }`}
      >
        {category.name}
      </p>
      {typeof category.productCount === 'number' && (
        <span className="text-[8.5px] font-medium text-slate-400 sm:text-[10px]">
          {category.countLabel || `${category.productCount} ${category.productCount === 1 ? 'item' : 'items'}`}
        </span>
      )}
    </button>
  );
}

export default memo(CategoryCard);
