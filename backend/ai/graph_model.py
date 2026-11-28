"""Diagnostic service-route graph used by Problem A search."""

from __future__ import annotations

import math
from dataclasses import dataclass
from enum import Enum
from typing import Mapping, Sequence


class LifecycleState(str, Enum):
    S1_BOOKED = "S1_BOOKED"
    S2_TOKEN_GENERATED = "S2_TOKEN_GENERATED"
    S3_WAITING = "S3_WAITING"
    S4_COUNTER_ASSIGNED = "S4_COUNTER_ASSIGNED"
    S5_IN_PROGRESS = "S5_IN_PROGRESS"
    S6_COMPLETED = "S6_COMPLETED"


SERVICE_ROUTE_START = "Registration"
SERVICE_ROUTE_GOAL = "Service Completed"
SERVICE_ROUTE_STAGES = (
    "Registration",
    "Sample Collection",
    "Manual Bench Analysis",
    "Analyzer Intake",
    "Automated Analysis",
    "Result Validation",
    "Report Collection",
    SERVICE_ROUTE_GOAL,
)
SERVICE_STAGE_KEYS = (
    "registration",
    "sample_collection",
    "report_collection",
)
SERVICE_ROUTE_STAGE_BY_NODE = {
    "Registration": "registration",
    "Sample Collection": "sample_collection",
    "Report Collection": "report_collection",
}
DEFAULT_STAGE_DURATIONS: dict[str, float] = {
    "registration": 5.0,
    "sample_collection": 8.0,
    "report_collection": 3.0,
}
ILLUSTRATIVE_ANALYSIS_DURATIONS_MIN: dict[str, float] = {
    "manual_analysis": 12.0,
    "analyzer_intake": 2.0,
    "automated_analysis": 5.0,
    "result_validation": 1.0,
}
SERVICE_ROUTE_LAYOUT: dict[str, tuple[float, float]] = {
    "Registration": (110.0, 205.0),
    "Sample Collection": (340.0, 205.0),
    "Manual Bench Analysis": (570.0, 90.0),
    "Analyzer Intake": (570.0, 320.0),
    "Automated Analysis": (800.0, 320.0),
    "Result Validation": (800.0, 205.0),
    "Report Collection": (1030.0, 205.0),
    SERVICE_ROUTE_GOAL: (1260.0, 205.0),
}
SERVICE_ROUTE_GRAPH_WIDTH = 1400
SERVICE_ROUTE_GRAPH_HEIGHT = 420


@dataclass(frozen=True)
class GraphEdge:
    target: str
    action: str
    cost: float


@dataclass(frozen=True)
class GraphNode:
    node_id: str
    label: str
    x: float
    y: float
    lifecycle_state: LifecycleState
    counter_id: str | None = None
    stage: str | None = None


def build_service_route_graph(
    durations: Mapping[str, float] | None = None,
) -> dict[str, tuple[GraphEdge, ...]]:
    """Build a lab workflow with manual and automated analysis alternatives.

    Stage durations come from service configuration. The analysis-method
    durations are explicit instructional estimates, not measured lab timings.
    """

    stage_durations = dict(DEFAULT_STAGE_DURATIONS)
    if durations is not None:
        stage_durations.update(
            {stage: float(durations[stage]) for stage in SERVICE_STAGE_KEYS if stage in durations}
        )
    if any(not math.isfinite(value) or value <= 0 for value in stage_durations.values()):
        raise ValueError("service stage durations must be finite and positive")

    sample_collection = stage_durations["sample_collection"]
    analysis = ILLUSTRATIVE_ANALYSIS_DURATIONS_MIN
    return {
        "Registration": (
            GraphEdge("Sample Collection", "complete_registration", stage_durations["registration"]),
        ),
        "Sample Collection": (
            GraphEdge(
                "Manual Bench Analysis",
                "collect_sample_and_process_manually",
                sample_collection + analysis["manual_analysis"],
            ),
            GraphEdge(
                "Analyzer Intake",
                "prepare_sample_for_analyzer",
                sample_collection + analysis["analyzer_intake"],
            ),
        ),
        "Manual Bench Analysis": (
            GraphEdge(
                "Result Validation",
                "validate_manual_result",
                analysis["result_validation"],
            ),
        ),
        "Analyzer Intake": (
            GraphEdge(
                "Automated Analysis",
                "run_automated_analysis",
                analysis["automated_analysis"],
            ),
        ),
        "Automated Analysis": (
            GraphEdge(
                "Result Validation",
                "validate_automated_result",
                analysis["result_validation"],
            ),
        ),
        "Result Validation": (
            GraphEdge(
                "Report Collection",
                "release_validated_result",
                stage_durations["report_collection"],
            ),
        ),
        "Report Collection": (
            GraphEdge(SERVICE_ROUTE_GOAL, "mark_service_completed", 0.0),
        ),
        SERVICE_ROUTE_GOAL: (),
    }


def minimum_remaining_costs(
    graph: Mapping[str, Sequence[GraphEdge]],
    goal_state: str,
) -> dict[str, float]:
    """Return exact non-negative shortest-path costs to ``goal_state``."""

    incoming: dict[str, list[tuple[str, float]]] = {}
    nodes = set(graph)
    nodes.add(goal_state)
    for source, outgoing in graph.items():
        for edge in outgoing:
            if not math.isfinite(edge.cost) or edge.cost < 0:
                raise ValueError("edge costs must be finite and non-negative")
            nodes.add(edge.target)
            incoming.setdefault(edge.target, []).append((source, edge.cost))

    costs = {goal_state: 0.0}
    unsettled = set(nodes)
    while unsettled:
        current = min(unsettled, key=lambda node: costs.get(node, math.inf))
        current_cost = costs.get(current, math.inf)
        if not math.isfinite(current_cost):
            break
        unsettled.remove(current)
        for previous, edge_cost in incoming.get(current, ()):
            candidate = current_cost + edge_cost
            if candidate < costs.get(previous, math.inf):
                costs[previous] = candidate
    return costs


def minimum_remaining_stage_duration(
    node: str,
    durations: Mapping[str, float] | None = None,
    goal_state: str = SERVICE_ROUTE_GOAL,
) -> float:
    """Return the minimum estimated route cost from a state to a goal."""

    return minimum_remaining_costs(
        build_service_route_graph(durations),
        goal_state,
    ).get(node, 0.0)


class ServiceStateGraph:
    """Compatibility wrapper around the service-stage-only adjacency graph."""

    def __init__(
        self,
        queue_wait: Mapping[str, float] | None = None,
        service_duration: Mapping[str, Mapping[str, float]] | None = None,
        transition_overhead: float = 0.0,
        available_counters: object = None,
    ) -> None:
        del queue_wait, available_counters
        if transition_overhead < 0:
            raise ValueError("transition_overhead must be non-negative")
        durations = DEFAULT_STAGE_DURATIONS
        if service_duration:
            durations = next(iter(service_duration.values()))
        self.service_duration = {"service": dict(durations)}
        self.available_counters: tuple[str, ...] = ()
        self.adjacency = build_service_route_graph(durations)
        stage_names = SERVICE_ROUTE_STAGE_BY_NODE
        self.nodes = {
            stage: GraphNode(
                node_id=stage,
                label=stage,
                x=SERVICE_ROUTE_LAYOUT[stage][0],
                y=SERVICE_ROUTE_LAYOUT[stage][1],
                lifecycle_state=(
                    LifecycleState.S6_COMPLETED
                    if stage == SERVICE_ROUTE_GOAL
                    else LifecycleState.S5_IN_PROGRESS
                ),
                stage=stage_names.get(stage),
            )
            for stage in SERVICE_ROUTE_STAGES
        }

    def neighbors(self, node_id: str) -> tuple[GraphEdge, ...]:
        return self.adjacency.get(node_id, ())

    def rebuild(
        self,
        queue_wait: Mapping[str, float] | None = None,
        available_counters: object = None,
    ) -> None:
        del queue_wait, available_counters
        durations = self.service_duration["service"]
        self.adjacency = build_service_route_graph(durations)

    def export_visualization(self) -> dict[str, list[dict[str, object]]]:
        nodes = [
            {
                "id": node.node_id,
                "label": node.label,
                "x": node.x,
                "y": node.y,
                "lifecycle_state": node.lifecycle_state.value,
                "counter_id": None,
                "stage": node.stage,
            }
            for node in self.nodes.values()
        ]
        edges: list[dict[str, object]] = []
        for source, outgoing in self.adjacency.items():
            for edge in outgoing:
                source_node = self.nodes[source]
                target_node = self.nodes[edge.target]
                edges.append(
                    {
                        "source": source,
                        "target": edge.target,
                        "action": edge.action,
                        "cost": edge.cost,
                        "source_x": source_node.x,
                        "source_y": source_node.y,
                        "target_x": target_node.x,
                        "target_y": target_node.y,
                    }
                )
        return {"nodes": nodes, "edges": edges}


SERVICE_ROUTE_GRAPH = build_service_route_graph()
service_graph = SERVICE_ROUTE_GRAPH
