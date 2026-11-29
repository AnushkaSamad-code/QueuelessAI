# QueueLess AI — User Manual

## 1. Access and Roles

QueueLess AI presents two user-facing panels:

- **Admin/Staff Workspace:** Administrators and staff use the same workspace and navigation. Both can use operations, appointment verification/escalation, and academic tools. Only administrators can change services/counters or view Reports & Analytics.
- **Customer Portal:** Guests and signed-in customers can book a diagnostic service and track a token. A signed-in customer can also view their profile.

The API enforces role permissions for protected operations. An account's display name is not its authorization role. Do not share account credentials or screenshots containing patient details.

## 2. Customer Portal

### 2.1 Book and Track a Visit

1. Select a diagnostic service and enter the patient name. Optionally select a future scheduled time slot. Customers cannot set priority.
2. Select **Generate digital token**. The server generates a token and a unique appointment code. Every booking initially receives `STANDARD` priority.
3. Keep both the token ID and appointment code shown in the confirmation. A scheduled appointment is `BOOKED`; a booking without a time slot is marked `WALK_IN`.
4. Signed-in customers can review their appointments and codes in **Appointments and tokens**. Guest customers should keep their confirmation details because they are not tied to an account.
5. The tracker follows the token automatically; enter an ID to look up another token. Public token lookup does not reveal the appointment code.
6. The tracker displays the patient, service, status, counter when assigned, and an estimated wait while waiting. A completed token displays **Service Completed** and no active ETA or route.

An optional time slot is stored by QueueLess AI but is not checked against an external appointment provider or slot-capacity system. Only Staff or Admin can verify arrival by entering the appointment code for the matching token. A valid scheduled appointment changes to `VERIFIED` and receives `APPOINTMENT` priority. Walk-ins, invalid codes, cancelled records, and repeated verification are rejected. The verification endpoint is not available to customers.

### 2.2 Customer Profile

Customers who sign in can open **Profile** in the portal header to view the name and email attached to their account. Guests do not have an account profile.

### 2.3 Waiting-Time Analytics

Average waiting time is the mean interval from `arrival_timestamp` to `service_started_at`, in minutes, for in-progress and completed tokens with valid timestamps. Waiting/called tokens, missing timestamps, malformed timestamps, and negative intervals are excluded and reported separately. An empty valid sample is shown as **No valid data**, not as a zero-minute average.

## 3. Admin Workspace

### 3.1 Dashboard and Queue

The dashboard uses live API data for token totals, queue and counter status, valid average waiting time, and utilization. **Queue Management** lists active patient tokens; completed tokens are excluded from active queue information.

Staff can view service and counter configuration but cannot create or edit it. Administrators can add or edit service names, categories and stage-duration estimates, as well as counter names, availability and supported services. Duplicate names are rejected.

### 3.2 Counter Console

The supported lifecycle is:

1. **Call Next** assigns the next eligible waiting token to an open counter.
2. **Start Service** moves the called token into service.
3. **Complete Service** completes the active token and clears its active ETA and route.

The API rejects invalid transitions and prevents multiple active tokens at one counter. **Call Next** is unavailable when there is no eligible token to call. Administrators cannot close a counter with a current or waiting token, or remove support for a service used by one of those tokens; finish the current work and process the queue first.

Waiting order is `URGENT`, then verified `APPOINTMENT`, then `STANDARD`. Equal priorities are ordered by arrival time and token ID for deterministic ties; operational ordering does not use aging. Staff and Admin may use **Escalate Urgency** for a waiting token, but must provide a reason. The action records the actor, reason, and timestamp. This is a staff-controlled administrative action, not an automated medical judgment.

## 4. AI Search and Graph Visualizer

The graph represents a shared diagnostic workflow with two processing alternatives:

- **Manual bench analysis:** fewer transitions, with a longer instructional processing estimate.
- **Automated analyzer:** analyzer intake followed by automated analysis, with a shorter instructional duration but more transitions.

Both routes share registration, sample collection, result validation, report collection, and completion. Configured service durations contribute to the common stages; manual/automated processing and validation weights are explicit academic estimates, not measured laboratory data or equipment-availability checks. BFS minimizes transitions and may therefore choose the manual path; UCS and A* minimize the modeled duration and choose the cheaper automated route for the default estimates. Route search is separate from counter assignment and does not determine actual patient handling.

1. Select a service, start state, goal state and trace algorithm (`BFS`, `UCS` or `A*`).
2. Use **Explore** or **Step Forward** to inspect the returned execution trace. **Play/Pause**, **Step Back**, **Reset**, the speed slider, zoom and **Fit** control the visualization.
3. The graph, trace panel, highlighted edges and comparison results use the same API search results. The A* trace displays \(g(n)\), \(h(n)\), and \(f(n)=g(n)+h(n)\), including open-set scores. The heuristic is the minimum estimated remaining route cost to the selected goal.
4. An unreachable goal displays **No valid route found**. The unsuccessful search trace can still be stepped through.

BFS explores by edge count and does not optimize the displayed weighted cost. UCS expands by cumulative path cost. A* uses accumulated cost plus its heuristic. The branched graph permits BFS to choose the shorter manual path while UCS and A* choose the lower-estimate analyzer route; weights remain instructional estimates, not measured laboratory timings.

## 5. Data Structures Visualizer

The four tabs execute operations against the backend's manually implemented structures in a per-user playground. Successful operations save a validated snapshot to SQLite and restore it after backend restart. Playground actions do not alter operational tokens, queues, or counters.

- **Array:** insert, delete, search, update and traverse.
- **Linked List:** insert at the beginning, end or a position; delete, search and traverse.
- **Priority Queue:** enqueue, dequeue, peek, update priority and display. The manual binary min-heap orders entries by priority, arrival time and token ID for deterministic ties.
- **BST:** insert, search, delete, and inorder, preorder or postorder traversal.

Each operation returns an updated visualization, result and relevant time complexity. The priority chosen in this academic playground is sample data and does not let customers elevate their live booking priority. **Reset Playground** asks for confirmation and clears only the signed-in user's scratch structures. **Reset to Live Queue** asks for confirmation and switches to a separate read-only view of live application data; it does not overwrite the saved playground.

## 6. Limitations

- The application simulates one diagnostic laboratory. Scheduled time slots are stored but are not checked against an external booking service or slot-capacity inventory.
- The route graph's manual/automated processing weights are instructional estimates, not operational analyzer data; route search does not allocate counters.
- Counter assignment is a deterministic workload heuristic, not a globally optimal scheduling algorithm.
- The DS playground is persistent per authenticated staff/admin user; it is educational state and does not represent live queue data.
- Urgency escalation is an auditable staff/admin action and does not constitute a clinical assessment.
- Waiting estimates are estimates and depend on the current queue and configured service durations.
