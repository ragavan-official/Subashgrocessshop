import { useEffect, useState } from 'react';
import { ShieldCheck, User as UserIcon, Mail, Phone, MapPin } from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import PageTransition from '../../components/common/PageTransition';
import BackButton from '../../components/common/BackButton';
import { formatDate } from '../../utils/format';

export default function AdminUsers() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/auth/users')
      .then(({ data }) => setUsers(data.users || []))
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageTransition>
      <div className="space-y-4 sm:space-y-5">
        <div>
          <BackButton
            to="/admin"
            label="Back to Dashboard"
            className="mb-1 text-xs font-bold text-slate-500"
          />
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Registered Users</h1>
          <p className="text-xs text-slate-500 sm:text-sm">{users.length} total account(s)</p>
        </div>

        {/* Card Grid View (< xl) — 1-col phone, 2-col tablet/small laptop */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:hidden">
          {loading ? (
            <div className="glass-panel rounded-2xl px-4 py-10 text-center text-sm text-slate-400">
              Loading users...
            </div>
          ) : users.length === 0 ? (
            <div className="glass-panel rounded-2xl px-4 py-10 text-center text-sm text-slate-400">
              No users found.
            </div>
          ) : (
            users.map((u) => (
              <div key={u._id} className="glass-panel rounded-2xl p-3.5">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                        u.role === 'admin'
                          ? 'bg-accent-100 text-accent-700'
                          : 'bg-brand-100 text-brand-700'
                      }`}
                    >
                      {u.name?.charAt(0)?.toUpperCase() || 'U'}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-slate-900">{u.name}</p>
                      <p className="text-[10px] text-slate-400">Joined {formatDate(u.createdAt)}</p>
                    </div>
                  </div>
                  {u.role === 'admin' ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-50 px-2.5 py-1 text-[10px] font-bold text-accent-700">
                      <ShieldCheck className="h-3 w-3" /> Admin
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-bold text-brand-700">
                      <UserIcon className="h-3 w-3" /> User
                    </span>
                  )}
                </div>

                <div className="mt-2.5 space-y-1.5 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                  <a href={`mailto:${u.email}`} className="flex items-center gap-2 truncate hover:text-brand-700">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                    <span className="truncate">{u.email}</span>
                  </a>
                  {u.phone && (
                    <a href={`tel:${u.phone}`} className="flex items-center gap-2 font-semibold text-brand-700">
                      <Phone className="h-3.5 w-3.5 shrink-0" /> {u.phone}
                    </a>
                  )}
                  {u.address?.city && (
                    <p className="flex items-center gap-2 text-slate-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-accent-500" /> {u.address.city}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View (xl+) */}
        <div className="glass-panel hidden overflow-hidden rounded-2xl xl:block">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">City</th>
                  <th className="px-5 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                      Loading users...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                      No users found.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-extrabold ${
                              u.role === 'admin'
                                ? 'bg-accent-100 text-accent-700'
                                : 'bg-brand-100 text-brand-700'
                            }`}
                          >
                            {u.name?.charAt(0)?.toUpperCase() || 'U'}
                          </span>
                          <span className="font-bold text-slate-900">{u.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{u.email}</td>
                      <td className="px-5 py-3.5 text-slate-600">{u.phone}</td>
                      <td className="px-5 py-3.5">
                        {u.role === 'admin' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-accent-50 px-2.5 py-1 text-xs font-bold text-accent-700">
                            <ShieldCheck className="h-3.5 w-3.5" /> Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">
                            <UserIcon className="h-3.5 w-3.5" /> User
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{u.address?.city || '—'}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(u.createdAt)}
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
