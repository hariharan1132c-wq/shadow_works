import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Award,
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../../api/client';
import EntranceCard from '../../components/EntranceCard';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatDateTime, getErrorMessage, getMotivationalMessage, getTodayIsoDate } from '../../utils/password';

function shiftDate(isoDate, deltaDays) {
  const d = new Date(`${isoDate}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export default function MemberDashboardPage() {
  const { user } = useAuth();
  const { shouldAnimateEntrance } = useOutletContext() || {};

  const [weekStart, setWeekStart] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async (selectedWeekStart) => {
    setLoading(true);
    setError('');
    try {
      const params = selectedWeekStart ? { weekStart: selectedWeekStart } : {};
      const res = await api.get('/dashboard/user/', { params });
      setData(res.data);
      if (!selectedWeekStart && res.data?.weekRange?.startDate) {
        setWeekStart(res.data.weekRange.startDate);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load your dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard(weekStart);
  }, [fetchDashboard, weekStart]);

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const stats = data?.stats || {
    totalChanges: 0,
    approvedChanges: 0,
    pendingChanges: 0,
    totalAssignedTasks: 0,
    completedTasks: 0,
    overdueTasks: 0,
  };

  const statCards = [
    {
      label: 'Total Changes',
      value: stats.totalChanges,
      sub: 'Personal discipline goals',
      icon: Sparkles,
      accent: 'bg-violet-50 text-violet-600 ring-violet-100',
    },
    {
      label: 'Approved Changes',
      value: stats.approvedChanges,
      sub: 'Officially verified by Admin',
      icon: Award,
      accent: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    },
    {
      label: 'Pending Changes',
      value: stats.pendingChanges,
      sub: 'In progress or awaiting review',
      icon: Clock,
      accent: 'bg-amber-50 text-amber-600 ring-amber-100',
    },
    {
      label: 'Total Assigned Tasks',
      value: stats.totalAssignedTasks,
      sub: `${stats.completedTasks} completed • ${stats.overdueTasks} overdue`,
      icon: ClipboardList,
      accent: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <EntranceCard animateEntrance={shouldAnimateEntrance} index={0}>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0B1120] via-[#172036] to-[#2E1065] p-6 text-white shadow-lg sm:p-8">
          <div className="pointer-events-none absolute -top-12 -right-12 h-56 w-56 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-violet-200 ring-1 ring-white/15">
                <Calendar className="h-3.5 w-3.5" />
                {todayFormatted}
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Welcome to Shadow Works
              </h1>
              <p className="text-sm font-medium text-violet-200">
                Member: <span className="text-white">{user?.fullName}</span>
              </p>
              <p className="max-w-2xl text-sm text-slate-300">{getMotivationalMessage('USER')}</p>
            </div>

            {user?.lifeGoal && (
              <div className="max-w-sm rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md">
                <p className="text-[11px] font-semibold tracking-wider text-violet-200 uppercase">
                  My Focus Goal
                </p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white">
                  {user.lifeGoal}
                </p>
              </div>
            )}
          </div>
        </div>
      </EntranceCard>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* 4 Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <EntranceCard key={card.label} animateEntrance={shouldAnimateEntrance} index={i + 1}>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-violet-200 hover:shadow-md">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      {card.label}
                    </p>
                    <p className="font-display mt-2 text-3xl font-bold text-slate-900">
                      {loading && !data ? '—' : card.value}
                    </p>
                  </div>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${card.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <p className="mt-3 text-xs text-slate-500">{card.sub}</p>
              </div>
            </EntranceCard>
          );
        })}
      </div>

      {/* Member Activity Graph */}
      <EntranceCard animateEntrance={shouldAnimateEntrance} index={5}>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                My Weekly Activity &amp; Progress
              </h2>
              <p className="text-xs text-slate-500">
                Daily task activity, completed tasks, and personal improvement submissions
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => weekStart && setWeekStart(shiftDate(weekStart, -7))}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                aria-label="Previous week"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <input
                type="date"
                value={weekStart || getTodayIsoDate()}
                onChange={(e) => setWeekStart(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-violet-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => weekStart && setWeekStart(shiftDate(weekStart, 7))}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                aria-label="Next week"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.weeklyActivity || []} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="memberProgressGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="memberDoneGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="weeklyProgress"
                  name="Weekly Progress Score"
                  stroke="#7c3aed"
                  strokeWidth={2.5}
                  fill="url(#memberProgressGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="completedTasks"
                  name="Completed Tasks"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#memberDoneGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="changeSubmissions"
                  name="Changes Submitted"
                  stroke="#0f172a"
                  strokeWidth={2}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </EntranceCard>

      {/* Recent Activity Columns */}
      <div className="grid gap-6 lg:grid-cols-3">
        <EntranceCard animateEntrance={shouldAnimateEntrance} index={6}>
          <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Recent Assigned &amp; Completed Tasks
            </h3>
            <div className="mt-4 space-y-3">
              {!data?.recentActivity?.tasks?.length ? (
                <p className="text-xs text-slate-400">No tasks assigned yet.</p>
              ) : (
                data.recentActivity.tasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-800">{t.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Due {formatDate(t.deadline)}
                      </p>
                    </div>
                    <StatusBadge value={t.status} />
                  </div>
                ))
              )}
            </div>
          </div>
        </EntranceCard>

        <EntranceCard animateEntrance={shouldAnimateEntrance} index={7}>
          <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Recent Personal Changes
            </h3>
            <div className="mt-4 space-y-3">
              {!data?.recentActivity?.changes?.length ? (
                <p className="text-xs text-slate-400">No personal changes created yet.</p>
              ) : (
                data.recentActivity.changes.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-800">{c.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Updated {formatDate(c.updated_at)}
                      </p>
                    </div>
                    <StatusBadge value={c.status} />
                  </div>
                ))
              )}
            </div>
          </div>
        </EntranceCard>

        <EntranceCard animateEntrance={shouldAnimateEntrance} index={8}>
          <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-violet-600" />
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Admin Notifications
              </h3>
            </div>
            <div className="mt-4 space-y-3">
              {!data?.recentActivity?.notifications?.length ? (
                <p className="text-xs text-slate-400">No notifications yet.</p>
              ) : (
                data.recentActivity.notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                  >
                    <p className="font-semibold text-slate-800">{n.title}</p>
                    <p className="mt-0.5 text-slate-600">{n.message}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(n.created_at)}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </EntranceCard>
      </div>
    </div>
  );
}
