QueueLess AI — Complete Raw Markdown README.md (Select All -> Copy -> Paste into README.md)
────────────────────────────────────────────────────────────────────────────────
# QueueLess AI — Smart Diagnostic Lab Queue & Optimal Wing Routing System

**QueueLess AI** is an intelligent, role-based diagnostic laboratory queue management and clinical routing system. Built with **manual from-scratch Data Structures** (`Array`, `Linked List`, `Priority Queue`, `Binary Search Tree`) and **State-Space AI Search Algorithms** (`BFS`, `UCS`, `A*`), it pairs a persistent **FastAPI + SQLite** backend with a responsive, 6-screen **React + Vite + Tailwind CSS** interface.

---

## Table of Contents
1. [System Overview & Key Features](#1-system-overview--key-features)
2. [Role-Based Access & 6-Screen Architecture](#2-role-based-access--6-screen-architecture)
3. [Manual Data Structures (`backend/ds/`)](#3-manual-data-structures-backendds)
4. [AI State-Space Search & Dynamic Routing (`backend/ai/`)](#4-ai-state-space-search--dynamic-routing-backendai)
5. [Project Directory Structure](#5-project-directory-structure)
6. [Local Setup & Running Instructions](#6-local-setup--running-instructions)
7. [API Endpoints Reference](#7-api-endpoints-reference)
8. [Demo Credentials & Workflow Walkthrough](#8-demo-credentials--workflow-walkthrough)
9. [Team Contributors](#9-team-contributors)

---

## 1. System Overview & Key Features

- **Frictionless Patient Entry & Digital Pass:** Patients book diagnostic tests without creating an account, receive an immediate digital queue token (`Q101+`) and appointment code (`APT-xxxx`), and get routed to the optimal lab wing via **A\* Search**.
- **Fair Priority Scheduling with FIFO Tie-Breaking:** Enforces clinical fairness across `URGENT`, `APPOINTMENT`, and `STANDARD` tiers while preserving strict arrival-time FIFO order within equal priority tiers.
- **Role-Isolated Wing Consoles:** Lab technicians operate dedicated counter consoles (`Wing A`, `Wing B`, `Wing C`) with strict single-customer locks (`Call Next` -> `Start Service` -> `Complete Service`).
- **Emergency Wing Closure & Auto-Rerouting:** Closing any wing dynamically blocks its incoming edges (`Infinity`) in the lab routing graph and automatically re-assigns waiting patients to the next optimal open wing.
- **15-Minute Appointment Grace Window & Same-Day Validity:** Scheduled appointments include a 15-minute arrival grace period before flagging as overdue/no-show, with same-day pass validity tracking.
- **Interactive Academic & Viva Labs:** Dedicated visualizers for stepping through `BFS`, `UCS`, and `A*` graph expansions (`g(n)`, `h(n)`, `f(n)`) and manipulating live `Array`, `Linked List`, `Min-Heap Priority Queue`, and `BST` structures.

---

## 2. Role-Based Access & 6-Screen Architecture

| Role | Login / Access | Accessible Screens & Core Responsibilities |
| :--- | :--- | :--- |
| **Patient (Guest)** | No login required (`localStorage` persisted pass) | **1. Landing & Instant Booking (`LandingBooking.jsx`):** Book diagnostic tests (`CBC`, `Lipid Profile`, `Chest X-Ray`, `Thyroid Panel`, `Ultrasound`), view real-time wing load (`Open` / `Busy` / `Closed`), or resume an existing pass by token/phone.<br>**2. Patient Portal (`PatientPortal.jsx`):** Displays digital token, appointment code, A\* optimal wing route, queue position, dynamic wait estimate, and same-day pass validity. |
| **Receptionist** | `reception@queueless.ai` | **3. Reception & Fair Priority Desk (`ReceptionDesk.jsx`):** Verify scheduled arrivals (`BOOKED` -> `VERIFIED`), register walk-in patients directly into the active queue, manage 15-minute grace window overdue tickets, and escalate medical/senior urgency (`URGENT`). |
| **Lab Technician** | `tech-a@queueless.ai`<br>`tech-b@queueless.ai`<br>`tech-c@queueless.ai` | **4. Wing & Counter Console (`WingConsole.jsx`):** Role-isolated console showing only the technician's assigned wing (`Wing A — Main Phlebotomy`, `Wing B — Express Lab`, or `Wing C — Report & Radiology`) with `Call Next`, `Start Service`, and `Complete Service` lifecycle controls. |
| **Admin / Viva Evaluator** | `admin@queueless.ai` | **Operations Overview (`OperationsDashboard.jsx`)** + full access to Screens 3 & 4, plus:<br>**5. AI Search & Multi-Branch Graph Lab (`AiSearchLab.jsx`):** Interactive SVG lab graph with `Play/Pause/Step Forward/Step Back`, live `g(n)/h(n)/f(n)` metrics, side-by-side `BFS` vs `UCS` vs `A*` comparison, and formal problem formulation.<br>**6. DS & Admin Lab (`DsAndAdminLab.jsx`):** 4-tab interactive Data Structures playground (`Array`, `Linked List`, `Priority Queue`, `BST`), emergency wing Open/Close controls, service turnaround settings, and analytics. |

---

## 3. Manual Data Structures (`backend/ds/`)

All core data structures are implemented manually from first principles without relying on built-in high-level queue or tree abstractions:

| Structure | Implementation File | Role in QueueLess AI | Time Complexity |
| :--- | :--- | :--- | :--- |
| **`TokenArray`** | `backend/ds/custom_array.py` | Fixed-capacity contiguous storage for daily issued tokens with `O(1)` indexed lookup and manual left/right shifting on deletion/insertion. | Access: `O(1)`<br>Search: `O(n)`<br>Insert/Delete: `O(n)` |
| **`ServiceLinkedList`** | `backend/ds/linked_list.py` | Per-wing singly linked node chain (`HEAD -> [Q101] -> [Q102] -> NULL`) maintaining ordered waiting lines for each diagnostic counter. | Dequeue Head: `O(1)`<br>Insert Tail: `O(n)`<br>Traverse: `O(n)` |
| **`SchedulingPriorityQueue`** | `backend/ds/priority_queue.py` | Binary Min-Heap ordering active patients by priority rank (`URGENT = 1` < `APPOINTMENT = 2` < `STANDARD = 3`) with strict **FIFO `arrival_time` tie-breaking**. | Enqueue: `O(log n)`<br>Dequeue Min: `O(log n)`<br>Peek Min: `O(1)` |
| **`TokenBST`** | `backend/ds/token_bst.py` | Binary Search Tree keyed by numeric token ID (`101, 102, ...`) supporting fast lookup, deletion, and `Inorder`, `Preorder`, and `Postorder` traversals. | Search/Insert: `O(log n)` avg<br>Traversals: `O(n)` |

---

## 4. AI State-Space Search & Dynamic Routing (`backend/ai/`)

### Formal Problem Formulation
- **Initial State (`s0`):** Patient arrives at `ENTRY` (`Main Lobby`) with a requested diagnostic test.
- **Goal State (`G`):** Reach `GOAL` (`Service Completed`) after passing through registration/triage, an `OPEN` compatible diagnostic wing, and result release.
- **Transition Model `T(s, a)`:** Moving across connected lab checkpoints (`ENTRY` -> `MAIN_REC` or `KIOSK` -> `NURSE` -> `WING_A` / `WING_B` / `WING_C` -> `PRINT_DESK` / `PORTAL` -> `GOAL`).
- **Dynamic Path Cost `g(n)`:** Edge weights update in real time based on live wing queue congestion:
  `Wing Cost = Base Walk Time + (Queue Length * Avg Service Time)`
- **Admissible Heuristic `h(n)`:** Remaining minimum estimated minutes to `GOAL` (`h(n) <= h*(n)`, never overestimating true remaining cost).

### Search Algorithms Implemented
1. **Breadth-First Search (`backend/ai/bfs.py`):** Explores layer-by-layer using a FIFO frontier to find the **minimum-hop path** (ignores queue wait weights).
2. **Uniform Cost Search (`backend/ai/ucs.py`):** Expands lowest cumulative path cost `g(n)` first to guarantee the **minimum-time weighted path**.
3. **A\* Search (`backend/ai/astar.py`):** Minimizes evaluation function `f(n) = g(n) + h(n)`, finding the **same optimal minimum-time route as UCS while expanding fewer nodes**.

---

## 5. Project Directory Structure

```text
QueuelessAI/
├── backend/
│   ├── ai/
│   │   ├── astar.py                # A* Search with f(n) = g(n) + h(n) & trace logging
│   │   ├── bfs.py                  # Unweighted Breadth-First Search
│   │   ├── ucs.py                  # Weighted Uniform Cost Search
│   │   ├── counter_assignment.py   # Optimal wing selection & emergency re-routing
│   │   └── graph_model.py          # Multi-branch diagnostic lab graph & dynamic edge weights
│   ├── api/
│   │   └── main.py                 # FastAPI REST endpoints & SQLite persistence layer
│   ├── ds/
│   │   ├── custom_array.py         # Manual fixed-capacity TokenArray
│   │   ├── linked_list.py          # Per-wing ServiceLinkedList
│   │   ├── priority_queue.py       # Min-Heap SchedulingPriorityQueue (Priority + FIFO)
│   │   └── token_bst.py            # TokenBST with Inorder/Preorder/Postorder traversals
│   ├── data/
│   │   └── queueless.db            # Auto-generated SQLite database (gitignored)
│   └── requirements.txt            # Python backend dependencies
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js           # FastAPI HTTP client wrapper
│   │   ├── components/
│   │   │   ├── LandingBooking.jsx      # Screen 1: Guest booking & live wing status
│   │   │   ├── PatientPortal.jsx       # Screen 2: Digital ticket & A* route pass
│   │   │   ├── ReceptionDesk.jsx       # Screen 3: Arrival verification, walk-ins & priority queue
│   │   │   ├── WingConsole.jsx         # Screen 4: Role-isolated counter operations
│   │   │   ├── AiSearchLab.jsx         # Screen 5: Interactive SVG graph & trace visualizer
│   │   │   ├── DsAndAdminLab.jsx       # Screen 6: 4-tab DS playground & admin wing controls
│   │   │   ├── OperationsDashboard.jsx # Admin executive KPI & quick-access overview
│   │   │   ├── Sidebar.jsx             # Collapsible desktop sidebar & slide-in mobile drawer
│   │   │   └── StaffLoginModal.jsx     # Role-based staff authentication modal
│   │   ├── data/
│   │   │   └── mockLabState.js     # Diagnostic service definitions & wing metadata
│   │   ├── hooks/
│   │   │   └── useBodyScrollLock.js    # Smart modal/drawer background scroll lock
│   │   ├── utils/
│   │   │   └── labSearchEngine.js  # Client-side graph & trace helper utilities
│   │   ├── App.jsx                 # Root state orchestration & persistent sessions
│   │   └── index.css               # Tailwind CSS & Deep Navy / Lavender design tokens
│   ├── index.html
│   └── package.json
└── README.md
```

---

## 6. Local Setup & Running Instructions

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and **npm**

### Step 1: Start the FastAPI + SQLite Backend (Terminal 1)
From the repository root (`QueuelessAI/`):
```bash
cd backend
pip install -r backend/requirements.txt
.venv\Scripts\python.exe -m uvicorn api.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```
- Backend Health Check: `http://localhost:8000/api/health`
- Interactive API Docs (Swagger UI): `http://localhost:8000/docs`

### Step 2: Start the React + Vite Frontend (Terminal 2)
```bash
cd frontend
npm install
npm run dev
```
- Open **`http://localhost:5173`** in your browser.
- *Note:* Staff login requires the FastAPI server (`port 8000`) to be running so all mutations persist cleanly in SQLite (`backend/data/queueless.db`).

---

## 7. API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Verifies FastAPI server and SQLite database connectivity |
| `GET` | `/api/state` | Fetches full synchronized state (tickets, wings, services, queues) |
| `POST` | `/api/bookings` | Creates a new patient booking/walk-in token & computes A\* wing route |
| `POST` | `/api/tokens/{token_id}/verify` | Transitions `BOOKED` -> `VERIFIED` and enqueues into active priority queue |
| `POST` | `/api/tokens/{token_id}/escalate` | Promotes a patient token to `URGENT` priority |
| `POST` | `/api/tokens/{token_id}/expire` | Marks an overdue no-show booking as `EXPIRED` |
| `POST` | `/api/wings/{wing_id}/action` | Executes counter lifecycle actions (`call_next`, `start_service`, `complete_service`) |
| `POST` | `/api/wings/{wing_id}/toggle` | Opens or closes a wing and auto-reroutes waiting patients to the next optimal wing |
| `GET` | `/api/ai/search` | Runs `BFS`, `UCS`, or `A*` on the live lab graph and returns step-by-step execution trace |
| `POST` | `/api/ds/{structure}/op` | Executes interactive operations on `array`, `linked_list`, `priority_queue`, or `bst` |

---

## 8. Demo Credentials & Workflow Walkthrough

Click **Staff Portal** in the top-right header of the landing page to test role-specific workflows:

1. **Patient Flow:** Submit the booking form on the landing page -> auto-opens the **Patient Portal** with your digital token and A\* optimal route.
2. **Receptionist (`reception@queueless.ai`):** Verify `BOOKED` arrivals, register walk-in patients, or escalate an active token to `URGENT`.
3. **Lab Technician (`tech-a@queueless.ai`, `tech-b@queueless.ai`, `tech-c@queueless.ai`):** Open your dedicated wing console and run `Call Next` -> `Start Service` -> `Complete Service`.
4. **Admin / Viva Evaluator (`admin@queueless.ai`):**
   - Open **AI Search Lab** to compare `BFS` (fewer hops) vs `UCS` / `A*` (minimum total minutes) on the live graph.
   - Open **DS & Admin Lab** to manipulate the 4 manual Data Structures or close a wing to observe automatic patient re-routing.

---

## Team Division

| Member | Registration Number | Finalized Role and Division |
|---|---|---|
| Anushka Samad | CSC-25F-083 | AI Lead; Artificial Intelligence (50%), Data Structures (50%); UI/UX decisions and overall project coordination |
| Ubaid Raza | CSC-25F-013 | DS & Search Lead; Artificial Intelligence (50%), Data Structures (50%); backend development |
| Laiba Khan | CSC-25F-024 | Project Content & Sample Data Collection (small task); no coding, backend, or AI algorithm ownership |
| Danyal Hassan | CSC-25F-032 | Testing & Project Support (supporting); screenshots, testing checklist, assigned-feature testing, feedback, and GitHub contribution maintenance |
