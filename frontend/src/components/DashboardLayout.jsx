import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Bell,
  CheckCheck,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/password';
import ConfirmDialog from './ConfirmDialog';

const ADMIN_NAV = [
  { label: 'Overview', to: '/admin/overview', icon: LayoutDashboard },
  { label: 'Members', to: '/admin/members', icon: Users },
  { label: 'Task Assignment', to: '/admin/tasks', icon: ClipboardList },
  { label: 'Changes', to: '/admin/changes', icon: Sparkles },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

const USER_NAV = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
  { label: 'My Tasks', to: '/tasks', icon: ClipboardList },
  { label: 'My Changes', to: '/changes', icon: Sparkles },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export default function DashboardLayout() {
  const { user, logout, entranceCompleted, markEntrancePlayed } = useAuth();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  // Play the iPhone-inspired entrance animation ONLY ONCE on initial dashboard mount
  const [shouldAnimateEntrance] = useState(() => !entranceCompleted && !prefersReducedMotion);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);

  const navItems = user?.role === 'ADMIN' ? ADMIN_NAV : USER_NAV;

  useEffect(() => {
    if (!entranceCompleted) {
      const timer = setTimeout(() => {
        markEntrancePlayed();
      }, 1250);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [entranceCompleted, markEntrancePlayed]);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications/');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read/`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all/');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleConfirmLogout = async () => {
    setSigningOut(true);
    await logout();
    setSigningOut(false);
    setSignOutOpen(false);
    navigate('/login', { replace: true });
  };

  const springTransition = {
    type: 'spring',
    stiffness: 260,
    damping: 24,
    mass: 0.9,
  };

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex h-full flex-col bg-[#0B1120] text-slate-200">
      <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-md shadow-violet-900/40">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-sm font-bold tracking-wide text-white">SHADOW WORKS</p>
            <p className="text-[11px] font-medium text-violet-300/80">
              {user?.role === 'ADMIN' ? 'Admin Console' : 'Member Workspace'}
            </p>
          </div>
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1.5 px-3 py-5">
        {navItems.map((item, idx) => {
          const Icon = item.icon;
          const linkNode = (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-violet-600/20 text-white shadow-inner ring-1 ring-violet-500/40'
                    : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4.5 w-4.5 transition ${
                      isActive ? 'text-violet-400' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );

          if (shouldAnimateEntrance && !isMobile) {
            return (
              <motion.div
                key={item.to}
                initial={{ opacity: 0, x: -18 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ ...springTransition, delay: 0.14 + idx * 0.055 }}
              >
                {linkNode}
              </motion.div>
            );
          }
          return linkNode;
        })}
      </nav>

      <div className="border-t border-slate-800/80 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-slate-900/90 px-3 py-2.5 ring-1 ring-slate-800">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/20 text-xs font-bold text-violet-300">
            {user?.fullName?.slice(0, 2).toUpperCase() || 'SW'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{user?.fullName}</p>
            <span className="mt-1 inline-flex items-center rounded-md bg-violet-500/20 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-violet-200 uppercase">
              Role: {user?.role === 'ADMIN' ? 'Admin' : 'Member'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800/60 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-68 max-w-[85vw]">
            <SidebarContent isMobile />
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <motion.header
          initial={shouldAnimateEntrance ? { opacity: 0, scale: 0.985, y: -8 } : false}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={shouldAnimateEntrance ? { ...springTransition, delay: 0.1 } : { duration: 0 }}
          className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8"
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700 ring-1 ring-violet-200/70">
                <span className="h-1.5 w-1.5 rounded-full bg-violet-600" />
                {user?.role === 'ADMIN' ? 'Administrator Workspace' : 'Member Discipline Portal'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notifications Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  fetchNotifications();
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-violet-200 hover:bg-violet-50/50 hover:text-violet-700"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-white shadow-xs">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:w-96">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
                      <p className="text-xs text-slate-500">
                        {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-violet-700 hover:bg-violet-50"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-sm text-slate-500">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => !n.is_read && handleMarkRead(n.id)}
                          className={`cursor-pointer px-4 py-3 transition hover:bg-slate-50 ${
                            n.is_read ? 'bg-white' : 'bg-violet-50/40'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                            <span
                              className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                n.is_read
                                  ? 'bg-slate-100 text-slate-500'
                                  : 'bg-violet-100 text-violet-700'
                              }`}
                            >
                              {n.is_read ? 'Read' : 'Unread'}
                            </span>
                          </div>
                          {n.actor_name && (
                            <p className="mt-0.5 text-[11px] font-medium text-violet-700">
                              Member: {n.actor_name}
                            </p>
                          )}
                          <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                          <p className="mt-1.5 text-[11px] text-slate-400">
                            {formatDateTime(n.created_at)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSignOutOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:px-3.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </motion.header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet context={{ shouldAnimateEntrance, refreshNotifications: fetchNotifications }} />
        </main>
      </div>

      <ConfirmDialog
        open={signOutOpen}
        title="Sign Out"
        message="Are you sure you want to sign out of Shadow Works?"
        confirmLabel="Yes, Sign Out"
        cancelLabel="Cancel"
        variant="danger"
        loading={signingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setSignOutOpen(false)}
      />
    </div>
  );
}
