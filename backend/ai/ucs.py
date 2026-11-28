"""Uniform-cost search implementation."""

from __future__ import annotations

from collections.abc import Mapping, Sequence

try:
    from .graph_model import GraphEdge, ServiceStateGraph
except ImportError:
    from ai.graph_model import GraphEdge, ServiceStateGraph


def uniform_cost_search(
    graph: ServiceStateGraph | Mapping[str, Sequence[GraphEdge]],
    start_state: str,
    goal_state: str,
) -> dict[str, object]:
    """Run Uniform-Cost Search and emit trace and expansion telemetry."""

    frontier: list[tuple[float, int, str]] = [(0.0, 0, start_state)]
    insertion_order = 1
    best_cost: dict[str, float] = {start_state: 0.0}
    parent: dict[str, str | None] = {start_state: None}
    nodes_expanded = 0
    expanded_nodes: list[str] = []
    trace_steps: list[dict[str, object]] = []
    heuristic_values: dict[str, float] = {start_state: 0.0}

    while frontier:
        cost, _, node = _pop_min(frontier)
        if cost != best_cost.get(node):
            continue
        nodes_expanded += 1
        expanded_nodes.append(node)
        if node == goal_state:
            path: list[str] = []
            current: str | None = node
            while current is not None:
                path.append(current)
                current = parent[current]
            path.reverse()
            frontier_nodes, frontier_costs = _frontier_snapshot(
                frontier,
                best_cost,
                heuristic_values,
            )
            trace_steps.append(
                {
                    "step": len(trace_steps),
                    "current_node": node,
                    "frontier": frontier_nodes,
                    "visited": list(expanded_nodes),
                    "action": "goal_test",
                    "g_cost": cost,
                    "h_cost": 0.0,
                    "f_cost": cost,
                    "frontier_costs": frontier_costs,
                    "node_costs": _node_costs(best_cost, heuristic_values),
                    "traversed_edges": [],
                }
            )
            return {
                "algorithm": "UCS",
                "optimal_path": path,
                "total_cost": cost,
                "nodes_expanded": nodes_expanded,
                "heuristic_values": heuristic_values,
                "trace_steps": trace_steps,
            }
        traversed_edges: list[dict[str, str]] = []
        for edge in _neighbors(graph, node):
            if edge.cost < 0:
                raise ValueError("negative edge cost")
            new_cost = cost + edge.cost
            if new_cost < best_cost.get(edge.target, float("inf")):
                traversed_edges.append({"source": node, "target": edge.target})
                best_cost[edge.target] = new_cost
                parent[edge.target] = node
                heuristic_values[edge.target] = 0.0
                _push(frontier, (new_cost, insertion_order, edge.target))
                insertion_order += 1
        frontier_nodes, frontier_costs = _frontier_snapshot(
            frontier,
            best_cost,
            heuristic_values,
        )
        trace_steps.append(
            {
                "step": len(trace_steps),
                "current_node": node,
                "frontier": frontier_nodes,
                "visited": list(expanded_nodes),
                "action": "expand_neighbors",
                "g_cost": cost,
                "h_cost": 0.0,
                "f_cost": cost,
                "frontier_costs": frontier_costs,
                "node_costs": _node_costs(best_cost, heuristic_values),
                "traversed_edges": traversed_edges,
            }
        )
    return {
        "algorithm": "UCS",
        "optimal_path": [],
        "total_cost": None,
        "nodes_expanded": nodes_expanded,
        "heuristic_values": heuristic_values,
        "trace_steps": trace_steps,
    }


def _neighbors(
    graph: ServiceStateGraph | Mapping[str, Sequence[GraphEdge]],
    node: str,
) -> Sequence[GraphEdge]:
    if isinstance(graph, ServiceStateGraph):
        return graph.neighbors(node)
    return graph.get(node, ())


def _push(heap: list[tuple[float, int, str]], item: tuple[float, int, str]) -> None:
    heap.append(item)
    index = len(heap) - 1
    while index > 0:
        parent = (index - 1) // 2
        if heap[parent] <= heap[index]:
            break
        heap[parent], heap[index] = heap[index], heap[parent]
        index = parent


def _pop_min(heap: list[tuple[float, int, str]]) -> tuple[float, int, str]:
    minimum = heap[0]
    last = heap.pop()
    if heap:
        heap[0] = last
        index = 0
        while True:
            left = 2 * index + 1
            right = left + 1
            smallest = index
            if left < len(heap) and heap[left] < heap[smallest]:
                smallest = left
            if right < len(heap) and heap[right] < heap[smallest]:
                smallest = right
            if smallest == index:
                break
            heap[index], heap[smallest] = heap[smallest], heap[index]
            index = smallest
    return minimum


def _frontier_snapshot(
    frontier: list[tuple[float, int, str]],
    best_cost: Mapping[str, float],
    heuristic_values: Mapping[str, float],
) -> tuple[list[str], list[dict[str, float | str]]]:
    pending = list(frontier)
    frontier_nodes: list[str] = []
    frontier_costs: list[dict[str, float | str]] = []
    recorded: set[str] = set()
    while pending:
        cost, _, node = _pop_min(pending)
        if cost != best_cost.get(node) or node in recorded:
            continue
        recorded.add(node)
        heuristic = heuristic_values[node]
        frontier_nodes.append(node)
        frontier_costs.append(
            {
                "node": node,
                "g_cost": cost,
                "h_cost": heuristic,
                "f_cost": cost + heuristic,
            }
        )
    return frontier_nodes, frontier_costs


def _node_costs(
    best_cost: Mapping[str, float],
    heuristic_values: Mapping[str, float],
) -> dict[str, dict[str, float]]:
    return {
        node: {
            "g_cost": cost,
            "h_cost": heuristic_values[node],
            "f_cost": cost + heuristic_values[node],
        }
        for node, cost in best_cost.items()
    }
