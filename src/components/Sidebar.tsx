import { useState } from 'react';
import {
  LayoutDashboard,
  Network,
  ScanSearch,
  SearchCheck,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { SectionId } from '../types';

const APP_ICON_URL = '/src/assets/images/truthlens_app_icon_1796051607157.jpg';

interface SidebarProps {
  activeSection: SectionId;
  onSelectSection: (section: SectionId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: SectionId;
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    subtitle: 'Quick verify & hub',
    icon: LayoutDashboard,
  },
  {
    id: 'analyze',
    label: 'Content Analysis',
    subtitle: 'Media, text & forensics',
    icon: ScanSearch,
  },
  {
    id: 'factcheck',
    label: 'Link & Fact Checker',
    subtitle: 'URLs & live web sources',
    icon: SearchCheck,
  },
  {
    id: 'simulator',
    label: 'Spread Simulator',
    subtitle: '4-stage virality model',
    icon: Network,
  },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [iconError, setIconError] = useState(false);

  const handleSelect = (id: SectionId) => {
    onSelectSection(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800/90 bg-[#0E1629] transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Primary navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
          >
            {!iconError ? (
              <img
                src={APP_ICON_URL}
                alt="TruthLens AI app icon"
                referrerPolicy="no-referrer"
                onError={() => setIconError(true)}
                className="h-9 w-9 shrink-0 rounded-lg object-cover ring-1 ring-blue-500/30"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600/15 text-blue-400 ring-1 ring-blue-500/30">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
            )}
            <span className="font-display text-base font-semibold tracking-tight text-slate-100 whitespace-nowrap">
              TruthLens AI
            </span>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800/70 hover:text-slate-100 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-5">
          <p className="px-3 pb-2 text-xs font-medium tracking-wide text-slate-400">
            Verification Tools
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
                  isActive
                    ? 'bg-blue-600/15 text-slate-50 ring-1 ring-blue-500/35'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-100'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 ${
                    isActive
                      ? 'bg-blue-500/20 text-blue-400'
                      : 'bg-slate-800/80 text-slate-400 group-hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium leading-tight">
                    {item.label}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-slate-400">
                    {item.subtitle}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 px-5 py-4">
          <p className="text-xs font-medium text-slate-300">
            Verification Notice
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            AI inspection assists critical reading and cannot guarantee whether media is real or fake.
          </p>
        </div>
      </aside>
    </>
  );
}
