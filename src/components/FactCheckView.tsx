import { useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Globe,
  HelpCircle,
  Info,
  Link2,
  Lock,
  RotateCcw,
  SearchCheck,
  ShieldAlert,
  Unlock,
  WifiOff,
} from 'lucide-react';
import {
  buildOfflineFactCheckResult,
  FACT_CHECK_PRESETS,
} from '../data/projectData';
import type { FactCheckPreset, FactCheckResult, FactVerdict } from '../types';

interface FactCheckViewProps {
  offlineDemoMode: boolean;
  onToggleOfflineDemo: (enabled: boolean) => void;
}

function getVerdictVisuals(verdict: FactVerdict) {
  switch (verdict) {
    case 'Supported':
      return {
        label: 'Supported by Web Sources',
        icon: CheckCircle2,
        containerClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
        iconClass: 'text-emerald-400',
      };
    case 'Disputed':
      return {
        label: 'Disputed / Contradicted',
        icon: ShieldAlert,
        containerClass: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
        iconClass: 'text-rose-400',
      };
    case 'Suspicious Link':
      return {
        label: 'Suspicious Link Detected',
        icon: AlertTriangle,
        containerClass: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
        iconClass: 'text-rose-400',
      };
    case 'Unverified':
      return {
        label: 'Unverified / Mixed Evidence',
        icon: HelpCircle,
        containerClass: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
        iconClass: 'text-amber-400',
      };
  }
}

export function FactCheckView({
  offlineDemoMode,
  onToggleOfflineDemo,
}: FactCheckViewProps) {
  const [urlInput, setUrlInput] = useState('');
  const [claimInput, setClaimInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isQuotaError, setIsQuotaError] = useState(false);
  const [result, setResult] = useState<FactCheckResult | null>(null);

  const isSubmittingRef = useRef(false);

  const runOfflineDemoCheck = (cleanUrl: string, cleanClaim: string) => {
    setErrorMessage(null);
    setIsQuotaError(false);
    setResult(buildOfflineFactCheckResult(cleanUrl, cleanClaim));
  };

  const runFactCheck = async (
    overrideUrl?: string,
    overrideClaim?: string,
    forceOffline = false,
  ) => {
    if (isSubmittingRef.current) return;

    const cleanUrl = (overrideUrl ?? urlInput).trim();
    const cleanClaim = (overrideClaim ?? claimInput).trim();

    if (!cleanUrl && !cleanClaim) {
      setErrorMessage('Enter a news URL, social link, or claim to verify.');
      setIsQuotaError(false);
      return;
    }

    if (offlineDemoMode || forceOffline) {
      runOfflineDemoCheck(cleanUrl, cleanClaim);
      return;
    }

    isSubmittingRef.current = true;
    setIsLoading(true);
    setErrorMessage(null);
    setIsQuotaError(false);
    setResult(null);

    try {
      const response = await fetch('/api/fact-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: cleanUrl || undefined,
          claim: cleanClaim || undefined,
        }),
      });

      const data = (await response.json()) as FactCheckResult & {
        error?: string;
        code?: string;
      };
      if (!response.ok) {
        if (response.status === 429 || data.code === 'QUOTA_EXHAUSTED') {
          setIsQuotaError(true);
        }
        throw new Error(data.error || 'Verification failed. Please try again.');
      }

      setResult({ ...data, isOfflineDemo: false });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Network error while verifying link and sources.',
      );
    } finally {
      isSubmittingRef.current = false;
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runFactCheck();
  };

  const handleApplyPreset = (preset: FactCheckPreset) => {
    if (isLoading) return;
    setUrlInput(preset.url);
    setClaimInput(preset.claim);
    setErrorMessage(null);
    setIsQuotaError(false);
    setResult(null);
  };

  const handleReset = () => {
    if (isLoading) return;
    setUrlInput('');
    setClaimInput('');
    setErrorMessage(null);
    setIsQuotaError(false);
    setResult(null);
  };

  const handleSwitchToOfflineDemo = () => {
    onToggleOfflineDemo(true);
    setErrorMessage(null);
    setIsQuotaError(false);
    if (urlInput.trim() || claimInput.trim()) {
      runOfflineDemoCheck(urlInput.trim(), claimInput.trim());
    }
  };

  const verdictVisuals = result ? getVerdictVisuals(result.verdict) : null;

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-500/30 bg-blue-500/10 p-4 text-sm text-slate-200"
      >
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" aria-hidden="true" />
          <p className="leading-relaxed">
            Paste any article link, shortened URL, or viral claim to inspect domain safety
            signals and cross-check what credible public web sources report.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onToggleOfflineDemo(!offlineDemoMode)}
          disabled={isLoading}
          aria-pressed={offlineDemoMode}
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-50 ${
            offlineDemoMode
              ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
              : 'border-slate-700 bg-[#0E1629] text-slate-200 hover:border-slate-600'
          }`}
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{offlineDemoMode ? 'Offline Demo Mode: On' : 'Offline Demo Mode: Off'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#131C31] p-6 lg:col-span-5"
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-slate-100">
                Verify Link or Claim
              </h2>
              {(urlInput || claimInput || result) && (
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-50 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="factcheck-url"
                className="flex items-center gap-2 text-sm font-medium text-slate-200"
              >
                <Link2 className="h-4 w-4 text-purple-400" aria-hidden="true" />
                <span>Article or Suspicious Link (Optional)</span>
              </label>
              <input
                id="factcheck-url"
                type="url"
                value={urlInput}
                disabled={isLoading}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/news-story"
                className="w-full rounded-xl border border-slate-700/80 bg-[#0B1120] px-4 py-2.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none disabled:opacity-70 sm:text-sm"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="factcheck-claim"
                className="flex items-center gap-2 text-sm font-medium text-slate-200"
              >
                <Globe className="h-4 w-4 text-blue-400" aria-hidden="true" />
                <span>Claim or Headline to Cross-Check</span>
              </label>
              <textarea
                id="factcheck-claim"
                rows={4}
                value={claimInput}
                disabled={isLoading}
                onChange={(e) => setClaimInput(e.target.value)}
                placeholder="Paste a headline, rumor, or statement to check against live web reporting..."
                className="w-full rounded-xl border border-slate-700/80 bg-[#0B1120] px-4 py-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none disabled:opacity-70"
              />
            </div>

            <div className="space-y-2 border-t border-slate-800/80 pt-4">
              <p className="text-xs font-medium text-slate-400">Try Quick Examples</p>
              <div className="flex flex-wrap gap-2">
                {FACT_CHECK_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleApplyPreset(preset)}
                    className="rounded-lg border border-slate-700/80 bg-[#0E1629] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-blue-500/50 hover:bg-slate-800 disabled:opacity-50"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-800/80 pt-5">
            <button
              type="submit"
              disabled={isLoading || (!urlInput.trim() && !claimInput.trim())}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <SearchCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {isLoading
                  ? 'Checking Sources with Gemini Flash...'
                  : offlineDemoMode
                    ? 'Show Offline Demo Result'
                    : 'Verify Link & Claims'}
              </span>
            </button>
          </div>
        </form>

        {/* Results Panel */}
        <section
          aria-live="polite"
          className="flex flex-col rounded-2xl border border-slate-800/90 bg-[#131C31] p-6 lg:col-span-7"
        >
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Verification Results
          </h2>

          {errorMessage && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-rose-400"
                  aria-hidden="true"
                />
                <div className="space-y-3">
                  <div className="space-y-1">
                    <p className="font-medium text-rose-100">
                      {isQuotaError ? 'API Quota Limit Reached' : 'Verification failed'}
                    </p>
                    <p className="text-xs leading-relaxed text-rose-200/90 sm:text-sm">
                      {errorMessage}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void runFactCheck()}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-100 hover:bg-rose-500/30 disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Retry Live Check</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSwitchToOfflineDemo}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/50 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25"
                    >
                      <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Switch to Offline Demo Mode</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {isLoading && (
            <div className="mt-5 space-y-5 animate-pulse">
              <div className="h-18 rounded-xl bg-slate-800/70" />
              <div className="h-24 rounded-xl bg-slate-800/50" />
              <div className="space-y-2">
                <div className="h-9 rounded-lg bg-slate-800/50" />
                <div className="h-9 rounded-lg bg-slate-800/50" />
              </div>
            </div>
          )}

          {!isLoading && !result && !errorMessage && (
            <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#0E1629] px-6 py-14 text-center">
              <SearchCheck className="h-10 w-10 text-slate-500" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-slate-200">
                No link or claim checked yet
              </p>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-400">
                Enter a URL or claim on the left to inspect link safety and{' '}
                {offlineDemoMode
                  ? 'view a predefined demonstration result.'
                  : 'retrieve corroborating web reporting.'}
              </p>
            </div>
          )}

          {!isLoading && result && verdictVisuals && (
            <div className="mt-5 space-y-6">
              {result.isOfflineDemo && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                  <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                  <p className="leading-relaxed">
                    <strong className="font-semibold text-amber-100">
                      Demonstration Result (Offline Mode):
                    </strong>{' '}
                    Predefined sample output and local URL check — not live AI web verification.
                  </p>
                </div>
              )}

              {(() => {
                const VerdictIcon = verdictVisuals.icon;
                return (
                  <div
                    className={`rounded-xl border p-4 ${verdictVisuals.containerClass}`}
                  >
                    <div className="flex items-start gap-3">
                      <VerdictIcon
                        className={`mt-0.5 h-6 w-6 shrink-0 ${verdictVisuals.iconClass}`}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-display text-base font-bold">
                          {verdictVisuals.label}
                        </p>
                        <p className="mt-0.5 text-sm font-medium opacity-95">
                          {result.headline}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Domain & Link Safety Diagnostics */}
              {result.linkDiagnostic && (
                <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0E1629] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono text-xs text-slate-200">
                      {result.linkDiagnostic.isHttps ? (
                        <Lock className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      ) : (
                        <Unlock className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                      )}
                      <span>{result.linkDiagnostic.hostname}</span>
                    </div>
                    <span className="text-xs text-slate-400">
                      {result.linkDiagnostic.isHttps ? 'HTTPS Encrypted' : 'Unencrypted HTTP'}
                    </span>
                  </div>

                  {result.linkDiagnostic.warnings.length > 0 ? (
                    <ul className="space-y-1.5 border-t border-slate-800 pt-2.5">
                      {result.linkDiagnostic.warnings.map((w, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-xs leading-relaxed text-amber-300"
                        >
                          <AlertTriangle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{w}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-emerald-300">
                      No structural URL red flags detected (standard HTTPS domain).
                    </p>
                  )}
                </div>
              )}

              {/* Evidence Summary */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-100">
                  Web Evidence Summary
                </h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  {result.summary}
                </p>
              </div>

              {result.keyFindings.length > 0 && (
                <div className="space-y-2 border-t border-slate-800/80 pt-5">
                  <h3 className="text-sm font-semibold text-slate-100">
                    Key Findings
                  </h3>
                  <ul className="space-y-2">
                    {result.keyFindings.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-300"
                      >
                        <CheckCircle2
                          className="mt-1 h-4 w-4 shrink-0 text-blue-400"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Grounded Web Sources */}
              <div className="space-y-2.5 border-t border-slate-800/80 pt-5">
                <h3 className="text-sm font-semibold text-slate-100">
                  Reference Sources
                </h3>
                {result.sources.length > 0 ? (
                  <ul className="space-y-2">
                    {result.sources.map((src, i) => (
                      <li key={i}>
                        <a
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-xs font-medium text-blue-400 hover:text-blue-300 hover:underline sm:text-sm"
                        >
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{src.title}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-400">
                    No direct external source pages were returned for this query. Search reputable news outlets independently to confirm.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
