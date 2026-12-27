import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  ClipboardList,
  Users,
  IndianRupee,
  CalendarCheck,
  AlertTriangle,
  ArrowRight,
  PlusSquare,
} from 'lucide-react';
import api from '../../api/axios';
import { SpotlightCard, CountUp } from '../../components/reactbits';
import StatusBadge from '../../components/common/StatusBadge';
import PageTransition from '../../components/common/PageTransition';
import { ORDER_STATUSES, formatDate, formatRs } from '../../utils/format';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders/stats')
      .then(({ data }) => setStats(data))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton h-32 rounded-2xl" />
          ))}
        </div>
        <div className="skeleton h-72 rounded-2xl" />
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Revenue',
      value: stats?.totalRevenue || 0,
      prefix: 'Rs.',
      icon: IndianRupee,
      bg: 'bg-brand-100 text-brand-700',
      spotlight: 'rgba(22, 163, 74, 0.18)',
      to: '/admin/orders',
    },
    {
      label: 'Total Orders',
      value: stats?.totalOrders || 0,
      icon: ClipboardList,
      bg: 'bg-blue-100 text-blue-700',
      spotlight: 'rgba(37, 99, 235, 0.15)',
      to: '/admin/orders',
    },
    {
      label: "Today's Orders",
      value: stats?.todayOrders || 0,
      icon: CalendarCheck,
      bg: 'bg-accent-100 text-accent-700',
      spotlight: 'rgba(249, 115, 22, 0.18)',
      to: '/admin/orders',
    },
    {
      label: 'Total Products',
      value: stats?.totalProducts || 0,
      icon: Package,
      bg: 'bg-emerald-100 text-emerald-700',
      spotlight: 'rgba(16, 185, 129, 0.16)',
      to: '/admin/products',
    },
    {
      label: 'Registered Users',
      value: stats?.totalUsers || 0,
      icon: Users,
      bg: 'bg-purple-100 text-purple-700',
      spotlight: 'rgba(147, 51, 234, 0.15)',
      to: '/admin/users',
    },
  ];

  const totalOrderCount = Math.max(1, stats?.totalOrders || 0);

  return (
    <PageTransition>
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Admin Dashboard
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Live overview of Subash Groceries Shop performance
            </p>
          </div>
          <Link
            to="/admin/products/add"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-bold text-white shadow-glow transition hover:bg-brand-700 sm:gap-2 sm:px-5 sm:py-2.5 sm:text-sm"
          >
            <PlusSquare className="h-4 w-4" /> Add Product
          </Link>
        </div>

        {/* Animated CountUp Stat Cards in SpotlightCards */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
          {statCards.map(({ label, value, prefix = '', icon: Icon, bg, spotlight, to }, idx) => (
            <Link
              key={label}
              to={to}
              className={`block min-w-0 rounded-2xl focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                idx === 0 ? 'col-span-2 sm:col-span-1' : ''
              }`}
            >
              <SpotlightCard
                spotlightColor={spotlight}
                className="h-full p-3.5 transition hover:-translate-y-0.5 sm:p-4 2xl:p-5"
              >
                <div className="flex items-start justify-between">
                  <div className={`flex h-9 w-9 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${bg}`}>
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                </div>
                <p className="mt-2.5 truncate text-[10px] font-bold uppercase tracking-wide text-slate-500 sm:mt-3.5 sm:text-[11px]">
                  {label}
                </p>
                <p className="mt-0.5 truncate text-lg font-extrabold text-slate-900 sm:text-xl 2xl:text-2xl">
                  <CountUp to={value} prefix={prefix} duration={1.1} />
                </p>
              </SpotlightCard>
            </Link>
          ))}
        </div>

        {/* Inventory Alert + Order Status Breakdown */}
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-12">
          <div className="glass-panel rounded-2xl p-4 sm:p-5 lg:col-span-7">
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">Orders by Status</h2>
            <div className="mt-3 space-y-2.5 sm:mt-4 sm:space-y-3">
              {ORDER_STATUSES.map((status) => {
                const count = stats?.statusBreakdown?.[status] || 0;
                const pct = Math.round((count / totalOrderCount) * 100);
                const barColor =
                  status === 'Delivered'
                    ? 'bg-brand-500'
                    : status === 'Cancelled'
                    ? 'bg-red-500'
                    : status === 'Out for Delivery'
                    ? 'bg-accent-500'
                    : 'bg-blue-500';

                return (
                  <div key={status}>
                    <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700">{status}</span>
                      <span className="text-slate-500">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        style={{ transform: `scaleX(${pct / 100})` }}
                        className={`h-full w-full origin-left rounded-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${barColor}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-4 sm:p-5 lg:col-span-5">
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">Inventory Health</h2>
            <div className="mt-3 space-y-2.5 sm:mt-4 sm:space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-3 sm:p-4">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 sm:h-5 sm:w-5" />
                  <div>
                    <p className="text-xs font-bold text-amber-900 sm:text-sm">Low Stock Items</p>
                    <p className="text-[11px] text-amber-700 sm:text-xs">5 or fewer units left</p>
                  </div>
                </div>
                <span className="text-xl font-extrabold text-amber-700 sm:text-2xl">
                  <CountUp to={stats?.lowStockProducts || 0} />
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-3 sm:p-4">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <Package className="h-4 w-4 shrink-0 text-red-600 sm:h-5 sm:w-5" />
                  <div>
                    <p className="text-xs font-bold text-red-900 sm:text-sm">Out of Stock</p>
                    <p className="text-[11px] text-red-700 sm:text-xs">Disabled from cart</p>
                  </div>
                </div>
                <span className="text-xl font-extrabold text-red-700 sm:text-2xl">
                  <CountUp to={stats?.outOfStockProducts || 0} />
                </span>
              </div>

              <Link
                to="/admin/products"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 sm:py-3"
              >
                Manage Inventory Stock <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Orders */}
        <div className="glass-panel overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-white/60 px-4 py-3 sm:px-5 sm:py-4">
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">Recent Orders</h2>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Card Grid (< lg) */}
          <div className="grid grid-cols-1 gap-2.5 p-3 md:grid-cols-2 lg:hidden">
            {(stats?.recentOrders || []).length === 0 ? (
              <p className="col-span-full px-4 py-8 text-center text-xs text-slate-500">No orders yet.</p>
            ) : (
              (stats?.recentOrders || []).map((order) => (
                <Link
                  key={order._id}
                  to="/admin/orders"
                  className="block rounded-xl border border-slate-100 bg-white/65 p-3.5 transition hover:border-brand-200 active:bg-slate-50/80"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-extrabold text-slate-900">
                        #{order._id.slice(-8).toUpperCase()}
                      </span>
                      {order.trackingId && (
                        <span className="rounded bg-brand-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-brand-700">
                          {order.trackingId}
                        </span>
                      )}
                    </div>
                    <StatusBadge status={order.orderStatus} />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800">
                        {order.address?.name || order.user?.name}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {order.items?.length} item(s) · {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-extrabold text-slate-900">
                      {formatRs(order.totalAmount)}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>

          {/* Desktop Table (lg+) */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Items</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(stats?.recentOrders || []).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                      No orders yet.
                    </td>
                  </tr>
                ) : (
                  (stats?.recentOrders || []).map((order) => (
                    <tr key={order._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-700 whitespace-nowrap">
                        <div>#{order._id.slice(-8).toUpperCase()}</div>
                        {order.trackingId && (
                          <span className="mt-0.5 inline-block rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-700">
                            {order.trackingId}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {order.address?.name || order.user?.name}
                        </p>
                        <p className="text-xs text-slate-400">{order.address?.phone}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{order.items?.length} item(s)</td>
                      <td className="px-5 py-3.5 font-extrabold text-slate-900">
                        {formatRs(order.totalAmount)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={order.orderStatus} />
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(order.createdAt)}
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
