# QueueLess AI — Final Project Report

## Abstract

QueueLess AI is a simulated diagnostic-laboratory platform that combines patient booking, appointment arrival verification, tokenized queues, service counters, custom data structures, and graph-search algorithms. A FastAPI gateway coordinates a React application with an Admin/Staff Workspace and a separate Customer Portal. SQLite persists operational records, appointments, urgency audit entries, and per-user Data Structures playground snapshots. The AI visualizer compares manual-bench and automated-analyzer routes on a weighted workflow graph. Counter assignment is a separate rule-based workload decision. BFS, UCS, and A* are implemented over the same graph, and four manual structures support the application and its educational playground.

## 1. Introduction

Walk-in diagnostic laboratories must coordinate variable arrival times, fixed service stages, and limited counter capacity. Informal queues provide weak ordering and little operational evidence. QueueLess AI addresses this problem as an applied Artificial Intelligence and Data Structures project rather than as a clinical decision system. Its Version 1.0 domain is a controlled laboratory simulation with exactly three service counters.

The project objectives are to provide a token workflow, demonstrate BFS/UCS/A* on a weighted service graph, demonstrate manual data-structure operations, preserve operational state in SQLite, and expose queue and counter information to customers, staff, and administrators.

## 2. Literature and Background Context

The design draws on four established areas:

1. **Queueing and scheduling:** FIFO ordering is a useful baseline, while priority and aging policies address unequal urgency and starvation.
2. **Graph search:** BFS minimizes transitions in unweighted graphs; UCS minimizes non-negative cumulative cost; A* combines accumulated cost with a lower-bound heuristic.
3. **Abstract data types:** Arrays, linked lists, heaps, and binary search trees illustrate different access, insertion, deletion, and ordering trade-offs.
4. **Transaction-backed information systems:** SQLite transactions and audit events provide durable state and recoverable operational history.

QueueLess AI applies these concepts to a bounded service workflow. It does not claim that a simulated route is a medical recommendation or that a queue estimate replaces laboratory staff judgment.

## 3. System Design

The system has four logical tiers:

- **Presentation:** React and Vite with a Customer Portal and one role-aware Admin Workspace shared by staff and administrators.
- **REST gateway:** FastAPI validation, authentication, role authorization, service orchestration, and JSON responses.
- **AI engine:** the weighted diagnostic workflow graph, BFS, UCS, A*, admissible shortest-remaining-cost heuristic, and a separate counter-assignment routine.
- **Data and persistence:** four manual runtime structures, SQLite operational persistence, and isolated user snapshots reconstructed into the DS playground structures.

The implemented token lifecycle is:

$$
S_3\text{ (Waiting)}
\rightarrow S_4\text{ (Counter Assigned)}
\rightarrow S_5\text{ (In Progress)}
\rightarrow S_6\text{ (Completed)}.
$$

Registration, Sample Collection, and Report Collection are graph stages used for route search; they are not separate counter-console lifecycle transitions in the current UI. The API validates supported lifecycle actions and persists operational token changes.

## 4. Data Structures and AI Implementation Highlights

### Data Structures

- `TokenArray` provides contiguous active-token and counter records.
- `ServiceLinkedList` provides per-counter waiting queues and completed history.
- `SchedulingPriorityQueue` provides a binary min-heap. Live tokens are ordered by URGENT, verified APPOINTMENT, then STANDARD priority, followed by arrival timestamp and token ID; live scheduling disables aging to preserve those categories. The playground remains a separate educational structure.
- `TokenBST` provides token identifier search and three traversals.

Core operations are manually implemented; built-in Python containers are not used as substitutes for these structures.

### AI Algorithms

The route graph shares registration, sample collection, result validation, report collection, and completion states. It branches into a manual-bench process and a longer-in-transitions automated-analyzer process. The service record supplies registration, sample-collection, and report-collection estimates. The graph explicitly models manual analysis at 12 minutes, analyzer intake at 2 minutes, automated analysis at 5 minutes, and result validation at 1 minute. These branch weights are instructional assumptions, not measured laboratory timings or equipment-availability data.

BFS provides a minimum-edge-count baseline; its reported path cost does not affect its traversal order. With the default estimates, BFS returns the five-transition manual path at 29 minutes, while UCS and A* return the six-transition automated path at 24 minutes. UCS expands by cumulative path cost. A* uses:

$$
f(n)=g(n)+h(n),
\qquad
h(n)=\text{minimum non-negative estimated cost from }n\text{ to the selected goal}.
$$

The heuristic is computed by a reverse shortest-path pass over the actual graph, is zero at the selected goal, and is admissible and consistent for non-negative edge costs. If no path exists, the estimate is zero and the search returns no route with its actual trace.

### Counter Allocation Policy

Counter allocation is not part of graph search. The rule-based allocator filters to OPEN counters that explicitly support the requested service, then minimizes the configured-duration estimate for current and waiting tokens plus the new service's configured duration. Ties are resolved by workload and counter ID. It does not account for remaining work on an active token, predict future arrivals, or use learned data, so it is not a globally optimal scheduler. Counters cannot be closed or made incompatible with their current or waiting tokens.

### Appointment and Playground Scope

Each booking creates an appointment record and unique code linked to its token. A scheduled appointment remains BOOKED until Staff or Admin verifies its code against that token. Verification is one-time and grants APPOINTMENT priority; walk-ins cannot be verified. Customers cannot set priority. Staff/Admin urgency escalation requires a reason, applies only to waiting tokens, and records the old/new priority, actor, reason, and timestamp. The system does not diagnose medical urgency. Scheduled slots are user-provided and are not checked against an external appointment provider or capacity inventory.

The DS playground is isolated per authenticated Staff/Admin user. Successful operations and playground resets persist validated JSON snapshots to SQLite; snapshots rebuild the four custom structures after backend restart. Reset to Live Queue is a read-only view and does not overwrite scratch data.

## 5. Implemented Metrics and Evaluation Scope

| Metric | Definition |
|---|---|
| Average waiting time | Mean valid `service_started_at - arrival_timestamp` for in-progress and completed records, in minutes. Missing, malformed, negative, and ineligible records are excluded and counted. |
| Counter utilization | Percentage of currently open counters that are busy now; this is a live snapshot, not historical busy minutes divided by available minutes. |
| Nodes expanded | Number of valid graph states expanded before the goal is reached, as returned by each search. |
| Route cost | Sum of service-duration and explicit instructional branch weights along the returned route. |

The test suite checks known waiting-time intervals, invalid-data exclusions, counter assignment compatibility, and search results. The project does not currently include an executed seeded FCFS-versus-AI throughput or utilization benchmark, so no comparative performance improvement is claimed.

## 6. Limitations

- Version 1.0 models one laboratory and exactly three counters.
- Service durations are estimates, not instrument telemetry.
- Manual/automated route weights are educational estimates, not operational route selection or live analyzer availability.
- Scheduled appointment slots are not checked against an external booking service or slot-capacity inventory.
- Counter assignment is a transparent rule-based heuristic, not a proof of globally optimal allocation.
- DS playground persistence is per user; snapshots are educational data and are not live operational records.
- SQLite is suitable for the local academic deployment but not a demonstrated multi-site production database.
- The system does not diagnose illness, interpret specimens, issue medical advice, or integrate with an electronic health record.
- A* quality depends on the graph and heuristic assumptions; invalid or stale duration data can reduce decision quality.
- The current accessibility and performance requirements require execution evidence; documentation alone is not certification.

## 7. Future FYP Roadmap

1. Validate the model with anonymized operational data and domain-expert review.
2. Add multi-laboratory and variable-counter configuration without weakening state invariants.
3. Add notifications, appointment reminders, and customer consent controls.
4. Introduce forecasting for arrivals and service duration with transparent evaluation.
5. Add stronger authentication, role federation, encrypted deployment, and audit retention policy.
6. Evaluate PostgreSQL or a managed transactional store for concurrent deployments.
7. Conduct formal accessibility, load, security, and usability studies.

Each extension requires a revised SRS, migration plan, threat model, and regression suite.

## 8. Conclusion

QueueLess AI provides an integrated academic demonstration of appointment/token operations, role-based access, waiting-time analytics, four manual data structures, and three graph-search algorithms. The workflow contrasts a shorter manual route against a lower-cost automated route so BFS, UCS, and A* exhibit their different objectives. Staff verify scheduled arrivals and may record auditable urgency escalations; these actions do not make clinical decisions. Route weights remain instructional estimates, counter allocation remains a rule-based heuristic, and external slot inventory, globally optimized counter scheduling, and comparative load benchmarks remain future work.
