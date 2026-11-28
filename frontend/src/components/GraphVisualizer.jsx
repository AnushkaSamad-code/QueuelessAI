import { useEffect, useMemo, useState } from "react";
import { compareRoute } from "../api";

const ALGORITHMS = ["BFS", "UCS", "A*"];
const GRAPH_STATES = [
  "Registration",
  "Sample Collection",
  "Manual Bench Analysis",
  "Analyzer Intake",
  "Automated Analysis",
  "Result Validation",
  "Report Collection",
  "Service Completed",
];
const NODE_WIDTH = 180;
const NODE_HEIGHT = 70;

function costLabel(cost) {
  return Number.isInteger(cost) ? `${cost} min` : `${cost.toFixed(1)} min`;
}

function edgeEndpoints(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const horizontalRatio = NODE_WIDTH / 2 / Math.abs(dx || Number.EPSILON);
  const verticalRatio = NODE_HEIGHT / 2 / Math.abs(dy || Number.EPSILON);
  const fromRatio = Math.min(horizontalRatio, verticalRatio);
  const toRatio = fromRatio;
  return {
    x1: from.x + dx * fromRatio,
    y1: from.y + dy * fromRatio,
    x2: to.x - dx * toRatio,
    y2: to.y - dy * toRatio,
  };
}

/**
 * @param {{ services: import("../types").Service[] }} props
 */
export default function GraphVisualizer({ services }) {
  const [serviceId, setServiceId] = useState(services[0]?.service_id ?? "");
  const [startState, setStartState] = useState("Registration");
  const [goalState, setGoalState] = useState("Service Completed");
  const [algorithm, setAlgorithm] = useState("A*");
  const [comparison, setComparison] = useState(null);
  const [stepIndex, setStepIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState(1);
  const [animationIntervalMs, setAnimationIntervalMs] = useState(750);

  useEffect(() => {
    if (!services.length) {
      setServiceId("");
    } else if (!services.some((service) => service.service_id === serviceId)) {
      setServiceId(services[0].service_id);
    }
  }, [services, serviceId]);

  useEffect(() => {
    if (!serviceId || !startState || !goalState) {
      setComparison(null);
      setLoading(false);
      return undefined;
    }
    let active = true;
    setComparison(null);
    setStepIndex(-1);
    setPlaying(false);
    setError("");
    setLoading(true);
    compareRoute(serviceId, startState, goalState)
      .then((result) => {
        if (active) setComparison(result);
      })
      .catch((requestError) => {
        if (active) {
          setComparison(null);
          setError(requestError instanceof Error ? requestError.message : "Search comparison failed.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [serviceId, startState, goalState, algorithm]);

  const result = comparison?.results?.[algorithm];
  const trace = result?.trace_steps ?? [];
  const currentStep = stepIndex >= 0 ? trace[stepIndex] ?? null : null;
  const visited = useMemo(() => new Set(currentStep?.visited ?? []), [currentStep]);
  const frontier = useMemo(() => new Set(currentStep?.frontier ?? []), [currentStep]);
  const finished = stepIndex >= 0 && stepIndex === trace.length - 1;
  const optimalPath = useMemo(
    () => new Set(finished ? result?.optimal_path ?? [] : []),
    [finished, result],
  );
  const optimalPathEdges = useMemo(() => {
    const path = finished ? result?.optimal_path ?? [] : [];
    return new Set(path.slice(1).map((node, index) => `${path[index]}\u0000${node}`));
  }, [finished, result]);
  const traversedEdges = useMemo(() => {
    const edges = new Set();
    trace.slice(0, stepIndex + 1).forEach((step) => {
      (step.traversed_edges ?? []).forEach((edge) => {
        edges.add(`${edge.source}\u0000${edge.target}`);
      });
    });
    return edges;
  }, [stepIndex, trace]);
  const currentEdges = useMemo(
    () => new Set((currentStep?.traversed_edges ?? []).map((edge) => `${edge.source}\u0000${edge.target}`)),
    [currentStep],
  );
  const nodes = comparison?.graph?.nodes ?? [];
  const edges = comparison?.graph?.edges ?? [];
  const graphStates = nodes.length ? nodes.map((node) => node.id) : GRAPH_STATES;
  const graphWidth = comparison?.graph?.width ?? 1400;
  const graphHeight = comparison?.graph?.height ?? 420;
  const noRoute = Boolean(result && result.optimal_path.length === 0);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => {
      setStepIndex((current) => Math.min(current + 1, trace.length - 1));
    }, animationIntervalMs);
    return () => window.clearInterval(timer);
  }, [animationIntervalMs, playing, trace.length]);

  useEffect(() => {
    if (playing && (!trace.length || stepIndex >= trace.length - 1)) setPlaying(false);
  }, [playing, stepIndex, trace.length]);

  function resetExecution() {
    setPlaying(false);
    setStepIndex(-1);
    setZoom(1);
  }

  function chooseService(value) {
    if (value === serviceId) return;
    resetExecution();
    setComparison(null);
    setError("");
    setServiceId(value);
  }

  function chooseGoal(value) {
    if (value === goalState) return;
    resetExecution();
    setComparison(null);
    setError("");
    setGoalState(value);
  }

  function chooseStart(value) {
    if (value === startState) return;
    resetExecution();
    setComparison(null);
    setError("");
    setStartState(value);
  }

  function chooseAlgorithm(value) {
    if (value === algorithm) return;
    resetExecution();
    setComparison(null);
    setError("");
    setAlgorithm(value);
  }

  return (
    <div className="academic-page">
      <section className="panel problem-formulation">
        <div className="panel-heading">
          <div className="panel-eyebrow">PROBLEM A · SERVICE ROUTE SEARCH</div>
          <h2>Problem Formulation</h2>
          <p>Route search is separate from counter assignment. Manual and automated analysis routes use instructional estimates.</p>
        </div>
        <div className="formulation-grid">
          {[
            ["Initial State", startState],
            ["Goal State", goalState],
            ["Actions", (comparison?.problem_formulation?.actions ?? []).join("; ") || "Follow a supported workflow transition"],
            ["Transition Model", comparison?.problem_formulation?.transition_model ?? "Directed weighted transitions through laboratory processing."],
            ["State Space", comparison?.problem_formulation?.state_space ?? graphStates.join(", ")],
            ["Graph Representation", "Directed weighted graph with manual bench and automated analyzer alternatives."],
            ["Dictionary Representation", "Each state maps to its outgoing actions and successor states."],
            ["Path Cost Function", comparison?.problem_formulation?.path_cost_function ?? "g(n) = cumulative estimated workflow duration in minutes"],
            ["Heuristic Function h(n)", comparison?.problem_formulation?.heuristic_function ?? "Minimum estimated remaining route cost to the selected goal."],
            ["Goal Test", `Current state equals ${goalState}`],
          ].map(([label, value]) => (
            <div className="formulation-item" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="panel graph-visualizer">
        <div className="graph-toolbar">
          <div className="graph-toolbar-heading">
            <span className="graph-kicker">INTERACTIVE SEARCH TRACE</span>
            <h2>Diagnostic workflow alternatives</h2>
            <p>BFS minimizes transitions; UCS and A* minimize estimated workflow duration.</p>
          </div>
          <div className="graph-controls">
            <label>
              <span>Service</span>
              <select value={serviceId} onChange={(event) => chooseService(event.target.value)} disabled={!services.length}>
                {services.map((service) => (
                  <option value={service.service_id} key={service.service_id}>{service.name}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Start state</span>
              <select value={startState} onChange={(event) => chooseStart(event.target.value)}>
                {graphStates.map((state) => <option value={state} key={state}>{state}</option>)}
              </select>
            </label>
            <label>
              <span>Goal state</span>
              <select value={goalState} onChange={(event) => chooseGoal(event.target.value)}>
                {graphStates.map((state) => <option value={state} key={state}>{state}</option>)}
              </select>
            </label>
            <label>
              <span>Trace algorithm</span>
              <select value={algorithm} onChange={(event) => chooseAlgorithm(event.target.value)}>
                {ALGORITHMS.map((name) => <option value={name} key={name}>{name}</option>)}
              </select>
            </label>
          </div>
        </div>

        <div className="graph-execution-layout">
          <div className="graph-display-column">
            <div className="graph-action-toolbar" aria-label="Graph controls">
              <button className="button button-secondary button-small" type="button" onClick={() => setZoom((value) => Math.max(0.7, Number((value - 0.1).toFixed(1))))} aria-label="Zoom out">−</button>
              <span className="graph-zoom-value">{Math.round(zoom * 100)}%</span>
              <button className="button button-secondary button-small" type="button" onClick={() => setZoom((value) => Math.min(1.4, Number((value + 0.1).toFixed(1))))} aria-label="Zoom in">+</button>
              <button className="button button-secondary button-small" type="button" onClick={() => setZoom(1)}>Fit</button>
              <button className="button button-secondary button-small" type="button" onClick={resetExecution}>Reset</button>
              <button className="button button-primary button-small" type="button" disabled={loading || !trace.length} onClick={() => { setPlaying(false); setStepIndex(0); }}>Explore</button>
              <label className="graph-speed-control" htmlFor="graph-animation-speed">
                <span>Speed</span>
                <input id="graph-animation-speed" type="range" min="250" max="1500" step="50" value={animationIntervalMs} onChange={(event) => setAnimationIntervalMs(Number(event.target.value))} aria-label="Animation speed" />
                <small>{(1000 / animationIntervalMs).toFixed(1)} steps/s</small>
              </label>
              <span className="graph-action-spacer" />
              <button className="button button-secondary button-small" type="button" disabled={loading || stepIndex < 0} onClick={() => { setPlaying(false); setStepIndex((value) => Math.max(-1, value - 1)); }}>Step Back</button>
              <button className="button button-primary button-small" type="button" disabled={loading || !trace.length} onClick={() => { if (stepIndex >= trace.length - 1) setStepIndex(-1); setPlaying((value) => !value); }}>{playing ? "Pause" : "Play"}</button>
              <button className="button button-secondary button-small" type="button" disabled={loading || !trace.length} onClick={() => { setPlaying(false); setStepIndex((value) => Math.min(trace.length - 1, value + 1)); }}>Step Forward</button>
            </div>
            <div className="graph-legend">
              <span><i className="legend-unvisited" /> Unvisited</span>
              <span><i className="legend-start" /> Start node</span>
              <span><i className="legend-current" /> Exploring</span>
              <span><i className="legend-explored" /> Explored</span>
              <span><i className="legend-frontier" /> Frontier</span>
              <span><i className="legend-optimal" /> Optimal path</span>
              <span><i className="legend-goal" /> Goal node</span>
            </div>
            <div className="route-graph-wrap">
              <svg
                className="route-graph"
                viewBox={`0 0 ${graphWidth} ${graphHeight}`}
                style={{ minWidth: `${graphWidth}px`, height: `${graphHeight}px` }}
                role="img"
                aria-label={`Diagnostic service graph from ${startState} to ${goalState}`}
              >
                <defs>
                  <marker id="route-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                    <path d="M0,0 L0,6 L7,3 z" />
                  </marker>
                </defs>
                {!loading && comparison && <g transform={`translate(${graphWidth / 2} ${graphHeight / 2}) scale(${zoom}) translate(${-graphWidth / 2} ${-graphHeight / 2})`}>
                  {edges.map((edge) => {
                    const from = nodes.find((node) => node.id === edge.source);
                    const to = nodes.find((node) => node.id === edge.target);
                    if (!from || !to) return null;
                    const edgeKey = `${edge.source}\u0000${edge.target}`;
                    const endpoints = edgeEndpoints(from, to);
                    const onPath = optimalPathEdges.has(edgeKey);
                    const isCurrent = currentEdges.has(edgeKey);
                    const wasTraversed = traversedEdges.has(edgeKey);
                    const edgeClass = [
                      "route-edge",
                      wasTraversed && "route-edge-traversed",
                      isCurrent && "route-edge-current",
                      onPath && "route-edge-optimal",
                    ].filter(Boolean).join(" ");
                    return (
                      <g key={`${edge.source}-${edge.target}`} className={edgeClass}>
                        <line {...endpoints} markerEnd="url(#route-arrow)" />
                        <text x={(endpoints.x1 + endpoints.x2) / 2} y={(endpoints.y1 + endpoints.y2) / 2 - 9}>{costLabel(edge.cost)}</text>
                      </g>
                    );
                  })}
                  {nodes.map((node) => {
                    const isStart = node.id === (comparison.problem_formulation?.initial_state ?? startState);
                    const isGoal = node.id === goalState;
                    const isCurrent = currentStep?.current_node === node.id;
                    const costs = currentStep?.node_costs?.[node.id];
                    const className = [
                      "route-node",
                      isStart && "route-node-start",
                      isGoal && "route-node-goal",
                      visited.has(node.id) && "route-node-explored",
                      frontier.has(node.id) && "route-node-frontier",
                      optimalPath.has(node.id) && "route-node-optimal",
                      isCurrent && "route-node-current",
                    ].filter(Boolean).join(" ");
                    return (
                      <g className={className} key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                        <rect x={-NODE_WIDTH / 2} y={-NODE_HEIGHT / 2} width={NODE_WIDTH} height={NODE_HEIGHT} rx="13" />
                        <text className="route-node-label" textAnchor="middle" y="-3">{node.label}</text>
                        <text className="route-node-hint" textAnchor="middle" y="18">{isStart ? "INITIAL STATE" : isGoal ? "GOAL STATE" : "SERVICE STAGE"}</text>
                        {algorithm === "A*" && costs && <text className="route-node-costs" textAnchor="middle" y="30">{`g ${costs.g_cost} · h ${costs.h_cost} · f ${costs.f_cost}`}</text>}
                      </g>
                    );
                  })}
                </g>}
              </svg>
              {loading && <div className="graph-loading-overlay">Running {algorithm} search…</div>}
              {!loading && !comparison && !error && <div className="graph-loading-overlay">Select a service to explore its route.</div>}
            </div>
            {error && <div className="alert alert-error" role="alert">{error}</div>}
            {noRoute && <div className="alert alert-warning" role="status">No valid route found from {startState} to {goalState}. You can still step through the explored states.</div>}
          </div>

          <aside className="graph-trace-panel" aria-live="polite">
            <span className="graph-kicker">{algorithm} EXECUTION</span>
            <h3>{currentStep ? `Step ${currentStep.step + 1}` : "Execution trace"}</h3>
            {currentStep ? <>
              <div className="trace-detail"><span>Current state</span><strong>{currentStep.current_node}</strong></div>
              <div className="trace-detail"><span>Action</span><strong>{currentStep.action.replaceAll("_", " ")}</strong></div>
              <div className="trace-detail"><span>g(n) · h(n) · f(n)</span><strong>{costLabel(currentStep.g_cost)} · {costLabel(currentStep.h_cost)} · {costLabel(currentStep.f_cost)}</strong></div>
              <div className="trace-detail"><span>Frontier</span><strong>{currentStep.frontier.length ? currentStep.frontier.join(", ") : "Empty"}</strong></div>
              {algorithm === "A*" && currentStep.frontier_costs.length > 0 && <div className="trace-detail"><span>Open-set scores</span><strong>{currentStep.frontier_costs.map((entry) => `${entry.node}: g ${entry.g_cost}, h ${entry.h_cost}, f ${entry.f_cost}`).join(" · ")}</strong></div>}
              <div className="trace-detail"><span>Expanded</span><strong>{currentStep.visited.length ? currentStep.visited.join(", ") : "None"}</strong></div>
            </> : <p>{loading ? "Waiting for the selected search to finish." : error ? "Trace unavailable because the search failed." : noRoute ? "No active trace step. Explore to inspect the unsuccessful search." : "No active trace step. Select Explore, Next, or Play."}</p>}
          </aside>
        </div>
      </section>

      <section className="panel comparison-panel">
        <div className="panel-heading">
          <div className="panel-eyebrow">SAME SERVICE · SAME TARGET</div>
          <h2>Algorithm Comparison</h2>
          <p>All algorithms are recomputed for the current service and goal state.</p>
        </div>
        <div className="table-scroll">
          <table className="data-table comparison-table">
            <thead><tr><th>Algorithm</th><th>Path</th><th>Total Cost</th><th>Nodes Expanded</th><th>Result</th></tr></thead>
            <tbody>
              {ALGORITHMS.map((name) => {
                const item = comparison?.results?.[name];
                return (
                  <tr key={name}>
                    <td><button className={`algorithm-chip ${algorithm === name ? "algorithm-chip-active" : ""}`} onClick={() => chooseAlgorithm(name)}>{name}</button></td>
                    <td>{item ? item.optimal_path.length ? item.optimal_path.join(" → ") : "No valid route found" : "—"}</td>
                    <td>{item?.total_cost == null ? "—" : costLabel(item.total_cost)}</td>
                    <td>{item?.nodes_expanded ?? "—"}</td>
                    <td>{!item ? "—" : item.optimal_path.length === 0 ? "Unreachable" : name === "BFS" ? "Fewest edges" : "Weighted-cost optimal"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="algorithm-explanations">
          <p><strong>BFS</strong> explores by edge count, not weight.</p>
          <p><strong>UCS</strong> expands the lowest cumulative path cost g(n).</p>
          <p><strong>A*</strong> expands f(n) = g(n) + h(n), with a shortest-remaining-cost heuristic.</p>
        </div>
      </section>
    </div>
  );
}
