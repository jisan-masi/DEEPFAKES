import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileText,
  ImagePlus,
  Info,
  RotateCcw,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { SAMPLE_PRESENTATION_ITEMS } from '../data/projectData';
import type { AnalysisResult, RiskLevel, SampleContentItem } from '../types';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface UploadedImageState {
  previewUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  base64Data: string;
  fileName: string;
}

function getRiskVisuals(level: RiskLevel) {
  switch (level) {
    case 'High':
      return {
        label: 'High Risk',
        icon: ShieldAlert,
        containerClass: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
        iconClass: 'text-rose-400',
        subtitle: 'Strong signs of manipulation, sensational framing, or unverified claims.',
      };
    case 'Medium':
      return {
        label: 'Medium Risk',
        icon: AlertTriangle,
        containerClass: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
        iconClass: 'text-amber-400',
        subtitle: 'Ambiguous context or partial red flags detected; verify before trusting.',
      };
    case 'Low':
      return {
        label: 'Low Risk',
        icon: ShieldCheck,
        containerClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
        iconClass: 'text-emerald-400',
        subtitle: 'Few obvious manipulation cues found, though independent checks still apply.',
      };
  }
}

export function ContentAnalysisView() {
  const [textInput, setTextInput] = useState('');
  const [uploadedImage, setUploadedImage] = useState<UploadedImageState | null>(null);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const readFileAsImageState = (file: File) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrorMessage('Please upload a JPG, PNG, or WebP image file.');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage('Image size must be 5 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = dataUrl.indexOf(',');
      if (commaIndex === -1) {
        setErrorMessage('Could not read the selected image file.');
        return;
      }

      const base64Data = dataUrl.slice(commaIndex + 1);
      setUploadedImage({
        previewUrl: dataUrl,
        mimeType: file.type as UploadedImageState['mimeType'],
        base64Data,
        fileName: file.name,
      });
      setErrorMessage(null);
      setActiveSampleId(null);
    };
    reader.onerror = () => {
      setErrorMessage('Failed to read image file. Please try another image.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readFileAsImageState(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      readFileAsImageState(file);
    }
  };

  const handleSelectSample = async (sample: SampleContentItem) => {
    setErrorMessage(null);
    setResult(null);
    setActiveSampleId(sample.id);
    setTextInput(sample.text);

    if (!sample.imageUrl) {
      setUploadedImage(null);
      return;
    }

    setIsLoadingSample(true);
    try {
      const response = await fetch(sample.imageUrl);
      if (!response.ok) {
        throw new Error('Could not load sample image.');
      }
      const blob = await response.blob();
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          const idx = dataUrl.indexOf(',');
          if (idx === -1) {
            reject(new Error('Invalid sample image encoding'));
            return;
          }
          resolve(dataUrl.slice(idx + 1));
        };
        reader.onerror = () => reject(new Error('Failed to decode sample image'));
        reader.readAsDataURL(blob);
      });

      setUploadedImage({
        previewUrl: sample.imageUrl,
        mimeType: sample.imageMimeType ?? 'image/jpeg',
        base64Data,
        fileName: `${sample.id}.jpg`,
      });
    } catch {
      setUploadedImage(null);
      setErrorMessage('Could not attach the sample image preview. Please upload an image manually.');
    } finally {
      setIsLoadingSample(false);
    }
  };

  const handleReset = () => {
    setTextInput('');
    setUploadedImage(null);
    setActiveSampleId(null);
    setErrorMessage(null);
    setResult(null);
  };

  const runAnalysis = async () => {
    const trimmedText = textInput.trim();
    if (!trimmedText && !uploadedImage) {
      setErrorMessage('Enter suspicious news/text or upload an image before running analysis.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setResult(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmedText || undefined,
          image: uploadedImage
            ? {
                mimeType: uploadedImage.mimeType,
                data: uploadedImage.base64Data,
              }
            : null,
        }),
      });

      const data = (await response.json()) as AnalysisResult & { error?: string };

      if (!response.ok) {
        throw new Error(data.error || 'Analysis request failed. Please try again.');
      }

      setResult(data);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Network error while contacting the analysis service.';
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runAnalysis();
  };

  const riskVisuals = result ? getRiskVisuals(result.riskLevel) : null;

  return (
    <div className="space-y-6">
      {/* Important AI Limitation Notice */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-blue-500/30 bg-blue-500/10 p-4 text-sm text-slate-200"
      >
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="font-semibold text-slate-100">
            Important limitation:
          </strong>{' '}
          AI analysis highlights suspicious language or visual patterns, but it{' '}
          <strong className="font-semibold text-slate-100">
            cannot guarantee whether content is real or fake
          </strong>
          . Always corroborate findings with trusted primary sources.
        </p>
      </div>

      {/* Presentation Samples Bar */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#131C31] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-100">
            College Presentation Samples
          </h2>
          <span className="text-xs text-slate-400">
            Click any preset to load sample text or image for live demonstration
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {SAMPLE_PRESENTATION_ITEMS.map((sample) => {
            const isSelected = activeSampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => void handleSelectSample(sample)}
                disabled={isLoading || isLoadingSample}
                className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:opacity-60 ${
                  isSelected
                    ? 'border-blue-500/60 bg-blue-600/15 text-slate-100'
                    : 'border-slate-800 bg-[#0E1629] text-slate-300 hover:border-slate-700 hover:bg-slate-800/70'
                }`}
              >
                <div>
                  <p className="text-xs font-medium text-blue-400">
                    {sample.category}
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-100">
                    {sample.title}
                  </p>
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  {sample.expectedCue}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Two-Column Analyzer Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Input Form */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#131C31] p-6 lg:col-span-6"
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-slate-100">
                Submit Content for Inspection
              </h2>
              {(textInput || uploadedImage || result) && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-slate-100 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {/* Text / News Input */}
            <div className="space-y-2">
              <label
                htmlFor="suspicious-text"
                className="flex items-center gap-2 text-sm font-medium text-slate-200"
              >
                <FileText className="h-4 w-4 text-blue-400" aria-hidden="true" />
                <span>Suspicious News Headline, Claim, or Context</span>
              </label>
              <textarea
                id="suspicious-text"
                rows={5}
                value={textInput}
                onChange={(e) => {
                  setTextInput(e.target.value);
                  setActiveSampleId(null);
                }}
                placeholder="Paste a viral social post, forwarded message, news headline, or caption describing an image..."
                className="w-full rounded-xl border border-slate-700/80 bg-[#0B1120] px-4 py-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Supports claims, captions, or short news excerpts</span>
                <span className="font-mono tabular-nums">
                  {textInput.length} / 8000
                </span>
              </div>
            </div>

            {/* Image Upload Dropzone */}
            <div className="space-y-2">
              <span className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <ImagePlus className="h-4 w-4 text-purple-400" aria-hidden="true" />
                <span>Image Upload (Optional)</span>
              </span>

              {uploadedImage ? (
                <div className="overflow-hidden rounded-xl border border-slate-700/80 bg-[#0B1120]">
                  <div className="relative aspect-4/3 max-h-60 w-full bg-slate-950">
                    <img
                      src={uploadedImage.previewUrl}
                      alt="Uploaded content preview"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-slate-800 px-4 py-2.5">
                    <span className="truncate font-mono text-xs text-slate-300">
                      {uploadedImage.fileName}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedImage(null);
                        setActiveSampleId(null);
                      }}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/15 whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-7 text-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
                    isDragging
                      ? 'border-blue-400 bg-blue-500/10'
                      : 'border-slate-700 bg-[#0B1120] hover:border-slate-500'
                  }`}
                >
                  <ImagePlus
                    className="h-7 w-7 text-slate-400"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm font-medium text-slate-200">
                    {isLoadingSample
                      ? 'Loading sample image...'
                      : 'Click to upload or drag an image here'}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    JPG, PNG, or WebP · Max 5 MB
                  </p>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          <div className="mt-6 border-t border-slate-800/80 pt-5">
            <button
              type="submit"
              disabled={isLoading || isLoadingSample || (!textInput.trim() && !uploadedImage)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <ScanSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{isLoading ? 'Analyzing Content...' : 'Analyze with Gemini AI'}</span>
            </button>
          </div>
        </form>

        {/* Right: Result / Loading / Empty / Error Panel */}
        <section
          aria-live="polite"
          className="flex flex-col rounded-2xl border border-slate-800/90 bg-[#131C31] p-6 lg:col-span-6"
        >
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Analysis Report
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
                <div className="space-y-2">
                  <p className="font-medium text-rose-100">
                    Analysis could not be completed
                  </p>
                  <p className="text-xs leading-relaxed text-rose-200/90 sm:text-sm">
                    {errorMessage}
                  </p>
                  <button
                    type="button"
                    onClick={() => void runAnalysis()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-100 hover:bg-rose-500/30"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Retry Analysis</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {isLoading && (
            <div className="mt-5 space-y-5 animate-pulse">
              <div className="h-20 rounded-xl bg-slate-800/70" />
              <div className="space-y-2.5">
                <div className="h-4 w-44 rounded bg-slate-800/70" />
                <div className="h-16 rounded-xl bg-slate-800/50" />
              </div>
              <div className="space-y-2.5">
                <div className="h-4 w-52 rounded bg-slate-800/70" />
                <div className="h-10 rounded-lg bg-slate-800/50" />
                <div className="h-10 rounded-lg bg-slate-800/50" />
                <div className="h-10 rounded-lg bg-slate-800/50" />
              </div>
            </div>
          )}

          {!isLoading && !result && !errorMessage && (
            <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#0E1629] px-6 py-14 text-center">
              <ScanSearch
                className="h-10 w-10 text-slate-500"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-medium text-slate-200">
                No analysis generated yet
              </p>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-400">
                Choose a presentation sample above or enter your own text or image on the
                left, then click <strong className="text-slate-300">Analyze with Gemini AI</strong>.
              </p>
            </div>
          )}

          {!isLoading && result && riskVisuals && (
            <div className="mt-5 space-y-6">
              {/* Qualitative Risk Tier */}
              {(() => {
                const RiskIcon = riskVisuals.icon;
                return (
                  <div
                    className={`rounded-xl border p-4 ${riskVisuals.containerClass}`}
                  >
                    <div className="flex items-start gap-3">
                      <RiskIcon
                        className={`mt-0.5 h-6 w-6 shrink-0 ${riskVisuals.iconClass}`}
                        aria-hidden="true"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="font-display text-base font-bold">
                            {riskVisuals.label}
                          </span>
                          <span aria-hidden="true" className="opacity-50">
                            ·
                          </span>
                          <span className="text-sm font-medium">
                            {result.summaryTitle}
                          </span>
                        </div>
                        <p className="mt-1 text-xs opacity-90">
                          {riskVisuals.subtitle}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Explanation */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-100">
                  Explanation
                </h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  {result.explanation}
                </p>
              </div>

              {/* Suspicious Characteristics */}
              <div className="space-y-2.5 border-t border-slate-800/80 pt-5">
                <h3 className="text-sm font-semibold text-slate-100">
                  Observed Characteristics
                </h3>
                <ul className="space-y-2">
                  {result.suspiciousCharacteristics.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-300"
                    >
                      <AlertTriangle
                        className="mt-1 h-4 w-4 shrink-0 text-purple-400"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Recommended Verification Steps */}
              <div className="space-y-2.5 border-t border-slate-800/80 pt-5">
                <h3 className="text-sm font-semibold text-slate-100">
                  Recommended Verification Steps
                </h3>
                <ul className="space-y-2">
                  {result.recommendedVerificationSteps.map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-300"
                    >
                      <CheckCircle2
                        className="mt-1 h-4 w-4 shrink-0 text-blue-400"
                        aria-hidden="true"
                      />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Inline Disclaimer Reminder */}
              <p className="border-t border-slate-800/80 pt-4 text-xs leading-relaxed text-slate-400">
                Reminder: This qualitative assessment is generated by AI for educational
                guidance and cannot prove whether media is authentic or fabricated.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
