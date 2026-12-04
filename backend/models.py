from pydantic import BaseModel, Field, ConfigDict
from typing import Literal, Any

Area = Literal['shelter', 'food', 'transport', 'medical', 'budget', 'volunteers']
Severity = Literal['passed', 'warning', 'failed']

class StrictModel(BaseModel):
    model_config = ConfigDict(extra='forbid')

class Camp(StrictModel):
    id: str; name: str; location: str
    capacity: int = Field(ge=0); assigned: int = Field(ge=0)
    womenChildren: int = Field(ge=0); separated: bool; powered: bool

class Vehicle(StrictModel):
    id: str; type: Literal['Truck', 'Pickup', 'Van']; name: str
    capacityKg: float = Field(gt=0); available: int = Field(ge=0)
    assignedKg: float = Field(ge=0); coldChain: bool
    route: str; restricted: bool; costPerTrip: float = Field(ge=0)

class Medicine(StrictModel):
    name: str; quantity: float = Field(ge=0); unit: str; coldChain: bool

class Doctor(StrictModel):
    name: str; camp: str; start: str; end: str; hours: float = Field(ge=0)

class Shift(StrictModel):
    camp: str; morning: int = Field(ge=0); evening: int = Field(ge=0); required: int = Field(ge=0)

class Plan(StrictModel):
    id: str; name: str; region: str
    families: int = Field(ge=0); peoplePerFamily: float = Field(gt=0)
    days: int = Field(ge=1, le=365); rationKg: float = Field(gt=0); priceKg: float = Field(ge=0)
    supplier: str; stockKg: float = Field(ge=0)
    foodBudget: float = Field(ge=0); medicalBudget: float = Field(ge=0); logisticsBudget: float = Field(ge=0)
    medicalSpent: float = Field(ge=0); logisticsSpent: float = Field(ge=0)
    camps: list[Camp]; vehicles: list[Vehicle]; shifts: list[Shift]
    medicine: list[Medicine]; doctors: list[Doctor]
    volunteerHours: float = Field(ge=0); volunteersAvailable: int = Field(ge=0); minStaff: int = Field(ge=0)
    roadClosures: list[str]; updatedAt: str; version: int = Field(ge=0)

class Fact(StrictModel):
    field: str; value: Any; previous: Any = None

class Message(StrictModel):
    id: str; sender: str; role: str; date: str; content: str; language: str
    area: Area | Literal['general']; status: str; facts: list[Fact]; reasoning: str
    source: Literal['original'] = 'original'

class Check(StrictModel):
    id: str; name: str; area: Area; severity: Severity; detail: str; observed: str; expected: str

class RuleDecision(StrictModel):
    id: str; timestamp: str; area: Area | Literal['general']; title: str; detail: str; rule: str; outcome: Severity

class ModelCall(StrictModel):
    id: str; callNumber: int; model: str; area: str; input: Any; output: Any
    inputTokens: int | None; outputTokens: int | None; totalTokens: int | None
    durationMs: float | None; phase: str; timestamp: str

class Change(StrictModel):
    field: str; area: Area; before: Any; after: Any

class UpdateResult(StrictModel):
    plan: Plan; id: str; timestamp: str; message: Message; affectedAreas: list[Area]
    changes: list[Change]; recalculatedModules: list[Area]; checks: list[Check]
    modelCalls: list[ModelCall]; ruleDecisions: list[RuleDecision]

class Activity(StrictModel):
    id: str; time: str; title: str; detail: str; status: Severity | Literal['info']

class Workspace(StrictModel):
    plan: Plan; messages: list[Message]; checks: list[Check]; decisions: list[RuleDecision]
    modelCalls: list[ModelCall]; updates: list[UpdateResult]; activity: list[Activity]

class StructuredFacts(StrictModel):
    families: int | None = Field(default=None, ge=0, le=1000000)
    priceKg: float | None = Field(default=None, ge=0, le=100000)
    stockKg: float | None = Field(default=None, ge=0, le=1e10)
    campCapacities: dict[str, int] | None = None

class IncomingMessage(StrictModel):
    content: str = Field(min_length=1, max_length=5000)
    structured_facts: StructuredFacts | None = None
    sender: str = Field(default='Operations desk', max_length=200)

class ReportCamp(StrictModel):
    id: str | None = None
    name: str | None = None
    location: str | None = None
    capacity: int | None = Field(default=None, ge=0)
    womenChildren: int | None = Field(default=None, ge=0)
    separated: bool | None = None
    powered: bool | None = None

class ReportVehicle(StrictModel):
    type: Literal['Truck', 'Pickup', 'Van'] | None = None
    name: str | None = None
    capacityKg: float | None = Field(default=None, gt=0)
    available: int | None = Field(default=None, ge=0)
    coldChain: bool | None = None
    route: str | None = None
    restricted: bool | None = None
    costPerTrip: float | None = Field(default=None, ge=0)

class ReportShift(StrictModel):
    camp: str | None = None
    morning: int | None = Field(default=None, ge=0)
    evening: int | None = Field(default=None, ge=0)
    required: int | None = Field(default=None, ge=0)

class ReportMedicine(StrictModel):
    name: str | None = None
    quantity: float | None = Field(default=None, ge=0)
    unit: str | None = None
    coldChain: bool | None = None

class ReportDoctor(StrictModel):
    name: str | None = None
    camp: str | None = None
    start: str | None = None
    end: str | None = None
    hours: float | None = Field(default=None, ge=0)

class ReportFacts(StrictModel):
    name: str | None = None
    region: str | None = None
    families: int | None = Field(default=None, ge=0, le=1000000)
    peoplePerFamily: float | None = Field(default=None, gt=0)
    rationKg: float | None = Field(default=None, gt=0)
    priceKg: float | None = Field(default=None, ge=0)
    supplier: str | None = None
    stockKg: float | None = Field(default=None, ge=0)
    foodBudget: float | None = Field(default=None, ge=0)
    medicalBudget: float | None = Field(default=None, ge=0)
    logisticsBudget: float | None = Field(default=None, ge=0)
    medicalSpent: float | None = Field(default=None, ge=0)
    logisticsSpent: float | None = Field(default=None, ge=0)
    camps: list[ReportCamp] | None = None
    vehicles: list[ReportVehicle] | None = None
    shifts: list[ReportShift] | None = None
    medicine: list[ReportMedicine] | None = None
    doctors: list[ReportDoctor] | None = None
    volunteerHours: float | None = Field(default=None, ge=0)
    volunteersAvailable: int | None = Field(default=None, ge=0)
    minStaff: int | None = Field(default=None, ge=0)
    roadClosures: list[str] | None = None

class ReportAnalysisRequest(StrictModel):
    filename: str = Field(default='operation-report.txt', min_length=1, max_length=255)
    reportText: str = Field(min_length=1, max_length=50000)

class ReportAnalysisResponse(StrictModel):
    analysisId: str
    filename: str
    facts: ReportFacts
    missingFields: list[str]
    plan: Plan | None
    checks: list[Check]
    modelCall: ModelCall

class ConfirmReportRequest(StrictModel):
    analysisId: str = Field(min_length=1, max_length=100)
