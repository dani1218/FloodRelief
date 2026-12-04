from copy import deepcopy

from fastapi.testclient import TestClient

from .engine import food_cost, food_kg, recalculate, validate
from .main import app
from .models import Plan

client = TestClient(app)


def valid_plan():
    return Plan(
        id="test-operation",
        name="North District Response",
        region="North District",
        families=2,
        peoplePerFamily=4,
        days=5,
        rationKg=0.5,
        priceKg=2,
        supplier="District Supply",
        stockKg=25,
        foodBudget=100,
        medicalBudget=100,
        logisticsBudget=100,
        medicalSpent=0,
        logisticsSpent=0,
        camps=[
            {
                "id": "C-01",
                "name": "North Camp",
                "location": "North District",
                "capacity": 8,
                "assigned": 8,
                "womenChildren": 2,
                "separated": True,
                "powered": True,
            }
        ],
        vehicles=[
            {
                "id": "V-01",
                "type": "Truck",
                "name": "Truck 1",
                "capacityKg": 25,
                "available": 1,
                "assignedKg": 20,
                "coldChain": False,
                "route": "North Route",
                "restricted": False,
                "costPerTrip": 10,
            }
        ],
        shifts=[{"camp": "C-01", "morning": 2, "evening": 2, "required": 2}],
        medicine=[
            {
                "name": "Oral rehydration salts",
                "quantity": 20,
                "unit": "packs",
                "coldChain": False,
            }
        ],
        doctors=[
            {
                "name": "Duty doctor",
                "camp": "C-01",
                "start": "08:00",
                "end": "16:00",
                "hours": 8,
            }
        ],
        volunteerHours=8,
        volunteersAvailable=4,
        minStaff=2,
        roadClosures=[],
        updatedAt="2026-01-01T00:00:00+00:00",
        version=1,
    )


def setup_function():
    client.post("/api/reset")


def load():
    return client.post("/api/plan", json=valid_plan().model_dump(mode="json"))


def test_live_backend_starts_empty_and_has_no_demo_reset():
    assert client.get("/api/workspace").json() is None
    assert client.get("/api/plan").status_code == 404
    assert client.post("/api/demo/reset").status_code == 404
    assert client.get("/api/workspace").json() is None


def test_operation_ingestion_and_modules():
    assert load().status_code == 200
    assert client.get("/api/plan").json()["id"] == "test-operation"
    for area in ["shelter", "food", "transport", "medical", "budget", "volunteers"]:
        assert client.get(f"/api/modules/{area}").status_code == 200
    assert client.get("/api/modules/budget").json()["transferable"] is False


def test_price_update_recalculates_food_only():
    load()
    before = client.get("/api/plan").json()
    response = client.post(
        "/api/updates",
        json={
            "content": "New supplier quote",
            "structured_facts": {"priceKg": 1.35},
        },
    )
    assert response.status_code == 200
    assert response.json()["message"]["status"] == "Updated"
    assert response.json()["plan"]["priceKg"] == 1.35
    assert response.json()["plan"]["medicalBudget"] == before["medicalBudget"]
    assert response.json()["plan"]["logisticsBudget"] == before["logisticsBudget"]
    assert response.json()["modelCalls"] == []
    assert client.get("/api/tokens").json()["total"] == 0
    assert client.get("/api/traces").json()["modelCalls"] == []


def test_overcapacity_is_rejected_and_previous_plan_retained():
    load()
    before = client.get("/api/plan").json()
    response = client.post(
        "/api/updates",
        json={
            "content": "Reduce capacity",
            "structured_facts": {"campCapacities": {"C-01": 7}},
        },
    )
    assert response.status_code == 200
    assert response.json()["message"]["status"] == "Rejected"
    assert client.get("/api/plan").json() == before
    assert any(check["severity"] == "failed" for check in response.json()["checks"])


def test_budget_violation_never_transfers_funds():
    load()
    response = client.post(
        "/api/updates",
        json={
            "content": "Higher food price",
            "structured_facts": {"priceKg": 30},
        },
    )
    assert response.json()["message"]["status"] == "Rejected"
    plan = client.get("/api/plan").json()
    assert plan["medicalBudget"] == 100
    assert plan["priceKg"] == 2


def test_unconfigured_model_does_not_fabricate_calls(monkeypatch):
    load()
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    response = client.post(
        "/api/updates", json={"content": "Rice now costs 1.35 per kg"}
    )
    assert response.status_code == 422
    assert client.get("/api/traces").json()["modelCalls"] == []


def test_invalid_structured_input():
    load()
    response = client.post(
        "/api/updates",
        json={"content": "Invalid", "structured_facts": {"families": -1}},
    )
    assert response.status_code == 422
    response = client.post(
        "/api/updates",
        json={
            "content": "Unknown camp",
            "structured_facts": {"campCapacities": {"NOPE": 100}},
        },
    )
    assert response.status_code == 422


def test_validation_rules_detect_mandatory_failures():
    plan = valid_plan()
    plan.families = 100000
    plan.priceKg = 1000
    plan.medicalSpent = plan.medicalBudget + 1
    plan.logisticsSpent = plan.logisticsBudget + 1
    plan.volunteerHours = 12
    plan.volunteersAvailable = 0
    plan.doctors = []
    for camp in plan.camps:
        camp.separated = False
        camp.powered = False
    for vehicle in plan.vehicles:
        vehicle.available = 0
    for shift in plan.shifts:
        shift.morning = 0
        shift.evening = 0
    plan.shifts[0].morning = 1
    failed = {check.id for check in validate(plan) if check.severity == "failed"}
    assert {
        "capacity",
        "separation",
        "food",
        "budget",
        "weight",
        "food-transport",
        "hours",
        "staff",
        "coverage",
        "doctors",
        "medical-budget",
    } <= failed


def test_run_is_deterministic_and_does_not_invent_resources():
    load()
    response = client.post("/api/plan/run")
    assert response.status_code == 200
    plan = Plan.model_validate(response.json()["plan"])
    assert not any(check.severity == "failed" for check in validate(plan))
    assert sum(camp.assigned for camp in plan.camps) == plan.families * plan.peoplePerFamily
    assert all(
        vehicle.assignedKg <= vehicle.capacityKg * vehicle.available
        for vehicle in plan.vehicles
    )
    assert plan.medicalBudget == valid_plan().medicalBudget


def test_five_day_food_calculation_and_existing_allocations_are_not_fabricated():
    plan = valid_plan()
    original_protected_count = plan.camps[0].womenChildren
    assert food_kg(plan) == 5
    assert food_cost(plan) == 10
    proposed = recalculate(deepcopy(plan))
    assert proposed.days == 5
    assert proposed.camps[0].womenChildren == original_protected_count
