import React, { useState } from 'react';
import { Menu, X, UserCheck } from 'lucide-react';
import { AppView, PrototypeUser } from '../types/audit';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView, anchorId?: string) => void;
  onStartDemo: () => void;
  user: PrototypeUser | null;
  onOpenSignIn: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onNavigate,
  onStartDemo,
  user,
  onOpenSignIn,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: AppView, anchorId?: string) => {
    setMobileOpen(false);
    onNavigate(view, anchorId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E9DDE0] bg-[#FAF7F2]/95 backdrop-blur-sm dark:border-[#3D202A] dark:bg-[#160C10]/95 no-print">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6 lg:px-8">
        {/* Zone 1: Brand mark */}
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:rounded-md"
        >
          <BrandLogo className="w-8 h-8 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-[#5C1028] dark:text-[#F8E9ED]">
            BillShield AI
          </span>
        </button>

        {/* Zone 2: Primary navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#786B70] dark:text-[#B9A7AD]"
        >
          <button
            type="button"
            onClick={() => handleNav('landing')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#5C1028] dark:hover:text-white ${
              currentView === 'landing' ? 'text-[#800020] underline underline-offset-4 decoration-2 decoration-[#800020] dark:text-[#F4A7BB] dark:decoration-[#F4A7BB]' : ''
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNav('landing', 'how-it-works')}
            className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#5C1028] dark:hover:text-white"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => handleNav('upload')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#5C1028] dark:hover:text-white ${
              currentView === 'upload' ? 'text-[#800020] underline underline-offset-4 decoration-2 decoration-[#800020] dark:text-[#F4A7BB] dark:decoration-[#F4A7BB]' : ''
            }`}
          >
            Audit Bill
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onStartDemo();
            }}
            className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#5C1028] dark:hover:text-white"
          >
            Demo
          </button>
          <button
            type="button"
            onClick={() => handleNav('history')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#5C1028] dark:hover:text-white ${
              currentView === 'history' ? 'text-[#800020] underline underline-offset-4 decoration-2 decoration-[#800020] dark:text-[#F4A7BB] dark:decoration-[#F4A7BB]' : ''
            }`}
          >
            History
          </button>
          <button
            type="button"
            onClick={() => handleNav('landing', 'faq')}
            className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#5C1028] dark:hover:text-white"
          >
            FAQ
          </button>
          <button
            type="button"
            onClick={() => handleNav('privacy')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#5C1028] dark:hover:text-white ${
              currentView === 'privacy' ? 'text-[#800020] underline underline-offset-4 decoration-2 decoration-[#800020] dark:text-[#F4A7BB] dark:decoration-[#F4A7BB]' : ''
            }`}
          >
            Privacy
          </button>
        </nav>

        {/* Zone 3: Sign In & Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenSignIn}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-[#5C1028] transition-colors hover:bg-[#F8E9ED] dark:text-[#F8E9ED] dark:hover:bg-[#3A1723] whitespace-nowrap shrink-0"
          >
            {user ? (
              <>
                <UserCheck className="h-4 w-4 text-[#800020] dark:text-[#F4A7BB]" />
                <span className="max-w-[110px] truncate">{user.name.split(' ')[0]}</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => handleNav('upload')}
            className="inline-flex items-center justify-center rounded-lg bg-[#5C1028] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#800020] whitespace-nowrap shrink-0"
          >
            Audit My Bill
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleNav('landing')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNav('landing', 'how-it-works')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => handleNav('upload')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Audit Bill
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onStartDemo();
              }}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Demo Bill
            </button>
            <button
              type="button"
              onClick={() => handleNav('history')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Audit History
            </button>
            <button
              type="button"
              onClick={() => handleNav('landing', 'faq')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              FAQ
            </button>
            <button
              type="button"
              onClick={() => handleNav('privacy')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Privacy & Settings
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenSignIn();
              }}
              className="mt-1 rounded-lg border border-slate-200 px-3 py-2.5 text-left text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {user ? `Signed in as ${user.name}` : 'Sign In (Local Prototype)'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
