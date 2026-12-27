import { useEffect, useState } from 'react';
import { RefreshCw, MapPin, Phone, ExternalLink, MessageSquareText } from 'lucide-react';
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

        {/* Card Grid View (< xl) — 1-col phone, 2-col tablet/small laptop; zero clipping */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
          {loading ? (
            <div className="glass-panel rounded-2xl px-4 py-10 text-center text-sm text-slate-400">
              Loading orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="glass-panel rounded-2xl px-4 py-10 text-center text-sm text-slate-400">
              No orders found for this status.
            </div>
          ) : (
            orders.map((order) => (
              <div key={order._id} className="glass-panel overflow-hidden rounded-2xl p-3.5">
                {/* Header: IDs + Status */}
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-extrabold text-slate-900">
                        #{order._id.slice(-8).toUpperCase()}
                      </span>
                      {order.trackingId && (
                        <span className="rounded bg-brand-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-brand-700">
                          {order.trackingId}
                        </span>
                      )}
                      {order.isGuestOrder && (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                          Guest
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-400">{formatDate(order.createdAt)}</p>
                  </div>
                  <StatusBadge status={order.orderStatus} />
                </div>

                {/* Customer & Payment */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {order.address?.name || order.user?.name}
                    </p>
                    {order.address?.phone && (
                      <a
                        href={`tel:${order.address.phone}`}
                        className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-brand-700"
                      >
                        <Phone className="h-3 w-3" /> {order.address.phone}
                      </a>
                    )}
                  </div>
                  <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700">
                    {order.paymentMethod}
                  </span>
                </div>

                {/* Address */}
                <div className="mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-slate-600">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-500" />
                  <span>
                    {order.address?.street}, {order.address?.city} - {order.address?.pincode}
                    {order.address?.location?.lat != null && order.address?.location?.lng != null && (
                      <a
                        href={`https://www.google.com/maps?q=${order.address.location.lat},${order.address.location.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-1.5 inline-flex items-center gap-0.5 font-bold text-brand-700 underline"
                      >
                        Map <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </span>
                </div>

                {/* Items */}
                <ul className="mt-2.5 space-y-1 rounded-xl bg-white/65 px-3 py-2 text-xs text-slate-700 ring-1 ring-slate-100">
                  {order.items.map((item, idx) => (
                    <li key={idx} className="flex items-start justify-between gap-2">
                      <span>
                        <strong className="text-slate-900">{item.quantity}×</strong> {item.name}
                        {item.unit ? ` (${item.unit})` : ''}
                      </span>
                      <span className="shrink-0 font-semibold text-slate-800">
                        {formatRs(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Customer Message to Shopkeeper */}
                {order.customerNote?.trim() ? (
                  <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-200 bg-[#FFF8E7] px-3 py-2 text-xs text-[#123524]">
                    <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-extrabold uppercase tracking-wide text-amber-800">
                        Customer Message
                      </p>
                      <p className="mt-0.5 whitespace-pre-wrap break-words font-medium leading-snug text-slate-800">
                        {order.customerNote}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-medium italic text-slate-400 ring-1 ring-slate-100">
                    <MessageSquareText className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                    <span>No message</span>
                  </div>
                )}

                {/* Footer: Total + Status Select */}
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-2.5">
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">
                      {formatRs(order.totalAmount)}
                    </p>
                    <p className="text-[10px] font-medium text-slate-400">
                      {order.deliveryCharge === 0
                        ? 'Free delivery'
                        : `+${formatRs(order.deliveryCharge)} delivery`}
                    </p>
                  </div>
                  <select
                    disabled={updatingId === order._id || order.orderStatus === 'Cancelled'}
                    value={order.orderStatus}
                    onChange={(e) => handleStatusChange(order._id, e.target.value)}
                    aria-label="Update order status"
                    className="min-w-[144px] rounded-xl border border-brand-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-800 outline-none focus:border-brand-500 disabled:opacity-50"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Full Table View (xl+ only, fits 1280px+ cleanly with sidebar) */}
        <div className="glass-panel hidden overflow-hidden rounded-2xl xl:block">
          <div className="overflow-x-auto">
            <table className="w-full table-auto text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-3 2xl:px-4">Order</th>
                  <th className="px-3 py-3 2xl:px-4">Customer</th>
                  <th className="px-3 py-3 2xl:px-4">Items</th>
                  <th className="px-3 py-3 2xl:px-4">Address</th>
                  <th className="px-3 py-3 2xl:px-4">Message</th>
                  <th className="px-3 py-3 2xl:px-4">Total</th>
                  <th className="px-3 py-3 2xl:px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      Loading orders...
                    </td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      No orders found for this status.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order._id} className="align-top hover:bg-slate-50/70">
                      <td className="px-3 py-3 whitespace-nowrap 2xl:px-4">
                        <div className="font-mono text-xs font-bold text-slate-900">
                          #{order._id.slice(-8).toUpperCase()}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          {order.trackingId && (
                            <span className="rounded bg-brand-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-brand-700">
                              {order.trackingId}
                            </span>
                          )}
                          {order.isGuestOrder && (
                            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                              Guest
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[10px] text-slate-400">
                          {formatDate(order.createdAt)}
                        </p>
                      </td>
                      <td className="px-3 py-3 2xl:px-4">
                        <p className="font-bold text-slate-900">
                          {order.address?.name || order.user?.name}
                        </p>
                        {order.address?.phone && (
                          <a
                            href={`tel:${order.address.phone}`}
                            className="block text-[11px] font-medium text-brand-700 hover:underline"
                          >
                            {order.address.phone}
                          </a>
                        )}
                        <span className="mt-1 inline-block rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                          {order.paymentMethod}
                        </span>
                      </td>
                      <td className="px-3 py-3 2xl:px-4">
                        <ul className="space-y-0.5 text-xs text-slate-600">
                          {order.items.map((item, idx) => (
                            <li key={idx} className="leading-snug">
                              <span className="font-semibold text-slate-800">{item.quantity}×</span>{' '}
                              {item.name}
                              {item.unit ? ` (${item.unit})` : ''}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="px-3 py-3 text-xs leading-snug text-slate-600 2xl:px-4">
                        {order.address?.street}, {order.address?.city} - {order.address?.pincode}
                        {order.address?.location?.lat != null &&
                          order.address?.location?.lng != null && (
                            <a
                              href={`https://www.google.com/maps?q=${order.address.location.lat},${order.address.location.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-1 inline-flex items-center gap-0.5 font-bold text-brand-700 underline"
                            >
                              Map <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                      </td>
                      <td className="px-3 py-3 2xl:px-4">
                        {order.customerNote?.trim() ? (
                          <div className="flex max-w-[200px] items-start gap-1.5 rounded-lg border border-amber-200 bg-[#FFF8E7] px-2.5 py-1.5 text-[11px] text-slate-800">
                            <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                            <span className="whitespace-pre-wrap break-words font-medium leading-snug">
                              {order.customerNote}
                            </span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-medium italic text-slate-400">
                            No message
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap font-extrabold text-slate-900 2xl:px-4">
                        {formatRs(order.totalAmount)}
                        <span className="block text-[10px] font-medium text-slate-400">
                          {order.deliveryCharge === 0
                            ? 'Free delivery'
                            : `+${formatRs(order.deliveryCharge)} delivery`}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap 2xl:px-4">
                        <div className="flex flex-col items-start gap-1.5">
                          <StatusBadge status={order.orderStatus} />
                          <select
                            disabled={updatingId === order._id || order.orderStatus === 'Cancelled'}
                            value={order.orderStatus}
                            onChange={(e) => handleStatusChange(order._id, e.target.value)}
                            aria-label="Update order status"
                            className="w-[138px] rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 outline-none focus:border-brand-500 disabled:opacity-50"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
