import { useState } from 'react';
import {
  AlertOctagon,
  BookOpen,
  CheckCircle2,
  Eye,
  GitCompare,
  Layers,
  ShieldCheck,
} from 'lucide-react';

type TopicId =
  | 'what-are-deepfakes'
  | 'types-of-deepfakes'
  | 'misinfo-vs-disinfo'
  | 'risks'
  | 'identify-content'
  | 'verify-before-sharing';

interface TopicNavItem {
  id: TopicId;
  number: string;
  title: string;
  shortDesc: string;
  icon: typeof BookOpen;
}

const TOPICS: TopicNavItem[] = [
  {
    id: 'what-are-deepfakes',
    number: '01',
    title: 'What Are Deepfakes?',
    shortDesc: 'How AI synthesizes realistic faces, voices, and video.',
    icon: BookOpen,
  },
  {
    id: 'types-of-deepfakes',
    number: '02',
    title: 'Types of Deepfakes',
    shortDesc: 'Face swaps, lip-sync edits, voice cloning, and synthetic stills.',
    icon: Layers,
  },
  {
    id: 'misinfo-vs-disinfo',
    number: '03',
    title: 'Misinformation vs. Disinformation',
    shortDesc: 'Understanding accidental sharing versus deliberate deception.',
    icon: GitCompare,
  },
  {
    id: 'risks',
    number: '04',
    title: 'Real-World Risks',
    shortDesc: 'Impact on individuals, society, politics, and businesses.',
    icon: AlertOctagon,
  },
  {
    id: 'identify-content',
    number: '05',
    title: 'How to Identify Suspicious Content',
    shortDesc: 'Visual, audio, and textual red flags to watch for.',
    icon: Eye,
  },
  {
    id: 'verify-before-sharing',
    number: '06',
    title: 'How to Verify Before Sharing',
    shortDesc: 'Practical fact-checking workflow before forwarding posts.',
    icon: ShieldCheck,
  },
];

const DEEPFAKE_TYPES = [
  {
    id: 'face-swap',
    label: 'Face Swap',
    summary:
      'Replaces a person’s face in an existing photo or video with someone else’s face using neural autoencoders or diffusion models.',
    example: 'Putting a public figure or student’s face onto unrelated footage.',
    clue: 'Check jawline edges, skin tone mismatches, and unnatural blinking.',
  },
  {
    id: 'lip-sync',
    label: 'Lip-Sync Manipulation',
    summary:
      'Modifies mouth and jaw movements in a real video so the speaker appears to say words from a fabricated or dubbed audio track.',
    example: 'Altering a press briefing clip to endorse a scam product.',
    clue: 'Look for blurry teeth, stiff cheek motion, or audio slightly out of sync.',
  },
  {
    id: 'voice-cloning',
    label: 'AI Voice Cloning',
    summary:
      'Generates realistic speech mimicking a real person’s pitch, cadence, and accent from just a few seconds of sample audio.',
    example: 'Fraudulent emergency phone calls impersonating family members or executives.',
    clue: 'Listen for flat emotional pauses, metallic background noise, or unusual phrasing.',
  },
  {
    id: 'synthetic-stills',
    label: 'Fully Synthetic Images',
    summary:
      'Creates brand-new scenes, events, or portraits from text prompts with no underlying real camera photograph.',
    example: 'Fake disaster photos or non-existent celebrity appearances.',
    clue: 'Inspect hands, background text signs, reflections, and shadow directions.',
  },
];

const RISK_DOMAINS = [
  {
    id: 'individuals',
    label: 'Individuals',
    headline: 'Harassment, identity theft, and financial scams',
    points: [
      'Non-consensual synthetic imagery used for cyberbullying or extortion.',
      'Voice-cloned phone scams impersonating relatives in urgent emergencies.',
      'Phishing messages tailored with personal details scraped from social profiles.',
    ],
  },
  {
    id: 'society',
    label: 'Society',
    headline: 'Erosion of shared public trust and community safety',
    points: [
      'Viral health or disaster hoaxes triggering panic buying or unsafe behavior.',
      'Deepening social polarization through outrage-driven fabricated clips.',
      'The "liar’s dividend," where bad actors dismiss real evidence as fake.',
    ],
  },
  {
    id: 'politics',
    label: 'Politics',
    headline: 'Election interference and institutional distrust',
    points: [
      'Fabricated audio or video of candidates released shortly before voting.',
      'Misleading claims about polling dates, ballot rules, or civic procedures.',
      'Coordinated bot amplification distorting perceived public consensus.',
    ],
  },
  {
    id: 'businesses',
    label: 'Businesses',
    headline: 'Fraud, market manipulation, and brand damage',
    points: [
      'Fake executive video calls authorizing fraudulent wire transfers.',
      'Hoax press releases or doctored product images causing sudden stock drops.',
      'Synthetic customer reviews undermining fair marketplace competition.',
    ],
  },
];

const SUSPICIOUS_CHECKLIST = [
  {
    id: 'visual',
    text: 'Check faces, hands, glasses, and shadows for warping or inconsistent lighting.',
  },
  {
    id: 'audio',
    text: 'Watch mouth synchronization and listen for unnatural breathing or flat tone.',
  },
  {
    id: 'emotion',
    text: 'Notice extreme urgency, ALL-CAPS panic, or pressure to "share before deleted."',
  },
  {
    id: 'source',
    text: 'Inspect the account name, domain spelling, and whether any credible source cites it.',
  },
];

const VERIFICATION_STEPS = [
  {
    id: 'pause',
    step: '1. Pause Before Reacting',
    detail: 'Strong emotional reactions (fear, anger, shock) are common hooks for false claims.',
  },
  {
    id: 'source',
    step: '2. Investigate the Original Source',
    detail: 'Look past screenshots and check the primary publisher’s reputation and domain.',
  },
  {
    id: 'lateral',
    step: '3. Read Laterally',
    detail: 'Open a new search tab to verify whether independent, reputable outlets report the story.',
  },
  {
    id: 'reverse',
    step: '4. Reverse-Search Images',
    detail: 'Check if a dramatic photo actually comes from an older event or unrelated country.',
  },
];

export function AwarenessView() {
  const [activeTopic, setActiveTopic] = useState<TopicId>('what-are-deepfakes');
  const [selectedDeepfakeType, setSelectedDeepfakeType] = useState(DEEPFAKE_TYPES[0].id);
  const [selectedRiskDomain, setSelectedRiskDomain] = useState(RISK_DOMAINS[0].id);
  const [checkedCues, setCheckedCues] = useState<Record<string, boolean>>({});
  const [completedVerifySteps, setCompletedVerifySteps] = useState<Record<string, boolean>>({});

  const toggleCue = (id: string) => {
    setCheckedCues((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleVerifyStep = (id: string) => {
    setCompletedVerifySteps((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const activeTypeObj =
    DEEPFAKE_TYPES.find((t) => t.id === selectedDeepfakeType) ?? DEEPFAKE_TYPES[0];
  const activeRiskObj =
    RISK_DOMAINS.find((d) => d.id === selectedRiskDomain) ?? RISK_DOMAINS[0];

  return (
    <div className="space-y-6">
      {/* 6 Interactive Topic Cards Grid */}
      <section aria-label="Awareness topics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {TOPICS.map((topic) => {
          const Icon = topic.icon;
          const isSelected = activeTopic === topic.id;
          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => setActiveTopic(topic.id)}
              className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
                isSelected
                  ? 'border-blue-500/60 bg-blue-600/15'
                  : 'border-slate-800/90 bg-[#131C31] hover:border-slate-700 hover:bg-[#17223B]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    isSelected
                      ? 'bg-blue-500/25 text-blue-300'
                      : 'bg-slate-800/90 text-slate-300 group-hover:text-blue-300'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {topic.number}
                </span>
              </div>

              <div className="mt-4">
                <h2 className="font-display text-base font-semibold text-slate-100">
                  {topic.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400 sm:text-sm">
                  {topic.shortDesc}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Interactive Topic Detail Panel */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#131C31] p-6 sm:p-8">
        {activeTopic === 'what-are-deepfakes' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="font-mono text-xs text-blue-400">Topic 01 · Fundamentals</p>
              <h3 className="font-display text-xl font-bold text-slate-100 sm:text-2xl">
                What Are Deepfakes?
              </h3>
            </div>

            <p className="max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
              A <strong className="text-slate-100">deepfake</strong> (from &ldquo;deep learning&rdquo; and &ldquo;fake&rdquo;) is synthetic media—image, audio, or video—generated or altered by artificial intelligence to depict a person saying or doing something they never actually did.
            </p>

            <div className="grid grid-cols-1 gap-6 border-t border-slate-800/80 pt-6 md:grid-cols-2">
              <div className="space-y-2">
                <h4 className="font-display text-sm font-semibold text-blue-300">
                  How They Are Made
                </h4>
                <p className="text-sm leading-relaxed text-slate-300">
                  Neural networks such as GANs (Generative Adversarial Networks), diffusion models, and voice synthesizers study thousands of real photos or audio clips to learn facial geometry, lighting, and speech patterns—then transfer them onto new targets.
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-display text-sm font-semibold text-purple-300">
                  Why Awareness Matters
                </h4>
                <p className="text-sm leading-relaxed text-slate-300">
                  While generative AI has positive uses in film dubbing, accessibility, and education, low-cost tools also let bad actors fabricate convincing evidence quickly, making media literacy essential for every internet user.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTopic === 'types-of-deepfakes' && (
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="font-mono text-xs text-blue-400">Topic 02 · Taxonomy</p>
              <h3 className="font-display text-xl font-bold text-slate-100 sm:text-2xl">
                Types of Deepfakes
              </h3>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Deepfake types">
              {DEEPFAKE_TYPES.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedDeepfakeType === type.id}
                  onClick={() => setSelectedDeepfakeType(type.id)}
                  className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap sm:text-sm ${
                    selectedDeepfakeType === type.id
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-700 bg-[#0B1120] text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {type.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-6 border-t border-slate-800/80 pt-6 md:grid-cols-3">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-400">How It Works</p>
                <p className="text-sm leading-relaxed text-slate-200">{activeTypeObj.summary}</p>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-400">Common Scenario</p>
                <p className="text-sm leading-relaxed text-slate-200">{activeTypeObj.example}</p>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-purple-300">Primary Detection Cue</p>
                <p className="text-sm leading-relaxed text-slate-200">{activeTypeObj.clue}</p>
              </div>
            </div>
          </div>
        )}

        {activeTopic === 'misinfo-vs-disinfo' && (
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="font-mono text-xs text-blue-400">Topic 03 · Intent &amp; Definitions</p>
              <h3 className="font-display text-xl font-bold text-slate-100 sm:text-2xl">
                Misinformation vs. Disinformation
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 border-t border-slate-800/80 pt-6 md:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0E1629] p-5">
                <h4 className="font-display text-lg font-semibold text-blue-300">
                  Misinformation
                </h4>
                <p className="text-xs font-medium text-slate-400">
                  False information · No intent to deceive
                </p>
                <p className="text-sm leading-relaxed text-slate-300">
                  Inaccurate claims shared mistakenly by people who genuinely believe they are helping others or passing along breaking news.
                </p>
                <p className="border-t border-slate-800 pt-3 text-xs leading-relaxed text-slate-400">
                  <strong className="text-slate-200">Example:</strong> Forwarding an outdated storm warning or misattributed quote in a family group chat without checking the date.
                </p>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0E1629] p-5">
                <h4 className="font-display text-lg font-semibold text-purple-300">
                  Disinformation
                </h4>
                <p className="text-xs font-medium text-slate-400">
                  False information · Deliberate deception
                </p>
                <p className="text-sm leading-relaxed text-slate-300">
                  Content intentionally fabricated, edited, or framed out of context to mislead audiences for political gain, financial scams, or disruption.
                </p>
                <p className="border-t border-slate-800 pt-3 text-xs leading-relaxed text-slate-400">
                  <strong className="text-slate-200">Example:</strong> Creating a fake university fee notice with a phishing link or publishing a deepfake video to manipulate voters.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTopic === 'risks' && (
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="font-mono text-xs text-blue-400">Topic 04 · Impact Analysis</p>
              <h3 className="font-display text-xl font-bold text-slate-100 sm:text-2xl">
                Risks to Individuals, Society, Politics, and Businesses
              </h3>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Risk categories">
              {RISK_DOMAINS.map((domain) => (
                <button
                  key={domain.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedRiskDomain === domain.id}
                  onClick={() => setSelectedRiskDomain(domain.id)}
                  className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap sm:text-sm ${
                    selectedRiskDomain === domain.id
                      ? 'bg-purple-600 text-white'
                      : 'border border-slate-700 bg-[#0B1120] text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {domain.label}
                </button>
              ))}
            </div>

            <div className="space-y-4 border-t border-slate-800/80 pt-6">
              <h4 className="font-display text-lg font-semibold text-slate-100">
                {activeRiskObj.headline}
              </h4>
              <ul className="space-y-2.5">
                {activeRiskObj.points.map((pt, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-300"
                  >
                    <AlertOctagon
                      className="mt-1 h-4 w-4 shrink-0 text-purple-400"
                      aria-hidden="true"
                    />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {activeTopic === 'identify-content' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="space-y-1">
                <p className="font-mono text-xs text-blue-400">Topic 05 · Inspection Cues</p>
                <h3 className="font-display text-xl font-bold text-slate-100 sm:text-2xl">
                  How to Identify Suspicious Content
                </h3>
              </div>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {Object.values(checkedCues).filter(Boolean).length} / {SUSPICIOUS_CHECKLIST.length} reviewed
              </span>
            </div>

            <div className="space-y-3 border-t border-slate-800/80 pt-5">
              {SUSPICIOUS_CHECKLIST.map((item) => {
                const checked = Boolean(checkedCues[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleCue(item.id)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                      checked
                        ? 'border-blue-500/40 bg-blue-500/10 text-slate-100'
                        : 'border-slate-800 bg-[#0E1629] text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <CheckCircle2
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        checked ? 'text-blue-400' : 'text-slate-500'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-sm leading-relaxed">{item.text}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTopic === 'verify-before-sharing' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="space-y-1">
                <p className="font-mono text-xs text-blue-400">Topic 06 · Action Plan</p>
                <h3 className="font-display text-xl font-bold text-slate-100 sm:text-2xl">
                  How to Verify Information Before Sharing
                </h3>
              </div>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {Object.values(completedVerifySteps).filter(Boolean).length} / {VERIFICATION_STEPS.length} practiced
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-800/80 pt-5 md:grid-cols-2">
              {VERIFICATION_STEPS.map((item) => {
                const done = Boolean(completedVerifySteps[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleVerifyStep(item.id)}
                    className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                      done
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-slate-100'
                        : 'border-slate-800 bg-[#0E1629] text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <CheckCircle2
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        done ? 'text-emerald-400' : 'text-slate-500'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-display text-sm font-semibold text-slate-100">
                        {item.step}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-sm">
                        {item.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
