import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  CalendarDays,
  Clock,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Stethoscope,
  X,
} from 'lucide-react';

export type AdminSection =
  | 'overview'
  | 'appointments'
  | 'services'
  | 'hours'
  | 'blocked'
  | 'settings';

interface AdminLayoutProps {
  clinicName: string;
  userEmail: string | undefined;
  activeSection: AdminSection;
  onSelectSection: (section: AdminSection) => void;
  onSignOut: () => void;
  pendingCount: number;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  id: AdminSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'appointments', label: 'Appointments', icon: CalendarDays },
  { id: 'services', label: 'Services', icon: Stethoscope },
  { id: 'hours', label: 'Business Hours', icon: Clock },
  { id: 'blocked', label: 'Blocked Dates', icon: Ban },
  { id: 'settings', label: 'Clinic Settings', icon: Settings },
];

export function AdminLayout({
  clinicName,
  userEmail,
  activeSection,
  onSelectSection,
  onSignOut,
  pendingCount,
  children,
}: AdminLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleSelect = (id: AdminSection) => {
    onSelectSection(id);
    setDrawerOpen(false);
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="border-b border-[#12263A]/10 px-5 py-5">
          <p className="font-heading truncate text-base font-medium text-[#12263A]">
            {clinicName}
          </p>
          <p className="mt-0.5 truncate text-xs text-[#4A5D70]">Clinic dashboard</p>
        </div>

        <nav aria-label="Dashboard sections" className="space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#EAF3F8] text-[#1B5E8C]'
                    : 'text-[#4A5D70] hover:bg-[#F8FBFD] hover:text-[#12263A]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </span>
                {item.id === 'appointments' && pendingCount > 0 && (
                  <span className="text-xs font-medium text-[#1B5E8C] tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-[#12263A]/10 p-4">
        {userEmail && (
          <p className="truncate px-1 text-xs text-[#4A5D70]" title={userEmail}>
            {userEmail}
          </p>
        )}
        <Link
          to="/"
          className="flex min-h-[44px] items-center gap-2.5 rounded-md px-3 py-2 text-sm text-[#4A5D70] hover:bg-[#F8FBFD] hover:text-[#12263A]"
        >
          <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Public booking page</span>
        </Link>
        <button
          type="button"
          onClick={onSignOut}
          className="flex min-h-[44px] w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-[#4A5D70] hover:bg-[#F8FBFD] hover:text-[#12263A]"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FBFD] text-[#12263A]">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#12263A]/10 bg-white px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open dashboard menu"
          className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#12263A]/15 text-[#12263A] hover:bg-[#F8FBFD]"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <span className="font-heading truncate text-sm font-medium text-[#12263A]">
          {NAV_ITEMS.find((i) => i.id === activeSection)?.label ?? 'Dashboard'}
        </span>
        <Link
          to="/"
          aria-label="Open public website"
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[#1B5E8C] hover:bg-[#EAF3F8]"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </Link>
      </header>

      {/* Mobile Slide-in Sidebar */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#12263A]/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] border-r border-[#12263A]/10 bg-white">
            <div className="flex justify-end border-b border-[#12263A]/10 p-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close dashboard menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[#12263A] hover:bg-[#F8FBFD]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="h-[calc(100%-3.75rem)]">{navContent}</div>
          </aside>
        </div>
      )}

      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-[#12263A]/10 bg-white lg:block">
          <div className="sticky top-0 h-screen">{navContent}</div>
        </aside>

        {/* Main Viewport */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
