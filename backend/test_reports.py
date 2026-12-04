import uuid

from fastapi.testclient import TestClient

from . import main
from .main import app
from .models import ModelCall, ReportFacts

client = TestClient(app)


def report_facts(**overrides):
    facts = {
        "name": "North District Response",
        "region": "North District",
        "families": 2,
        "peoplePerFamily": 4,
        "rationKg": 0.5,
        "priceKg": 2,
        "supplier": "District Supply",
        "stockKg": 25,
        "foodBudget": 1000,
        "medicalBudget": 500,
        "logisticsBudget": 500,
        "medicalSpent": 0,
        "logisticsSpent": 0,
        "camps": [
            {
                "id": "C-01",
                "name": "North Camp",
                "location": "North District",
                "capacity": 8,
                "womenChildren": 2,
                "separated": True,
                "powered": True,
            }
        ],
        "vehicles": [
            {
                "type": "Truck",
                "name": "Truck 1",
                "capacityKg": 25,
                "available": 1,
                "coldChain": False,
                "route": "North Route",
                "restricted": False,
                "costPerTrip": 10,
            }
        ],
        "shifts": [
            {"camp": "C-01", "morning": 2, "evening": 2, "required": 2}
        ],
        "medicine": [
            {"name": "Oral rehydration salts", "quantity": 20, "unit": "packs", "coldChain": False}
        ],
        "doctors": [
            {
                "name": "Duty doctor",
                "camp": "C-01",
                "start": "08:00",
                "end": "16:00",
                "hours": 8,
            }
        ],
        "volunteerHours": 8,
        "volunteersAvailable": 4,
        "minStaff": 2,
        "roadClosures": [],
    }
    facts.update(overrides)
    return facts


def fake_model_call():
    return ModelCall(
        id=str(uuid.uuid4()),
        callNumber=1,
        model="gemini-test-model",
        area="initial-plan-extraction",
        input={"operation_report": "uploaded report"},
        output={},
        inputTokens=100,
        outputTokens=20,
        totalTokens=120,
        durationMs=15,
        phase="initial",
        timestamp="2026-01-01T00:00:00+00:00",
    )


def setup_function():
    main.workspace = None
    main.pending_reports.clear()


def test_report_analysis_builds_five_day_plan_but_waits_for_confirmation(monkeypatch):
    async def fake_extract(report_text, call_number):
        return ReportFacts.model_validate(report_facts()), fake_model_call()

    monkeypatch.setattr(main, "extract_report", fake_extract)
    response = client.post(
        "/api/reports/analyze",
        json={"filename": "north.txt", "reportText": "Full operation report"},
    )

    assert response.status_code == 200
    analysis = response.json()
    assert analysis["missingFields"] == []
    assert analysis["plan"]["days"] == 5
    assert analysis["checks"]
    assert client.get("/api/workspace").json() is None

    confirmed = client.post(
        "/api/reports/confirm", json={"analysisId": analysis["analysisId"]}
    )
    assert confirmed.status_code == 200
    workspace = confirmed.json()
    assert workspace["plan"]["days"] == 5
    assert len(workspace["modelCalls"]) == 1
    assert workspace["messages"][0]["sender"] == "north.txt"


def test_incomplete_report_is_not_turned_into_a_plan(monkeypatch):
    async def fake_extract(report_text, call_number):
        return ReportFacts.model_validate(
            report_facts(families=None)
        ), fake_model_call()

    monkeypatch.setattr(main, "extract_report", fake_extract)
    response = client.post(
        "/api/reports/analyze",
        json={"reportText": "Incomplete operation report"},
    )

    assert response.status_code == 200
    analysis = response.json()
    assert analysis["plan"] is None
    assert "Number of displaced families" in analysis["missingFields"]
    assert client.post(
        "/api/reports/confirm", json={"analysisId": analysis["analysisId"]}
    ).status_code == 409
    assert client.get("/api/workspace").json() is None


def test_failed_constraints_block_plan_confirmation(monkeypatch):
    async def fake_extract(report_text, call_number):
        return ReportFacts.model_validate(
            report_facts(stockKg=0)
        ), fake_model_call()

    monkeypatch.setattr(main, "extract_report", fake_extract)
    analysis = client.post(
        "/api/reports/analyze",
        json={"reportText": "Operation facts with insufficient stock"},
    ).json()

    assert any(check["severity"] == "failed" for check in analysis["checks"])
    response = client.post(
        "/api/reports/confirm", json={"analysisId": analysis["analysisId"]}
    )
    assert response.status_code == 409
    assert client.get("/api/workspace").json() is None


def test_report_upload_rejects_oversized_text_before_model_call():
    response = client.post(
        "/api/reports/analyze", json={"reportText": "x" * 50001}
    )
    assert response.status_code == 422
