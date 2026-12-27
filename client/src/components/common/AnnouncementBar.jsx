import { Clock, Truck, Leaf, Zap, Sparkles } from 'lucide-react';

const ITEMS = [
  { icon: Clock, text: 'Shop Time: Open Daily 7:00 AM – 10:30 PM' },
  { icon: Truck, text: 'FREE Delivery on Orders Above Rs.499' },
  { icon: Leaf, text: '100% Farm-Fresh Products Daily' },
  { icon: Zap, text: 'Express Doorstep Delivery' },
  { icon: Truck, text: 'Min Order Rs.100 · Rs.20 Delivery for Rs.100–Rs.499' },
];

function MarqueeTrack({ ariaHidden = false }) {
  return (
    <div
      aria-hidden={ariaHidden}
      className="flex shrink-0 items-center gap-8 pr-8 sm:gap-12 sm:pr-12"
    >
      {ITEMS.map(({ icon: Icon, text }, idx) => (
        <span
          key={`${text}-${idx}`}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-[11px] font-bold tracking-wide text-white sm:text-xs"
        >
          <Sparkles className="h-3 w-3 shrink-0 text-[#FDE68A]" />
          <Icon className="h-3.5 w-3.5 shrink-0 text-[#BBF7D0]" />
          <span>{text}</span>
        </span>
      ))}
    </div>
  );
}

export default function AnnouncementBar() {
  return (
    <div
      role="region"
      aria-label="Store announcements"
      className="marquee-wrap relative h-8 w-full overflow-hidden bg-gradient-to-r from-[#123524] via-[#15803D] to-[#16A34A] text-white"
    >
      <div className="marquee-track flex h-full w-max items-center">
        <MarqueeTrack />
        <MarqueeTrack ariaHidden />
      </div>
    </div>
  );
}
