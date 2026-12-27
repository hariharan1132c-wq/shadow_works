import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Activity,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ClipboardList,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../../api/client';
import EntranceCard from '../../components/EntranceCard';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime, getErrorMessage, getMotivationalMessage, getTodayIsoDate } from '../../utils/password';

const OVERVIEW_COLORS = ['#6366f1', '#10b981', '#8b5cf6', '#f43f5e'];

function shiftDate(isoDate, deltaDays) {
  const d = new Date(`${isoDate}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const { shouldAnimateEntrance } = useOutletContext() || {};

  const [weekStart, setWeekStart] = useState('');
  const [chartMode, setChartMode] = useState('bar'); // 'bar' | 'doughnut'
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async (selectedWeekStart) => {
    setLoading(true);
    setError('');
    try {
      const params = selectedWeekStart ? { weekStart: selectedWeekStart } : {};
      const res = await api.get('/dashboard/admin/', { params });
      setData(res.data);
      if (!selectedWeekStart && res.data?.weekRange?.startDate) {
        setWeekStart(res.data.weekRange.startDate);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard overview.'));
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
    totalMembers: 0,
    totalAssignedTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
    pendingVerifications: 0,
  };

  const statCards = [
    {
      label: 'Total Members',
      value: stats.totalMembers,
      sub: `${stats.activeMembersCount ?? stats.totalMembers} active members`,
      icon: Users,
      accent: 'bg-violet-50 text-violet-600 ring-violet-100',
    },
    {
      label: 'Total Assigned Tasks',
      value: stats.totalAssignedTasks,
      sub: `${stats.pendingVerifications} pending change reviews`,
      icon: ClipboardList,
      accent: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
    },
    {
      label: 'Completed Tasks',
      value: stats.completedTasks,
      sub:
        stats.totalAssignedTasks > 0
          ? `${Math.round((stats.completedTasks / stats.totalAssignedTasks) * 100)}% completion rate`
          : 'No tasks assigned yet',
      icon: CheckCircle2,
      accent: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    },
    {
      label: 'Pending Tasks',
      value: stats.pendingTasks,
      sub: `${stats.overdueTasks} currently overdue`,
      icon: Clock,
      accent: 'bg-amber-50 text-amber-600 ring-amber-100',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <EntranceCard animateEntrance={shouldAnimateEntrance} index={0}>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0B1120] via-[#172036] to-[#2E1065] p-6 text-white shadow-lg sm:p-8">
          <div className="pointer-events-none absolute -top-12 -right-12 h-56 w-56 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-violet-200 ring-1 ring-white/15">
                <Calendar className="h-3.5 w-3.5" />
                {todayFormatted}
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Welcome to Shadow Works
              </h1>
              <p className="text-sm font-medium text-violet-200">
                Administrator: <span className="text-white">{user?.fullName}</span>
              </p>
              <p className="max-w-2xl text-sm text-slate-300">{getMotivationalMessage('ADMIN')}</p>
            </div>

            <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/30 text-violet-200">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-300">Total Registered Members</p>
                <p className="font-display text-2xl font-bold text-white">{stats.totalMembers}</p>
              </div>
            </div>
          </div>
        </div>
      </EntranceCard>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* 4 Statistic Cards */}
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

      {/* Charts Section */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Graph 1: Weekly Member Activity */}
        <EntranceCard animateEntrance={shouldAnimateEntrance} index={5} className="lg:col-span-7">
          <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Weekly Member Activity
                </h2>
                <p className="text-xs text-slate-500">
                  Monday to Sunday active members &amp; daily discipline events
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

            {data?.weekRange && (
              <p className="mb-3 text-xs font-medium text-violet-700">
                Showing week: {data.weekRange.startDate} to {data.weekRange.endDate}
              </p>
            )}

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.weeklyActivity || []} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="swViolet" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="swNavy" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0f172a" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#0f172a" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.1)',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="activeMembers"
                    name="Active Members"
                    stroke="#7c3aed"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#swViolet)"
                  />
                  <Area
                    type="monotone"
                    dataKey="totalEvents"
                    name="Daily Activity Events"
                    stroke="#0f172a"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#swNavy)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </EntranceCard>

        {/* Graph 2: Task Completion Overview */}
        <EntranceCard animateEntrance={shouldAnimateEntrance} index={6} className="lg:col-span-5">
          <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="mb-5 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Task Completion Overview
                </h2>
                <p className="text-xs text-slate-500">Assigned, completed, pending &amp; overdue</p>
              </div>
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setChartMode('bar')}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    chartMode === 'bar' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Bar
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('doughnut')}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    chartMode === 'doughnut' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Doughnut
                </button>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === 'bar' ? (
                  <BarChart data={data?.taskOverview || []} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Tasks" radius={[8, 8, 0, 0]} barSize={38}>
                      {(data?.taskOverview || []).map((entry, idx) => (
                        <Cell key={entry.name} fill={OVERVIEW_COLORS[idx % OVERVIEW_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                ) : (
                  <PieChart>
                    <Pie
                      data={data?.taskOverview || []}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="48%"
                      innerRadius={58}
                      outerRadius={88}
                      paddingAngle={4}
                    >
                      {(data?.taskOverview || []).map((entry, idx) => (
                        <Cell key={entry.name} fill={OVERVIEW_COLORS[idx % OVERVIEW_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        </EntranceCard>
      </div>

      {/* Recent Activity */}
      <EntranceCard animateEntrance={shouldAnimateEntrance} index={7}>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <Activity className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">Recent Activity</h2>
                <p className="text-xs text-slate-500">Live platform events from database records</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              <Sparkles className="h-3 w-3 text-violet-600" />
              Real-time log
            </span>
          </div>

          {!data?.recentActivity?.length ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
              No recent activity recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentActivity.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-violet-500" />
                    <div>
                      <p className="text-sm font-medium text-slate-800">{item.description}</p>
                      <p className="text-xs text-slate-500">
                        {item.actor_name} &bull; {item.activity_type.replaceAll('_', ' ')}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">
                    {formatDateTime(item.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </EntranceCard>
    </div>
  );
}
