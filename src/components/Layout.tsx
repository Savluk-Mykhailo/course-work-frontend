import type { LucideIcon } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  CalendarDays,
  CreditCard,
  DoorOpen,
  Dumbbell,
  LayoutGrid,
  ListChecks,
  LogIn,
  LogOut,
  BarChart3,
  Settings as SettingsIcon,
  Users,
  Ticket,
  History,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { settingsApi } from '../api/settings';
import { meApi } from '../api/me';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  count?: number;
}

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Огляд', icon: LayoutGrid, end: true },
  { to: '/admin/clients', label: 'Клієнти', icon: Users },
  { to: '/admin/visits', label: 'Відвідування', icon: LogIn },
  { to: '/admin/trainers', label: 'Тренери', icon: Dumbbell },
  { to: '/admin/schedule', label: 'Розклад', icon: CalendarDays },
  { to: '/admin/plans', label: 'Тарифні плани', icon: CreditCard },
  { to: '/admin/halls', label: 'Зали', icon: DoorOpen },
  { to: '/admin/notifications', label: 'Сповіщення', icon: Bell },
  { to: '/admin/reports', label: 'Звіти', icon: BarChart3 },
  { to: '/admin/settings', label: 'Налаштування', icon: SettingsIcon },
];

function Sidebar({ items, title, subtitle }: { items: NavItem[]; title: string; subtitle: string }) {
  const { user, logout } = useAuth();
  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <div className="club">{title}</div>
        <div className="label" style={{ marginTop: 6 }}>
          {subtitle}
        </div>
      </div>
      <nav className="nav">
        {items.map((it) => (
          <NavLink key={it.to} to={it.to} end={it.end}>
            <it.icon size={16} strokeWidth={1.75} />
            {it.label}
            {!!it.count && <span className="count">{it.count}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-foot">
        <div className="small muted" style={{ overflowWrap: 'anywhere' }}>
          {user?.email}
        </div>
        <button className="btn btn-sm" onClick={logout}>
          <LogOut size={14} />
          Вийти
        </button>
      </div>
    </aside>
  );
}

export function AdminLayout() {
  const settings = useQuery({ queryKey: ['settings'], queryFn: settingsApi.get });
  return (
    <div className="shell">
      <Sidebar items={ADMIN_NAV} title={settings.data?.club_name || 'Фітнес-клуб'} subtitle="Адміністратор" />
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}

export function ClientLayout() {
  const notes = useQuery({ queryKey: ['me', 'notifications'], queryFn: meApi.notifications });
  const profile = useQuery({ queryKey: ['me', 'profile'], queryFn: meApi.profile });
  const unread = notes.data?.filter((n) => !n.is_read).length ?? 0;
  const items: NavItem[] = [
    { to: '/me', label: 'Мій абонемент', icon: Ticket, end: true },
    { to: '/me/schedule', label: 'Розклад занять', icon: CalendarDays },
    { to: '/me/bookings', label: 'Мої записи', icon: ListChecks },
    { to: '/me/visits', label: 'Відвідування', icon: History },
    { to: '/me/notifications', label: 'Сповіщення', icon: Bell, count: unread },
  ];
  return (
    <div className="shell">
      <Sidebar items={items} title={profile.data?.full_name ?? 'Фітнес-клуб'} subtitle="Клієнт" />
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
