import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  buildLabGraphEdges,
  compareAllAlgorithms,
  GRAPH_NODES,
  runLabSearch,
} from '../utils/labSearchEngine';

const ALGORITHMS = [
  { id: 'BFS', label: 'BFS (Unweighted)' },
  { id: 'UCS', label: 'UCS (Uniform Cost)' },
  { id: 'A*', label: 'A* Search' },
];

export default function AiSearchLab({ wings, tickets }) {
  const [algorithm, setAlgorithm] = useState('A*');
  const [targetTokenId, setTargetTokenId] = useState(
    tickets[0]?.token || 'Q101'
  );
  const [openDropdown, setOpenDropdown] = useState(null); // 'alg' | 'token' | null

  const [searchResult, setSearchResult] = useState(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [bottomTab, setBottomTab] = useState('comparison'); // 'comparison' | 'formulation'

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const controlsRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (controlsRef.current && !controlsRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Auto-clear trace if wing statuses or queues change underneath
  useEffect(() => {
    setSearchResult(null);
    setStepIdx(0);
    setIsPlaying(false);
  }, [wings]);

  // Playback timer
  useEffect(() => {
    if (!isPlaying || !searchResult?.traceSteps?.length) return;
    if (stepIdx >= searchResult.traceSteps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setStepIdx((i) => Math.min(i + 1, searchResult.traceSteps.length - 1));
    }, 850);
    return () => clearTimeout(timer);
  }, [isPlaying, stepIdx, searchResult]);

  const targetToken =
    tickets.find((t) => t.token === targetTokenId) || tickets[0];

  const liveEdges = useMemo(
    () => buildLabGraphEdges(wings, tickets),
    [wings, tickets]
  );

  const comparisonRows = useMemo(
    () => compareAllAlgorithms(wings, tickets, targetToken),
    [wings, tickets, targetToken]
  );

  const nodeMap = useMemo(
    () => Object.fromEntries(GRAPH_NODES.map((n) => [n.id, n])),
    []
  );

  const handleAlgorithmChange = (algId) => {
    setAlgorithm(algId);
    setOpenDropdown(null);
    setSearchResult(null);
    setStepIdx(0);
    setIsPlaying(false);
  };

  const handleTokenChange = (tok) => {
    setTargetTokenId(tok);
    setOpenDropdown(null);
    setSearchResult(null);
    setStepIdx(0);
    setIsPlaying(false);
  };

  const handleRunSearch = () => {
    const res = runLabSearch(algorithm, wings, tickets, targetToken);
    setSearchResult(res);
    setStepIdx(0);
    setIsPlaying(false);
  };

  const currentStep =
    searchResult && searchResult.traceSteps.length > 0
      ? searchResult.traceSteps[
          Math.min(stepIdx, searchResult.traceSteps.length - 1)
        ]
      : null;

  const isFinalStep =
    searchResult &&
    searchResult.traceSteps.length > 0 &&
    stepIdx === searchResult.traceSteps.length - 1;

  const activeOptimalPath =
    isFinalStep && searchResult.reachable ? searchResult.path : [];

  const isEdgeOnOptimalPath = (from, to) => {
    for (let i = 0; i < activeOptimalPath.length - 1; i += 1) {
      if (activeOptimalPath[i] === from && activeOptimalPath[i + 1] === to) {
        return true;
      }
    }
    return false;
  };

  const getNodeStyle = (node) => {
    if (currentStep) {
      if (currentStep.currentNode === node.id) {
        return {
          fill: '#172B4D',
          stroke: '#172B4D',
          text: '#FFFFFF',
          badgeBg: '#EAE4F8',
          badgeText: '#172B4D',
        };
      }
      if (activeOptimalPath.includes(node.id)) {
        return {
          fill: '#ECFDF5',
          stroke: '#059669',
          text: '#065F46',
          badgeBg: '#D1FAE5',
          badgeText: '#065F46',
        };
      }
      if (currentStep.frontier.includes(node.id)) {
        return {
          fill: '#FEF3C7',
          stroke: '#D97706',
          text: '#92400E',
          badgeBg: '#FDE68A',
          badgeText: '#92400E',
        };
      }
      if (currentStep.explored.includes(node.id)) {
        return {
          fill: '#EAE4F8',
          stroke: '#6D28D9',
          text: '#172B4D',
          badgeBg: '#FFFFFF',
          badgeText: '#172B4D',
        };
      }
    }
    if (node.role === 'START') {
      return {
        fill: '#EAE4F8',
        stroke: '#172B4D',
        text: '#172B4D',
        badgeBg: '#FFFFFF',
        badgeText: '#172B4D',
      };
    }
    if (node.role === 'GOAL') {
      return {
        fill: '#F0FDF4',
        stroke: '#16A34A',
        text: '#166534',
        badgeBg: '#DCFCE7',
        badgeText: '#166534',
      };
    }
    return {
      fill: '#FFFFFF',
      stroke: '#CBD5E1',
      text: '#172B4D',
      badgeBg: '#F7F8FC',
      badgeText: '#475569',
    };
  };

  const hasClosedWing = wings.some((w) => w.status === 'CLOSED');
  const selectedAlgLabel =
    ALGORITHMS.find((a) => a.id === algorithm)?.label || algorithm;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Academic Lab · State-Space Search
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#172B4D] mt-0.5">
            AI Search &amp; Multi-Branch Graph Visualizer
          </h1>
        </div>
        {hasClosedWing && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Closed wing detected — incoming edges marked BLOCKED / ∞</span>
          </div>
        )}
      </div>

      {/* Top Control Bar (Max 4 Clean Controls) */}
      <div
        ref={controlsRef}
        className="bg-white rounded-2xl border border-[#E2E8F0] p-4 flex flex-wrap items-center justify-between gap-4 relative z-30"
      >
        <div className="flex flex-wrap items-center gap-3">
          {/* Control 1: Algorithm Selector */}
          <div className="relative z-30">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={openDropdown === 'alg'}
              onClick={() =>
                setOpenDropdown(openDropdown === 'alg' ? null : 'alg')
              }
              className="inline-flex items-center justify-between gap-3 min-w-[200px] px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-semibold text-[#172B4D] hover:border-[#172B4D]/40 cursor-pointer"
            >
              <span>{selectedAlgLabel}</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 transition-transform ${
                  openDropdown === 'alg' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openDropdown === 'alg' && (
              <ul
                role="listbox"
                className="absolute left-0 mt-1.5 w-56 bg-white rounded-xl border border-[#E2E8F0] shadow-lg py-1.5 z-40"
              >
                {ALGORITHMS.map((alg) => (
                  <li key={alg.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={algorithm === alg.id}
                      onClick={() => handleAlgorithmChange(alg.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2 text-sm text-left cursor-pointer ${
                        algorithm === alg.id
                          ? 'bg-[#EAE4F8] text-[#172B4D] font-semibold'
                          : 'text-[#172B4D] hover:bg-[#F0EDF8]'
                      }`}
                    >
                      <span>{alg.label}</span>
                      {algorithm === alg.id && <Check className="w-4 h-4" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Control 2: Target Token Selector */}
          <div className="relative z-30">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={openDropdown === 'token'}
              onClick={() =>
                setOpenDropdown(openDropdown === 'token' ? null : 'token')
              }
              className="inline-flex items-center justify-between gap-3 min-w-[210px] px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#172B4D] hover:border-[#172B4D]/40 cursor-pointer"
            >
              <span className="truncate">
                <span className="font-mono-tabular font-bold">
                  {targetToken?.token}
                </span>{' '}
                <span className="text-slate-500 font-normal">
                  · {targetToken?.patientName}
                </span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 transition-transform shrink-0 ${
                  openDropdown === 'token' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openDropdown === 'token' && (
              <ul
                role="listbox"
                className="absolute left-0 mt-1.5 w-64 bg-white rounded-xl border border-[#E2E8F0] shadow-lg py-1.5 z-40 max-h-60 overflow-y-auto"
              >
                {tickets.map((t) => (
                  <li key={t.token}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={targetTokenId === t.token}
                      onClick={() => handleTokenChange(t.token)}
                      className={`w-full flex items-center justify-between px-3.5 py-2 text-sm text-left cursor-pointer ${
                        targetTokenId === t.token
                          ? 'bg-[#EAE4F8] text-[#172B4D] font-semibold'
                          : 'text-[#172B4D] hover:bg-[#F0EDF8]'
                      }`}
                    >
                      <span className="truncate">
                        <span className="font-mono-tabular font-bold">
                          {t.token}
                        </span>{' '}
                        · {t.patientName}
                      </span>
                      {targetTokenId === t.token && (
                        <Check className="w-4 h-4 shrink-0" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Control 3: Run Search Button */}
          <button
            type="button"
            onClick={handleRunSearch}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#1E3A63] transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>Run Search</span>
          </button>
        </div>

        {/* Control 4: Execution Status Pill */}
        <div className="px-3 py-1.5 rounded-xl bg-[#EAE4F8] text-[#172B4D] text-xs font-mono-tabular font-semibold">
          {searchResult
            ? searchResult.reachable
              ? `Step ${stepIdx + 1} / ${searchResult.traceSteps.length} · ${
                  searchResult.totalCost
                }m`
              : 'Unreachable Goal'
            : 'Ready to Execute'}
        </div>
      </div>

      {/* Unreachable Goal Alert */}
      {searchResult && !searchResult.reachable && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-800">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <div>
            <div className="text-sm font-semibold">
              No valid route available
            </div>
            <div className="text-xs text-rose-700">
              All intermediate diagnostic wings are currently CLOSED. Re-open
              Wing A or Wing B in DS &amp; Admin Lab to restore routing.
            </div>
          </div>
        </div>
      )}

      {/* Center 2-Column Split: 65% Interactive SVG Graph + 35% Playback & Trace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interactive SVG Graph Canvas */}
        <section className="lg:col-span-8 bg-white rounded-2xl border border-[#E2E8F0] p-6 flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-[#172B4D]">
                Multi-Branch Diagnostic Lab Graph
              </h2>
              <p className="text-xs text-slate-500">
                Edge weights reflect real-time wing queue loads (minutes)
              </p>
            </div>

            {/* Graph Viewport Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.4, +(z + 0.15).toFixed(2)))}
                title="Zoom In"
                className="p-2 rounded-lg border border-[#E2E8F0] text-[#172B4D] hover:bg-[#F0EDF8] cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.15).toFixed(2)))}
                title="Zoom Out"
                className="p-2 rounded-lg border border-[#E2E8F0] text-[#172B4D] hover:bg-[#F0EDF8] cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                title="Fit to Screen"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#172B4D] hover:bg-[#F0EDF8] cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Fit</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                title="Reset View"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#172B4D] hover:bg-[#F0EDF8] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* SVG Canvas */}
          <div className="w-full rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] overflow-hidden">
            <svg
              viewBox="0 0 1040 370"
              className="w-full h-[260px] md:h-[380px] select-none"
            >
              <defs>
                <marker
                  id="arrow-default"
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill="#94A3B8" />
                </marker>
                <marker
                  id="arrow-optimal"
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill="#059669" />
                </marker>
                <marker
                  id="arrow-blocked"
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill="#E11D48" />
                </marker>
              </defs>

              <g
                transform={`translate(${520 * (1 - zoom) + pan.x}, ${
                  185 * (1 - zoom) + pan.y
                }) scale(${zoom})`}
              >
                {/* Edges */}
                {liveEdges.map((edge) => {
                  const fromNode = nodeMap[edge.from];
                  const toNode = nodeMap[edge.to];
                  const isOptimal = isEdgeOnOptimalPath(edge.from, edge.to);

                  const dx = toNode.x - fromNode.x;
                  const dy = toNode.y - fromNode.y;
                  const len = Math.hypot(dx, dy) || 1;
                  const padStart = 58;
                  const padEnd = 62;
                  const x1 = fromNode.x + (dx / len) * padStart;
                  const y1 = fromNode.y + (dy / len) * padStart;
                  const x2 = toNode.x - (dx / len) * padEnd;
                  const y2 = toNode.y - (dy / len) * padEnd;
                  const mx = (x1 + x2) / 2;
                  const my = (y1 + y2) / 2;

                  const stroke = edge.blocked
                    ? '#E11D48'
                    : isOptimal
                    ? '#059669'
                    : '#CBD5E1';
                  const marker = edge.blocked
                    ? 'url(#arrow-blocked)'
                    : isOptimal
                    ? 'url(#arrow-optimal)'
                    : 'url(#arrow-default)';

                  return (
                    <g key={`${edge.from}-${edge.to}`}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={stroke}
                        strokeWidth={isOptimal ? 3 : 2}
                        strokeDasharray={edge.blocked ? '5 4' : undefined}
                        markerEnd={marker}
                      />
                      <rect
                        x={mx - 24}
                        y={my - 11}
                        width={48}
                        height={22}
                        rx={6}
                        fill={edge.blocked ? '#FFF1F2' : '#FFFFFF'}
                        stroke={edge.blocked ? '#FECDD3' : '#E2E8F0'}
                      />
                      <text
                        x={mx}
                        y={my + 4}
                        textAnchor="middle"
                        className="font-mono-tabular"
                        fontSize="11"
                        fontWeight="600"
                        fill={
                          edge.blocked
                            ? '#BE123C'
                            : isOptimal
                            ? '#065F46'
                            : '#475569'
                        }
                      >
                        {edge.blocked ? '∞' : `${edge.cost}m`}
                      </text>
                    </g>
                  );
                })}

                {/* Nodes */}
                {GRAPH_NODES.map((node) => {
                  const style = getNodeStyle(node);
                  const isCurrent = currentStep?.currentNode === node.id;
                  return (
                    <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                      <rect
                        x={-62}
                        y={-30}
                        width={124}
                        height={60}
                        rx={14}
                        fill={style.fill}
                        stroke={style.stroke}
                        strokeWidth={isCurrent ? 3 : 2}
                      />
                      <text
                        x={0}
                        y={-4}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="700"
                        fill={style.text}
                      >
                        {node.shortLabel}
                      </text>
                      <rect
                        x={-44}
                        y={6}
                        width={88}
                        height={17}
                        rx={5}
                        fill={style.badgeBg}
                      />
                      <text
                        x={0}
                        y={18}
                        textAnchor="middle"
                        className="font-mono-tabular"
                        fontSize="9.5"
                        fontWeight="600"
                        fill={style.badgeText}
                      >
                        {isCurrent && currentStep
                          ? `g:${currentStep.g} h:${node.h} f:${currentStep.f}`
                          : `h(n) = ${node.h}m`}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#172B4D]" />
              Current Expanding
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-amber-100 border border-amber-500" />
              Frontier
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#EAE4F8] border border-violet-600" />
              Explored Set
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-50 border border-emerald-600" />
              Optimal Path
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-rose-50 border border-rose-500" />
              Blocked / ∞
            </span>
          </div>
        </section>

        {/* Right: Synchronized Playback & Trace Panel */}
        <section className="lg:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold tracking-tight text-[#172B4D]">
                Execution Trace
              </h2>
              <span className="text-xs font-mono-tabular font-semibold px-2.5 py-1 rounded-lg bg-[#F7F8FC] border border-[#E2E8F0] text-[#172B4D]">
                {currentStep
                  ? `Step ${stepIdx + 1} / ${searchResult.traceSteps.length}`
                  : '0 / 0'}
              </span>
            </div>

            {/* Playback Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!currentStep || stepIdx === 0}
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((i) => Math.max(0, i - 1));
                }}
                title="Step Back"
                className="p-2 rounded-xl border border-[#E2E8F0] text-[#172B4D] hover:bg-[#F0EDF8] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={!currentStep}
                onClick={() => setIsPlaying((p) => !p)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#EAE4F8] text-[#172B4D] text-xs font-semibold hover:bg-[#172B4D] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={
                  !currentStep ||
                  stepIdx >= searchResult.traceSteps.length - 1
                }
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((i) =>
                    Math.min(searchResult.traceSteps.length - 1, i + 1)
                  );
                }}
                title="Step Forward"
                className="p-2 rounded-xl border border-[#E2E8F0] text-[#172B4D] hover:bg-[#F0EDF8] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={!currentStep}
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx(0);
                }}
                title="Reset Trace"
                className="p-2 rounded-xl border border-[#E2E8F0] text-[#172B4D] hover:bg-[#F0EDF8] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Active Step Details */}
            {currentStep ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] space-y-2">
                  <div className="text-xs font-semibold text-[#172B4D]">
                    {currentStep.action}
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="p-2 rounded-lg bg-white border border-[#E2E8F0]">
                      <div className="text-[10px] text-slate-400 font-semibold">
                        g(n)
                      </div>
                      <div className="text-sm font-mono-tabular font-bold text-[#172B4D]">
                        {currentStep.g}m
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-[#E2E8F0]">
                      <div className="text-[10px] text-slate-400 font-semibold">
                        h(n)
                      </div>
                      <div className="text-sm font-mono-tabular font-bold text-[#172B4D]">
                        {currentStep.h}m
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-[#E2E8F0]">
                      <div className="text-[10px] text-slate-400 font-semibold">
                        f(n)
                      </div>
                      <div className="text-sm font-mono-tabular font-bold text-[#172B4D]">
                        {currentStep.f}m
                      </div>
                    </div>
                  </div>
                </div>

                {/* Frontier Pills */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Frontier ({currentStep.frontier.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {currentStep.frontier.length === 0 ? (
                      <span className="text-xs text-slate-400">Empty</span>
                    ) : (
                      currentStep.frontier.map((id, i) => (
                        <span
                          key={`${id}-${i}`}
                          className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-mono-tabular font-semibold"
                        >
                          {nodeMap[id]?.shortLabel || id}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                {/* Explored Pills */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Explored Set ({currentStep.explored.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {currentStep.explored.map((id) => (
                      <span
                        key={id}
                        className="px-2 py-0.5 rounded-md bg-[#EAE4F8] text-[#172B4D] text-[11px] font-mono-tabular font-semibold"
                      >
                        {nodeMap[id]?.shortLabel || id}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] text-center space-y-1.5">
                <div className="text-sm font-semibold text-[#172B4D]">
                  Select Algorithm &amp; Click Run Search
                </div>
                <p className="text-xs text-slate-500">
                  Step through node expansions, frontier states, and g/h/f costs
                  in real time.
                </p>
              </div>
            )}
          </div>

          {currentStep && (
            <div className="pt-3 border-t border-[#E2E8F0] text-[11px] font-mono-tabular text-slate-500">
              Path so far:{' '}
              <span className="text-[#172B4D] font-semibold">
                {currentStep.pathSoFar
                  .map((id) => nodeMap[id]?.shortLabel || id)
                  .join(' → ')}
              </span>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Progressive Disclosure Sub-Tabs */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E8F0] pb-4">
          <button
            type="button"
            onClick={() => setBottomTab('comparison')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              bottomTab === 'comparison'
                ? 'bg-[#EAE4F8] text-[#172B4D]'
                : 'text-slate-600 hover:bg-[#F0EDF8]'
            }`}
          >
            Side-by-Side Algorithm Comparison
          </button>
          <button
            type="button"
            onClick={() => setBottomTab('formulation')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              bottomTab === 'formulation'
                ? 'bg-[#EAE4F8] text-[#172B4D]'
                : 'text-slate-600 hover:bg-[#F0EDF8]'
            }`}
          >
            Formal Problem Formulation
          </button>
        </div>

        {bottomTab === 'comparison' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-4">Algorithm</th>
                  <th className="py-3 px-4">Path Found</th>
                  <th className="py-3 px-4">Hops</th>
                  <th className="py-3 px-4">Total Time Cost (min)</th>
                  <th className="py-3 px-4">Nodes Expanded</th>
                  <th className="py-3 pl-4">Optimality Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {comparisonRows.map((row) => (
                  <tr key={row.algorithm} className="hover:bg-[#F7F8FC]/60">
                    <td className="py-3.5 pr-4 font-mono-tabular font-bold text-[#172B4D]">
                      {row.algorithm}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono-tabular text-slate-700">
                      {row.reachable
                        ? row.path
                            .map((id) => nodeMap[id]?.shortLabel || id)
                            .join(' → ')
                        : 'No valid route'}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular font-semibold text-[#172B4D]">
                      {row.reachable ? row.hops : '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular font-semibold text-[#172B4D]">
                      {row.reachable ? `${row.totalCost} min` : '∞'}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-slate-700">
                      {row.nodesExpanded}
                    </td>
                    <td className="py-3.5 pl-4 text-xs text-slate-600">
                      {row.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            {[
              {
                term: 'Initial State',
                def: 'Patient arrives at Entry / Arrival (ENTRY) with a booked or walk-in diagnostic test.',
              },
              {
                term: 'Goal State',
                def: 'Service Completed (GOAL) after specimen collection/imaging and report release.',
              },
              {
                term: 'Actions',
                def: 'Route to Main Reception, Self-Kiosk → Nurse Pre-Check, Wing A/B, Print Desk, or Digital Portal.',
              },
              {
                term: 'Transition Model T(s, a)',
                def: 'Deterministic state transition along open diagnostic corridor edges (blocked if wing is CLOSED).',
              },
              {
                term: 'Path Cost g(n)',
                def: 'Cumulative travel + queue wait time in minutes; wing edges scale dynamically with live queue count.',
              },
              {
                term: 'Admissible Heuristic h(n) ≤ h*(n)',
                def: 'Minimum zero-queue remaining minutes to GOAL (e.g. ENTRY=11, Kiosk=9, Wing A/B=3, Portal=1, GOAL=0).',
              },
              {
                term: 'Goal Test',
                def: 'True when current expanded node equals GOAL (Service Completed).',
              },
            ].map((item) => (
              <div
                key={item.term}
                className="p-4 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] space-y-1"
              >
                <div className="text-xs font-semibold font-mono-tabular text-[#172B4D]">
                  {item.term}
                </div>
                <p className="text-xs text-slate-600">{item.def}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
