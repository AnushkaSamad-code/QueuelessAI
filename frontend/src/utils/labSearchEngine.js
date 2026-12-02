export const GRAPH_NODES = [
  {
    id: 'ENTRY',
    label: 'Entry / Arrival',
    shortLabel: 'Entry',
    x: 90,
    y: 190,
    h: 11,
    role: 'START',
  },
  {
    id: 'MAIN_REC',
    label: 'Main Reception',
    shortLabel: 'Reception',
    x: 270,
    y: 90,
    h: 7,
    role: 'STAGE_1',
  },
  {
    id: 'KIOSK',
    label: 'Self-Kiosk',
    shortLabel: 'Kiosk',
    x: 230,
    y: 285,
    h: 9,
    role: 'STAGE_1',
  },
  {
    id: 'NURSE',
    label: 'Nurse Pre-Check',
    shortLabel: 'Pre-Check',
    x: 410,
    y: 285,
    h: 7,
    role: 'STAGE_1B',
  },
  {
    id: 'WING_A',
    label: 'Wing A: Phlebotomy',
    shortLabel: 'Wing A',
    x: 575,
    y: 105,
    h: 3,
    wingId: 'wing-a',
    role: 'WING',
  },
  {
    id: 'WING_B',
    label: 'Wing B: Express Lab',
    shortLabel: 'Wing B',
    x: 575,
    y: 265,
    h: 3,
    wingId: 'wing-b',
    role: 'WING',
  },
  {
    id: 'PRINT_DESK',
    label: 'Wing C: Print Desk',
    shortLabel: 'Print Desk',
    x: 765,
    y: 105,
    h: 2,
    wingId: 'wing-c',
    role: 'FINAL',
  },
  {
    id: 'PORTAL',
    label: 'Digital Portal Release',
    shortLabel: 'Portal',
    x: 765,
    y: 265,
    h: 1,
    role: 'FINAL',
  },
  {
    id: 'GOAL',
    label: 'Service Completed',
    shortLabel: 'Completed',
    x: 940,
    y: 185,
    h: 0,
    role: 'GOAL',
  },
];

export function buildLabGraphEdges(wings, tickets) {
  const wingMap = Object.fromEntries(wings.map((w) => [w.id, w]));

  const getWingQueueCount = (wingId) =>
    tickets.filter((t) => t.wingId === wingId && t.status === 'VERIFIED').length;

  const wingA = wingMap['wing-a'];
  const wingB = wingMap['wing-b'];
  const wingC = wingMap['wing-c'];

  const wingAClosed = wingA?.status === 'CLOSED';
  const wingBClosed = wingB?.status === 'CLOSED';
  const wingCClosed = wingC?.status === 'CLOSED';

  const wingACost = 4 + getWingQueueCount('wing-a') * (wingA?.avgServiceMins || 7);
  const wingBCost = 4 + getWingQueueCount('wing-b') * (wingB?.avgServiceMins || 5);

  return [
    { from: 'ENTRY', to: 'MAIN_REC', cost: 12, blocked: false },
    { from: 'ENTRY', to: 'KIOSK', cost: 2, blocked: false },
    { from: 'KIOSK', to: 'NURSE', cost: 2, blocked: false },
    { from: 'MAIN_REC', to: 'WING_A', cost: wingACost, blocked: wingAClosed },
    { from: 'MAIN_REC', to: 'WING_B', cost: wingBCost, blocked: wingBClosed },
    { from: 'NURSE', to: 'WING_A', cost: wingACost, blocked: wingAClosed },
    { from: 'NURSE', to: 'WING_B', cost: wingBCost, blocked: wingBClosed },
    { from: 'WING_A', to: 'PRINT_DESK', cost: 10, blocked: wingCClosed },
    { from: 'WING_A', to: 'PORTAL', cost: 2, blocked: false },
    { from: 'WING_B', to: 'PRINT_DESK', cost: 10, blocked: wingCClosed },
    { from: 'WING_B', to: 'PORTAL', cost: 2, blocked: false },
    { from: 'PRINT_DESK', to: 'GOAL', cost: 2, blocked: wingCClosed },
    { from: 'PORTAL', to: 'GOAL', cost: 1, blocked: false },
  ];
}

export function runLabSearch(algorithm, wings, tickets, targetToken = null) {
  const edges = buildLabGraphEdges(wings, tickets);
  const nodeMap = Object.fromEntries(GRAPH_NODES.map((n) => [n.id, n]));

  const adj = {};
  GRAPH_NODES.forEach((n) => {
    adj[n.id] = [];
  });
  edges.forEach((e) => {
    if (!e.blocked) {
      adj[e.from].push({ to: e.to, cost: e.cost });
    }
  });

  const traceSteps = [];
  const explored = new Set();

  // Preferred wing hint from target token (informational only; graph edges remain objective)
  const preferredWingId = targetToken?.wingId || null;

  if (algorithm === 'BFS') {
    const queue = [{ id: 'ENTRY', path: ['ENTRY'], g: 0 }];
    const visited = new Set(['ENTRY']);

    while (queue.length > 0) {
      const current = queue.shift();
      const node = nodeMap[current.id];
      explored.add(current.id);

      traceSteps.push({
        step: traceSteps.length + 1,
        currentNode: current.id,
        g: current.g,
        h: node.h,
        f: current.g,
        frontier: queue.map((q) => q.id),
        explored: Array.from(explored),
        pathSoFar: current.path,
        action:
          current.id === 'GOAL'
            ? `Goal reached in ${current.path.length - 1} hops (${current.g} min total)`
            : `Expanded ${node.label} (depth ${current.path.length - 1})`,
      });

      if (current.id === 'GOAL') {
        return {
          algorithm,
          reachable: true,
          path: current.path,
          hops: current.path.length - 1,
          totalCost: current.g,
          nodesExpanded: explored.size,
          traceSteps,
          edges,
          preferredWingId,
        };
      }

      for (const neighbor of adj[current.id]) {
        if (!visited.has(neighbor.to)) {
          visited.add(neighbor.to);
          queue.push({
            id: neighbor.to,
            path: [...current.path, neighbor.to],
            g: current.g + neighbor.cost,
          });
        }
      }
    }
  } else {
    // UCS or A*
    const isAStar = algorithm === 'A*';
    const pq = [
      {
        id: 'ENTRY',
        path: ['ENTRY'],
        g: 0,
        h: nodeMap['ENTRY'].h,
        f: isAStar ? nodeMap['ENTRY'].h : 0,
      },
    ];
    const bestG = { ENTRY: 0 };

    while (pq.length > 0) {
      pq.sort((a, b) => a.f - b.f || a.g - b.g);
      const current = pq.shift();

      if (explored.has(current.id)) continue;
      explored.add(current.id);
      const node = nodeMap[current.id];

      traceSteps.push({
        step: traceSteps.length + 1,
        currentNode: current.id,
        g: current.g,
        h: node.h,
        f: isAStar ? current.g + node.h : current.g,
        frontier: pq.map((item) => item.id),
        explored: Array.from(explored),
        pathSoFar: current.path,
        action:
          current.id === 'GOAL'
            ? `Optimal goal reached: ${current.g} min across ${current.path.length - 1} hops`
            : `Expanded ${node.label} with g=${current.g}${
                isAStar ? `, h=${node.h}, f=${current.g + node.h}` : ''
              }`,
      });

      if (current.id === 'GOAL') {
        return {
          algorithm,
          reachable: true,
          path: current.path,
          hops: current.path.length - 1,
          totalCost: current.g,
          nodesExpanded: explored.size,
          traceSteps,
          edges,
          preferredWingId,
        };
      }

      for (const neighbor of adj[current.id]) {
        const nextG = current.g + neighbor.cost;
        if (bestG[neighbor.to] === undefined || nextG < bestG[neighbor.to]) {
          bestG[neighbor.to] = nextG;
          const nh = nodeMap[neighbor.to].h;
          pq.push({
            id: neighbor.to,
            path: [...current.path, neighbor.to],
            g: nextG,
            h: nh,
            f: isAStar ? nextG + nh : nextG,
          });
        }
      }
    }
  }

  return {
    algorithm,
    reachable: false,
    path: [],
    hops: 0,
    totalCost: Infinity,
    nodesExpanded: explored.size,
    traceSteps,
    edges,
    preferredWingId,
  };
}

export function compareAllAlgorithms(wings, tickets, targetToken = null) {
  return ['BFS', 'UCS', 'A*'].map((alg) => {
    const res = runLabSearch(alg, wings, tickets, targetToken);
    const note = !res.reachable
      ? 'Goal unreachable (wing closed)'
      : alg === 'BFS'
      ? 'Minimum hops; ignores edge wait times'
      : alg === 'UCS'
      ? 'Optimal weighted time; explores uniformly'
      : 'Optimal weighted time with admissible h(n)';
    return { ...res, note };
  });
}
