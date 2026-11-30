import type { NetworkEdge, NetworkNode, QuizQuestion, SampleContentItem, SimulatorStage } from '../types';

export const HERO_FORENSICS_IMAGE = '/src/assets/images/hero_media_forensics_1796051120117.jpg';

export const SAMPLE_PRESENTATION_ITEMS: SampleContentItem[] = [
  {
    id: 'viral-hoax-text',
    title: 'Viral Emergency Shutdown Claim',
    category: 'Text Claim',
    expectedCue: 'Urgency framing & unverified insider claims',
    text: 'URGENT LEAKED MEMO!! Starting midnight tonight, all nationwide banking apps and cellular networks will shut down for 72 hours for a mandatory AI security reset. Withdraw cash NOW and forward this to 10 family members before posts get deleted by authorities!!',
  },
  {
    id: 'synthetic-flood-image',
    title: 'Viral Storm Surge Street Photo',
    category: 'Image + Caption',
    expectedCue: 'Dramatic synthetic lighting & impossible wave scale',
    text: 'BREAKING: Massive 300-foot rogue wave spotted towering directly behind downtown financial towers moments ago. Share immediately to warn commuters!',
    imageUrl: '/src/assets/images/sample_dramatic_flood_news_1796051120453.jpg',
    imageMimeType: 'image/jpeg',
  },
  {
    id: 'campus-rumor-text',
    title: 'Forwarded Campus Fee Deadline Notice',
    category: 'Campus Rumor',
    expectedCue: 'Missing official domain & payment pressure',
    text: 'Notice to all first-year engineering students: Due to an unexpected portal migration, anyone who does not re-verify their semester exam registration via the third-party shortlink bit-portal-verify by 5 PM today will have their hall ticket suspended automatically.',
  },
  {
    id: 'authentic-lab-control',
    title: 'Engineering Lab Collaboration Photo',
    category: 'Verified Control',
    expectedCue: 'Natural lighting & grounded factual summary',
    text: 'First-year engineering students reviewing circuit schematics and microcontroller test data during an afternoon hardware lab session on campus.',
    imageUrl: '/src/assets/images/sample_campus_seminar_1796051121532.jpg',
    imageMimeType: 'image/jpeg',
  },
];

export const SIMULATOR_STAGES: SimulatorStage[] = [
  {
    id: 'create',
    stepNumber: '01',
    title: 'Create',
    subtitle: 'Fabrication & Emotional Framing',
    description:
      'A synthetic image, edited clip, or sensational headline is crafted to trigger fear, outrage, or urgency—making viewers react before verifying.',
    mechanism:
      'AI generation tools lower the cost of producing convincing visuals and authoritative-sounding text in seconds.',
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
  // Stage 0: Origin
  { id: 'n0', label: 'Source', role: 'origin', stageIndex: 0, x: 90, y: 210 },

  // Stage 1: Amplifiers
  { id: 'a1', label: 'Bot Net A', role: 'amplifier', stageIndex: 1, x: 230, y: 110 },
  { id: 'a2', label: 'Viral Page', role: 'amplifier', stageIndex: 1, x: 245, y: 210 },
  { id: 'a3', label: 'Bot Net B', role: 'amplifier', stageIndex: 1, x: 230, y: 310 },

  // Stage 2: Believe (Peer clusters)
  { id: 'b1', label: 'Peer Group', role: 'cluster', stageIndex: 2, x: 405, y: 65 },
  { id: 'b2', label: 'Campus Chat', role: 'cluster', stageIndex: 2, x: 425, y: 155 },
  { id: 'b3', label: 'Local Forum', role: 'cluster', stageIndex: 2, x: 425, y: 265 },
  { id: 'b4', label: 'Family Chain', role: 'cluster', stageIndex: 2, x: 405, y: 355 },
  { id: 'b5', label: 'News Thread', role: 'cluster', stageIndex: 2, x: 520, y: 210 },

  // Stage 3: Impact (Widespread public nodes)
  { id: 'i1', label: 'Public Feed', role: 'impact', stageIndex: 3, x: 645, y: 75 },
  { id: 'i2', label: 'Civic Panic', role: 'impact', stageIndex: 3, x: 690, y: 145 },
  { id: 'i3', label: 'Market Dip', role: 'impact', stageIndex: 3, x: 695, y: 235 },
  { id: 'i4', label: 'Offline Action', role: 'impact', stageIndex: 3, x: 645, y: 330 },
  { id: 'i5', label: 'Reputation', role: 'impact', stageIndex: 3, x: 565, y: 105 },
  { id: 'i6', label: 'Trust Loss', role: 'impact', stageIndex: 3, x: 565, y: 315 },
];

export const NETWORK_EDGES: NetworkEdge[] = [
  // Stage 0 -> 1
  { from: 'n0', to: 'a1', stageIndex: 1 },
  { from: 'n0', to: 'a2', stageIndex: 1 },
  { from: 'n0', to: 'a3', stageIndex: 1 },

  // Stage 1 -> 2
  { from: 'a1', to: 'b1', stageIndex: 2 },
  { from: 'a1', to: 'b2', stageIndex: 2 },
  { from: 'a2', to: 'b2', stageIndex: 2 },
  { from: 'a2', to: 'b5', stageIndex: 2 },
  { from: 'a2', to: 'b3', stageIndex: 2 },
  { from: 'a3', to: 'b3', stageIndex: 2 },
  { from: 'a3', to: 'b4', stageIndex: 2 },
  { from: 'b2', to: 'b5', stageIndex: 2 },
  { from: 'b3', to: 'b5', stageIndex: 2 },

  // Stage 2 -> 3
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

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    topic: 'Definitions',
    question:
      'What is the primary difference between misinformation and disinformation?',
    options: [
      'Misinformation is spread only through images, while disinformation is text-only.',
      'Disinformation is created and shared deliberately to deceive, whereas misinformation can be shared mistakenly without intent to harm.',
      'Misinformation is always illegal, whereas disinformation refers to satire.',
      'There is no difference; both terms mean automated bot accounts.',
    ],
    correctIndex: 1,
    explanation:
      'Intent defines the distinction: disinformation is intentionally fabricated or manipulated to mislead, while misinformation refers to false information shared by people who often believe it is true.',
  },
  {
    id: 2,
    topic: 'Visual Forensics',
    question:
      'Which visual cue most commonly indicates a manipulated or AI-generated portrait?',
    options: [
      'A slightly tilted camera horizon in an outdoor landscape.',
      'Natural lens blur behind a subject in daylight.',
      'Asymmetrical earrings, distorted fingers, unnatural skin smoothing, or inconsistent shadow directions.',
      'Standard JPEG file compression when shared on messaging apps.',
    ],
    correctIndex: 2,
    explanation:
      'Generative models often struggle with fine anatomical symmetry (hands, teeth, accessories), consistent light sources, and natural micro-textures on skin.',
  },
  {
    id: 3,
    topic: 'AI Limitations',
    question:
      'If an AI analysis tool flags a news post as "Low Risk", what should you conclude?',
    options: [
      'The post is 100% verified truth and safe to cite without checking.',
      'No further human fact-checking is necessary.',
      'AI tools only provide supportive guidance and cannot guarantee authenticity; you should still verify primary sources.',
      'The publisher is guaranteed to be an official government agency.',
    ],
    correctIndex: 2,
    explanation:
      'AI models analyze patterns in text and pixels, not real-world ground truth. Plausible-sounding false claims can appear low-risk, so independent source verification remains essential.',
  },
  {
    id: 4,
    topic: 'Spread Dynamics',
    question:
      'Why do false or sensational posts often spread faster on social media than factual corrections?',
    options: [
      'Social media algorithms prioritize high-arousal engagement like outrage, fear, and rapid sharing.',
      'Fact-checking websites are blocked from appearing on mobile browsers.',
      'Factual articles are restricted to 50 characters on all platforms.',
      'Images cannot be attached to verified news reports.',
    ],
    correctIndex: 0,
    explanation:
      'Engagement-driven feeds amplify posts that generate quick emotional reactions and replies, giving sensational falsehoods an algorithmic head start over nuanced corrections.',
  },
  {
    id: 5,
    topic: 'Verification Habits',
    question:
      'Before forwarding a dramatic breaking-news photo in a group chat, what is the most reliable first step?',
    options: [
      'Check how many likes and reposts it already has.',
      'Perform a reverse image search and check if credible independent news outlets report the same event.',
      'Ask the person who forwarded it whether they trust it.',
      'Zoom in to see if the image is bright and sharp.',
    ],
    correctIndex: 1,
    explanation:
      'High share counts only reflect virality, not accuracy. Reverse image searching reveals whether a photo is old or out of context, and lateral reading confirms independent reporting.',
  },
];
