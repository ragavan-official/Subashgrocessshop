import { memo } from 'react';
import { TiltedCard } from '../reactbits';
import { getImageUrl } from '../../utils/format';

function CategoryCard({ category, active = false, onClick }) {
  return (
    <TiltedCard maxTilt={9} scale={1.04} onClick={onClick} className="cursor-pointer">
      <div
        className={`flex h-full flex-col items-center rounded-xl p-1.5 text-center transition-[transform,box-shadow,border-color,background-color] duration-200 sm:rounded-2xl sm:p-2.5 ${
          active ? 'glass-card-active ring-2 ring-brand-300/60' : 'glass-card'
        }`}
      >
        <div className="aspect-square w-full overflow-hidden rounded-lg bg-white/60 ring-1 ring-white/70 sm:rounded-xl">
          <img
            src={getImageUrl(category.image)}
            alt={category.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-110"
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
            {category.productCount} {category.productCount === 1 ? 'item' : 'items'}
          </span>
        )}
      </div>
    </TiltedCard>
  );
}

export default memo(CategoryCard);
