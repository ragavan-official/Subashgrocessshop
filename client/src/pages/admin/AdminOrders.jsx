import { useEffect, useState } from 'react';
import {
  RefreshCw,
  MapPin,
  Phone,
  ExternalLink,
  MessageSquareText,
  ShoppingBag,
  User as UserIcon,
} from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import PageTransition from '../../components/common/PageTransition';
import BackButton from '../../components/common/BackButton';
import { ORDER_STATUSES, formatDate, formatRs } from '../../utils/format';

export default function AdminOrders() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [filterStatus, setFilterStatus] = useState('All');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const url =
        filterStatus === 'All'
          ? '/orders'
          : `/orders?status=${encodeURIComponent(filterStatus)}`;
      const { data } = await api.get(url);
      setOrders(data.orders || []);
    } catch {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [filterStatus]);

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      setUpdatingId(orderId);
      const { data } = await api.put(`/orders/${orderId}/status`, {
        orderStatus: nextStatus,
      });
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? data.order : o))
      );
      toast.success(`Order updated to ${nextStatus}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Status update failed');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <PageTransition>
      <div className="space-y-4 sm:space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div>
            <BackButton
              to="/admin"
              label="Back to Dashboard"
              className="mb-1 text-xs font-bold text-slate-500"
            />
            <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Manage Orders</h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              {orders.length} order(s) displayed
            </p>
          </div>
          <button
            type="button"
            onClick={loadOrders}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:px-4"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Status Filter Chips */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:gap-2">
          {['All', ...ORDER_STATUSES].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition sm:px-3.5 sm:text-xs ${
                filterStatus === status
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-300'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {/* Spacious Responsive Full-Width Order Cards (all screens) */}
        <div className="space-y-3.5 sm:space-y-4">
          {loading ? (
            <div className="glass-panel rounded-2xl px-4 py-12 text-center text-sm text-slate-400">
              Loading orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="glass-panel rounded-2xl px-4 py-12 text-center text-sm text-slate-400">
              No orders found for this status.
            </div>
          ) : (
            orders.map((order) => {
              const hasGps =
                order.address?.location?.lat != null &&
                order.address?.location?.lng != null;
              const itemCount = Array.isArray(order.items) ? order.items.length : 0;
              const hasNote = Boolean(order.customerNote?.trim());

              return (
                <article
                  key={order._id}
                  className="glass-panel overflow-hidden rounded-2xl border border-white/90 shadow-[0_8px_26px_rgba(18,53,36,0.08)]"
                >
                  {/* Top Bar: Order IDs, Customer Details, Total & Status Controls */}
                  <div className="flex flex-col gap-3 border-b border-brand-100/80 bg-white/75 px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-extrabold text-slate-900">
                          #{order._id.slice(-8).toUpperCase()}
                        </span>
                        {order.trackingId && (
                          <span className="rounded-md bg-brand-50 px-2 py-0.5 font-mono text-[11px] font-extrabold text-brand-700 ring-1 ring-brand-200/80">
                            {order.trackingId}
                          </span>
                        )}
                        {order.isGuestOrder && (
                          <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200/80">
                            Guest
                          </span>
                        )}
                        <span className="text-[11px] font-medium text-slate-400">
                          {formatDate(order.createdAt)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-extrabold text-[#123524]">
                          <UserIcon className="h-3.5 w-3.5 text-brand-600" />
                          {order.address?.name || order.user?.name || 'Customer'}
                        </span>
                        {order.address?.phone && (
                          <a
                            href={`tel:${order.address.phone}`}
                            className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 font-bold text-brand-700 transition hover:bg-brand-100"
                          >
                            <Phone className="h-3 w-3" />
                            {order.address.phone}
                          </a>
                        )}
                        <span className="inline-flex shrink-0 whitespace-nowrap items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                          {order.paymentMethod}
                        </span>
                      </div>
                    </div>

                    {/* Right Side: Total + Status */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-2.5 lg:shrink-0 lg:justify-end lg:border-t-0 lg:pt-0">
                      <div className="lg:text-right">
                        <p className="text-lg font-extrabold leading-none text-[#123524]">
                          {formatRs(order.totalAmount)}
                        </p>
                        <p className="mt-1 text-[11px] font-semibold text-slate-500">
                          {order.deliveryCharge === 0
                            ? 'Free delivery'
                            : `+${formatRs(order.deliveryCharge)} delivery`}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <StatusBadge status={order.orderStatus} />
                        <select
                          disabled={updatingId === order._id || order.orderStatus === 'Cancelled'}
                          value={order.orderStatus}
                          onChange={(e) => handleStatusChange(order._id, e.target.value)}
                          aria-label="Update order status"
                          className="min-w-[144px] rounded-xl border border-brand-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:opacity-50"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Body: Generous Space for Order Items, Delivery Address & Customer Message */}
                  <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-12 lg:gap-5">
                    {/* ORDER ITEMS */}
                    <div className="lg:col-span-6">
                      <div className="mb-2 flex items-center gap-2">
                        <ShoppingBag className="h-3.5 w-3.5 text-brand-600" />
                        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                          Order Items ({itemCount})
                        </h2>
                      </div>
                      <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100 bg-white/90">
                        {order.items.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-[13px]"
                          >
                            <div className="min-w-0 leading-snug text-slate-800">
                              <span className="mr-1.5 inline-flex min-w-[26px] items-center justify-center rounded-md bg-brand-50 px-1.5 py-0.5 text-xs font-extrabold text-brand-700">
                                {item.quantity}×
                              </span>
                              <span className="font-semibold">{item.name}</span>
                              {item.unit && (
                                <span className="ml-1.5 text-xs font-medium text-slate-500">
                                  ({item.unit})
                                </span>
                              )}
                            </div>
                            <span className="shrink-0 font-extrabold text-slate-900">
                              {formatRs(item.price * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* DELIVERY ADDRESS & CUSTOMER MESSAGE */}
                    <div className="flex flex-col gap-3.5 lg:col-span-6">
                      {/* Address Panel */}
                      <div>
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 text-accent-500" />
                            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                              Delivery Address
                            </h2>
                          </div>
                          {hasGps && (
                            <a
                              href={`https://www.google.com/maps?q=${order.address.location.lat},${order.address.location.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-700 transition hover:bg-brand-600 hover:text-white"
                            >
                              Open Map <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                        <div className="rounded-xl border border-slate-100 bg-white/90 px-3.5 py-2.5 text-[13px] font-medium leading-relaxed text-slate-700">
                          {order.address?.street}
                          {order.address?.city ? `, ${order.address.city}` : ''}
                          {order.address?.pincode ? ` - ${order.address.pincode}` : ''}
                        </div>
                      </div>

                      {/* Customer Message Panel */}
                      <div className="flex-1">
                        <div className="mb-2 flex items-center gap-2">
                          <MessageSquareText
                            className={`h-3.5 w-3.5 ${
                              hasNote ? 'text-amber-600' : 'text-slate-400'
                            }`}
                          />
                          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                            Customer Message
                          </h2>
                        </div>
                        {hasNote ? (
                          <div className="rounded-xl border border-amber-200 bg-[#FFF8E7] px-3.5 py-2.5 text-[13px] font-medium leading-relaxed text-slate-800 whitespace-pre-wrap break-words">
                            {order.customerNote}
                          </div>
                        ) : (
                          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs font-medium italic text-slate-400">
                            No message
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </PageTransition>
  );
}
