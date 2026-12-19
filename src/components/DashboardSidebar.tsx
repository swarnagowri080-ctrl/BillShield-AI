import React from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  History,
  AlertCircle,
  FileText,
  Mail,
  Settings,
  ShieldCheck,
  Home,
  X,
} from 'lucide-react';
import { AppView } from '../types/audit';
import { BrandLogo } from './BrandLogo';

export type SidebarNavKey =
  | 'dashboard'
  | 'upload'
  | 'history'
  | 'findings'
  | 'report'
  | 'letter'
  | 'settings'
  | 'privacy';

interface DashboardSidebarProps {
  activeKey: SidebarNavKey;
  hasActiveReport: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectNav: (key: SidebarNavKey) => void;
  onNavigateHome: () => void;
}

const NAV_ITEMS: {
  key: SidebarNavKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  requiresReport?: boolean;
}[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'upload', label: 'Audit My Bill', icon: FilePlus2 },
  { key: 'history', label: 'Audit History', icon: History },
  { key: 'findings', label: 'Findings', icon: AlertCircle, requiresReport: true },
  { key: 'report', label: 'Reports', icon: FileText, requiresReport: true },
  { key: 'letter', label: 'Clarification Letters', icon: Mail, requiresReport: true },
  { key: 'settings', label: 'Settings', icon: Settings },
  { key: 'privacy', label: 'Privacy & Security', icon: ShieldCheck },
];

export function resolveSidebarKey(view: AppView, privacySection: 'settings' | 'privacy'): SidebarNavKey {
  if (view === 'upload' || view === 'processing' || view === 'review') return 'upload';
  if (view === 'history') return 'history';
  if (view === 'finding-detail') return 'findings';
  if (view === 'report') return 'report';
  if (view === 'letter') return 'letter';
  if (view === 'privacy') return privacySection;
  return 'dashboard';
}

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  activeKey,
  hasActiveReport,
  mobileOpen,
  onCloseMobile,
  onSelectNav,
  onNavigateHome,
}) => {
  const sidebarBody = (
    <div className="flex h-full flex-col bg-[#5C1028] text-white">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <button
          type="button"
          onClick={onNavigateHome}
          className="flex items-center gap-3 text-left focus-visible:rounded-lg"
        >
          <BrandLogo className="h-9 w-9 shrink-0" inverted />
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            BillShield AI
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-[#F8E9ED] hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation items */}
      <nav aria-label="Workspace Navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeKey === item.key;
          const isUnavailable = Boolean(item.requiresReport && !hasActiveReport);

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                onSelectNav(item.key);
                onCloseMobile();
              }}
              title={
                isUnavailable
                  ? 'Run an audit or load the demo bill first'
                  : item.label
              }
              className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#800020] text-white shadow-xs ring-1 ring-[#F8E9ED]/25'
                  : isUnavailable
                    ? 'text-[#F8E9ED]/55 hover:bg-white/5 hover:text-[#F8E9ED]'
                    : 'text-[#F8E9ED]/90 hover:bg-[#731835] hover:text-white'
              }`}
            >
              <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Quiet bottom return action */}
      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => {
            onNavigateHome();
            onCloseMobile();
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-xs font-medium text-[#F8E9ED]/85 transition-colors hover:bg-[#731835] hover:text-white"
        >
          <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Landing Home</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 no-print">
        <div className="sticky top-0 h-screen">{sidebarBody}</div>
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-[#30232A]/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-68 max-w-[82vw] h-full shadow-2xl">
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
};
