"""FastAPI + SQLite backend for QueueLess AI."""

from __future__ import annotations

import json
import sqlite3
import sys
from contextlib import contextmanager
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

BACKEND_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BACKEND_DIR / "data"
DB_PATH = DATA_DIR / "queueless.db"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from ai.astar import astar_search
from ai.bfs import breadth_first_search
from ai.graph_model import GraphEdge
from ai.ucs import uniform_cost_search
from ds.custom_array import _ManualArray
from ds.linked_list import ServiceLinkedList
from ds.priority_queue import SchedulingPriorityQueue
from ds.token_bst import TokenBST

PRIORITY_TO_INT = {"URGENT": 1, "APPOINTMENT": 2, "STANDARD": 3}

SEED_SERVICES = [
    ("cbc", "Complete Blood Count (CBC)", "wing-b", 8, "No fasting required"),
    ("lipid", "Lipid Profile", "wing-a", 12, "9–12 hour fasting recommended"),
    ("xray", "Chest X-Ray", "wing-c", 15, "Remove metallic accessories"),
    ("thyroid", "Thyroid Panel", "wing-a", 10, "Morning sample preferred"),
    ("ultrasound", "Ultrasound", "wing-c", 20, "Hydrate 30 mins prior"),
]

SEED_WINGS = [
    (
        "wing-a",
        "Wing A",
        "Wing A — Main Phlebotomy",
        "Main Phlebotomy",
        "Ground Floor · East",
        "OPEN",
        3,
        7,
        json.dumps(["Main Lobby", "Corridor A", "Wing A — Main Phlebotomy"]),
        2,
    ),
    (
        "wing-b",
        "Wing B",
        "Wing B — Express Lab",
        "Express Lab",
        "Ground Floor · North",
        "OPEN",
        2,
        5,
        json.dumps(["Main Lobby", "Express Concourse", "Wing B — Express Lab"]),
        1,
    ),
    (
        "wing-c",
        "Wing C",
        "Wing C — Report & Radiology",
        "Report & Radiology",
        "Level 1 · West",
        "OPEN",
        2,
        10,
        json.dumps(
            ["Main Lobby", "West Lift", "Level 1 Hall", "Wing C — Report & Radiology"]
        ),
        4,
    ),
]


def _build_seed_tickets() -> list[tuple[Any, ...]]:
    now = datetime.now()
    eod = now.replace(hour=23, minute=59, second=59, microsecond=0).isoformat(
        timespec="seconds"
    )

    def ts(mins_ago: int) -> tuple[str, str]:
        dt = now - timedelta(minutes=mins_ago)
        return dt.strftime("%H:%M"), dt.isoformat(timespec="seconds")

    t1_hm, t1_iso = ts(8)
    t2_hm, t2_iso = ts(14)
    t3_hm, t3_iso = ts(22)
    t4_hm, t4_iso = ts(45)
    t5_hm, t5_iso = ts(28)  # Overdue scheduled appointment (>15m grace window)
    t6_hm, t6_iso = ts(10)

    overdue_slot = (now - timedelta(minutes=25)).strftime("%I:%M %p").lstrip("0")
    upcoming_slot = (now + timedelta(minutes=20)).strftime("%I:%M %p").lstrip("0")

    return [
        (
            "Q101",
            "APT-1001",
            "Amina Tariq",
            "0300-1122334",
            "Complete Blood Count (CBC)",
            "Walk-in Now",
            "STANDARD",
            t1_hm,
            "BOOKED",
            "wing-b",
            t1_iso,
            eod,
        ),
        (
            "Q102",
            "APT-1002",
            "Bilal Mahmood",
            "0321-4455667",
            "Lipid Profile",
            upcoming_slot,
            "APPOINTMENT",
            t2_hm,
            "VERIFIED",
            "wing-a",
            t2_iso,
            eod,
        ),
        (
            "Q103",
            "APT-1003",
            "Sara Qureshi",
            "0333-7788990",
            "Chest X-Ray",
            "Walk-in Now",
            "STANDARD",
            t3_hm,
            "IN_SERVICE",
            "wing-c",
            t3_iso,
            eod,
        ),
        (
            "Q104",
            "APT-1004",
            "Omar Farooq",
            "0345-9900112",
            "Thyroid Panel",
            "09:30 AM",
            "APPOINTMENT",
            t4_hm,
            "COMPLETED",
            "wing-a",
            t4_iso,
            eod,
        ),
        (
            "Q105",
            "APT-1005",
            "Hira Siddiqui",
            "0312-6677889",
            "Ultrasound",
            overdue_slot,
            "APPOINTMENT",
            t5_hm,
            "BOOKED",
            "wing-c",
            t5_iso,
            eod,
        ),
        (
            "Q106",
            "APT-1006",
            "Kamran Raza",
            "0301-9988776",
            "Thyroid Panel",
            "Walk-in Now",
            "STANDARD",
            t6_hm,
            "VERIFIED",
            "wing-a",
            t6_iso,
            eod,
        ),
    ]


@contextmanager
def get_conn():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS wings (
                id TEXT PRIMARY KEY,
                code TEXT NOT NULL,
                name TEXT NOT NULL,
                short_name TEXT NOT NULL,
                floor TEXT NOT NULL,
                status TEXT NOT NULL,
                counters_open INTEGER NOT NULL,
                avg_service_mins INTEGER NOT NULL,
                route_nodes TEXT NOT NULL,
                walk_time_mins INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS services (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                wing_id TEXT NOT NULL,
                avg_minutes INTEGER NOT NULL,
                prep_note TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS tickets (
                token TEXT PRIMARY KEY,
                appointment_code TEXT NOT NULL,
                patient_name TEXT NOT NULL,
                phone TEXT NOT NULL,
                service TEXT NOT NULL,
                time_slot TEXT NOT NULL,
                priority TEXT NOT NULL,
                arrival_time TEXT NOT NULL,
                status TEXT NOT NULL,
                wing_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                valid_until TEXT
            );
            """
        )

        # Ensure valid_until column exists for older DBs
        cols = [
            row["name"]
            for row in conn.execute("PRAGMA table_info(tickets)").fetchall()
        ]
        if "valid_until" not in cols:
            conn.execute("ALTER TABLE tickets ADD COLUMN valid_until TEXT")

        # Recreate services table if an incompatible legacy schema exists
        service_cols = [
            row["name"]
            for row in conn.execute("PRAGMA table_info(services)").fetchall()
        ]
        if "id" not in service_cols:
            conn.execute("DROP TABLE services")
            conn.execute(
                """
                CREATE TABLE services (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    wing_id TEXT NOT NULL,
                    avg_minutes INTEGER NOT NULL,
                    prep_note TEXT NOT NULL
                )
                """
            )

        if conn.execute("SELECT COUNT(*) FROM wings").fetchone()[0] == 0:
            conn.executemany(
                "INSERT INTO wings VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                SEED_WINGS,
            )
        if conn.execute("SELECT COUNT(*) FROM services").fetchone()[0] == 0:
            conn.executemany(
                "INSERT INTO services VALUES (?, ?, ?, ?, ?)",
                SEED_SERVICES,
            )
        if conn.execute("SELECT COUNT(*) FROM tickets").fetchone()[0] == 0:
            conn.executemany(
                "INSERT INTO tickets VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                _build_seed_tickets(),
            )


def _is_overdue_scheduled(time_slot: str, status: str, created_at: str) -> bool:
    if status != "BOOKED" or not time_slot or time_slot == "Walk-in Now":
        return False
    now = datetime.now()
    try:
        parsed_time = datetime.strptime(time_slot.strip(), "%I:%M %p").time()
        slot_dt = datetime.combine(now.date(), parsed_time)
        # Only treat as overdue if created before or near slot and >15m past slot_dt
        return (now - slot_dt) > timedelta(minutes=15)
    except ValueError:
        try:
            created_dt = datetime.fromisoformat(created_at)
            return (now - created_dt) > timedelta(minutes=15)
        except ValueError:
            return False


def build_state_payload(conn: sqlite3.Connection) -> dict[str, Any]:
    wing_rows = conn.execute("SELECT * FROM wings").fetchall()
    service_rows = conn.execute("SELECT * FROM services").fetchall()
    ticket_rows = conn.execute(
        "SELECT * FROM tickets ORDER BY created_at DESC"
    ).fetchall()

    token_array = _ManualArray(capacity=64)
    token_bst = TokenBST()
    wing_lists: dict[str, ServiceLinkedList[dict[str, Any]]] = {}
    wing_pqs: dict[str, SchedulingPriorityQueue[dict[str, Any]]] = {}

    for w in wing_rows:
        wing_lists[w["id"]] = ServiceLinkedList()
        wing_pqs[w["id"]] = SchedulingPriorityQueue()

    tickets_raw = [dict(r) for r in ticket_rows]
    for t in tickets_raw:
        token_array.append(t["token"])
        token_bst.insert(t["token"], t)
        if t["status"] == "VERIFIED" and t["wing_id"] in wing_pqs:
            ts = datetime.fromisoformat(t["created_at"])
            wing_pqs[t["wing_id"]].enqueue(
                t,
                t["token"],
                PRIORITY_TO_INT.get(t["priority"], 3),
                ts,
            )

    position_map: dict[str, tuple[int, int]] = {}
    wing_counts: dict[str, int] = {}

    for w in wing_rows:
        wid = w["id"]
        pq = wing_pqs[wid]
        ll = wing_lists[wid]
        pos = 1
        while pq.size > 0:
            scheduled = pq.dequeue()
            ll.insert_tail(scheduled.item)
            position_map[scheduled.token_id] = (pos, pos * w["avg_service_mins"])
            pos += 1
        wing_counts[wid] = ll.size

    wings_out = []
    for w in wing_rows:
        wid = w["id"]
        q_count = wing_counts.get(wid, 0)
        status = w["status"]
        if status != "CLOSED":
            status = "BUSY" if q_count >= 3 else "OPEN"
        est_wait = 4 if q_count == 0 else q_count * w["avg_service_mins"]
        wings_out.append(
            {
                "id": wid,
                "code": w["code"],
                "name": w["name"],
                "shortName": w["short_name"],
                "floor": w["floor"],
                "status": status,
                "activeQueue": q_count,
                "estWaitMins": est_wait,
                "countersOpen": w["counters_open"],
                "avgServiceMins": w["avg_service_mins"],
                "routeNodes": json.loads(w["route_nodes"]),
                "walkTimeMins": w["walk_time_mins"],
            }
        )

    default_eod = datetime.now().replace(
        hour=23, minute=59, second=59, microsecond=0
    ).isoformat(timespec="seconds")

    tickets_out = []
    for t in tickets_raw:
        tok = t["token"]
        st = t["status"]
        if st in ("COMPLETED", "EXPIRED"):
            q_pos, est = None, None
        elif st in ("IN_SERVICE", "CALLED"):
            q_pos, est = 0, 0
        elif st == "VERIFIED" and tok in position_map:
            q_pos, est = position_map[tok]
        else:
            q_pos, est = 1, 8

        tickets_out.append(
            {
                "token": tok,
                "appointmentCode": t["appointment_code"],
                "patientName": t["patient_name"],
                "phone": t["phone"],
                "service": t["service"],
                "timeSlot": t["time_slot"],
                "priority": t["priority"],
                "arrivalTime": t["arrival_time"],
                "status": st,
                "wingId": t["wing_id"],
                "queuePosition": q_pos,
                "estimatedWaitMins": est,
                "createdAt": t["created_at"],
                "validUntil": t.get("valid_until") or default_eod,
                "isOverdue": _is_overdue_scheduled(
                    t["time_slot"], st, t["created_at"]
                ),
            }
        )

    services_out = [
        {
            "id": s["id"],
            "name": s["name"],
            "wingId": s["wing_id"],
            "avgMinutes": s["avg_minutes"],
            "prepNote": s["prep_note"],
        }
        for s in service_rows
    ]

    return {
        "wings": wings_out,
        "services": services_out,
        "tickets": tickets_out,
    }


def _select_best_open_wing(conn: sqlite3.Connection, preferred_wing_id: str) -> str:
    open_wings = conn.execute(
        "SELECT id, avg_service_mins FROM wings WHERE status != 'CLOSED'"
    ).fetchall()
    if not open_wings:
        return preferred_wing_id
    for w in open_wings:
        if w["id"] == preferred_wing_id:
            return preferred_wing_id
    # Pick open wing with lowest VERIFIED queue load
    best_id = open_wings[0]["id"]
    best_load = float("inf")
    for w in open_wings:
        cnt = conn.execute(
            "SELECT COUNT(*) FROM tickets WHERE wing_id = ? AND status = 'VERIFIED'",
            (w["id"],),
        ).fetchone()[0]
        load = cnt * w["avg_service_mins"]
        if load < best_load:
            best_load = load
            best_id = w["id"]
    return best_id


app = FastAPI(title="QueueLess AI API", version="1.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


class BookingRequest(BaseModel):
    patientName: str
    phone: str
    service: str
    timeSlot: str = "Walk-in Now"


class WalkInRequest(BaseModel):
    patientName: str
    phone: str
    service: str


class ServiceDurationRequest(BaseModel):
    avgMinutes: int


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "db": str(DB_PATH.name)}


@app.get("/api/state")
def get_state() -> dict[str, Any]:
    with get_conn() as conn:
        return build_state_payload(conn)


@app.post("/api/bookings")
def create_booking(payload: BookingRequest) -> dict[str, Any]:
    with get_conn() as conn:
        count = conn.execute("SELECT COUNT(*) FROM tickets").fetchone()[0]
        token = f"Q{101 + count}"
        apt_code = f"APT-{1001 + count}"
        srv = conn.execute(
            "SELECT wing_id FROM services WHERE name = ?", (payload.service,)
        ).fetchone()
        preferred_wing = srv["wing_id"] if srv else "wing-a"
        wing_id = _select_best_open_wing(conn, preferred_wing)
        now = datetime.now()
        eod = now.replace(hour=23, minute=59, second=59, microsecond=0).isoformat(
            timespec="seconds"
        )
        priority = "STANDARD" if payload.timeSlot == "Walk-in Now" else "APPOINTMENT"

        conn.execute(
            "INSERT INTO tickets VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                token,
                apt_code,
                payload.patientName.strip(),
                payload.phone.strip(),
                payload.service,
                payload.timeSlot,
                priority,
                now.strftime("%H:%M"),
                "BOOKED",
                wing_id,
                now.isoformat(timespec="seconds"),
                eod,
            ),
        )
        return {"token": token, "state": build_state_payload(conn)}


@app.post("/api/walkin")
def register_walkin(payload: WalkInRequest) -> dict[str, Any]:
    with get_conn() as conn:
        count = conn.execute("SELECT COUNT(*) FROM tickets").fetchone()[0]
        token = f"Q{101 + count}"
        apt_code = f"APT-{1001 + count}"
        srv = conn.execute(
            "SELECT wing_id FROM services WHERE name = ?", (payload.service,)
        ).fetchone()
        preferred_wing = srv["wing_id"] if srv else "wing-a"
        wing_id = _select_best_open_wing(conn, preferred_wing)
        now = datetime.now()
        eod = now.replace(hour=23, minute=59, second=59, microsecond=0).isoformat(
            timespec="seconds"
        )

        conn.execute(
            "INSERT INTO tickets VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                token,
                apt_code,
                payload.patientName.strip(),
                payload.phone.strip(),
                payload.service,
                "Walk-in Now",
                "STANDARD",
                now.strftime("%H:%M"),
                "VERIFIED",
                wing_id,
                now.isoformat(timespec="seconds"),
                eod,
            ),
        )
        return {"token": token, "state": build_state_payload(conn)}


@app.post("/api/tickets/{token}/verify")
def verify_arrival(token: str) -> dict[str, Any]:
    with get_conn() as conn:
        conn.execute(
            "UPDATE tickets SET status = 'VERIFIED' WHERE token = ? AND status = 'BOOKED'",
            (token,),
        )
        return {"state": build_state_payload(conn)}


@app.post("/api/tickets/{token}/expire")
def expire_ticket(token: str) -> dict[str, Any]:
    with get_conn() as conn:
        conn.execute(
            "UPDATE tickets SET status = 'EXPIRED' WHERE token = ? AND status = 'BOOKED'",
            (token,),
        )
        return {"state": build_state_payload(conn)}


@app.post("/api/tickets/{token}/checkin-late")
def checkin_late(token: str) -> dict[str, Any]:
    with get_conn() as conn:
        conn.execute(
            "UPDATE tickets SET status = 'VERIFIED', priority = 'STANDARD' WHERE token = ? AND status = 'BOOKED'",
            (token,),
        )
        return {"state": build_state_payload(conn)}


@app.post("/api/tickets/{token}/escalate")
def escalate_urgency(token: str) -> dict[str, Any]:
    with get_conn() as conn:
        conn.execute(
            "UPDATE tickets SET priority = 'URGENT' WHERE token = ?",
            (token,),
        )
        return {"state": build_state_payload(conn)}


@app.post("/api/wings/{wing_id}/call-next")
def call_next(wing_id: str) -> dict[str, Any]:
    with get_conn() as conn:
        active = conn.execute(
            "SELECT token FROM tickets WHERE wing_id = ? AND status IN ('CALLED', 'IN_SERVICE')",
            (wing_id,),
        ).fetchone()
        if not active:
            rows = conn.execute(
                "SELECT * FROM tickets WHERE wing_id = ? AND status = 'VERIFIED'",
                (wing_id,),
            ).fetchall()
            if rows:
                pq = SchedulingPriorityQueue()
                for r in rows:
                    pq.enqueue(
                        dict(r),
                        r["token"],
                        PRIORITY_TO_INT.get(r["priority"], 3),
                        datetime.fromisoformat(r["created_at"]),
                    )
                next_tok = pq.dequeue().token_id
                conn.execute(
                    "UPDATE tickets SET status = 'CALLED' WHERE token = ?",
                    (next_tok,),
                )
        return {"state": build_state_payload(conn)}


@app.post("/api/tickets/{token}/start")
def start_service(token: str) -> dict[str, Any]:
    with get_conn() as conn:
        conn.execute(
            "UPDATE tickets SET status = 'IN_SERVICE' WHERE token = ? AND status = 'CALLED'",
            (token,),
        )
        return {"state": build_state_payload(conn)}


@app.post("/api/tickets/{token}/complete")
def complete_service(token: str) -> dict[str, Any]:
    with get_conn() as conn:
        conn.execute(
            "UPDATE tickets SET status = 'COMPLETED' WHERE token = ?",
            (token,),
        )
        return {"state": build_state_payload(conn)}


@app.post("/api/wings/{wing_id}/toggle")
def toggle_wing(wing_id: str) -> dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT status, name FROM wings WHERE id = ?", (wing_id,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Wing not found")

        is_currently_closed = row["status"] == "CLOSED"
        if not is_currently_closed:
            open_count = conn.execute(
                "SELECT COUNT(*) FROM wings WHERE status != 'CLOSED'"
            ).fetchone()[0]
            if open_count <= 1:
                raise HTTPException(
                    status_code=400,
                    detail="Cannot close the last remaining open wing.",
                )

            conn.execute(
                "UPDATE wings SET status = 'CLOSED' WHERE id = ?", (wing_id,)
            )
            # Auto-reroute all BOOKED and VERIFIED waiting tokens in this wing
            affected = conn.execute(
                "SELECT token FROM tickets WHERE wing_id = ? AND status IN ('BOOKED', 'VERIFIED')",
                (wing_id,),
            ).fetchall()
            rerouted_count = 0
            target_wing_id = _select_best_open_wing(conn, wing_id)
            target_row = conn.execute(
                "SELECT name FROM wings WHERE id = ?", (target_wing_id,)
            ).fetchone()
            target_name = target_row["name"] if target_row else target_wing_id

            for item in affected:
                best_wid = _select_best_open_wing(conn, wing_id)
                conn.execute(
                    "UPDATE tickets SET wing_id = ? WHERE token = ?",
                    (best_wid, item["token"]),
                )
                rerouted_count += 1

            return {
                "reroutedCount": rerouted_count,
                "targetWingName": target_name,
                "state": build_state_payload(conn),
            }

        conn.execute(
            "UPDATE wings SET status = 'OPEN' WHERE id = ?", (wing_id,)
        )
        return {
            "reroutedCount": 0,
            "targetWingName": row["name"],
            "state": build_state_payload(conn),
        }


@app.patch("/api/services/{service_id}")
def update_service_duration(
    service_id: str, payload: ServiceDurationRequest
) -> dict[str, Any]:
    with get_conn() as conn:
        conn.execute(
            "UPDATE services SET avg_minutes = ? WHERE id = ?",
            (max(3, payload.avgMinutes), service_id),
        )
        return {"state": build_state_payload(conn)}


@app.get("/api/ai/search")
def ai_search(algorithm: str = "A*") -> dict[str, Any]:
    with get_conn() as conn:
        state = build_state_payload(conn)
        wing_map = {w["id"]: w for w in state["wings"]}

        wa = wing_map.get("wing-a", {})
        wb = wing_map.get("wing-b", {})
        wc = wing_map.get("wing-c", {})

        wa_cost = 4.0 + wa.get("activeQueue", 0) * wa.get("avgServiceMins", 7)
        wb_cost = 4.0 + wb.get("activeQueue", 0) * wb.get("avgServiceMins", 5)

        graph: dict[str, list[GraphEdge]] = {
            "ENTRY": [
                GraphEdge("MAIN_REC", "Go to Main Reception", 12.0),
                GraphEdge("KIOSK", "Use Self-Kiosk", 2.0),
            ],
            "MAIN_REC": [],
            "KIOSK": [GraphEdge("NURSE", "Nurse Pre-Check", 2.0)],
            "NURSE": [],
            "WING_A": [GraphEdge("PORTAL", "Digital Portal Release", 2.0)],
            "WING_B": [GraphEdge("PORTAL", "Digital Portal Release", 2.0)],
            "PRINT_DESK": [],
            "PORTAL": [GraphEdge("GOAL", "Complete Service", 1.0)],
            "GOAL": [],
        }

        if wa.get("status") != "CLOSED":
            graph["MAIN_REC"].append(GraphEdge("WING_A", "Route to Wing A", wa_cost))
            graph["NURSE"].append(GraphEdge("WING_A", "Route to Wing A", wa_cost))
        if wb.get("status") != "CLOSED":
            graph["MAIN_REC"].append(GraphEdge("WING_B", "Route to Wing B", wb_cost))
            graph["NURSE"].append(GraphEdge("WING_B", "Route to Wing B", wb_cost))
        if wc.get("status") != "CLOSED":
            graph["WING_A"].append(GraphEdge("PRINT_DESK", "Print Desk", 10.0))
            graph["WING_B"].append(GraphEdge("PRINT_DESK", "Print Desk", 10.0))
            graph["PRINT_DESK"].append(GraphEdge("GOAL", "Complete Service", 2.0))

        heuristics = {
            "ENTRY": 11.0,
            "MAIN_REC": 7.0,
            "KIOSK": 9.0,
            "NURSE": 7.0,
            "WING_A": 3.0,
            "WING_B": 3.0,
            "PRINT_DESK": 2.0,
            "PORTAL": 1.0,
            "GOAL": 0.0,
        }

        alg_upper = algorithm.upper()
        if alg_upper == "BFS":
            return breadth_first_search(graph, "ENTRY", "GOAL")
        if alg_upper == "UCS":
            return uniform_cost_search(graph, "ENTRY", "GOAL")
        return astar_search(
            graph, "ENTRY", "GOAL", heuristic=lambda n: heuristics.get(n, 0.0)
        )
