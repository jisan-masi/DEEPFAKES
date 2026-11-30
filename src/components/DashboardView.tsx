import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckSquare,
  Network,
  ScanSearch,
  ShieldAlert,
} from 'lucide-react';
import { HERO_FORENSICS_IMAGE } from '../data/projectData';
import type { SectionId } from '../types';

interface DashboardViewProps {
  onNavigate: (section: SectionId) => void;
}

interface ModuleCardConfig {
  id: SectionId;
  number: string;
  title: string;
  description: string;
  meta: string;
  actionLabel: string;
  accent: 'blue' | 'purple';
  icon: typeof ScanSearch;
}

const MODULE_CARDS: ModuleCardConfig[] = [
  {
    id: 'analyze',
    number: '01',
    title: 'Content Analysis',
    description:
      'Upload a suspicious image or paste a viral news claim. Gemini inspects linguistic red flags, visual inconsistencies, and suggests verification steps.',
    meta: 'Text & Multimodal · Guided Risk Tiers',
    actionLabel: 'Open Analyzer',
    accent: 'blue',
    icon: ScanSearch,
  },
  {
    id: 'simulator',
    number: '02',
    title: 'Misinformation Simulator',
    description:
      'Watch how a single fabricated claim travels from creation to algorithmic amplification, peer belief, and real-world impact across connected users.',
    meta: '4 Interactive Stages · Illustrative Graph',
    actionLabel: 'Launch Simulator',
    accent: 'purple',
    icon: Network,
  },
  {
    id: 'awareness',
    number: '03',
    title: 'Awareness',
    description:
      'Explore six interactive learning modules covering deepfake types, misinformation vs. disinformation, multi-sector risks, and verification checklists.',
    meta: '6 Core Topics · Interactive Checklists',
    actionLabel: 'Explore Topics',
    accent: 'blue',
    icon: BookOpen,
  },
  {
    id: 'quiz',
    number: '04',
    title: 'Quiz',
    description:
      'Test your ability to spot manipulated visuals, emotional framing, and viral traps across five multiple-choice questions with instant explanations.',
    meta: '5 Questions · Instant Score Review',
    actionLabel: 'Start Quiz',
    accent: 'purple',
    icon: CheckSquare,
  },
];

export function DashboardView({ onNavigate }: DashboardViewProps) {
  const [heroImageError, setHeroImageError] = useState(false);

  return (
    <div className="space-y-8">
      {/* Hero Introduction */}
      <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#131C31]">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-blue-300">
                <span>TruthLens AI</span>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="text-slate-300">
                  Deepfake &amp; Misinformation Awareness
                </span>
              </div>

              <h2 className="max-w-2xl font-display text-2xl font-bold tracking-tight text-slate-50 text-balance sm:text-3xl lg:text-4xl">
                Investigate synthetic media and understand how false claims spread online.
              </h2>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Modern generative AI makes it effortless to fabricate realistic faces,
                cloned voices, and misleading news stories. TruthLens AI helps students
                and everyday readers inspect suspicious text or images, simulate viral
                propagation, and practice verification habits before sharing.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('analyze')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 whitespace-nowrap"
              >
                <ScanSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Analyze Content</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('simulator')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-5 py-2.5 text-sm font-medium text-slate-100 transition-colors duration-150 hover:border-purple-500/50 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 whitespace-nowrap"
              >
                <Network className="h-4 w-4 shrink-0 text-purple-400" aria-hidden="true" />
                <span>Run Spread Simulator</span>
              </button>
            </div>
          </div>

          <div className="relative min-h-[220px] border-t border-slate-800/80 bg-[#0B1120] lg:col-span-5 lg:border-t-0 lg:border-l">
            {!heroImageError ? (
              <>
                <img
                  src={HERO_FORENSICS_IMAGE}
                  alt="Optical glass lens inspecting a digital pixel verification grid"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImageError(true)}
                  className="h-full w-full object-cover lg:h-full"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/90 via-[#0B1120]/25 to-transparent"
                  aria-hidden="true"
                />
              </>
            ) : (
              <div className="flex h-full min-h-[220px] items-center justify-center bg-[#0E1629] p-6">
                <ShieldAlert className="h-12 w-12 text-blue-400/70" aria-hidden="true" />
              </div>
            )}

            <div className="absolute inset-x-0 bottom-0 p-5">
              <p className="text-xs font-medium text-slate-200">
                First-Year Engineering Awareness Workbench
              </p>
              <p className="mt-1 text-xs text-slate-400">
                AI tools highlight patterns &amp; cues — human verification confirms facts.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Four Module Navigation Cards */}
      <section aria-labelledby="modules-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3
            id="modules-heading"
            className="font-display text-lg font-semibold tracking-tight text-slate-100 sm:text-xl"
          >
            Interactive Modules
          </h3>
          <p className="text-xs text-slate-400 sm:text-sm">
            Select a module to begin your demonstration
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {MODULE_CARDS.map((card) => {
            const Icon = card.icon;
            const iconStyles =
              card.accent === 'blue'
                ? 'bg-blue-500/15 text-blue-400 ring-blue-500/30'
                : 'bg-purple-500/15 text-purple-400 ring-purple-500/30';
            const hoverBorder =
              card.accent === 'blue'
                ? 'hover:border-blue-500/50'
                : 'hover:border-purple-500/50';
            const linkColor =
              card.accent === 'blue'
                ? 'text-blue-400 group-hover:text-blue-300'
                : 'text-purple-400 group-hover:text-purple-300';

            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onNavigate(card.id)}
                className={`group flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#131C31] p-6 text-left transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#17223B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${hoverBorder}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${iconStyles}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {card.number}
                    </span>
                  </div>

                  <h4 className="mt-5 font-display text-lg font-semibold tracking-tight text-slate-100">
                    {card.title}
                  </h4>

                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {card.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-800/70 pt-4">
                  <span className="text-xs text-slate-400">{card.meta}</span>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 text-sm font-medium whitespace-nowrap ${linkColor}`}
                  >
                    <span>{card.actionLabel}</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
