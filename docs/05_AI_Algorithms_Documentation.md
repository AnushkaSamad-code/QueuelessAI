# QueueLess AI — AI Algorithms Documentation

## 1. Search Model

Search operates on a weighted directed graph \(G=(V,E,W)\). A node \(n\) stores its state, parent, path cost \(g(n)\), and remaining route cost. The goal test succeeds when the search reaches `Service Completed`. All edge costs are non-negative.

Let:

- \(b\) be the maximum branching factor;
- \(d\) be the shallowest goal depth;
- \(C^*\) be the optimal solution cost;
- \(\epsilon>0\) be a lower bound on every positive edge cost.

## 2. Breadth-First Search

BFS expands the shallowest unexpanded node first. It is appropriate when each action has equal cost or when minimizing the number of transitions is the objective.

### Pseudocode

```text
BFS(problem):
    frontier <- FIFO queue containing problem.initial
    discovered <- {problem.initial}
    parent <- empty map

    while frontier is not empty:
        node <- frontier.dequeue()
        if problem.goal_test(node):
            return reconstruct_path(parent, node)

        for child in problem.successors(node):
            if child not in discovered:
                discovered.add(child)
                parent[child] <- node
                frontier.enqueue(child)

    return FAILURE
```

### Properties

| Property | Result |
|---|---|
| Completeness | Complete when \(b\) is finite. |
| Optimality | Optimal by number of edges when all edge costs are equal; not generally optimal for unequal durations. |
| Time complexity | \(O(b^{d+1})\). |
| Space complexity | \(O(b^{d+1})\), because the frontier and discovered set are retained. |

## 3. Uniform-Cost Search

UCS expands the frontier node with minimum accumulated path cost \(g(n)\). It is Dijkstra's algorithm over the implicit state graph.

### Pseudocode

```text
UCS(problem):
    frontier <- min-priority queue containing (0, problem.initial)
    best_cost <- {problem.initial: 0}
    parent <- empty map

    while frontier is not empty:
        (cost, node) <- frontier.extract_min()
        if cost != best_cost[node]:
            continue
        if problem.goal_test(node):
            return reconstruct_path(parent, node), cost

        for (child, step_cost) in problem.successors(node):
            new_cost <- cost + step_cost
            if child not in best_cost or new_cost < best_cost[child]:
                best_cost[child] <- new_cost
                parent[child] <- node
                frontier.insert(new_cost, child)

    return FAILURE
```

### Properties

With finite branching and non-negative costs, UCS is complete. If every positive edge cost is at least \(\epsilon\), it expands only nodes with \(g(n)\le C^*\), plus a bounded frontier layer:

$$
T_{\text{UCS}}=O\left(b^{1+\lfloor C^*/\epsilon\rfloor}\right),
\qquad
S_{\text{UCS}}=O\left(b^{1+\lfloor C^*/\epsilon\rfloor}\right).
$$

UCS is optimal for non-negative edge costs because the first goal removed from the priority queue has the least possible path cost.

## 4. A* Search

A* orders the frontier by:

$$
f(n)=g(n)+h(n),
$$

where \(g(n)\) is the cost already incurred and \(h(n)\) estimates the least remaining cost.

### Pseudocode

```text
A_STAR(problem, heuristic):
    frontier <- min-priority queue containing
                (heuristic(problem.initial), 0, problem.initial)
    best_cost <- {problem.initial: 0}
    parent <- empty map

    while frontier is not empty:
        (priority, cost, node) <- frontier.extract_min()
        if cost != best_cost[node]:
            continue
        if problem.goal_test(node):
            return reconstruct_path(parent, node), cost

        for (child, step_cost) in problem.successors(node):
            new_cost <- cost + step_cost
            if child not in best_cost or new_cost < best_cost[child]:
                best_cost[child] <- new_cost
                parent[child] <- node
                frontier.insert(
                    new_cost + heuristic(child),
                    new_cost,
                    child,
                )

    return FAILURE
```

### Properties

| Condition | Result |
|---|---|
| Finite branching and positive lower edge bound \(\epsilon\) | Complete. |
| Admissible \(h\) with graph-search reopenings | Optimal. |
| Consistent \(h\) | Optimal without reopening a closed node; \(f\)-values are non-decreasing along a path. |
| Worst-case time | \(O(b^{1+\lfloor C^*/\epsilon\rfloor})\), with lower practical expansion when \(h\) is informative. |
| Worst-case space | \(O(b^{1+\lfloor C^*/\epsilon\rfloor})\). |

## 5. QueueLess AI Workflow and Heuristic

The directed graph represents two plausible laboratory processing alternatives after sample collection:

- **Manual bench analysis:** fewer state transitions, with a longer modeled processing duration.
- **Automated analyzer:** analyzer intake followed by automated analysis; more transitions, with a shorter modeled processing duration.

Both routes share Registration, Sample Collection, Result Validation, Report Collection, and Service Completed. For the default service, the configured Registration, Sample Collection, and Report Collection estimates are 5, 8, and 3 minutes. The instructional route assumptions are 12 minutes for manual analysis, 2 minutes for analyzer intake, 5 minutes for automated analysis, and 1 minute for result validation. They are explicit academic estimates, not measured lab data, clinical guidance, or live analyzer availability.

The path costs are therefore:

| Route | Transitions | Modeled duration |
|---|---:|---:|
| Registration → Sample Collection → Manual Bench Analysis → Result Validation → Report Collection → Service Completed | 5 | 29 min |
| Registration → Sample Collection → Analyzer Intake → Automated Analysis → Result Validation → Report Collection → Service Completed | 6 | 24 min |

BFS chooses the manual route because it minimizes transitions, not weighted duration. UCS and A* choose the automated route because its cumulative estimated cost is lower. This is a deliberate, explainable trade-off in the instructional graph; the route search does not allocate counters or determine real laboratory handling.

For any selected goal \(t\), the implementation computes \(h(n,t)\) as the exact minimum non-negative path cost from \(n\) to \(t\) by searching backward from the goal. Thus \(h(t,t)=0\), unreachable states receive a zero estimate, and for every edge \(n\to n'\), \(h(n,t)\leq c(n,n')+h(n',t)\). The heuristic is admissible and consistent. Its preprocessing uses a simple \(O(|V|^2+|E|)\) reverse shortest-path pass; BFS, UCS, and A* then emit their own actual expansion, frontier, cost, and traversed-edge traces.

## 6. Default A* Trace

For the default service and `Service Completed` goal, A* expands the lower-cost automated route while keeping the manual alternative in the frontier:

| Expanded state | \(g(n)\) | \(h(n)\) | \(f(n)=g(n)+h(n)\) | Relevant frontier |
|---|---:|---:|---:|---|
| Registration | 0 | 24 | 24 | Sample Collection: \(g=5,h=19,f=24\) |
| Sample Collection | 5 | 19 | 24 | Analyzer Intake: \(g=15,h=9,f=24\); Manual Bench Analysis: \(g=25,h=4,f=29\) |
| Analyzer Intake | 15 | 9 | 24 | Automated Analysis: \(g=20,h=4,f=24\) |
| Automated Analysis | 20 | 4 | 24 | Result Validation: \(g=21,h=3,f=24\) |
| Result Validation | 21 | 3 | 24 | Report Collection: \(g=24,h=0,f=24\) |
| Report Collection | 24 | 0 | 24 | Service Completed: \(g=24,h=0,f=24\) |
| Service Completed | 24 | 0 | 24 | Goal reached |

If a selected goal cannot be reached from the chosen start, each algorithm reports no path and retains its actual unsuccessful trace.
