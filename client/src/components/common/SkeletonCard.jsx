export function ProductSkeletonGrid({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="glass-card overflow-hidden rounded-2xl p-3"
        >
          <div className="skeleton aspect-square w-full rounded-xl" />
          <div className="skeleton mt-3 h-3 w-1/3 rounded-full" />
          <div className="skeleton mt-2 h-4 w-4/5 rounded-full" />
          <div className="skeleton mt-2 h-3 w-1/2 rounded-full" />
          <div className="mt-4 flex items-center justify-between">
            <div className="skeleton h-5 w-16 rounded-full" />
            <div className="skeleton h-8 w-20 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CategorySkeletonRow({ count = 7 }) {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-7">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="glass-card rounded-2xl p-3">
          <div className="skeleton aspect-square w-full rounded-xl" />
          <div className="skeleton mx-auto mt-2.5 h-3.5 w-3/4 rounded-full" />
        </div>
      ))}
    </div>
  );
}
