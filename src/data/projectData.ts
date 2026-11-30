import type {
  AnalysisResult,
  FactCheckPreset,
  FactCheckResult,
  LinkDiagnostic,
  NetworkEdge,
  NetworkNode,
  SampleContentItem,
  SimulatorScenario,
  SimulatorStage,
} from '../types';

export const HERO_FORENSICS_IMAGE = '/src/assets/images/hero_media_forensics_1796051120117.jpg';

export const SAMPLE_PRESENTATION_ITEMS: SampleContentItem[] = [
  {
    id: 'viral-hoax-text',
    title: 'Viral Banking Blackout Hoax',
    category: 'Text Claim',
    expectedCue: 'Urgency framing & unverified insider claims',
    text: 'URGENT LEAKED MEMO!! Starting midnight tonight, all nationwide banking apps and cellular networks will shut down for 72 hours for a mandatory AI security reset. Withdraw cash NOW and forward this to 10 family members before posts get deleted by authorities!!',
  },
  {
    id: 'synthetic-flood-image',
    title: 'Viral Storm Surge Street Photo',
    category: 'Image + Caption',
    expectedCue: 'Synthetic lighting & impossible wave scale',
    text: 'BREAKING: Massive 300-foot rogue wave spotted towering directly behind downtown financial towers moments ago. Share immediately to warn commuters!',
    imageUrl: '/src/assets/images/sample_dramatic_flood_news_1796051120453.jpg',
    imageMimeType: 'image/jpeg',
  },
  {
    id: 'campus-rumor-text',
    title: 'Fake Account Suspension Notice',
    category: 'Phishing Notice',
    expectedCue: 'Suspicious shortlink & urgent account threat',
    text: 'Final Warning: Due to an unexpected portal migration, anyone who does not re-verify their ID and payment details via the third-party shortlink bit-portal-verify by 5 PM today will have their account suspended automatically.',
  },
  {
    id: 'authentic-lab-control',
    title: 'Documentary Engineering Lab Photo',
    category: 'Authentic Control',
    expectedCue: 'Natural lighting & grounded factual context',
    text: 'Students reviewing circuit schematics and microcontroller test data during an afternoon hardware lab session.',
    imageUrl: '/src/assets/images/sample_campus_seminar_1796051121532.jpg',
    imageMimeType: 'image/jpeg',
  },
];

export const OFFLINE_ANALYSIS_RESULTS: Record<string, AnalysisResult> = {
  'viral-hoax-text': {
    riskLevel: 'High',
    summaryTitle: 'Urgency-Driven Chain Hoax Framing',
    suspiciousCharacteristics: [
      'Uses all-caps panic triggers ("URGENT LEAKED MEMO!!", "Withdraw cash NOW") designed to bypass critical thinking.',
      'Claims an unverified nationwide banking and cellular shutdown with no named agency or official bulletin.',
      'Includes classic chain-message pressure ("forward this to 10 family members before posts get deleted").',
    ],
    explanation:
      'This message exhibits hallmark patterns of viral panic misinformation: anonymous "leaked" authority, extreme urgency, and instructions to spread rapidly before alleged censorship. No credible institutional announcement uses chain-forwarding language.',
    recommendedVerificationSteps: [
      'Check official central bank, telecom regulator, and your bank’s verified app or website directly.',
      'Search major wire news services to confirm whether any nationwide infrastructure notice exists.',
      'Do not forward urgent financial warnings until corroborated by primary official announcements.',
    ],
    isOfflineDemo: true,
  },
  'synthetic-flood-image': {
    riskLevel: 'High',
    summaryTitle: 'Synthetic Disaster Scale & Lighting Cues',
    suspiciousCharacteristics: [
      'Depicts a physically implausible 300-foot ocean wave towering behind intact urban skyscrapers without widespread debris or spray distortion.',
      'Street-level wet reflections and moody storm lighting show overly uniform specular smoothness typical of generative image synthesis.',
      'Paired with sensational breaking-news urgency urging immediate sharing without location, date, or photographer attribution.',
    ],
    explanation:
      'Both the visual scene geometry and the accompanying breaking-news caption point toward fabricated crisis media. Disaster hoaxes frequently combine dramatic AI-generated imagery with urgent sharing prompts to maximize virality.',
    recommendedVerificationSteps: [
      'Use the Edge Map and Noise Map tools on the left to inspect building-to-wave boundaries and reflection consistency.',
      'Run a reverse image search to check whether this image originated from an AI gallery or earlier unrelated post.',
      'Verify local meteorological agencies and official city emergency feeds for the claimed location.',
    ],
    isOfflineDemo: true,
  },
  'campus-rumor-text': {
    riskLevel: 'High',
    summaryTitle: 'Phishing Urgency & Unverified Shortlink',
    suspiciousCharacteristics: [
      'Threatens automatic account suspension within hours ("by 5 PM today") to force rushed compliance.',
      'Requests sensitive ID and payment verification through an unverified third-party shortlink ("bit-portal-verify").',
      'Lacks official institutional domain contact details or verifiable sender identification.',
    ],
    explanation:
      'This notice follows a common credential-harvesting and phishing pattern. Legitimate institutions do not ask users to re-submit payment or identity details via shortened or third-party links under same-day threat.',
    recommendedVerificationSteps: [
      'Never click unverified shortened links requesting login or payment details.',
      'Navigate manually to your official portal by typing its known web address or using an official bookmark.',
      'Confirm any administrative deadline directly with your institution’s official support desk.',
    ],
    isOfflineDemo: true,
  },
  'authentic-lab-control': {
    riskLevel: 'Low',
    summaryTitle: 'Consistent Documentary Lighting & Grounded Context',
    suspiciousCharacteristics: [
      'Natural window illumination, realistic depth-of-field shadows, and consistent hardware details across laptops and breadboards.',
      'Descriptive caption aligns straightforwardly with the visible scene without sensational or coercive framing.',
      'No obvious anatomical distortions or anomalous text artifacts in the primary focal plane.',
    ],
    explanation:
      'The image and caption present consistent photographic grain, natural lighting geometry, and neutral factual context. While AI inspection cannot prove origin, no strong manipulation red flags are observed here.',
    recommendedVerificationSteps: [
      'Inspect the EXIF metadata readout for resolution and camera details when reviewing original files.',
      'Confirm the photographer, date, and event context if publishing or citing externally.',
    ],
    isOfflineDemo: true,
  },
};

export function buildOfflineAnalysisFallback(
  text: string,
  hasMedia: boolean,
  mediaKind?: 'image' | 'audio' | 'video',
): AnalysisResult {
  const lower = text.toLowerCase();
  const hasUrgency = /(urgent|breaking|leaked|forward|deleted|share now|suspended|act now|!!)/.test(
    lower,
  );
  const hasUnverifiedLink = /(bit\.ly|tinyurl|verify|login|http:\/\/)/.test(lower);

  if (hasUrgency || hasUnverifiedLink) {
    return {
      riskLevel: 'High',
      summaryTitle: 'Offline Demo: Sensational or Urgent Cues Detected',
      suspiciousCharacteristics: [
        'Detected high-urgency or viral-forwarding phrasing often associated with misinformation or scams.',
        hasMedia
          ? `Attached ${mediaKind ?? 'media'} file included for visual/audio inspection alongside the text.`
          : 'No verifiable primary source or official attribution was identified in the text.',
        'Predefined offline demonstration evaluation used because Offline Demo Mode is active.',
      ],
      explanation:
        'In Offline Demo Mode, TruthLens AI highlights common linguistic red flags such as urgency framing and unverified links using predefined rules. Switch off Offline Demo Mode when live quota is available for full Gemini analysis.',
      recommendedVerificationSteps: [
        'Search the core claim in a separate browser tab using reputable news or official sources.',
        'Check whether any links point to official HTTPS domains rather than shortened URLs.',
        'Pause before forwarding emotionally charged claims.',
      ],
      isOfflineDemo: true,
    };
  }

  return {
    riskLevel: 'Medium',
    summaryTitle: 'Offline Demo: Sample Verification Summary',
    suspiciousCharacteristics: [
      hasMedia
        ? `Attached ${mediaKind ?? 'media'} file loaded for manual inspection (zoom, edge/noise filters, or playback).`
        : 'Submitted text reviewed under Offline Demo Mode.',
      'Live Gemini AI analysis is currently bypassed while Offline Demo Mode is enabled.',
      'Independent source corroboration is recommended before trusting or sharing.',
    ],
    explanation:
      'This is a predefined demonstration report generated locally in Offline Demo Mode so you can test the interface without consuming Gemini API quota. Enable Live AI Mode when API quota is available to run real multimodal inspection.',
    recommendedVerificationSteps: [
      'Use the built-in Edge Map, Noise Map, and 3x Zoom tools to inspect uploaded images manually.',
      'Cross-check claims against two independent reputable sources.',
      'Verify original upload dates via reverse image search.',
    ],
    isOfflineDemo: true,
  };
}

export const FACT_CHECK_PRESETS: FactCheckPreset[] = [
  {
    id: 'claim-moon-hoax',
    label: 'Check Viral Rumor',
    url: '',
    claim: 'NASA announced that Earth will experience 6 days of total darkness next month due to a solar storm.',
  },
  {
    id: 'suspicious-shortlink',
    label: 'Inspect Suspicious Link',
    url: 'http://bit.ly/urgent-bank-verify-login-portal',
    claim: 'Verify your bank KYC within 2 hours to prevent permanent account freeze.',
  },
  {
    id: 'reputable-source',
    label: 'Check Scientific Fact',
    url: 'https://www.who.int',
    claim: 'Does boiling drinking water kill common waterborne bacteria and viruses?',
  },
];

const SHORTENER_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'cutt.ly',
  'rb.gy',
  'shorturl.at',
]);

export function diagnoseUrlClient(rawUrl: string): LinkDiagnostic | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    const isHttps = parsed.protocol === 'https:';
    const isShortener = SHORTENER_HOSTS.has(hostname);
    const isIpAddress = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
    const hasSuspiciousSubdomains = hostname.split('.').length >= 4;

    const warnings: string[] = [];
    if (!isHttps) warnings.push('Uses unencrypted HTTP instead of HTTPS.');
    if (isShortener) warnings.push('Uses a URL shortener that hides the true destination domain.');
    if (isIpAddress) warnings.push('Points to a raw IP address rather than a registered domain name.');
    if (hasSuspiciousSubdomains) {
      warnings.push('Contains unusually deep subdomains often used in lookalike links.');
    }
    if (
      /(login|verify|secure|urgent|account|update|suspend)/.test(
        parsed.pathname.toLowerCase() + hostname,
      ) &&
      (isShortener || !isHttps || hasSuspiciousSubdomains)
    ) {
      warnings.push('Combines high-urgency account keywords with an untrusted link structure.');
    }

    return {
      hostname,
      isHttps,
      isShortener,
      isIpAddress,
      hasSuspiciousSubdomains,
      warnings,
    };
  } catch {
    return null;
  }
}

export function buildOfflineFactCheckResult(
  url: string,
  claim: string,
): FactCheckResult {
  const linkDiagnostic = url ? diagnoseUrlClient(url) : null;
  const lowerClaim = claim.toLowerCase();

  if (lowerClaim.includes('6 days of total darkness') || lowerClaim.includes('six days of darkness')) {
    return {
      verdict: 'Disputed',
      headline: 'Offline Demo: Recurring Solar Storm Hoax',
      summary:
        'This viral claim about several days of total darkness from a solar storm is a well-documented recurring internet hoax. Space agencies including NASA have repeatedly clarified that solar storms cannot cause days of planetary darkness.',
      keyFindings: [
        'Solar storms can disrupt satellites or trigger auroras, not block sunlight across Earth.',
        'The "6 days of darkness" claim resurfaces periodically on social media with updated dates.',
        'Predefined demonstration result shown in Offline Demo Mode.',
      ],
      linkDiagnostic,
      sources: [
        { title: 'NASA Science — Space Weather Overview', uri: 'https://science.nasa.gov/sun/' },
      ],
      isOfflineDemo: true,
    };
  }

  if (linkDiagnostic && linkDiagnostic.warnings.length > 0) {
    return {
      verdict: 'Suspicious Link',
      headline: 'Offline Demo: High-Risk Link Structure Detected',
      summary:
        'The submitted URL triggers multiple phishing and link-safety warnings, including unencrypted HTTP, URL shortening, or urgent account-verification wording. Treat links matching this pattern as unsafe until confirmed directly through an official app or website.',
      keyFindings: [
        ...linkDiagnostic.warnings,
        'Predefined demonstration result shown in Offline Demo Mode.',
      ],
      linkDiagnostic,
      sources: [],
      isOfflineDemo: true,
    };
  }

  if (lowerClaim.includes('boiling') && lowerClaim.includes('water')) {
    return {
      verdict: 'Supported',
      headline: 'Offline Demo: Consistent With Public Health Guidance',
      summary:
        'Bringing water to a rolling boil for at least 1 minute (3 minutes at high elevations) inactivates common waterborne bacteria, viruses, and protozoa according to public health organizations.',
      keyFindings: [
        'Standard WHO and public-health emergency guidance supports boiling to disinfect microbial pathogens.',
        'Boiling does not remove dissolved chemical contaminants or heavy metals.',
        'Predefined demonstration result shown in Offline Demo Mode.',
      ],
      linkDiagnostic,
      sources: [
        { title: 'World Health Organization (WHO)', uri: 'https://www.who.int' },
      ],
      isOfflineDemo: true,
    };
  }

  return {
    verdict: 'Unverified',
    headline: 'Offline Demo: Live Web Search Disabled',
    summary:
      'Offline Demo Mode uses predefined sample results and local URL diagnostics without calling the live Gemini Web Search API. Switch off Offline Demo Mode when API quota is available to cross-check custom claims against live web reporting.',
    keyFindings: [
      linkDiagnostic
        ? `Analyzed domain "${linkDiagnostic.hostname}" locally for HTTPS and structural red flags.`
        : 'No external URL supplied; claim evaluated in offline demonstration mode.',
      'Live web corroboration requires Gemini API access.',
    ],
    linkDiagnostic,
    sources: [],
    isOfflineDemo: true,
  };
}

export const SIMULATOR_SCENARIOS: SimulatorScenario[] = [
  {
    id: 'viral-hoax',
    label: 'Unverified Outrage Post',
    description: 'High-emotion post shared without pausing to check sources.',
    reachMultiplier: 1,
  },
  {
    id: 'bot-campaign',
    label: 'Coordinated Bot Boost',
    description: 'Automated accounts rapidly amplify early engagement to game feeds.',
    reachMultiplier: 1.65,
  },
  {
    id: 'pause-verify',
    label: 'Pause & Fact-Check Intervention',
    description: 'Readers verify before forwarding, breaking the chain before mainstream belief.',
    reachMultiplier: 0.14,
    pauseAtStage: 1,
  },
];

export const SIMULATOR_STAGES: SimulatorStage[] = [
  {
    id: 'create',
    stepNumber: '01',
    title: 'Create',
    subtitle: 'Fabrication & Emotional Framing',
    description:
      'A synthetic image, cloned audio clip, or sensational headline is crafted to trigger fear, outrage, or urgency—making viewers react before verifying.',
    mechanism:
      'Generative AI tools lower the cost of producing convincing visuals, voices, and authoritative-sounding text in seconds.',
    illustrativeReach: 120,
    illustrativeShares: 18,
    illustrativeBeliefRateLabel: 'Seeded in 1 niche group',
    accentColor: 'blue',
  },
  {
    id: 'amplify',
    stepNumber: '02',
    title: 'Amplify',
    subtitle: 'Algorithmic & Coordinated Boost',
    description:
      'Early shares, automated accounts, and high-engagement comments signal social media ranking algorithms to push the post into wider feeds.',
    mechanism:
      'Recommendation engines reward rapid reactions and replies regardless of factual accuracy.',
    illustrativeReach: 4800,
    illustrativeShares: 640,
    illustrativeBeliefRateLabel: 'Cross-feed acceleration',
    accentColor: 'purple',
  },
  {
    id: 'believe',
    stepNumber: '03',
    title: 'Believe',
    subtitle: 'Social Proof & Echo Chambers',
    description:
      'Once everyday users see friends, peers, or multiple accounts sharing the same claim, familiarity and confirmation bias make it feel credible.',
    mechanism:
      'Repetition across trusted peer networks lowers skepticism—known as the illusory truth effect.',
    illustrativeReach: 29500,
    illustrativeShares: 4120,
    illustrativeBeliefRateLabel: 'High peer trust transfer',
    accentColor: 'amber',
  },
  {
    id: 'impact',
    stepNumber: '04',
    title: 'Impact',
    subtitle: 'Real-World Consequences',
    description:
      'False claims spill offline—causing public panic, financial scams, reputational damage, or institutional distrust long after fact-checks appear.',
    mechanism:
      'Corrections rarely travel as fast or as far as the original emotional post.',
    illustrativeReach: 84000,
    illustrativeShares: 11900,
    illustrativeBeliefRateLabel: 'Mainstream spillover',
    accentColor: 'rose',
  },
];

export const NETWORK_NODES: NetworkNode[] = [
  { id: 'n0', label: 'Source', role: 'origin', stageIndex: 0, x: 90, y: 210 },

  { id: 'a1', label: 'Bot Net A', role: 'amplifier', stageIndex: 1, x: 230, y: 110 },
  { id: 'a2', label: 'Viral Page', role: 'amplifier', stageIndex: 1, x: 245, y: 210 },
  { id: 'a3', label: 'Bot Net B', role: 'amplifier', stageIndex: 1, x: 230, y: 310 },

  { id: 'b1', label: 'Peer Group', role: 'cluster', stageIndex: 2, x: 405, y: 65 },
  { id: 'b2', label: 'Group Chat', role: 'cluster', stageIndex: 2, x: 425, y: 155 },
  { id: 'b3', label: 'Local Forum', role: 'cluster', stageIndex: 2, x: 425, y: 265 },
  { id: 'b4', label: 'Family Chain', role: 'cluster', stageIndex: 2, x: 405, y: 355 },
  { id: 'b5', label: 'News Thread', role: 'cluster', stageIndex: 2, x: 520, y: 210 },

  { id: 'i1', label: 'Public Feed', role: 'impact', stageIndex: 3, x: 645, y: 75 },
  { id: 'i2', label: 'Civic Panic', role: 'impact', stageIndex: 3, x: 690, y: 145 },
  { id: 'i3', label: 'Market Dip', role: 'impact', stageIndex: 3, x: 695, y: 235 },
  { id: 'i4', label: 'Offline Action', role: 'impact', stageIndex: 3, x: 645, y: 330 },
  { id: 'i5', label: 'Reputation', role: 'impact', stageIndex: 3, x: 565, y: 105 },
  { id: 'i6', label: 'Trust Loss', role: 'impact', stageIndex: 3, x: 565, y: 315 },
];

export const NETWORK_EDGES: NetworkEdge[] = [
  { from: 'n0', to: 'a1', stageIndex: 1 },
  { from: 'n0', to: 'a2', stageIndex: 1 },
  { from: 'n0', to: 'a3', stageIndex: 1 },

  { from: 'a1', to: 'b1', stageIndex: 2 },
  { from: 'a1', to: 'b2', stageIndex: 2 },
  { from: 'a2', to: 'b2', stageIndex: 2 },
  { from: 'a2', to: 'b5', stageIndex: 2 },
  { from: 'a2', to: 'b3', stageIndex: 2 },
  { from: 'a3', to: 'b3', stageIndex: 2 },
  { from: 'a3', to: 'b4', stageIndex: 2 },
  { from: 'b2', to: 'b5', stageIndex: 2 },
  { from: 'b3', to: 'b5', stageIndex: 2 },

  { from: 'b1', to: 'i5', stageIndex: 3 },
  { from: 'i5', to: 'i1', stageIndex: 3 },
  { from: 'b2', to: 'i2', stageIndex: 3 },
  { from: 'b5', to: 'i2', stageIndex: 3 },
  { from: 'b5', to: 'i3', stageIndex: 3 },
  { from: 'b3', to: 'i6', stageIndex: 3 },
  { from: 'b4', to: 'i6', stageIndex: 3 },
  { from: 'i6', to: 'i4', stageIndex: 3 },
  { from: 'i2', to: 'i3', stageIndex: 3 },
];
