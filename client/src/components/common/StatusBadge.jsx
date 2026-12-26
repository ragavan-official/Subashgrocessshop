import {
  Clock,
  CheckCircle2,
  Package,
  Truck,
  PartyPopper,
  XCircle,
} from 'lucide-react';

const CONFIG = {
  Pending: {
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
  Confirmed: {
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: CheckCircle2,
  },
  Packed: {
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    icon: Package,
  },
  'Out for Delivery': {
    classes: 'bg-accent-50 text-accent-700 border-accent-200',
    icon: Truck,
  },
  Delivered: {
    classes: 'bg-brand-50 text-brand-700 border-brand-200',
    icon: PartyPopper,
  },
  Cancelled: {
    classes: 'bg-red-50 text-red-700 border-red-200',
    icon: XCircle,
  },
};

export default function StatusBadge({ status }) {
  const cfg = CONFIG[status] || CONFIG.Pending;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold whitespace-nowrap ${cfg.classes}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {status}
    </span>
  );
}
