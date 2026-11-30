import { Menu, ScanSearch } from 'lucide-react';
import type { SectionId } from '../types';

interface TopBarProps {
  activeSection: SectionId;
  onOpenMobileMenu: () => void;
  onQuickAnalyze: () => void;
}

const SECTION_LABELS: Record<SectionId, { title: string; breadcrumb: string }> = {
  dashboard: {
    title: 'Overview',
    breadcrumb: 'TruthLens AI / Dashboard',
  },
  analyze: {
    title: 'AI Content Analysis',
    breadcrumb: 'TruthLens AI / Content Analysis',
  },
  simulator: {
    title: 'Misinformation Spread Simulator',
    breadcrumb: 'TruthLens AI / Spread Simulator',
  },
  awareness: {
    title: 'Deepfake & Media Literacy Guide',
    breadcrumb: 'TruthLens AI / Awareness',
  },
  quiz: {
    title: 'Media Literacy Quiz',
    breadcrumb: 'TruthLens AI / Quiz',
  },
};

export function TopBar({
  activeSection,
  onOpenMobileMenu,
  onQuickAnalyze,
}: TopBarProps) {
  const meta = SECTION_LABELS[activeSection];

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-800/90 bg-[#0B1120]/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-[#131C31] text-slate-200 hover:bg-slate-800 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <p className="truncate text-xs text-slate-400">{meta.breadcrumb}</p>
          <h1 className="truncate font-display text-base font-semibold tracking-tight text-slate-100 sm:text-lg">
            {meta.title}
          </h1>
        </div>
      </div>

      {activeSection !== 'analyze' && (
        <button
          type="button"
          onClick={onQuickAnalyze}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 whitespace-nowrap sm:text-sm"
        >
          <ScanSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Analyze Content</span>
        </button>
      )}
    </header>
  );
}
