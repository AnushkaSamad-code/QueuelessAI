from __future__ import annotations

import ctypes
import importlib
import os
from collections.abc import Iterator
from datetime import datetime, timedelta, timezone
from typing import Any

import pytest

from backend.ai.graph_model import (
    DEFAULT_STAGE_DURATIONS,
    SERVICE_ROUTE_STAGES,
    minimum_remaining_stage_duration,
)
from backend.ds.playground import DataStructurePlayground, DuplicateStructureItem


def test_waiting_time_summary_uses_only_valid_started_visits() -> None:
    from backend.api.main import _waiting_time_summary

    summary = _waiting_time_summary(
        [
            {
                "status": "S6_COMPLETED",
                "arrival_timestamp": "2025-01-01T10:00:00+00:00",
                "service_started_at": "2025-01-01T10:10:00+00:00",
            },
            {
                "status": "S5_IN_PROGRESS",
                "arrival_timestamp": "2025-01-01T10:00:00",
                "service_started_at": "2025-01-01T10:20:00",
            },
            {
                "status": "S3_WAITING",
                "arrival_timestamp": "2025-01-01T10:00:00+00:00",
                "service_started_at": None,
            },
            {
                "status": "S6_COMPLETED",
                "arrival_timestamp": None,
                "service_started_at": "2025-01-01T10:20:00+00:00",
            },
            {
                "status": "S6_COMPLETED",
                "arrival_timestamp": "not-a-date",
                "service_started_at": "2025-01-01T10:20:00+00:00",
            },
            {
                "status": "S6_COMPLETED",
                "arrival_timestamp": "2025-01-01T10:20:00+00:00",
                "service_started_at": "2025-01-01T10:10:00+00:00",
            },
        ]
    )

    assert summary == {
        "average_wait_min": 15.0,
        "waiting_time_sample_count": 2,
        "waiting_time_excluded": {
            "status": 1,
            "missing_timestamp": 1,
            "invalid_timestamp": 1,
            "negative_duration": 1,
        },
    }


def test_waiting_time_summary_returns_no_data_when_all_samples_are_invalid() -> None:
    from backend.api.main import _waiting_time_summary

    summary = _waiting_time_summary(
        [
            {
                "status": "S6_COMPLETED",
                "arrival_timestamp": "2025-01-01T10:20:00+00:00",
                "service_started_at": "2025-01-01T10:10:00+00:00",
            }
        ]
    )

    assert summary["average_wait_min"] is None
    assert summary["waiting_time_sample_count"] == 0
    assert summary["waiting_time_excluded"]["negative_duration"] == 1


def test_heuristic_targets_selected_stage_and_is_zero_at_goal() -> None:
    durations = {
        "registration": 7.0,
        "sample_collection": 9.0,
        "report_collection": 4.0,
    }

    assert minimum_remaining_stage_duration(
        "Registration",
        durations,
        "Sample Collection",
    ) == 7.0
    assert minimum_remaining_stage_duration(
        "Sample Collection",
        durations,
        "Sample Collection",
    ) == 0.0
    assert minimum_remaining_stage_duration(
        "Report Collection",
        durations,
        "Sample Collection",
    ) == 0.0
    assert minimum_remaining_stage_duration(
        "Registration",
        DEFAULT_STAGE_DURATIONS,
        SERVICE_ROUTE_STAGES[-1],
    ) == 24.0


def test_data_structure_playground_executes_manual_operations() -> None:
    playground = DataStructurePlayground()
    assert isinstance(playground.array._storage, ctypes.Array)
    assert isinstance(playground.priority_queue._heap, ctypes.Array)
    assert not hasattr(playground.priority_queue, "_positions")

    playground.array_operation("insert", "first")
    playground.array_operation("insert", "second")
    playground.array_operation("update", "updated", 1)
    assert playground.array_operation("search", "updated")["message"] == (
        "Found updated at index 1."
    )
    assert playground.array_operation("delete", index=0)["snapshot"]["array"]["elements"] == [
        {"token_id": "A002", "value": "updated"}
    ]

    playground.linked_list_operation("insert_beginning", "head")
    playground.linked_list_operation("insert_end", "tail")
    playground.linked_list_operation("insert_position", "middle", 1)
    assert playground.linked_list_operation("search", "middle")["message"].startswith(
        "Found middle"
    )
    assert playground.linked_list_operation(
        "delete",
        item_id="L003",
    )["snapshot"]["linked_list"] == [
        {"token_id": "L001", "value": "head"},
        {"token_id": "L002", "value": "tail"},
    ]

    playground.priority_queue_operation("enqueue", "standard", priority=7)
    playground.priority_queue_operation("enqueue", "urgent", priority=4)
    assert "urgent" in playground.priority_queue_operation("peek")["message"]
    playground.priority_queue_operation(
        "update_priority",
        priority=2,
        item_id="P001",
    )
    assert "standard" in playground.priority_queue_operation("peek")["message"]
    assert "standard" in playground.priority_queue_operation("dequeue")["message"]

    playground.bst_operation("insert", key="B", value="root")
    playground.bst_operation("insert", key="A", value="left")
    playground.bst_operation("insert", key="C", value="right")
    assert [item["token_id"] for item in playground.snapshot()["bst"]["inorder"]] == [
        "A",
        "B",
        "C",
    ]
    assert playground.bst_operation("search", key="A")["message"] == "Found A: left."
    assert playground.bst_operation("delete", key="B")["snapshot"]["bst"]["size"] == 2
    assert playground.bst_operation("preorder")["snapshot"]["bst"]["preorder"][0][
        "token_id"
    ] == "C"

    with pytest.raises(DuplicateStructureItem):
        playground.bst_operation("insert", key="A", value="duplicate")


def test_playground_item_limits_match_snapshot_restore_limits() -> None:
    playground = DataStructurePlayground()
    for index in range(128):
        playground.array_operation("insert", f"array-{index}")
        playground.linked_list_operation("insert_end", f"list-{index}")
        playground.priority_queue_operation(
            "enqueue",
            f"queue-{index}",
            priority=index % 10,
        )
        playground.bst_operation(
            "insert",
            key=f"K{index:03d}",
            value=f"tree-{index}",
        )

    with pytest.raises(ValueError):
        playground.array_operation("insert", "overflow")
    with pytest.raises(ValueError):
        playground.linked_list_operation("insert_end", "overflow")
    with pytest.raises(ValueError):
        playground.priority_queue_operation("enqueue", "overflow", priority=1)
    with pytest.raises(ValueError):
        playground.bst_operation("insert", key="overflow", value="overflow")

    restored = DataStructurePlayground.from_snapshot(playground.snapshot())
    assert restored.array.size == 128
    assert restored.linked_list.length == 128
    assert restored.priority_queue.size == 128
    assert restored.bst.size == 128


@pytest.fixture(scope="module", autouse=True)
def isolated_database(tmp_path_factory: pytest.TempPathFactory) -> Iterator[Any]:
    previous_path = os.environ.get("QUEUELESS_DB_PATH")
    os.environ["QUEUELESS_DB_PATH"] = str(tmp_path_factory.mktemp("queueless-api") / "tests.db")
    api = importlib.import_module("backend.api.main")
    yield api
    if previous_path is None:
        os.environ.pop("QUEUELESS_DB_PATH", None)
    else:
        os.environ["QUEUELESS_DB_PATH"] = previous_path


@pytest.fixture(scope="module")
def isolated_api(isolated_database: Any) -> Iterator[tuple[Any, Any, dict[str, str]]]:
    from fastapi.testclient import TestClient

    api = isolated_database
    with TestClient(api.app) as client:
        login = client.post(
            "/api/auth/login",
            json={"email": "admin@queueless.ai", "password": "admin123"},
        )
        assert login.status_code == 200
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
        yield client, api, headers


def _create_exclusive_service_and_counter(
    client: Any,
    api: Any,
    headers: dict[str, str],
    suffix: str,
) -> tuple[str, str]:
    service_id = f"SVC-{suffix}"
    counter_id = f"TEST-{suffix}"
    created_service = client.post(
        "/api/services",
        headers=headers,
        json={
            "service_id": service_id,
            "name": f"{suffix.title()} Test Service",
            "category": "Test",
            "estimated_durations_min": {
                "Registration": 2,
                "Sample Collection": 3,
                "Report Collection": 1,
            },
        },
    )
    assert created_service.status_code == 200

    for existing_counter_id, supported in list(
        api.runtime.counter_supported_services.items()
    ):
        if service_id not in supported:
            continue
        response = client.put(
            f"/api/counters/{existing_counter_id}",
            headers=headers,
            json={"supported_services": [item for item in supported if item != service_id]},
        )
        assert response.status_code == 200

    created_counter = client.post(
        "/api/counters",
        headers=headers,
        json={
            "counter_id": counter_id,
            "name": f"{suffix.title()} Test Counter",
            "supported_services": [service_id],
        },
    )
    assert created_counter.status_code == 200
    return service_id, counter_id


def test_booking_policy_and_completed_token_response(
    isolated_api: tuple[Any, Any, dict[str, str]],
) -> None:
    client, api, headers = isolated_api
    service_id = next(iter(api.runtime.services))
    payload = {"customer_name": "Test Patient", "service_id": service_id}

    for unsupported in (
        {**payload, "priority_level": "PRIORITY"},
        {**payload, "priority_level": "APPOINTMENT"},
        {**payload, "arrival_offset_min": 120},
        {**payload, "appointment_id": "UNVERIFIED"},
        {**payload, "appointment_verified": True},
    ):
        assert client.post("/api/tokens/book", json=unsupported).status_code == 422
    assert all(
        token["priority_level"] in {"STANDARD", "APPOINTMENT", "URGENT"}
        for token in api.runtime.array.traverse()
    )
    assert api.runtime._normalized_priority_level("APPOINTMENT") == "APPOINTMENT"
    assert api.runtime._normalized_priority_level("PRIORITY") == "STANDARD"
    assert api.runtime._base_priority("URGENT") < api.runtime._base_priority("APPOINTMENT")
    assert api.runtime._base_priority("APPOINTMENT") < api.runtime._base_priority("STANDARD")

    booked = client.post("/api/tokens/book", json=payload)
    assert booked.status_code == 200
    token = booked.json()["token"]
    assert token["priority_level"] == "STANDARD"
    assert token["eta_min"] == booked.json()["recommendation"]["estimated_wait_min"]
    assert booked.json()["recommendation"]["strategy"] == "minimum_projected_finish_time"

    counter_id = token["counter_id"]
    for _ in range(20):
        called_response = client.post(
            f"/api/counters/{counter_id}/next",
            headers=headers,
        )
        assert called_response.status_code == 200
        called_token = called_response.json()["token"]
        if called_token["token_id"] == token["token_id"]:
            break
        assert client.post(
            f"/api/counters/{counter_id}/start",
            headers=headers,
        ).status_code == 200
        assert client.post(
            f"/api/counters/{counter_id}/complete",
            headers=headers,
        ).status_code == 200
    else:
        pytest.fail("The newly booked token was not found in the selected counter queue.")
    called = client.get(f"/api/tokens/{token['token_id']}")
    assert called.status_code == 200
    assert called.json()["eta_min"] is None

    assert client.post(
        f"/api/counters/{counter_id}/start",
        headers=headers,
    ).status_code == 200
    assert client.post(
        f"/api/counters/{counter_id}/complete",
        headers=headers,
    ).status_code == 200
    completed = client.get(f"/api/tokens/{token['token_id']}")
    assert completed.status_code == 200
    assert completed.json()["token"]["status"] == "S6_COMPLETED"
    assert completed.json()["token"]["eta_min"] is None
    assert completed.json()["token"]["assigned_path"] == []
    assert completed.json()["optimal_path"] == []


def test_data_structure_playground_isolated_per_authenticated_user(
    isolated_api: tuple[Any, Any, dict[str, str]],
) -> None:
    client, _api, admin_headers = isolated_api
    staff_login = client.post(
        "/api/auth/login",
        json={"email": "staff@queueless.ai", "password": "staff123"},
    )
    assert staff_login.status_code == 200
    staff_headers = {
        "Authorization": f"Bearer {staff_login.json()['access_token']}"
    }

    admin_result = client.post(
        "/api/ds/playground/array",
        headers=admin_headers,
        json={"operation": "insert", "value": "admin only"},
    )
    assert admin_result.status_code == 200
    assert admin_result.json()["snapshot"]["array"]["elements"][0]["value"] == "admin only"

    staff_snapshot = client.get("/api/ds/playground", headers=staff_headers)
    assert staff_snapshot.status_code == 200
    assert staff_snapshot.json()["array"]["elements"] == []

    invalid_position = client.post(
        "/api/ds/playground/array",
        headers=admin_headers,
        json={"operation": "delete", "index": 9},
    )
    assert invalid_position.status_code == 422


def test_appointment_verification_priority_and_audit_workflow(
    isolated_api: tuple[Any, Any, dict[str, str]],
) -> None:
    client, api, admin_headers = isolated_api
    service_id, counter_id = _create_exclusive_service_and_counter(
        client,
        api,
        admin_headers,
        "APPOINTMENT-FLOW",
    )
    customer_signup = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Appointment Flow Customer",
            "email": "appointment-flow@queueless.ai",
            "password": "appointment-flow-pass",
        },
    )
    assert customer_signup.status_code == 200
    customer_headers = {
        "Authorization": f"Bearer {customer_signup.json()['access_token']}"
    }
    staff_login = client.post(
        "/api/auth/login",
        json={"email": "staff@queueless.ai", "password": "staff123"},
    )
    assert staff_login.status_code == 200
    staff_headers = {
        "Authorization": f"Bearer {staff_login.json()['access_token']}"
    }

    scheduled_at = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()
    appointment_booking = client.post(
        "/api/tokens/book",
        headers=customer_headers,
        json={
            "customer_name": "Appointment Flow Customer",
            "service_id": service_id,
            "scheduled_at": scheduled_at,
        },
    )
    assert appointment_booking.status_code == 200
    appointment_data = appointment_booking.json()["appointment"]
    appointment_token = appointment_booking.json()["token"]
    assert appointment_data["status"] == "BOOKED"
    assert appointment_data["appointment_code"].startswith("APT-")
    assert appointment_token["priority_level"] == "STANDARD"
    tracked = client.get(f"/api/tokens/{appointment_token['token_id']}")
    assert tracked.status_code == 200
    assert "appointment_code" not in tracked.json()["token"]
    assert "appointment_code" not in tracked.json()["appointment"]

    appointments_for_customer = client.get(
        "/api/me/appointments",
        headers=customer_headers,
    )
    assert appointments_for_customer.status_code == 200
    assert [
        item["appointment_code"] for item in appointments_for_customer.json()
    ] == [appointment_data["appointment_code"]]
    assert client.get("/api/me/appointments", headers=staff_headers).status_code == 403
    assert client.post(
        f"/api/tokens/{appointment_token['token_id']}/verify",
        headers=customer_headers,
        json={"appointment_code": appointment_data["appointment_code"]},
    ).status_code == 403
    assert client.post(
        f"/api/tokens/{appointment_token['token_id']}/verify",
        headers=staff_headers,
        json={"appointment_code": "APT-UNRELATED"},
    ).status_code == 404

    verified = client.post(
        f"/api/tokens/{appointment_token['token_id']}/verify",
        headers=staff_headers,
        json={"appointment_code": appointment_data["appointment_code"]},
    )
    assert verified.status_code == 200
    assert verified.json()["appointment"]["status"] == "VERIFIED"
    assert verified.json()["token"]["priority_level"] == "APPOINTMENT"
    assert client.post(
        f"/api/tokens/{appointment_token['token_id']}/verify",
        headers=staff_headers,
        json={"appointment_code": appointment_data["appointment_code"]},
    ).status_code == 409

    walk_in_booking = client.post(
        "/api/tokens/book",
        json={"customer_name": "Walk In Customer", "service_id": service_id},
    )
    urgent_booking = client.post(
        "/api/tokens/book",
        json={"customer_name": "Urgency Review Customer", "service_id": service_id},
    )
    assert walk_in_booking.status_code == urgent_booking.status_code == 200
    walk_in = walk_in_booking.json()
    urgent = urgent_booking.json()
    assert walk_in["appointment"]["status"] == "WALK_IN"
    assert client.post(
        f"/api/tokens/{walk_in['token']['token_id']}/verify",
        headers=staff_headers,
        json={"appointment_code": walk_in["appointment"]["appointment_code"]},
    ).status_code == 409

    escalation_url = f"/api/tokens/{urgent['token']['token_id']}/escalate"
    assert client.post(
        escalation_url,
        headers=customer_headers,
        json={"reason": "Staff reviewed case"},
    ).status_code == 403
    assert client.post(
        escalation_url,
        headers=staff_headers,
        json={"reason": "   "},
    ).status_code == 422
    escalated = client.post(
        escalation_url,
        headers=staff_headers,
        json={"reason": "Staff reviewed and approved priority."},
    )
    assert escalated.status_code == 200
    assert escalated.json()["token"]["priority_level"] == "URGENT"
    with api.runtime._connect() as connection:
        audit = connection.execute(
            """
            SELECT a.old_priority, a.new_priority, a.reason, a.changed_at,
                u.email AS actor_email
            FROM token_priority_audit a
            JOIN users u ON u.id = a.changed_by_user_id
            WHERE a.token_id = ?
            """,
            (urgent["token"]["token_id"],),
        ).fetchone()
    assert audit["old_priority"] == "STANDARD"
    assert audit["new_priority"] == "URGENT"
    assert audit["reason"] == "Staff reviewed and approved priority."
    assert audit["actor_email"] == "staff@queueless.ai"
    assert audit["changed_at"]
    assert client.post(
        escalation_url,
        headers=staff_headers,
        json={"reason": "Repeated escalation"},
    ).status_code == 409

    called = client.post(
        f"/api/counters/{counter_id}/next",
        headers=admin_headers,
    )
    assert called.json()["token"]["token_id"] == urgent["token"]["token_id"]
    assert client.post(f"/api/counters/{counter_id}/start", headers=admin_headers).status_code == 200
    assert client.post(f"/api/counters/{counter_id}/complete", headers=admin_headers).status_code == 200
    called = client.post(
        f"/api/counters/{counter_id}/next",
        headers=admin_headers,
    )
    assert called.json()["token"]["token_id"] == appointment_token["token_id"]
    assert client.post(f"/api/counters/{counter_id}/start", headers=admin_headers).status_code == 200
    assert client.post(f"/api/counters/{counter_id}/complete", headers=admin_headers).status_code == 200
    called = client.post(
        f"/api/counters/{counter_id}/next",
        headers=admin_headers,
    )
    assert called.json()["token"]["token_id"] == walk_in["token"]["token_id"]

    cancelled_booking = client.post(
        "/api/tokens/book",
        json={
            "customer_name": "Cancelled Appointment Customer",
            "service_id": service_id,
            "scheduled_at": scheduled_at,
        },
    )
    assert cancelled_booking.status_code == 200
    cancelled_token_id = cancelled_booking.json()["token"]["token_id"]
    with api.runtime._connect() as connection:
        connection.execute(
            "UPDATE appointments SET status = 'CANCELLED' WHERE token_id = ?",
            (cancelled_token_id,),
        )
    api.runtime.appointments[cancelled_token_id]["status"] = "CANCELLED"
    assert client.post(
        f"/api/tokens/{cancelled_token_id}/verify",
        headers=staff_headers,
        json={
            "appointment_code": cancelled_booking.json()["appointment"]["appointment_code"]
        },
    ).status_code == 409


def test_data_structure_playground_restores_saved_snapshot_after_runtime_cache_loss(
    isolated_api: tuple[Any, Any, dict[str, str]],
) -> None:
    client, api, admin_headers = isolated_api
    reset = client.post("/api/ds/playground/reset", headers=admin_headers)
    assert reset.status_code == 200
    operations = (
        ("/api/ds/playground/array", {"operation": "insert", "value": "persisted array"}),
        ("/api/ds/playground/linked-list", {"operation": "insert_end", "value": "persisted list"}),
        ("/api/ds/playground/priority-queue", {"operation": "enqueue", "value": "persisted queue", "priority": 3}),
        ("/api/ds/playground/bst", {"operation": "insert", "key": "persisted-key", "value": "persisted tree"}),
    )
    for path, payload in operations:
        assert client.post(path, headers=admin_headers, json=payload).status_code == 200

    staff_login = client.post(
        "/api/auth/login",
        json={"email": "staff@queueless.ai", "password": "staff123"},
    )
    assert staff_login.status_code == 200
    staff_headers = {
        "Authorization": f"Bearer {staff_login.json()['access_token']}"
    }

    previous_runtime = api.runtime
    try:
        api.runtime = api.QueueLessState()
        restored = client.get("/api/ds/playground", headers=admin_headers)
        assert restored.status_code == 200
        snapshot = restored.json()
        assert snapshot["array"]["elements"][0]["value"] == "persisted array"
        assert snapshot["linked_list"][0]["value"] == "persisted list"
        assert snapshot["priority_queue"][0]["value"] == "persisted queue"
        assert snapshot["bst"]["inorder"][0]["value"] == "persisted tree"
        staff_snapshot = client.get("/api/ds/playground", headers=staff_headers)
        assert staff_snapshot.status_code == 200
        assert staff_snapshot.json()["array"]["elements"] == []
    finally:
        api.runtime = previous_runtime


def test_service_and_counter_names_are_unique(
    isolated_api: tuple[Any, Any, dict[str, str]],
) -> None:
    client, api, headers = isolated_api
    existing_service_name = next(iter(api.runtime.services.values()))["name"]
    duplicate_service = client.post(
        "/api/services",
        headers=headers,
        json={
            "service_id": "SVC-TEST-DUP",
            "name": f"  {existing_service_name.upper()}  ",
            "category": "Test",
            "estimated_durations_min": {
                "Registration": 2,
                "Sample Collection": 3,
                "Report Collection": 1,
            },
        },
    )
    assert duplicate_service.status_code == 409
    service_ids = list(api.runtime.services)
    if len(service_ids) > 1:
        duplicate_service_update = client.put(
            f"/api/services/{service_ids[1]}",
            headers=headers,
            json={"name": existing_service_name},
        )
        assert duplicate_service_update.status_code == 409

    existing_counter_name = next(iter(api.runtime.counter_names.values()))
    service_id = next(iter(api.runtime.services))
    duplicate_counter = client.post(
        "/api/counters",
        headers=headers,
        json={
            "counter_id": "99",
            "name": existing_counter_name.swapcase(),
            "supported_services": [service_id],
        },
    )
    assert duplicate_counter.status_code == 409
    counter_ids = list(api.runtime.counter_names)
    if len(counter_ids) > 1:
        duplicate_counter_update = client.put(
            f"/api/counters/{counter_ids[1]}",
            headers=headers,
            json={"name": existing_counter_name},
        )
        assert duplicate_counter_update.status_code == 409


def test_staff_can_view_but_not_manage_services_or_counters(
    isolated_api: tuple[Any, Any, dict[str, str]],
) -> None:
    client, api, _admin_headers = isolated_api
    staff_login = client.post(
        "/api/auth/login",
        json={"email": "staff@queueless.ai", "password": "staff123"},
    )
    assert staff_login.status_code == 200
    staff_headers = {
        "Authorization": f"Bearer {staff_login.json()['access_token']}"
    }

    service_id = next(iter(api.runtime.services))
    counter_id = next(iter(api.runtime.counter_lists))
    assert client.get("/api/services", headers=staff_headers).status_code == 200
    assert client.get("/api/counters", headers=staff_headers).status_code == 200
    assert client.get("/api/state", headers=staff_headers).status_code == 200
    assert client.post(
        "/api/services",
        headers=staff_headers,
        json={
            "service_id": "SVC-STAFF-DENIED",
            "name": "Staff Restricted Service",
            "category": "Test",
            "estimated_durations_min": {
                "Registration": 2,
                "Sample Collection": 3,
                "Report Collection": 1,
            },
        },
    ).status_code == 403
    assert client.put(
        f"/api/services/{service_id}",
        headers=staff_headers,
        json={"name": "Staff Edit Denied"},
    ).status_code == 403
    assert client.post(
        "/api/counters",
        headers=staff_headers,
        json={"counter_id": "STAFF-DENIED", "name": "Staff Restricted Counter"},
    ).status_code == 403
    assert client.put(
        f"/api/counters/{counter_id}",
        headers=staff_headers,
        json={"name": "Staff Edit Denied"},
    ).status_code == 403


def test_ai_compare_returns_trace_costs_and_requested_goal(
    isolated_api: tuple[Any, Any, dict[str, str]],
) -> None:
    client, api, headers = isolated_api
    response = client.post(
        "/api/ai/compare",
        headers=headers,
        json={
            "service_id": next(iter(api.runtime.services)),
            "start_state": "Report Collection",
            "goal_state": "Registration",
        },
    )
    assert response.status_code == 200
    result = response.json()
    assert result["problem_formulation"]["initial_state"] == "Report Collection"
    assert result["problem_formulation"]["goal_state"] == "Registration"
    assert result["problem_formulation"]["goal_test"] == "Current state equals Registration"
    for algorithm in ("BFS", "UCS", "A*"):
        search = result["results"][algorithm]
        assert search["optimal_path"] == []
        assert search["total_cost"] is None
        assert search["trace_steps"][0]["current_node"] == "Report Collection"
        assert "traversed_edges" in search["trace_steps"][0]
    astar_step = result["results"]["A*"]["trace_steps"][0]
    assert astar_step["g_cost"] == 0
    assert astar_step["h_cost"] == 0
    assert astar_step["f_cost"] == 0
    assert astar_step["frontier_costs"][0]["node"] == "Service Completed"


def test_ai_compare_exposes_alternative_workflow_paths_and_weights(
    isolated_api: tuple[Any, Any, dict[str, str]],
) -> None:
    client, api, headers = isolated_api
    response = client.post(
        "/api/ai/compare",
        headers=headers,
        json={
            "service_id": next(iter(api.runtime.services)),
            "start_state": "Registration",
            "goal_state": "Service Completed",
        },
    )
    assert response.status_code == 200
    result = response.json()
    graph = result["graph"]
    node_ids = {node["id"] for node in graph["nodes"]}
    assert {"Manual Bench Analysis", "Analyzer Intake", "Automated Analysis"} <= node_ids
    assert graph["width"] > 900
    assert graph["height"] > 250

    bfs = result["results"]["BFS"]
    ucs = result["results"]["UCS"]
    astar = result["results"]["A*"]
    assert bfs["optimal_path"][2] == "Manual Bench Analysis"
    assert bfs["total_cost"] == 29.0
    assert ucs["optimal_path"][2] == "Analyzer Intake"
    assert astar["optimal_path"] == ucs["optimal_path"]
    assert ucs["total_cost"] == astar["total_cost"] == 24.0

    actions = result["problem_formulation"]["actions"]
    assert "collect_sample_and_process_manually" in actions
    assert "prepare_sample_for_analyzer" in actions
    assert "Manual Bench Analysis" in result["problem_formulation"]["state_space"]
    for algorithm_result in (bfs, ucs, astar):
        edge_pairs = {
            (edge["source"], edge["target"])
            for step in algorithm_result["trace_steps"]
            for edge in step["traversed_edges"]
        }
        assert set(zip(algorithm_result["optimal_path"], algorithm_result["optimal_path"][1:])) <= edge_pairs


def test_counter_lifecycle_rejects_empty_queue_and_duplicate_transitions(
    isolated_api: tuple[Any, Any, dict[str, str]],
) -> None:
    client, api, headers = isolated_api
    service_id, counter_id = _create_exclusive_service_and_counter(
        client,
        api,
        headers,
        "LIFECYCLE",
    )
    assert client.post(
        f"/api/counters/{counter_id}/next",
        headers=headers,
    ).status_code == 404

    booking = client.post(
        "/api/tokens/book",
        json={"customer_name": "Lifecycle Test", "service_id": service_id},
    )
    assert booking.status_code == 200
    token_id = booking.json()["token"]["token_id"]
    assert booking.json()["token"]["counter_id"] == counter_id

    called = client.post(f"/api/counters/{counter_id}/next", headers=headers)
    assert called.status_code == 200
    assert called.json()["token"]["token_id"] == token_id
    assert client.post(
        f"/api/counters/{counter_id}/next",
        headers=headers,
    ).status_code == 409

    started = client.post(f"/api/counters/{counter_id}/start", headers=headers)
    assert started.status_code == 200
    assert started.json()["token"]["status"] == "S5_IN_PROGRESS"
    assert client.post(
        f"/api/counters/{counter_id}/start",
        headers=headers,
    ).status_code == 409
    assert client.post(
        f"/api/counters/{counter_id}/next",
        headers=headers,
    ).status_code == 409

    completed = client.post(f"/api/counters/{counter_id}/complete", headers=headers)
    assert completed.status_code == 200
    assert completed.json()["token"]["status"] == "S6_COMPLETED"
    assert client.post(
        f"/api/counters/{counter_id}/complete",
        headers=headers,
    ).status_code == 409


def test_counter_configuration_cannot_strand_waiting_tokens(
    isolated_api: tuple[Any, Any, dict[str, str]],
) -> None:
    client, api, headers = isolated_api
    service_id, counter_id = _create_exclusive_service_and_counter(
        client,
        api,
        headers,
        "QUEUE-GUARD",
    )
    booking = client.post(
        "/api/tokens/book",
        json={"customer_name": "Queue Guard Test", "service_id": service_id},
    )
    assert booking.status_code == 200
    assert booking.json()["token"]["counter_id"] == counter_id

    close_response = client.put(
        f"/api/counters/{counter_id}",
        headers=headers,
        json={"status": "CLOSED"},
    )
    assert close_response.status_code == 409
    incompatible_response = client.put(
        f"/api/counters/{counter_id}",
        headers=headers,
        json={"supported_services": []},
    )
    assert incompatible_response.status_code == 409
    assert api.runtime.counter_status[counter_id] == "OPEN"
    assert api.runtime.counter_lists[counter_id].length == 1


def test_counter_configuration_preserves_active_service_compatibility(
    isolated_api: tuple[Any, Any, dict[str, str]],
) -> None:
    client, api, headers = isolated_api
    service_id, counter_id = _create_exclusive_service_and_counter(
        client,
        api,
        headers,
        "ACTIVE-GUARD",
    )
    booking = client.post(
        "/api/tokens/book",
        json={"customer_name": "Active Guard Test", "service_id": service_id},
    )
    assert booking.status_code == 200
    assert client.post(f"/api/counters/{counter_id}/next", headers=headers).status_code == 200
    assert client.post(f"/api/counters/{counter_id}/start", headers=headers).status_code == 200

    response = client.put(
        f"/api/counters/{counter_id}",
        headers=headers,
        json={"supported_services": []},
    )

    assert response.status_code == 409
    assert service_id in api.runtime.counter_supported_services[counter_id]


def test_legacy_appointment_priority_is_normalized_without_verification(
    isolated_api: tuple[Any, Any, dict[str, str]],
) -> None:
    _client, api, _headers = isolated_api
    counter_id = next(iter(api.runtime.counter_lists))
    legacy_token: dict[str, object] = {
        "token_id": "LEGACY-APPOINTMENT",
        "customer_name": "Legacy Sample",
        "service_id": next(iter(api.runtime.services)),
        "priority_level": "APPOINTMENT",
        "status": "S3_WAITING",
        "counter_id": counter_id,
        "assigned_path": [],
        "eta_min": 0.0,
        "arrival_timestamp": "2026-01-01T10:00:00+00:00",
        "updated_at": "2026-01-01T10:00:00+00:00",
        "service_started_at": None,
        "completed_at": None,
    }

    api.runtime._hydrate_token(legacy_token)

    assert legacy_token["priority_level"] == "STANDARD"
    assert api.runtime._base_priority(str(legacy_token["priority_level"])) == 2
