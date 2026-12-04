"""Turn explicitly extracted report facts into a reviewable five-day plan."""

import uuid
from datetime import datetime, timezone

from .engine import recalculate, validate
from .models import (
    Camp,
    Doctor,
    Medicine,
    Plan,
    ReportFacts,
    Shift,
    Vehicle,
    Check,
)

REQUIRED_FACTS = {
    "name": "Operation name",
    "region": "Operation region",
    "families": "Number of displaced families",
    "peoplePerFamily": "People per family",
    "rationKg": "Daily ration per family (kg)",
    "priceKg": "Food price per kg",
    "supplier": "Food supplier",
    "stockKg": "Available food stock (kg)",
    "foodBudget": "Restricted food budget",
    "medicalBudget": "Restricted medical budget",
    "logisticsBudget": "Restricted shelter and transport budget",
    "medicalSpent": "Medical spending to date",
    "logisticsSpent": "Shelter and transport spending to date",
    "camps": "Camp details (explicitly list none if no camps are available)",
    "vehicles": "Vehicle fleet details (explicitly list none if unavailable)",
    "shifts": "Volunteer shift staffing details",
    "medicine": "Medical inventory (explicitly list none if unavailable)",
    "doctors": "Doctor availability (explicitly list none if unavailable)",
    "volunteerHours": "Maximum daily volunteer hours",
    "volunteersAvailable": "Number of available volunteers",
    "minStaff": "Minimum staff required per shift",
    "roadClosures": "Road closures (explicitly state none if there are none)",
}

CAMP_FIELDS = {
    "name": "camp name",
    "location": "camp location",
    "capacity": "camp capacity",
    "womenChildren": "women-and-children count at the camp",
    "separated": "whether protected separation is available",
    "powered": "whether the camp has powered refrigeration",
}
VEHICLE_FIELDS = {
    "type": "vehicle type",
    "capacityKg": "vehicle cargo capacity in kg",
    "available": "available vehicle count",
    "coldChain": "whether the vehicle supports cold-chain transport",
    "route": "vehicle route",
    "restricted": "whether the route has restrictions",
    "costPerTrip": "cost per trip",
}
SHIFT_FIELDS = {
    "camp": "shift camp",
    "morning": "morning shift staffing",
    "evening": "evening shift staffing",
    "required": "minimum staffing for the shift",
}
MEDICINE_FIELDS = {
    "name": "medicine name",
    "quantity": "medicine quantity",
    "unit": "medicine unit",
    "coldChain": "whether the medicine needs a cold chain",
}
DOCTOR_FIELDS = {
    "name": "doctor name",
    "camp": "doctor's assigned camp",
    "start": "doctor's shift start time",
    "end": "doctor's shift end time",
    "hours": "doctor's daily work hours",
}


def _missing_items(items, field_names: dict[str, str], label: str) -> list[str]:
    missing = []
    for index, item in enumerate(items, start=1):
        for field, description in field_names.items():
            if getattr(item, field) is None:
                missing.append(f"{label} {index}: {description}")
    return missing


def missing_report_facts(facts: ReportFacts) -> list[str]:
    missing = [
        description
        for field, description in REQUIRED_FACTS.items()
        if getattr(facts, field) is None
    ]

    collections = (
        ("camps", CAMP_FIELDS, "Camp"),
        ("vehicles", VEHICLE_FIELDS, "Vehicle"),
        ("shifts", SHIFT_FIELDS, "Shift"),
        ("medicine", MEDICINE_FIELDS, "Medicine"),
        ("doctors", DOCTOR_FIELDS, "Doctor"),
    )
    for field, item_fields, label in collections:
        items = getattr(facts, field)
        if items is not None:
            missing.extend(_missing_items(items, item_fields, label))

    camps = facts.camps or []
    supplied_ids = [camp.id for camp in camps if camp.id]
    if len(supplied_ids) != len(set(supplied_ids)):
        missing.append("Camp IDs must be unique")

    return missing


def build_five_day_plan(facts: ReportFacts) -> tuple[Plan, list[Check]]:
    missing = missing_report_facts(facts)
    if missing:
        raise ValueError("Report is missing required planning facts.")

    camps = [
        Camp(
            id=item.id or f"CAMP-{index:02d}",
            name=item.name,
            location=item.location,
            capacity=item.capacity,
            assigned=0,
            womenChildren=item.womenChildren,
            separated=item.separated,
            powered=item.powered,
        )
        for index, item in enumerate(facts.camps or [], start=1)
    ]
    vehicles = [
        Vehicle(
            id=f"VEH-{index:02d}",
            type=item.type,
            name=item.name or f"{item.type} {index}",
            capacityKg=item.capacityKg,
            available=item.available,
            assignedKg=0,
            coldChain=item.coldChain,
            route=item.route,
            restricted=item.restricted,
            costPerTrip=item.costPerTrip,
        )
        for index, item in enumerate(facts.vehicles or [], start=1)
    ]
    plan = Plan(
        id=str(uuid.uuid4()),
        name=facts.name,
        region=facts.region,
        families=facts.families,
        peoplePerFamily=facts.peoplePerFamily,
        days=5,
        rationKg=facts.rationKg,
        priceKg=facts.priceKg,
        supplier=facts.supplier,
        stockKg=facts.stockKg,
        foodBudget=facts.foodBudget,
        medicalBudget=facts.medicalBudget,
        logisticsBudget=facts.logisticsBudget,
        medicalSpent=facts.medicalSpent,
        logisticsSpent=facts.logisticsSpent,
        camps=camps,
        vehicles=vehicles,
        shifts=[
            Shift(
                camp=item.camp,
                morning=item.morning,
                evening=item.evening,
                required=item.required,
            )
            for item in facts.shifts or []
        ],
        medicine=[
            Medicine(
                name=item.name,
                quantity=item.quantity,
                unit=item.unit,
                coldChain=item.coldChain,
            )
            for item in facts.medicine or []
        ],
        doctors=[
            Doctor(
                name=item.name,
                camp=item.camp,
                start=item.start,
                end=item.end,
                hours=item.hours,
            )
            for item in facts.doctors or []
        ],
        volunteerHours=facts.volunteerHours,
        volunteersAvailable=facts.volunteersAvailable,
        minStaff=facts.minStaff,
        roadClosures=facts.roadClosures,
        updatedAt=datetime.now(timezone.utc).isoformat(),
        version=1,
    )
    plan = recalculate(plan)
    return plan, validate(plan)
