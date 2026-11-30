import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  ChevronLeft,
  ChevronRight,
  Globe,
  Pause,
  Play,
  RotateCcw,
  User,
  Users,
} from 'lucide-react';
import {
  NETWORK_EDGES,
  NETWORK_NODES,
  SIMULATOR_SCENARIOS,
  SIMULATOR_STAGES,
} from '../data/projectData';
import type { NetworkNode, SimulatorScenario } from '../types';

function getStageColorClasses(accent: 'blue' | 'purple' | 'amber' | 'rose') {
  switch (accent) {
    case 'blue':
      return {
        ring: 'border-blue-500/60 bg-blue-500/15 text-blue-300',
        nodeFill: '#1D4ED8',
        nodeStroke: '#60A5FA',
        edgeStroke: '#3B82F6',
      };
    case 'purple':
      return {
        ring: 'border-purple-500/60 bg-purple-500/15 text-purple-300',
        nodeFill: '#6D28D9',
        nodeStroke: '#A78BFA',
        edgeStroke: '#8B5CF6',
      };
    case 'amber':
      return {
        ring: 'border-amber-500/60 bg-amber-500/15 text-amber-300',
        nodeFill: '#B45309',
        nodeStroke: '#FBBF24',
        edgeStroke: '#F59E0B',
      };
    case 'rose':
      return {
        ring: 'border-rose-500/60 bg-rose-500/15 text-rose-300',
        nodeFill: '#BE123C',
        nodeStroke: '#FB7185',
        edgeStroke: '#F43F5E',
      };
  }
}

function renderNodeIcon(role: NetworkNode['role'], isActive: boolean) {
  const colorClass = isActive ? 'text-white' : 'text-slate-500';
  switch (role) {
    case 'origin':
      return <User className={`h-4 w-4 ${colorClass}`} />;
    case 'amplifier':
      return <Bot className={`h-4 w-4 ${colorClass}`} />;
    case 'cluster':
      return <Users className={`h-4 w-4 ${colorClass}`} />;
    case 'impact':
      return <Globe className={`h-4 w-4 ${colorClass}`} />;
  }
}

export function SpreadSimulatorView() {
  const [scenarioId, setScenarioId] = useState<SimulatorScenario['id']>('viral-hoax');
  const [activeStageIndex, setActiveStageIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 1.5 | 2>(1);
  const [hasStarted, setHasStarted] = useState<boolean>(false);

  const activeScenario =
    SIMULATOR_SCENARIOS.find((s) => s.id === scenarioId) ?? SIMULATOR_SCENARIOS[0];
  const maxAllowedStage = activeScenario.pauseAtStage ?? SIMULATOR_STAGES.length - 1;
  const currentStage = SIMULATOR_STAGES[activeStageIndex];

  useEffect(() => {
    if (!isPlaying) return;

    const intervalMs = Math.round(2300 / speedMultiplier);
    const timer = window.setInterval(() => {
      setActiveStageIndex((prev) => {
        if (prev >= maxAllowedStage) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, speedMultiplier, maxAllowedStage]);

  const handleSelectScenario = (id: SimulatorScenario['id']) => {
    setScenarioId(id);
    setIsPlaying(false);
    setHasStarted(false);
    setActiveStageIndex(0);
  };

  const handleStartOrToggle = () => {
    setHasStarted(true);
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }

    if (activeStageIndex >= maxAllowedStage) {
      setActiveStageIndex(0);
    }
    setIsPlaying(true);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setHasStarted(false);
    setActiveStageIndex(0);
  };

  const handleSelectStage = (index: number) => {
    setIsPlaying(false);
    setHasStarted(true);
    setActiveStageIndex(Math.min(index, maxAllowedStage));
  };

  const nodeMap = new Map(NETWORK_NODES.map((n) => [n.id, n]));
  const activeNodeCount = NETWORK_NODES.filter(
    (n) => n.stageIndex <= (hasStarted ? activeStageIndex : 0),
  ).length;

  const displayedReach = Math.round(
    currentStage.illustrativeReach * activeScenario.reachMultiplier,
  );
  const displayedShares = Math.round(
    currentStage.illustrativeShares * activeScenario.reachMultiplier,
  );

  const isContainmentReached =
    activeScenario.pauseAtStage !== undefined &&
    hasStarted &&
    activeStageIndex >= activeScenario.pauseAtStage;

  return (
    <div className="space-y-6">
      {/* Controls & Scenario Switcher */}
      <section className="space-y-4 rounded-2xl border border-slate-800/90 bg-[#131C31] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Misinformation Virality &amp; Intervention Simulator
            </h2>
            <p className="text-xs text-slate-400 sm:text-sm">
              Compare unverified viral spread against bot amplification and pause-and-verify interventions
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleStartOrToggle}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 whitespace-nowrap"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {hasStarted && activeStageIndex >= maxAllowedStage
                      ? 'Replay Simulation'
                      : hasStarted
                        ? 'Resume'
                        : 'Start Simulation'}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors duration-150 hover:bg-slate-800 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Reset</span>
            </button>

            <div
              className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0B1120] p-1"
              role="group"
              aria-label="Simulation speed"
            >
              {([1, 1.5, 2] as const).map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => setSpeedMultiplier(speed)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs tabular-nums transition-colors ${
                    speedMultiplier === speed
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scenario Presets */}
        <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-4 md:grid-cols-3">
          {SIMULATOR_SCENARIOS.map((scenario) => {
            const selected = scenario.id === scenarioId;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => handleSelectScenario(scenario.id)}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  selected
                    ? 'border-purple-500/60 bg-purple-500/10 text-slate-100'
                    : 'border-slate-800 bg-[#0E1629] text-slate-300 hover:border-slate-700'
                }`}
              >
                <p className="text-sm font-semibold text-slate-100">{scenario.label}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {scenario.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4 Stage Stepper Rail */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SIMULATOR_STAGES.map((stage, index) => {
          const isBlocked = index > maxAllowedStage;
          const isCurrent = index === activeStageIndex;
          const isReached = hasStarted ? index <= activeStageIndex : index === 0;
          const colors = getStageColorClasses(stage.accentColor);

          return (
            <button
              key={stage.id}
              type="button"
              disabled={isBlocked}
              onClick={() => handleSelectStage(index)}
              className={`rounded-xl border p-4 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-45 ${
                isCurrent
                  ? colors.ring
                  : isReached
                    ? 'border-slate-700 bg-[#162038] text-slate-200'
                    : 'border-slate-800/80 bg-[#131C31] text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold tabular-nums opacity-80">
                  Stage {stage.stepNumber}
                </span>
                <span className="text-xs font-medium">
                  {isBlocked
                    ? 'Contained'
                    : isCurrent
                      ? 'Active'
                      : isReached
                        ? 'Reached'
                        : 'Pending'}
                </span>
              </div>
              <p className="mt-1.5 font-display text-base font-semibold text-slate-100">
                {stage.title}
              </p>
              <p className="mt-0.5 text-xs opacity-85">{stage.subtitle}</p>
            </button>
          );
        })}
      </div>

      {/* Main Simulation Canvas + Stage Details */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-2xl border border-slate-800/90 bg-[#131C31] p-5 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
                Originator
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Bot className="h-3.5 w-3.5 text-purple-400" aria-hidden="true" />
                Amplifier / Bot
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                Peer Group
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                Public Impact
              </span>
            </div>

            <span className="font-mono text-xs text-slate-400 tabular-nums">
              Active Nodes: {activeNodeCount} / {NETWORK_NODES.length}
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0B1120] p-2 sm:p-4">
            <svg
              viewBox="0 0 780 420"
              className="h-auto w-full"
              role="img"
              aria-label={`Network spread diagram at stage ${currentStage.title}`}
            >
              {[90, 235, 425, 645].map((cx, i) => (
                <text
                  key={SIMULATOR_STAGES[i].id}
                  x={cx}
                  y={26}
                  textAnchor="middle"
                  fill={i <= activeStageIndex ? '#CBD5E1' : '#475569'}
                  fontSize="12"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="600"
                >
                  {SIMULATOR_STAGES[i].stepNumber}. {SIMULATOR_STAGES[i].title}
                </text>
              ))}

              {NETWORK_EDGES.map((edge) => {
                const fromNode = nodeMap.get(edge.from);
                const toNode = nodeMap.get(edge.to);
                if (!fromNode || !toNode) return null;

                const isEdgeActive =
                  (hasStarted ? activeStageIndex : 0) >= edge.stageIndex;
                const isAnimatingNow =
                  hasStarted && activeStageIndex === edge.stageIndex;
                const edgeStageMeta = SIMULATOR_STAGES[edge.stageIndex];
                const edgeColor = getStageColorClasses(edgeStageMeta.accentColor).edgeStroke;

                return (
                  <g key={`${edge.from}-${edge.to}`}>
                    <line
                      x1={fromNode.x}
                      y1={fromNode.y}
                      x2={toNode.x}
                      y2={toNode.y}
                      stroke={isEdgeActive ? edgeColor : '#1E293B'}
                      strokeOpacity={isEdgeActive ? 0.7 : 0.75}
                      strokeWidth={isEdgeActive ? 2.2 : 1.2}
                      strokeDasharray={isAnimatingNow ? '6 4' : undefined}
                      className="transition-all duration-300"
                    />
                    {isAnimatingNow && (
                      <circle r="3.5" fill={edgeColor}>
                        <animateMotion
                          dur={`${1.3 / speedMultiplier}s`}
                          repeatCount="indefinite"
                          path={`M${fromNode.x},${fromNode.y} L${toNode.x},${toNode.y}`}
                        />
                      </circle>
                    )}
                  </g>
                );
              })}

              {NETWORK_NODES.map((node) => {
                const currentReachedStage = hasStarted ? activeStageIndex : 0;
                const isActive = node.stageIndex <= currentReachedStage;
                const isJustReached =
                  hasStarted && node.stageIndex === activeStageIndex;
                const nodeStageColor = getStageColorClasses(
                  SIMULATOR_STAGES[node.stageIndex].accentColor,
                );

                return (
                  <g key={node.id}>
                    {isJustReached && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r="26"
                        fill="none"
                        stroke={nodeStageColor.nodeStroke}
                        strokeWidth="1.5"
                        strokeOpacity="0.45"
                      >
                        <animate
                          attributeName="r"
                          values="20;29;20"
                          dur="1.8s"
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="stroke-opacity"
                          values="0.6;0.1;0.6"
                          dur="1.8s"
                          repeatCount="indefinite"
                        />
                      </circle>
                    )}

                    <circle
                      cx={node.x}
                      cy={node.y}
                      r="19"
                      fill={isActive ? nodeStageColor.nodeFill : '#131C31'}
                      stroke={isActive ? nodeStageColor.nodeStroke : '#334155'}
                      strokeWidth={isActive ? 2 : 1.5}
                      className="transition-all duration-300"
                    />

                    <foreignObject
                      x={node.x - 10}
                      y={node.y - 10}
                      width="20"
                      height="20"
                      className="pointer-events-none"
                    >
                      <div className="flex h-full w-full items-center justify-center">
                        {renderNodeIcon(node.role, isActive)}
                      </div>
                    </foreignObject>

                    <text
                      x={node.x}
                      y={node.y + 33}
                      textAnchor="middle"
                      fill={isActive ? '#E2E8F0' : '#64748B'}
                      fontSize="11"
                      fontFamily="DM Sans, sans-serif"
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        <aside className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#131C31] p-6 xl:col-span-4">
          <div className="space-y-5">
            <div>
              <p className="font-mono text-xs text-blue-400 tabular-nums">
                Stage {currentStage.stepNumber} of 04
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-slate-100">
                {currentStage.title}: {currentStage.subtitle}
              </h3>
            </div>

            {isContainmentReached ? (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                <p className="font-semibold text-emerald-100">
                  Spread Contained Before Mainstream Belief
                </p>
                <p className="mt-1 text-xs leading-relaxed text-emerald-200/90">
                  When readers pause and verify sources early, peer trust transfer and offline harm are sharply reduced.
                </p>
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-slate-300">
                {currentStage.description}
              </p>
            )}

            <div className="border-t border-slate-800/80 pt-4">
              <p className="text-xs font-semibold text-slate-200">
                Mechanism
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                {currentStage.mechanism}
              </p>
            </div>

            <div className="space-y-3 border-t border-slate-800/80 pt-4">
              <div className="flex items-center gap-2 text-xs font-medium text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Illustrative Simulation Figures</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-3.5">
                  <p className="text-xs text-slate-400">Illustrative Reach</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-100 tabular-nums">
                    {displayedReach.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-3.5">
                  <p className="text-xs text-slate-400">Illustrative Shares</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-100 tabular-nums">
                    {displayedShares.toLocaleString()}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-400">
                Values above are illustrative estimates for comparison across scenarios—not live social telemetry.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
            <button
              type="button"
              disabled={activeStageIndex === 0}
              onClick={() => handleSelectStage(Math.max(0, activeStageIndex - 1))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              disabled={activeStageIndex >= maxAllowedStage}
              onClick={() =>
                handleSelectStage(Math.min(maxAllowedStage, activeStageIndex + 1))
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
            >
              <span>Next Stage</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
