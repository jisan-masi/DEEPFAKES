import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type MouseEvent,
} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileAudio,
  FileText,
  FileVideo,
  Globe,
  History,
  Info,
  Layers,
  RotateCcw,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  WifiOff,
  ZoomIn,
} from 'lucide-react';
import {
  buildOfflineAnalysisFallback,
  OFFLINE_ANALYSIS_RESULTS,
  SAMPLE_PRESENTATION_ITEMS,
} from '../data/projectData';
import type {
  AnalysisResult,
  HistoryEntry,
  MediaKind,
  RiskLevel,
  SampleContentItem,
} from '../types';
import {
  formatBytes,
  inspectImageMetadata,
  renderForensicCanvas,
  type ForensicFilterMode,
  type ImageMetadataSummary,
} from '../utils/imageForensics';

const MAX_FILE_SIZE_BYTES = 12 * 1024 * 1024;
const HISTORY_STORAGE_KEY = 'truthlens_recent_checks_v1';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
  'video/mp4',
  'video/webm',
]);

interface UploadedMediaState {
  kind: MediaKind;
  previewUrl: string;
  mimeType: string;
  base64Data: string;
  fileName: string;
  fileSizeBytes: number;
}

interface ContentAnalysisViewProps {
  pendingQuickText?: string | null;
  onConsumedQuickText?: () => void;
  offlineDemoMode: boolean;
  onToggleOfflineDemo: (enabled: boolean) => void;
}

function getRiskVisuals(level: RiskLevel) {
  switch (level) {
    case 'High':
      return {
        label: 'High Risk',
        icon: ShieldAlert,
        containerClass: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
        iconClass: 'text-rose-400',
        subtitle: 'Strong signs of manipulation, deceptive framing, or unverified claims.',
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

function loadSavedHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

function saveHistory(entries: HistoryEntry[]) {
  try {
    window.localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(entries.slice(0, 8)),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function ContentAnalysisView({
  pendingQuickText,
  onConsumedQuickText,
  offlineDemoMode,
  onToggleOfflineDemo,
}: ContentAnalysisViewProps) {
  const [textInput, setTextInput] = useState('');
  const [verifyWithWeb, setVerifyWithWeb] = useState(false);
  const [activeExampleId, setActiveExampleId] = useState<string | null>(null);
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMediaState | null>(null);
  const [imageMetadata, setImageMetadata] = useState<ImageMetadataSummary | null>(null);
  const [forensicMode, setForensicMode] = useState<ForensicFilterMode>('original');
  const [forensicUrls, setForensicUrls] = useState<{ edges?: string; noise?: string }>({});
  const [zoomLevel, setZoomLevel] = useState<1 | 2 | 3>(1);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isQuotaError, setIsQuotaError] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadSavedHistory());

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isSubmittingRef = useRef(false);
  const lastQuickTextRef = useRef<string | null>(null);

  const recordHistory = (targetText: string, data: AnalysisResult) => {
    if (data.isOfflineDemo) return;
    const previewLabel = targetText
      ? targetText.slice(0, 88) + (targetText.length > 88 ? '...' : '')
      : uploadedMedia?.fileName || 'Uploaded media file';

    const newEntry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
      inputPreview: previewLabel,
      mediaKind: uploadedMedia?.kind,
      result: data,
    };

    setHistory((prev) => {
      const updated = [newEntry, ...prev].slice(0, 8);
      saveHistory(updated);
      return updated;
    });
  };

  const runOfflineDemoAnalysis = (targetText: string, exampleId: string | null) => {
    const presetResult = exampleId ? OFFLINE_ANALYSIS_RESULTS[exampleId] : null;
    const demoData =
      presetResult ??
      buildOfflineAnalysisFallback(
        targetText,
        Boolean(uploadedMedia),
        uploadedMedia?.kind,
      );

    setErrorMessage(null);
    setIsQuotaError(false);
    setResult({ ...demoData, isOfflineDemo: true });
  };

  const runAnalysis = async (overrideText?: string, forceOffline = false) => {
    if (isSubmittingRef.current) return;

    const targetText = (overrideText ?? textInput).trim();
    if (!targetText && !uploadedMedia) {
      setErrorMessage(
        'Enter suspicious text/URLs or upload an image, audio, or video file to inspect.',
      );
      setIsQuotaError(false);
      return;
    }

    if (offlineDemoMode || forceOffline) {
      runOfflineDemoAnalysis(targetText, activeExampleId);
      return;
    }

    isSubmittingRef.current = true;
    setIsLoading(true);
    setErrorMessage(null);
    setIsQuotaError(false);
    setResult(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: targetText || undefined,
          verifyWithWeb,
          media: uploadedMedia
            ? {
                mimeType: uploadedMedia.mimeType,
                data: uploadedMedia.base64Data,
              }
            : null,
        }),
      });

      const data = (await response.json()) as AnalysisResult & {
        error?: string;
        code?: string;
      };

      if (!response.ok) {
        if (response.status === 429 || data.code === 'QUOTA_EXHAUSTED') {
          setIsQuotaError(true);
        }
        throw new Error(data.error || 'Inspection request failed. Please try again.');
      }

      setResult({ ...data, isOfflineDemo: false });
      recordHistory(targetText, data);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Network error while contacting the analysis service.';
      setErrorMessage(message);
    } finally {
      isSubmittingRef.current = false;
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (pendingQuickText && pendingQuickText.trim()) {
      const clean = pendingQuickText.trim();
      if (lastQuickTextRef.current === clean) {
        onConsumedQuickText?.();
        return;
      }
      lastQuickTextRef.current = clean;
      setTextInput(clean);
      setActiveExampleId(null);
      setUploadedMedia(null);
      setImageMetadata(null);
      onConsumedQuickText?.();
      void runAnalysis(clean);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuickText]);

  const clearMediaState = () => {
    setUploadedMedia(null);
    setImageMetadata(null);
    setForensicMode('original');
    setForensicUrls({});
    setZoomLevel(1);
  };

  const processSelectedFile = async (file: File) => {
    if (isLoading) return;
    const normalizedType = file.type || '';
    if (!ALLOWED_MIME_TYPES.has(normalizedType)) {
      setErrorMessage(
        'Unsupported format. Upload JPG, PNG, WebP images, MP3/WAV/OGG/M4A audio, or MP4/WebM video.',
      );
      setIsQuotaError(false);
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage('File exceeds the 12 MB limit. Please upload a smaller file.');
      setIsQuotaError(false);
      return;
    }

    const kind: MediaKind = normalizedType.startsWith('audio/')
      ? 'audio'
      : normalizedType.startsWith('video/')
        ? 'video'
        : 'image';

    try {
      const arrayBuffer = await file.arrayBuffer();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => reject(new Error('File read error'));
        reader.readAsDataURL(file);
      });

      const commaIndex = dataUrl.indexOf(',');
      if (commaIndex === -1) {
        setErrorMessage('Could not read the selected file.');
        return;
      }

      const base64Data = dataUrl.slice(commaIndex + 1);
      setActiveExampleId(null);
      setForensicMode('original');
      setForensicUrls({});
      setZoomLevel(1);
      setErrorMessage(null);
      setIsQuotaError(false);

      setUploadedMedia({
        kind,
        previewUrl: dataUrl,
        mimeType: normalizedType,
        base64Data,
        fileName: file.name,
        fileSizeBytes: file.size,
      });

      if (kind === 'image') {
        const meta = await inspectImageMetadata(
          dataUrl,
          normalizedType,
          file.size,
          arrayBuffer,
        );
        setImageMetadata(meta);
      } else {
        setImageMetadata(null);
      }
    } catch {
      setErrorMessage('Failed to read the uploaded file. Please try another file.');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processSelectedFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processSelectedFile(file);
    }
  };

  const handleSelectForensicMode = async (mode: ForensicFilterMode) => {
    setForensicMode(mode);
    if (mode === 'original' || !uploadedMedia || uploadedMedia.kind !== 'image') return;
    if (forensicUrls[mode]) return;

    try {
      const filteredDataUrl = await renderForensicCanvas(uploadedMedia.previewUrl, mode);
      setForensicUrls((prev) => ({ ...prev, [mode]: filteredDataUrl }));
    } catch {
      setForensicMode('original');
    }
  };

  const handleImageMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (zoomLevel === 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const handleLoadExample = async (sample: SampleContentItem) => {
    if (isLoading || isLoadingSample) return;

    setErrorMessage(null);
    setIsQuotaError(false);
    setResult(null);
    setActiveExampleId(sample.id);
    setTextInput(sample.text);

    if (!sample.imageUrl) {
      clearMediaState();
      return;
    }

    setIsLoadingSample(true);
    try {
      const response = await fetch(sample.imageUrl);
      if (!response.ok) throw new Error('Could not fetch example image');
      const blob = await response.blob();
      const buffer = await blob.arrayBuffer();
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          const idx = dataUrl.indexOf(',');
          if (idx === -1) reject(new Error('Invalid encoding'));
          else resolve(dataUrl.slice(idx + 1));
        };
        reader.onerror = () => reject(new Error('Read error'));
        reader.readAsDataURL(blob);
      });

      const mimeType = sample.imageMimeType ?? 'image/jpeg';
      setForensicMode('original');
      setForensicUrls({});
      setZoomLevel(1);
      setUploadedMedia({
        kind: 'image',
        previewUrl: sample.imageUrl,
        mimeType,
        base64Data,
        fileName: `${sample.id}.jpg`,
        fileSizeBytes: blob.size,
      });

      const meta = await inspectImageMetadata(sample.imageUrl, mimeType, blob.size, buffer);
      setImageMetadata(meta);
    } catch {
      clearMediaState();
      setErrorMessage('Could not load example image. Please upload a file directly.');
    } finally {
      setIsLoadingSample(false);
    }
  };

  const handleReset = () => {
    if (isLoading) return;
    setTextInput('');
    setActiveExampleId(null);
    clearMediaState();
    setErrorMessage(null);
    setIsQuotaError(false);
    setResult(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runAnalysis();
  };

  const handleSwitchToOfflineDemo = () => {
    onToggleOfflineDemo(true);
    setErrorMessage(null);
    setIsQuotaError(false);
    if (textInput.trim() || uploadedMedia) {
      runOfflineDemoAnalysis(textInput.trim(), activeExampleId);
    }
  };

  const riskVisuals = result ? getRiskVisuals(result.riskLevel) : null;
  const activeImageSrc =
    uploadedMedia?.kind === 'image'
      ? forensicMode === 'original'
        ? uploadedMedia.previewUrl
        : forensicUrls[forensicMode] || uploadedMedia.previewUrl
      : '';

  return (
    <div className="space-y-6">
      {/* Verification Notice + Offline Demo Mode Toggle */}
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-500/30 bg-blue-500/10 p-4 text-sm text-slate-200"
      >
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="font-semibold text-slate-100">
              Verification notice:
            </strong>{' '}
            AI analysis highlights suspicious language and visual/audio cues, but it{' '}
            <strong className="font-semibold text-slate-100">
              cannot guarantee whether content is real or fake
            </strong>
            .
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

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Input + Client-Side Pixel Forensics */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#131C31] p-6 lg:col-span-6"
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-slate-100">
                Inspect Text or Media
              </h2>
              {(textInput || uploadedMedia || result) && (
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

            {/* Text / URL / Claim Input */}
            <div className="space-y-2">
              <label
                htmlFor="suspicious-text"
                className="flex items-center gap-2 text-sm font-medium text-slate-200"
              >
                <FileText className="h-4 w-4 text-blue-400" aria-hidden="true" />
                <span>Claim, Headline, Caption, or Forwarded Message</span>
              </label>
              <textarea
                id="suspicious-text"
                rows={4}
                value={textInput}
                disabled={isLoading}
                onChange={(e) => {
                  setTextInput(e.target.value);
                  setActiveExampleId(null);
                }}
                placeholder="Paste suspicious text, a viral claim, or context describing a photo/audio/video clip..."
                className="w-full rounded-xl border border-slate-700/80 bg-[#0B1120] px-4 py-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none disabled:opacity-70"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300">
                  <input
                    type="checkbox"
                    checked={verifyWithWeb}
                    disabled={isLoading || offlineDemoMode}
                    onChange={(e) => setVerifyWithWeb(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-600 bg-[#0B1120] text-blue-500 focus:ring-blue-500"
                  />
                  <Globe className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
                  <span>Also cross-check via web search (uses extra quota)</span>
                </label>
                <span className="font-mono tabular-nums">
                  {textInput.length} / 8000
                </span>
              </div>
            </div>

            {/* Multimodal Upload Dropzone */}
            <div className="space-y-3">
              <span className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <Upload className="h-4 w-4 text-purple-400" aria-hidden="true" />
                <span>Upload Image, Audio, or Video (Optional)</span>
              </span>

              {uploadedMedia ? (
                <div className="space-y-3 rounded-xl border border-slate-700/80 bg-[#0B1120] p-3">
                  {uploadedMedia.kind === 'image' && (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                        <div className="flex items-center gap-1 rounded-lg bg-[#131C31] p-1">
                          {(
                            [
                              { id: 'original', label: 'Original', icon: Eye },
                              { id: 'edges', label: 'Edge Map', icon: Layers },
                              { id: 'noise', label: 'Noise Map', icon: ScanSearch },
                            ] as const
                          ).map((tab) => {
                            const Icon = tab.icon;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                onClick={() => void handleSelectForensicMode(tab.id)}
                                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                                  forensicMode === tab.id
                                    ? 'bg-blue-600 text-white'
                                    : 'text-slate-300 hover:text-white'
                                }`}
                              >
                                <Icon className="h-3 w-3" aria-hidden="true" />
                                <span>{tab.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-1 rounded-lg bg-[#131C31] p-1">
                          <ZoomIn className="ml-1.5 h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          {([1, 2, 3] as const).map((z) => (
                            <button
                              key={z}
                              type="button"
                              onClick={() => setZoomLevel(z)}
                              className={`rounded-md px-2 py-0.5 font-mono text-xs tabular-nums ${
                                zoomLevel === z
                                  ? 'bg-purple-600 text-white'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {z}x
                            </button>
                          ))}
                        </div>
                      </div>

                      <div
                        onMouseMove={handleImageMouseMove}
                        className={`relative aspect-4/3 max-h-64 w-full overflow-hidden rounded-lg bg-slate-950 ${
                          zoomLevel > 1 ? 'cursor-crosshair' : ''
                        }`}
                      >
                        <img
                          src={activeImageSrc}
                          alt="Uploaded media forensic preview"
                          referrerPolicy="no-referrer"
                          style={{
                            transform: `scale(${zoomLevel})`,
                            transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                          }}
                          className="h-full w-full object-contain transition-transform duration-100"
                        />
                      </div>

                      {forensicMode !== 'original' && (
                        <p className="text-xs text-slate-400">
                          {forensicMode === 'edges'
                            ? 'Edge Map highlights sharp boundaries, pasted cutouts, and unnatural smoothness.'
                            : 'Noise Map amplifies high-frequency texture differences across compressed or edited regions.'}
                        </p>
                      )}

                      {imageMetadata && (
                        <div className="space-y-1.5 rounded-lg border border-slate-800 bg-[#131C31] p-3 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-slate-300 tabular-nums">
                            <span>
                              {imageMetadata.width} × {imageMetadata.height}px
                            </span>
                            <span>{formatBytes(imageMetadata.fileSizeBytes)}</span>
                            <span>
                              {imageMetadata.hasExifHeader ? 'EXIF Present' : 'No EXIF Header'}
                            </span>
                          </div>
                          <p className="leading-relaxed text-slate-400">
                            {imageMetadata.note}
                          </p>
                        </div>
                      )}
                    </>
                  )}

                  {uploadedMedia.kind === 'audio' && (
                    <div className="space-y-3 p-2">
                      <div className="flex items-center gap-2.5 text-sm text-purple-300">
                        <FileAudio className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span className="truncate font-medium">{uploadedMedia.fileName}</span>
                      </div>
                      <audio controls src={uploadedMedia.previewUrl} className="w-full" />
                    </div>
                  )}

                  {uploadedMedia.kind === 'video' && (
                    <div className="space-y-2">
                      <video
                        controls
                        src={uploadedMedia.previewUrl}
                        className="max-h-60 w-full rounded-lg bg-black"
                      />
                      <div className="flex items-center gap-2 px-1 text-xs text-slate-400">
                        <FileVideo className="h-4 w-4 text-purple-400" aria-hidden="true" />
                        <span className="truncate">{uploadedMedia.fileName}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 border-t border-slate-800 pt-2">
                    <span className="truncate font-mono text-xs text-slate-400 tabular-nums">
                      {uploadedMedia.fileName} · {formatBytes(uploadedMedia.fileSizeBytes)}
                    </span>
                    <button
                      type="button"
                      onClick={clearMediaState}
                      disabled={isLoading}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/15 disabled:opacity-50 whitespace-nowrap"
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
                  onClick={() => !isLoading && fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (!isLoading && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
                    isDragging
                      ? 'border-blue-400 bg-blue-500/10'
                      : 'border-slate-700 bg-[#0B1120] hover:border-slate-500'
                  }`}
                >
                  <Upload className="h-7 w-7 text-slate-400" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-slate-200">
                    {isLoadingSample
                      ? 'Loading example file...'
                      : 'Drop an image, audio clip, or short video here'}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    JPG, PNG, WebP · MP3, WAV, OGG, M4A · MP4, WebM (Max 12 MB)
                  </p>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/webm,audio/mp4,video/mp4,video/webm"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          <div className="mt-6 border-t border-slate-800/80 pt-5">
            <button
              type="submit"
              disabled={isLoading || isLoadingSample || (!textInput.trim() && !uploadedMedia)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <ScanSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {isLoading
                  ? 'Verifying with Gemini Flash...'
                  : offlineDemoMode
                    ? 'Show Offline Demo Result'
                    : 'Run Verification Check'}
              </span>
            </button>
          </div>
        </form>

        {/* Right: Structured Verification Report */}
        <section
          aria-live="polite"
          className="flex flex-col rounded-2xl border border-slate-800/90 bg-[#131C31] p-6 lg:col-span-6"
        >
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Inspection Report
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
                      {isQuotaError ? 'API Quota Limit Reached' : 'Inspection could not be completed'}
                    </p>
                    <p className="text-xs leading-relaxed text-rose-200/90 sm:text-sm">
                      {errorMessage}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void runAnalysis()}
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
                Ready to inspect text, photos, audio, or video
              </p>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-400">
                Paste a suspicious message or upload a file on the left, then click{' '}
                <strong className="text-slate-300">
                  {offlineDemoMode ? 'Show Offline Demo Result' : 'Run Verification Check'}
                </strong>
                .
              </p>
            </div>
          )}

          {!isLoading && result && riskVisuals && (
            <div className="mt-5 space-y-6">
              {result.isOfflineDemo && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                  <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                  <p className="leading-relaxed">
                    <strong className="font-semibold text-amber-100">
                      Demonstration Result (Offline Mode):
                    </strong>{' '}
                    Predefined sample output for presentation purposes — not live AI verification.
                  </p>
                </div>
              )}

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

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-100">
                  Explanation
                </h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  {result.explanation}
                </p>
              </div>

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

              {result.webFactCheck && (
                <div className="space-y-3 border-t border-slate-800/80 pt-5">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-blue-400" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-slate-100">
                      Web Source Cross-Check
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-300">
                    {result.webFactCheck.summary}
                  </p>
                  {result.webFactCheck.sources.length > 0 && (
                    <ul className="space-y-1.5 pt-1">
                      {result.webFactCheck.sources.map((src, i) => (
                        <li key={i}>
                          <a
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{src.title}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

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

              <p className="border-t border-slate-800/80 pt-4 text-xs leading-relaxed text-slate-400">
                {result.isOfflineDemo
                  ? 'Offline Demo Mode: Output shown from predefined sample data for demonstration.'
                  : 'Reminder: AI inspection cannot guarantee authenticity. Verify critical claims with independent primary sources.'}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Try Example Inputs & Recent Session Checks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-800/90 bg-[#131C31] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-slate-100">
              Try Example Cases
            </h2>
            <span className="text-xs text-slate-400">
              Quick presets to test live AI or Offline Demo Mode
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {SAMPLE_PRESENTATION_ITEMS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => void handleLoadExample(sample)}
                disabled={isLoading || isLoadingSample}
                className={`rounded-xl border p-3 text-left transition-colors disabled:opacity-50 ${
                  activeExampleId === sample.id
                    ? 'border-blue-500/60 bg-blue-600/15'
                    : 'border-slate-800 bg-[#0E1629] hover:border-slate-700 hover:bg-slate-800/60'
                }`}
              >
                <p className="text-xs font-medium text-blue-400">{sample.category}</p>
                <p className="mt-0.5 text-sm font-medium text-slate-100">{sample.title}</p>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800/90 bg-[#131C31] p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-purple-400" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-slate-100">
                Recent Live Checks
              </h2>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setHistory([]);
                  saveHistory([]);
                }}
                className="text-xs text-slate-400 hover:text-slate-200"
              >
                Clear History
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">
              Your recent live inspections in this browser will appear here for quick reference.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {history.slice(0, 4).map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage(null);
                      setIsQuotaError(false);
                      setResult(entry.result);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0E1629] px-3 py-2.5 text-left transition-colors hover:border-slate-700"
                  >
                    <span className="min-w-0 flex-1 truncate text-xs text-slate-200">
                      {entry.inputPreview}
                    </span>
                    <span
                      className={`shrink-0 text-xs font-semibold ${
                        entry.result.riskLevel === 'High'
                          ? 'text-rose-400'
                          : entry.result.riskLevel === 'Medium'
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                      }`}
                    >
                      {entry.result.riskLevel}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
