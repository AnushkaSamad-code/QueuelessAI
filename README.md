# QueueLess AI

**Intelligent Appointment, Queue Management & Service Optimization System**

QueueLess AI is a full-stack patient booking and queue-management system for a simulated diagnostic laboratory. It creates sequential digital tokens, manages waiting and counter lifecycle actions, and demonstrates manual data structures and graph search.

The application has two user-facing panels: a Customer Portal and one Admin Workspace shared by administrators and staff. SQLite persists operational records; API role checks protect staff operations and administrator-only service/counter configuration.

## Key Capabilities

- Public patient booking with optional scheduled time slots, generated appointment codes, and digital tokens
- Sequential token generation and token status tracking, including estimated wait while waiting
- Staff-verified appointment arrival and audited staff/admin urgency escalation; public users cannot select priority
- Counter lifecycle: Call Next, Start Service, Complete Service
- Manual Array, Linked List, Priority Queue, and BST implementations, with a persistent, per-user playground
- BFS, UCS, and A* search on a weighted workflow with manual-bench and automated-analyzer alternatives
- Rule-based counter assignment by projected finish time, using open compatible counters and current/waiting workload; separate from route search
- Deterministic live queue ordering: URGENT, verified APPOINTMENT, then STANDARD; arrival time and token ID break ties
- Dashboard and analytics backed by operational data, including waiting-time data-quality counts
- Operational records, appointment verification/audit data, and DS playground snapshots persist in SQLite
- One role-aware Admin/Staff Workspace and a separate Customer Portal with shared light/dark theme preference

## System Architecture

The React and Vite frontend communicates with FastAPI over JSON HTTP endpoints. The API layer validates requests, authenticates users, enforces role permissions, coordinates queue lifecycle and appointment workflows, and serves reports and per-user DS playground operations. The four manual structures support operational state or educational demonstrations. BFS, UCS, and A* search a weighted diagnostic workflow with manual-bench and automated-analyzer alternatives; counter assignment is a separate rule-based workload decision. SQLite stores operational records, appointments, urgency audit entries, and user-isolated playground snapshots.

```text
Customer Portal / Admin Workspace -> FastAPI routes
                                  -> role-checked operations and AI/DS APIs
                                  -> manual data structures / SQLite
```

## Technology Stack

| Component | Technology |
|---|---|
| Application language | Python 3.11+ |
| Backend framework | FastAPI |
| Database | SQLite |
| Frontend library | React |
| Frontend build tool | Vite |
| Styling | Tailwind CSS |

## Team Division

| Member | Registration Number | Finalized Role and Division |
|---|---|---|
| Anushka Samad | CSC-25F-083 | AI Lead; Artificial Intelligence (50%), Data Structures (50%); UI/UX decisions and overall project coordination |
| Ubaid Raza | CSC-25F-013 | DS & Search Lead; Artificial Intelligence (50%), Data Structures (50%); backend development |
| Laiba Khan | CSC-25F-024 | Project Content & Sample Data Collection (small task); no coding, backend, or AI algorithm ownership |
| Danyal Hassan | CSC-25F-032 | Testing & Project Support (supporting); screenshots, testing checklist, assigned-feature testing, feedback, and GitHub contribution maintenance |

### Detailed Ownership

- **Anushka Samad:** AI ownership covers problem formulation, state-space representation, initial state/goal state/actions, graph creation, dictionary creation, BFS, graph visualization, and AI documentation. Data Structures ownership covers array implementation, array operations, and array integration with QueueLess. Anushka also makes UI/UX decisions and coordinates the project overall.
- **Ubaid Raza:** AI ownership covers Uniform Cost Search (UCS), $A^*$, path-cost calculation, heuristic function, and search-algorithm integration. Data Structures ownership covers linked lists, priority queues, BSTs, insertion/deletion/search/traversal operations, and data-structures integration. Ubaid also owns backend development.
- **Laiba Khan:** Laiba prepares a list of 5–10 diagnostic laboratory services, collects estimated service durations, and suggests 3 service-counter names. This is a small content and sample-data task with no coding, backend, or AI-algorithm responsibility.
- **Danyal Hassan:** Danyal collects application screenshots, prepares a basic testing checklist, tests assigned features, reports feedback, and maintains GitHub contributions for completed work.

### Git and Co-Authoring Workflow

Each member records only work actually completed under their own GitHub contribution. When Anushka or Ubaid materially assists with documentation or testing, the contributor creating the commit records that assistance with the required trailer:

```text
Co-authored-by: <assisting contributor name> <verified GitHub noreply address>
```

Commit history must not claim work that was not performed. Co-author trailers are used for actual assistance, including documentation or testing support.

## Directory Map

```text
queueless-ai/
├── README.md
├── backend/
│   ├── ai/       # BFS, UCS, A*, graph model, separate counter assignment
│   ├── api/      # FastAPI routes, authentication, persistence
│   ├── data/     # SQLite database and diagnostic seed data
│   ├── ds/       # Four manual structures and isolated DS playground
│   └── tests/    # Algorithm, API, lifecycle, DS, and analytics tests
├── frontend/
│   └── src/      # Shared Admin Workspace, Customer Portal, graph visualizer
└── docs/         # Proposal, requirements, design, testing, manual, and report
```

## Local Setup

### Prerequisites

- Python 3.11 or newer
- Node.js 20 or newer
- npm

### Backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn api.main:app --reload --host 127.0.0.1 --port 8000
```

The API documentation is available at `http://127.0.0.1:8000/docs`.

### Frontend

```powershell
cd frontend
# Optional: copy .env.example to .env.local to override the API URL
npm install
npm run dev
```

The Vite development server normally serves the interface at `http://127.0.0.1:5173`.
The frontend connects to `http://localhost:8000` by default; set `VITE_API_URL` in
`frontend/.env.local` when the FastAPI server is hosted elsewhere.

### Database

Version 1.0 uses SQLite in `backend/data/queueless.db`. Schema initialization must create tables, constraints, and indexes before the API accepts requests. Backups should copy the database file while the service is stopped.

### Demo accounts and workspaces

The customer portal is available to guests and signed-in customers. Staff and Admin
accounts share the Admin Workspace. Both roles can use permitted operations and
academic features; service and counter configuration writes require the Admin role.
Development demo logins are provided by the sign-in screen and seed configuration;
do not reuse them outside a local demonstration.

The AI Search page treats laboratory service-route search as Problem A. Its
manual-bench and automated-analyzer branch costs are explicit instructional
estimates, not measured service data or live equipment availability. BFS selects
the route with fewer transitions; UCS and A* select the lower estimated duration.
Counter assignment is a separate, rule-based policy: choose an open counter that
supports the service with the lowest estimated workload from its current and
waiting tokens plus the new service estimate, breaking ties by workload and
counter ID. It is not a globally optimal or learned scheduler. Counters cannot
be closed or made incompatible with their current or waiting tokens.

Public bookings always enter at STANDARD priority; customers cannot select a
priority. A scheduled booking receives a generated appointment code and remains
BOOKED until staff verifies the code against its token. Verified appointments
receive APPOINTMENT priority. Only Staff or Admin can escalate a waiting token
to URGENT, and each escalation requires a reason and is audited. The application
does not make clinical judgments or verify appointments against an external
booking provider.

The DS playground is saved per authenticated staff/admin user as validated JSON
snapshots reconstructed into the four manual structures after backend restart.
`Reset Playground` clears only that user's scratch structures. `Reset to Live
Queue` loads a separate read-only view and does not overwrite the saved snapshot.

## Documentation Index

Documents 01–10 contain the original proposal, requirements, design specifications,
and test plan; they are not a claim that every specified future capability exists in
the current application. This README, the [User Manual](docs/11_User_Manual.md), and
the [Final Project Report](docs/12_Final_Project_Report.md) describe the verified
implementation and its current limitations.

1. [Project Proposal](docs/01_Project_Proposal.md)
2. [Software Requirements Specification](docs/02_SRS_Requirements.md)
3. [Problem Formulation and State Space](docs/03_Problem_Formulation_State_Space.md)
4. [Graph and Dictionary Specification](docs/04_Graph_and_Dictionary_Spec.md)
5. [AI Algorithms Documentation](docs/05_AI_Algorithms_Documentation.md)
6. [Data Structures Design and Implementation](docs/06_Data_Structures_Design_and_Impl.md)
7. [System Architecture and Components](docs/07_System_Architecture_and_Components.md)
8. [UML, Use Case, Class, Flow, and Call Flow](docs/08_UML_UseCase_Class_Flow_CallFlow.md)
9. [ER Diagram and Database Schema](docs/09_ER_Diagram_and_DB_Schema.md)
10. [Testing Report and QA](docs/10_Testing_Report_and_QA.md)
11. [User Manual](docs/11_User_Manual.md)
12. [Final Project Report](docs/12_Final_Project_Report.md)
