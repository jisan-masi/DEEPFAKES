export type SectionId = 'dashboard' | 'analyze' | 'simulator' | 'awareness' | 'quiz';

export type RiskLevel = 'Low' | 'Medium' | 'High';

export interface AnalysisResult {
  riskLevel: RiskLevel;
  summaryTitle: string;
  suspiciousCharacteristics: string[];
  explanation: string;
  recommendedVerificationSteps: string[];
}

export interface SampleContentItem {
  id: string;
  title: string;
  category: 'Text Claim' | 'Image + Caption' | 'Campus Rumor' | 'Verified Control';
  expectedCue: string;
  text: string;
  imageUrl?: string;
  imageMimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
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
  stageIndex: number; // 0: Create, 1: Amplify, 2: Believe, 3: Impact
  x: number; // SVG viewBox 0..800
  y: number; // SVG viewBox 0..420
}

export interface NetworkEdge {
  from: string;
  to: string;
  stageIndex: number;
}

export interface QuizQuestion {
  id: number;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}
