import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Network,
  ScanSearch,
  SearchCheck,
  ShieldAlert,
} from 'lucide-react';
import { HERO_FORENSICS_IMAGE } from '../data/projectData';
import type { SectionId } from '../types';

interface DashboardViewProps {
  onNavigate: (section: SectionId) => void;
  onQuickInspectText: (text: string) => void;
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
    title: 'Content Analysis & Forensics',
    description:
      'Inspect photos, audio voice notes, video clips, or forwarded claims with Gemini multimodal analysis, pixel edge/noise maps, 3x zoom, and EXIF checks.',
    meta: 'Image, Audio, Video & Text · Pixel Forensics',
    actionLabel: 'Open Inspector',
    accent: 'blue',
    icon: ScanSearch,
  },
  {
    id: 'factcheck',
    number: '02',
    title: 'Link & Fact Checker',
    description:
      'Check suspicious URLs for phishing or shortener red flags and cross-reference headlines against live public web reporting and cited sources.',
    meta: 'Domain Health · Live Web Search Sources',
    actionLabel: 'Check a Link',
    accent: 'purple',
    icon: SearchCheck,
  },
  {
    id: 'simulator',
    number: '03',
    title: 'Misinformation Simulator',
    description:
      'Compare how unverified outrage posts, bot-amplified campaigns, and pause-before-sharing habits change spread across four network stages.',
    meta: '3 Scenarios · Illustrative Network Graph',
    actionLabel: 'Run Simulator',
    accent: 'blue',
    icon: Network,
  },
];

export function DashboardView({
  onNavigate,
  onQuickInspectText,
}: DashboardViewProps) {
  const [heroImageError, setHeroImageError] = useState(false);
  const [quickClaim, setQuickClaim] = useState('');

  const handleQuickSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickClaim.trim();
    if (trimmed) {
      onQuickInspectText(trimmed);
    } else {
      onNavigate('analyze');
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero & Instant Quick-Check Bar */}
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
                  Deepfake &amp; Misinformation Verification
                </span>
              </div>

              <h2 className="max-w-2xl font-display text-2xl font-bold tracking-tight text-slate-50 text-balance sm:text-3xl lg:text-4xl">
                Verify suspicious media, voice clips, links, and viral claims before you share.
              </h2>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Paste a forwarded headline or upload an image, audio note, or video clip
                to inspect manipulation cues, check EXIF &amp; pixel artifacts, and verify
                links against public web reporting.
              </p>
            </div>

            <form onSubmit={handleQuickSubmit} className="mt-6 space-y-3">
              <label htmlFor="quick-verify-input" className="sr-only">
                Paste a suspicious claim or headline to inspect
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  id="quick-verify-input"
                  type="text"
                  value={quickClaim}
                  onChange={(e) => setQuickClaim(e.target.value)}
                  placeholder="Paste a suspicious headline, claim, or WhatsApp forward..."
                  className="min-w-0 flex-1 rounded-xl border border-slate-700/80 bg-[#0B1120] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 whitespace-nowrap"
                >
                  <ScanSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{quickClaim.trim() ? 'Inspect Claim' : 'Upload Media'}</span>
                </button>
              </div>
              <p className="text-xs text-slate-400">
                Supports text claims plus JPG, PNG, WebP, MP3, WAV, MP4, and WebM files inside the Inspector.
              </p>
            </form>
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
                Multimodal Forensics &amp; Live Link Verification
              </p>
              <p className="mt-1 text-xs text-slate-400">
                AI highlights red flags and cues — independent source verification confirms truth.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Three Functional Tools */}
      <section aria-labelledby="modules-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3
            id="modules-heading"
            className="font-display text-lg font-semibold tracking-tight text-slate-100 sm:text-xl"
          >
            Verification Tools
          </h3>
          <p className="text-xs text-slate-400 sm:text-sm">
            Analyze media, verify links, and trace viral misinformation spread
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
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
