export type SectionId = 'dashboard' | 'analyze' | 'factcheck' | 'simulator';

export type RiskLevel = 'Low' | 'Medium' | 'High';

export type MediaKind = 'image' | 'audio' | 'video';

export type FactVerdict = 'Supported' | 'Disputed' | 'Unverified' | 'Suspicious Link';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface AnalysisResult {
  riskLevel: RiskLevel;
  summaryTitle: string;
  suspiciousCharacteristics: string[];
  explanation: string;
  recommendedVerificationSteps: string[];
  webFactCheck?: {
    summary: string;
    sources: GroundingSource[];
  } | null;
  isOfflineDemo?: boolean;
}

export interface LinkDiagnostic {
  hostname: string;
  isHttps: boolean;
  isShortener: boolean;
  isIpAddress: boolean;
  hasSuspiciousSubdomains: boolean;
  warnings: string[];
}

export interface FactCheckResult {
  verdict: FactVerdict;
  headline: string;
  summary: string;
  keyFindings: string[];
  linkDiagnostic: LinkDiagnostic | null;
  sources: GroundingSource[];
  isOfflineDemo?: boolean;
}

export interface HistoryEntry {
  id: string;
  timestamp: number;
  inputPreview: string;
  mediaKind?: MediaKind;
  result: AnalysisResult;
}

export interface SampleContentItem {
  id: string;
  title: string;
  category: 'Text Claim' | 'Image + Caption' | 'Phishing Notice' | 'Authentic Control';
  expectedCue: string;
  text: string;
  imageUrl?: string;
  imageMimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
}

export interface FactCheckPreset {
  id: string;
  label: string;
  url: string;
  claim: string;
}

export interface SimulatorScenario {
  id: 'viral-hoax' | 'bot-campaign' | 'pause-verify';
  label: string;
  description: string;
  reachMultiplier: number;
  pauseAtStage?: number;
}

export interface SimulatorStage {
  id: 'create' | 'amplify' | 'believe' | 'impact';
  stepNumber: string;
  title: string;
  subtitle: string;
  description: string;
  mechanism: string;
  illustrativeReach: number;
  illustrativeShares: number;
  illustrativeBeliefRateLabel: string;
  accentColor: 'blue' | 'purple' | 'amber' | 'rose';
}

export interface NetworkNode {
  id: string;
  label: string;
  role: 'origin' | 'amplifier' | 'cluster' | 'impact';
  stageIndex: number;
  x: number;
  y: number;
}

export interface NetworkEdge {
  from: string;
  to: string;
  stageIndex: number;
}
