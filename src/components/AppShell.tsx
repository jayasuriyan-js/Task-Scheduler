import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  CalendarClock,
  Activity,
  Terminal,
  Layers,
  Bell,
  ShieldCheck,
  Plus,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  LogOut,
  ChevronDown,
  Clock,
} from 'lucide-react';
import { useScheduler } from '../context/SchedulerContext';
import { AppRoute } from '../types/schema';
import { RoleBadge, NotificationStatusText } from './StatusBadges';
import { UserAvatar } from './UserAvatar';
import { formatRelativeTime } from '../utils/format';

interface NavItem {
  id: AppRoute;
  label: string;
  icon: React.FC<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'jobs', label: 'Jobs', icon: CalendarClock },
  { id: 'executions', label: 'Executions', icon: Activity },
  { id: 'logs', label: 'Logs', icon: Terminal },
  { id: 'templates', label: 'Templates', icon: Layers },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'admin', label: 'Admin', icon: ShieldCheck, adminOnly: true },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    db,
    currentUser,
    route,
    setRoute,
    theme,
    toggleTheme,
    canManageJobs,
    canManageAdmin,
    openCreateJobModal,
    unreadNotificationsCount,
    setNotificationsDrawerOpen,
    markAllNotificationsRead,
    switchDemoUser,
    logout,
    runningJobIds,
  } = useScheduler();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const bellRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
      if (roleRef.current && !roleRef.current.contains(e.target as Node)) {
        setRoleMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  if (!currentUser) return null;

  const visibleNav = NAV_ITEMS.filter((item) => !item.adminOnly || canManageAdmin);
  const currentTitle = visibleNav.find((i) => i.id === route)?.label ?? 'Dashboard';
  const recentNotifications = db.notifications.slice(0, 4);

  const navigateTo = (target: AppRoute) => {
    setRoute(target);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen app-canvas flex text-slate-900 dark:text-slate-100">
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen border-r border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-slate-950/55 backdrop-blur-xl transition-all duration-200 ${
          collapsed ? 'w-[74px]' : 'w-[248px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200/70 dark:border-white/8">
          <button
            onClick={() => navigateTo('dashboard')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-sky-500 flex items-center justify-center text-white shrink-0 shadow-sm">
              <Clock className="w-4 h-4" />
            </div>
            {!collapsed && (
              <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
                Chronos
              </span>
            )}
          </button>
          <button
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            const showBadge =
              (item.id === 'notifications' && unreadNotificationsCount > 0) ||
              (item.id === 'executions' && runningJobIds.length > 0);
            const badgeCount =
              item.id === 'notifications' ? unreadNotificationsCount : runningJobIds.length;

            return (
              <button
                key={item.id}
                onClick={() => navigateTo(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center ${
                  collapsed ? 'justify-center px-2' : 'justify-between px-3'
                } py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-600/12 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/8 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  {!collapsed && <span className="truncate whitespace-nowrap">{item.label}</span>}
                </span>
                {!collapsed && showBadge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold tabular-nums ${
                      item.id === 'executions'
                        ? 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Demo Role Switcher */}
        <div className="p-3 border-t border-slate-200/70 dark:border-white/8">
          {!collapsed ? (
            <div className="space-y-2.5">
              <div className="px-2">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  Demo role switcher
                </p>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/60 dark:bg-white/6">
                  {db.users.slice(0, 3).map((u) => {
                    const isCurrent = u.id === currentUser.id;
                    return (
                      <button
                        key={u.id}
                        onClick={() => switchDemoUser(u.id)}
                        className={`flex-1 py-1 px-1 text-[10px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          isCurrent
                            ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {u.role.slice(0, 5)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={logout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/8 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <button
              onClick={logout}
              title="Sign out"
              className="w-full flex items-center justify-center py-2.5 rounded-xl text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
          />
          <aside className="relative w-64 max-w-[82vw] h-full glass-modal flex flex-col z-10 animate-fade-up">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200/70 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-sky-500 flex items-center justify-center text-white">
                  <Clock className="w-4 h-4" />
                </div>
                <span className="text-base font-bold text-slate-900 dark:text-white">Chronos</span>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-indigo-600/12 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/8'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-[18px] h-[18px]" />
                      {item.label}
                    </span>
                    {item.id === 'notifications' && unreadNotificationsCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-rose-500/15 text-rose-700 dark:text-rose-300 tabular-nums">
                        {unreadNotificationsCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200/70 dark:border-white/10 space-y-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/60 dark:bg-white/6">
                {db.users.slice(0, 3).map((u) => (
                  <button
                    key={u.id}
                    onClick={() => {
                      switchDemoUser(u.id);
                      setMobileOpen(false);
                    }}
                    className={`flex-1 py-1 text-[10px] font-semibold rounded-md ${
                      u.id === currentUser.id
                        ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {u.role.slice(0, 5)}
                  </button>
                ))}
              </div>
              <button
                onClick={logout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-white/10 bg-white/65 dark:bg-slate-950/60 backdrop-blur-xl">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/10"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500 whitespace-nowrap">
                Chronos
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
              <h1 className="font-semibold text-slate-900 dark:text-white truncate">
                {currentTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>

            {/* Notification Bell Dropdown */}
            <div className="relative" ref={bellRef}>
              <button
                onClick={() => setBellOpen((o) => !o)}
                aria-label="Notifications"
                className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Bell className="w-[18px] h-[18px]" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center leading-none tabular-nums">
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 glass-modal rounded-2xl overflow-hidden z-40 animate-fade-up">
                  <div className="px-4 py-3 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      Recent Alerts
                    </span>
                    <button
                      onClick={() => {
                        markAllNotificationsRead();
                      }}
                      className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="divide-y divide-slate-200/60 dark:divide-white/8 max-h-80 overflow-y-auto">
                    {recentNotifications.length === 0 ? (
                      <p className="px-4 py-6 text-xs text-center text-slate-500 dark:text-slate-400">
                        No notifications yet.
                      </p>
                    ) : (
                      recentNotifications.map((notif) => {
                        const job = db.jobs.find((j) => j.id === notif.job_id);
                        return (
                          <button
                            key={notif.id}
                            onClick={() => {
                              setBellOpen(false);
                              setNotificationsDrawerOpen(true);
                            }}
                            className="w-full px-4 py-3 text-left hover:bg-slate-100/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-slate-900 dark:text-white truncate">
                                {job?.name ?? `Job #${notif.job_id}`}
                              </span>
                              <NotificationStatusText status={notif.status} />
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                              {notif.summary ?? `Delivered via ${notif.type} to ${notif.recipient}`}
                            </p>
                            <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
                              <span>{notif.type}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{formatRelativeTime(notif.sent_at)}</span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                  <div className="px-4 py-2.5 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between bg-slate-50/60 dark:bg-white/[0.02]">
                    <button
                      onClick={() => {
                        setBellOpen(false);
                        setNotificationsDrawerOpen(true);
                      }}
                      className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Open slide-out center
                    </button>
                    <button
                      onClick={() => {
                        setBellOpen(false);
                        navigateTo('notifications');
                      }}
                      className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                    >
                      View full page
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* User & Role dropdown */}
            <div className="relative" ref={roleRef}>
              <button
                onClick={() => setRoleMenuOpen((o) => !o)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <UserAvatar name={currentUser.name} src={currentUser.avatar_url} size="sm" />
                <span className="hidden md:inline text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                  {currentUser.name}
                </span>
                <span className="hidden sm:inline-flex">
                  <RoleBadge role={currentUser.role} />
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {roleMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 glass-modal rounded-2xl p-2 z-40 animate-fade-up">
                  <div className="px-3 py-2 border-b border-slate-200/70 dark:border-white/10 mb-1">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                      {currentUser.email}
                    </p>
                  </div>
                  <p className="px-3 pt-1 pb-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Switch demo user
                  </p>
                  {db.users.map((u) => (
                    <button
                      key={u.id}
                      onClick={() => {
                        switchDemoUser(u.id);
                        setRoleMenuOpen(false);
                      }}
                      className={`w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer ${
                        u.id === currentUser.id
                          ? 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-200'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/8'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <UserAvatar name={u.name} src={u.avatar_url} size="sm" />
                        <span className="truncate font-medium">{u.name}</span>
                      </span>
                      <span className="text-[10px] font-semibold opacity-80">{u.role}</span>
                    </button>
                  ))}
                  <div className="border-t border-slate-200/70 dark:border-white/10 mt-1 pt-1">
                    <button
                      onClick={() => {
                        setRoleMenuOpen(false);
                        logout();
                      }}
                      className="w-full px-3 py-2 rounded-lg flex items-center gap-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick New Job button */}
            {canManageJobs && (
              <button
                onClick={() => openCreateJobModal(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New Job</span>
              </button>
            )}
          </div>
        </header>

        {/* Main content viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
