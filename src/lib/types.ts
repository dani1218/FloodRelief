export type Area =
  "shelter" | "food" | "transport" | "medical" | "budget" | "volunteers";
export type Severity = "passed" | "warning" | "failed";
export type MessageStatus =
  | "Accepted"
  | "Updated"
  | "Superseded"
  | "Rejected"
  | "Conflict Detected"
  | "Irrelevant";
export type Page = "overview" | Area | "messages" | "trace" | "validation";
export interface Camp {
  id: string;
  name: string;
  location: string;
  capacity: number;
  assigned: number;
  womenChildren: number;
  separated: boolean;
  powered: boolean;
}
export interface Vehicle {
  id: string;
  type: string;
  name: string;
  capacityKg: number;
  available: number;
  assignedKg: number;
  coldChain: boolean;
  route: string;
  restricted: boolean;
  costPerTrip: number;
}
export interface Pool {
  name: string;
  allocated: number;
  spent: number;
  restriction: string;
  color: string;
}
export interface Shift {
  camp: string;
  morning: number;
  evening: number;
  required: number;
}
export interface Plan {
  id: string;
  name: string;
  region: string;
  families: number;
  peoplePerFamily: number;
  days: number;
  rationKg: number;
  priceKg: number;
  supplier: string;
  stockKg: number;
  foodBudget: number;
  medicalBudget: number;
  logisticsBudget: number;
  medicalSpent: number;
  logisticsSpent: number;
  camps: Camp[];
  vehicles: Vehicle[];
  shifts: Shift[];
  medicine: {
    name: string;
    quantity: number;
    unit: string;
    coldChain: boolean;
  }[];
  doctors: {
    name: string;
    camp: string;
    start: string;
    end: string;
    hours: number;
  }[];
  volunteerHours: number;
  volunteersAvailable: number;
  minStaff: number;
  roadClosures: string[];
  updatedAt: string;
  version: number;
}
export interface Message {
  id: string;
  sender: string;
  role: string;
  date: string;
  content: string;
  language: string;
  area: Area | "general";
  status: MessageStatus;
  facts: {
    field: string;
    value: string | number;
    previous?: string | number;
  }[];
  reasoning: string;
  source: "original" | "interpretation";
}
export interface Check {
  id: string;
  name: string;
  area: Area;
  severity: Severity;
  detail: string;
  observed: string;
  expected: string;
}
export interface RuleDecision {
  id: string;
  timestamp: string;
  area: Area | "general";
  title: string;
  detail: string;
  rule: string;
  outcome: Severity;
}
export interface ModelCall {
  id: string;
  callNumber: number;
  model: string;
  area: string;
  input: unknown;
  output: unknown;
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
  durationMs: number | null;
  phase: string;
  timestamp: string;
}
export interface TokenUsage {
  input: number | null;
  output: number | null;
  total: number | null;
  initial: number | null;
  updates: number | null;
  unreportedCalls: number;
}
export interface Change {
  field: string;
  area: Area;
  before: string | number;
  after: string | number;
}
export interface UpdateResult {
  plan?: Plan;
  id: string;
  timestamp: string;
  message: Message;
  affectedAreas: Area[];
  changes: Change[];
  recalculatedModules: Area[];
  checks: Check[];
  modelCalls: ModelCall[];
  ruleDecisions: RuleDecision[];
}
export interface Workspace {
  plan: Plan;
  messages: Message[];
  checks: Check[];
  decisions: RuleDecision[];
  modelCalls: ModelCall[];
  updates: UpdateResult[];
  activity: {
    id: string;
    time: string;
    title: string;
    detail: string;
    status: Severity | "info";
  }[];
}
export interface ReportAnalysis {
  analysisId: string;
  filename: string;
  facts: Record<string, unknown>;
  missingFields: string[];
  plan: Plan | null;
  checks: Check[];
  modelCall: ModelCall;
}
export const areaLabels: Record<Area, string> = {
  shelter: "Shelter",
  food: "Food & supplies",
  transport: "Transport",
  medical: "Medical",
  budget: "Budget",
  volunteers: "Volunteers",
};
export const number = (n: number) => new Intl.NumberFormat("en-US").format(n);
export const currency = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
export const percent = (a: number, b: number) =>
  b > 0 ? Math.round((a / b) * 100) : 0;
export const foodKg = (p: Plan) => p.families * p.rationKg * p.days;
export const foodCost = (p: Plan) => foodKg(p) * p.priceKg;
export const pools = (p: Plan): Pool[] => [
  {
    name: "Food pool",
    allocated: p.foodBudget,
    spent: foodCost(p),
    restriction: "Food procurement only",
    color: "#38BDF8",
  },
  {
    name: "Medical pool",
    allocated: p.medicalBudget,
    spent: p.medicalSpent,
    restriction: "Medicine & clinical care only",
    color: "#10B981",
  },
  {
    name: "Shelter & transport",
    allocated: p.logisticsBudget,
    spent: p.logisticsSpent,
    restriction: "Shelter & transport only",
    color: "#A78BFA",
  },
];
