import React, { useState } from 'react';
import { Bell, Menu, Search, User } from 'lucide-react';
import { AuditFinding, PrototypeUser } from '../types/audit';

interface DashboardHeaderProps {
  heading: string;
  welcomeSubtitle: string;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  showSearch?: boolean;
  notifications: AuditFinding[];
  user: PrototypeUser | null;
  onOpenMobileMenu: () => void;
  onOpenProfile: () => void;
  onSelectFinding?: (findingId: string) => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  heading,
  welcomeSubtitle,
  searchQuery = '',
  onSearchChange,
  showSearch = false,
  notifications,
  user,
  onOpenMobileMenu,
  onOpenProfile,
  onSelectFinding,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const highAlerts = notifications.filter((n) => n.severity === 'high' && n.status === 'open');

  return (
    <header className="sticky top-0 z-30 border-b border-[#E9DDE0] bg-[#FAF7F2]/95 backdrop-blur-sm dark:border-[#3D202A] dark:bg-[#160C10]/95 no-print">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Left: Mobile menu + heading & welcome */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E9DDE0] bg-white text-[#5C1028] hover:bg-[#F8E9ED] lg:hidden dark:border-[#3D202A] dark:bg-[#221118] dark:text-[#F8E9ED]"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-bold text-[#5C1028] sm:text-xl dark:text-[#F8E9ED]">
              {heading}
            </h1>
            <p className="truncate text-xs text-[#786B70] dark:text-[#B9A7AD]">
              {welcomeSubtitle}
            </p>
          </div>
        </div>

        {/* Right: Search, Notification, Profile */}
        <div className="flex items-center gap-2.5 shrink-0">
          {showSearch && onSearchChange && (
            <div className="relative hidden md:block w-60">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#786B70]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search findings..."
                aria-label="Search dashboard findings"
                className="w-full rounded-lg border border-[#E9DDE0] bg-white py-2 pl-9 pr-3 text-xs text-[#30232A] placeholder:text-[#786B70] focus:border-[#800020] focus:outline-none dark:border-[#3D202A] dark:bg-[#221118] dark:text-[#F6EFF1]"
              />
            </div>
          )}

          {/* Notifications Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label={`Audit alerts (${highAlerts.length} high-priority open)`}
              aria-expanded={notifOpen}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E9DDE0] bg-white text-[#5C1028] transition-colors hover:bg-[#F8E9ED] dark:border-[#3D202A] dark:bg-[#221118] dark:text-[#F8E9ED]"
            >
              <Bell className="h-4.5 w-4.5" />
              {highAlerts.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#800020] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                  {highAlerts.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 z-40 w-80 rounded-xl border border-[#E9DDE0] bg-white p-4 shadow-xl dark:border-[#3D202A] dark:bg-[#221118]">
                <div className="flex items-center justify-between border-b border-[#E9DDE0] pb-2.5 dark:border-[#3D202A]">
                  <span className="font-display text-xs font-bold text-[#5C1028] dark:text-[#F8E9ED]">
                    Items Requiring Review ({highAlerts.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-[#786B70] hover:text-[#800020]"
                  >
                    Close
                  </button>
                </div>
                {highAlerts.length === 0 ? (
                  <p className="py-4 text-xs text-[#786B70] dark:text-[#B9A7AD]">
                    No open high-priority items in the active session.
                  </p>
                ) : (
                  <ul className="mt-2 max-h-60 space-y-2 overflow-y-auto">
                    {highAlerts.slice(0, 5).map((alert) => (
                      <li key={alert.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onSelectFinding?.(alert.id);
                          }}
                          className="w-full rounded-lg border border-[#E9DDE0] bg-[#FAF7F2] p-2.5 text-left text-xs transition-colors hover:bg-[#F8E9ED] dark:border-[#3D202A] dark:bg-[#160C10]"
                        >
                          <p className="font-semibold text-[#800020] dark:text-[#F4A7BB]">
                            {alert.ruleName}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-[#30232A] dark:text-[#E9DDE0]">
                            {alert.title}
                          </p>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Profile button */}
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Reviewer profile and session"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E9DDE0] bg-white px-3 text-xs font-semibold text-[#5C1028] transition-colors hover:bg-[#F8E9ED] dark:border-[#3D202A] dark:bg-[#221118] dark:text-[#F8E9ED]"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F8E9ED] text-[#800020] dark:bg-[#3A1723] dark:text-[#F4A7BB]">
              <User className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="hidden sm:inline max-w-[110px] truncate">
              {user ? user.name : 'Reviewer'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
