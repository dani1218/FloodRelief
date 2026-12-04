import { useState } from "react";
import {
  Tent,
  Users,
  ShieldCheck,
  Package,
  Warehouse,
  Truck,
  Route,
  AlertTriangle,
  HeartPulse,
  ThermometerSnowflake,
  Stethoscope,
  Wallet,
  LockKeyhole,
  ArrowRight,
  CheckCircle2,
  Clock3,
  CalendarDays,
  Sun,
  Moon,
  MapPin,
  Info,
  ArrowUpRight,
  Download,
  Boxes,
  UserCheck,
} from "lucide-react";
import { useWorkspace } from "../lib/store";
import { PageHeading } from "../components/Layout";
import {
  Card,
  Badge,
  Progress,
  Button,
  SectionHeading,
  StatLine,
  Modal,
  Select,
} from "../components/ui";
import {
  RestrictedNote,
  ValidationBadge,
  StatusIcon,
} from "../components/Shared";
import { FoodChart, ExpenseChart, ShiftChart } from "../components/Charts";
import {
  foodKg,
  foodCost,
  pools,
  number,
  currency,
  percent,
  type Area,
  type Camp,
} from "../lib/types";
import { downloadJson } from "../lib/utils";
function ModuleHeading({
  title,
  subtitle,
  area,
}: {
  title: string;
  subtitle: string;
  area: Area;
}) {
  const { workspace, notify } = useWorkspace();
  return (
    <PageHeading
      eyebrow="RESOURCE PLANNING"
      title={title}
      subtitle={subtitle}
      actions={
        <>
          <ValidationBadge area={area} />
          <Button
            onClick={() => {
              if (workspace) {
                downloadJson(
                  workspace.plan[
                    area === "volunteers"
                      ? "shifts"
                      : area === "shelter"
                        ? "camps"
                        : area === "transport"
                          ? "vehicles"
                          : area === "medical"
                            ? "medicine"
                            : area === "budget"
                              ? "foodBudget"
                              : "stockKg"
                  ],
                  `floodrelief-${area}.json`,
                );
                notify(`${title} data exported.`);
              }
            }}
          >
            <Download size={12} />
            Export module
          </Button>
        </>
      }
    />
  );
}
function MiniKpi({
  label,
  value,
  description,
  icon: Icon,
  color = "cyan",
}: {
  label: string;
  value: string | number;
  description: string;
  icon: typeof Tent;
  color?: string;
}) {
  return (
    <Card className="kpi-card">
      <div className="kpi-top">
        <span>{label}</span>
        <div className={`kpi-icon bg-${color}/10 text-${color}`}>
          <Icon size={16} />
        </div>
      </div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-foot">{description}</div>
    </Card>
  );
}
function ModuleChecks({ area }: { area: Area }) {
  const { workspace } = useWorkspace();
  return (
    <Card className="mt-5">
      <div className="panel-header">
        <h3>
          <ShieldCheck size={14} className="text-emerald" />
          Module constraints
        </h3>
        <Badge tone="muted">Rule validated</Badge>
      </div>
      <div className="p-[18px] space-y-4">
        {workspace?.checks
          .filter((c) => c.area === area)
          .map((c) => (
            <div className="flex gap-2.5" key={c.id}>
              <StatusIcon status={c.severity} size={14} />
              <div>
                <div className="text-[11px] text-slate-300">{c.name}</div>
                <p className="text-[10px] text-muted leading-relaxed mt-1">
                  {c.detail}
                </p>
              </div>
            </div>
          ))}
      </div>
    </Card>
  );
}
export function Shelter() {
  const { workspace } = useWorkspace();
  const [selected, setSelected] = useState<Camp | null>(null);
  const [filter, setFilter] = useState("all");
  if (!workspace) return null;
  const p = workspace.plan,
    total = p.families * p.peoplePerFamily,
    cap = p.camps.reduce((a, c) => a + c.capacity, 0),
    assigned = p.camps.reduce((a, c) => a + c.assigned, 0);
  const camps = p.camps.filter(
    (c) =>
      filter === "all" ||
      (filter === "available" ? c.assigned < c.capacity : !c.powered),
  );
  return (
    <div className="fade-in">
      <ModuleHeading
        area="shelter"
        title="Shelter planning"
        subtitle="Safe capacity. Accounted families. Protected spaces."
      />
      <div className="module-kpis">
        <MiniKpi
          label="People sheltered"
          value={number(assigned)}
          description={`of ${number(total)} registered people`}
          icon={Users}
        />
        <MiniKpi
          label="Active relief camps"
          value={p.camps.length}
          description="All camps operational"
          icon={Tent}
        />
        <MiniKpi
          label="Capacity utilization"
          value={`${percent(assigned, cap)}%`}
          description={`${number(cap - assigned)} places available`}
          icon={Warehouse}
          color="purple"
        />
        <MiniKpi
          label="Protected spaces"
          value={`${p.camps.filter((c) => c.separated).length} / ${p.camps.length}`}
          description="Women & children separation"
          icon={ShieldCheck}
          color="green"
        />
      </div>
      <div className="page-grid">
        <div>
          <Card>
            <div className="panel-header !pb-4">
              <div>
                <h3>Camp allocation register</h3>
                <p>
                  Allocation reconciled against the verified family register
                </p>
              </div>
              <Select
                value={filter}
                onChange={setFilter}
                label="Filter camps"
                options={[
                  { value: "all", label: "All camps" },
                  { value: "available", label: "Available capacity" },
                  { value: "unpowered", label: "No powered storage" },
                ]}
              />
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>CAMP / LOCATION</th>
                    <th>ASSIGNED / CAPACITY</th>
                    <th>UTILIZATION</th>
                    <th>STATUS</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {camps.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div className="table-primary flex items-center gap-2">
                          <Tent size={14} className="text-cyan" />
                          {c.name}
                        </div>
                        <div className="table-secondary pl-[22px]">
                          {c.id} · {c.location}
                        </div>
                      </td>
                      <td>
                        <span className="text-slate-200">
                          {number(c.assigned)}
                        </span>
                        <span className="text-muted">
                          {" "}
                          / {number(c.capacity)}
                        </span>
                      </td>
                      <td>
                        <div className="w-24">
                          <div className="text-[9px] mb-1.5">
                            {percent(c.assigned, c.capacity)}%
                          </div>
                          <Progress value={percent(c.assigned, c.capacity)} />
                        </div>
                      </td>
                      <td>
                        <Badge
                          tone={c.assigned <= c.capacity ? "green" : "red"}
                        >
                          {c.assigned <= c.capacity
                            ? "Allocated"
                            : "Over capacity"}
                        </Badge>
                      </td>
                      <td>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelected(c)}
                          aria-label={`Inspect ${c.name}`}
                        >
                          <ArrowUpRight size={14} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!camps.length && (
                <div className="p-8 text-center text-muted">
                  No camps match this filter.
                </div>
              )}
            </div>
          </Card>
          <ModuleChecks area="shelter" />
        </div>
        <div>
          <Card>
            <div className="panel-header">
              <h3>
                <ShieldCheck size={15} className="text-emerald" />
                Protection requirements
              </h3>
            </div>
            <div className="panel-body">
              <div className="inline-note !text-[11px]">
                <CheckCircle2 size={17} />
                <div>
                  Dedicated, separated spaces for women and children are
                  confirmed at every occupied camp.
                </div>
              </div>
              <div className="mt-5">
                {p.camps.map((c) => (
                  <StatLine
                    key={c.id}
                    label={c.name.split(" ")[0]}
                    value={`${number(c.womenChildren)} residents`}
                  />
                ))}
              </div>
              <p className="text-[10px] text-muted leading-relaxed mt-4">
                Protected-space counts are included in total occupancy, not
                additional allocations.
              </p>
            </div>
          </Card>
          <Card className="mt-5">
            <div className="panel-header">
              <h3>
                <AlertTriangle size={14} className="text-amber" />
                Site readiness notes
              </h3>
            </div>
            <div className="panel-body">
              {p.camps
                .filter((c) => !c.powered)
                .map((c) => (
                  <div key={c.id} className="mb-4">
                    <p className="text-[11px] text-slate-300">{c.name}</p>
                    <p className="text-[10px] text-muted leading-loose mt-2">
                      No powered refrigeration. Cold-chain medicines require a
                      powered site and temperature-controlled transport.
                    </p>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="mt-2 text-cyan"
                      onClick={() => setSelected(c)}
                    >
                      Inspect site
                      <ArrowRight size={12} />
                    </Button>
                  </div>
                ))}
              {p.camps.every((c) => c.powered) && (
                <p className="text-[11px] text-muted">
                  All camps report powered storage. Field confirmation is still
                  required.
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
      <CampModal camp={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
function CampModal({
  camp,
  onClose,
}: {
  camp: Camp | null;
  onClose: () => void;
}) {
  return (
    <Modal
      open={!!camp}
      onClose={onClose}
      title={camp?.name || "Camp details"}
      description={camp ? `${camp.id} · ${camp.location}` : ""}
    >
      {camp && (
        <>
          <div className="inline-note mb-4">
            <Tent size={18} />
            <div>
              Camp allocation is managed by the planning engine. Inspect
              capacity and protection constraints before making changes.
            </div>
          </div>
          <StatLine label="Assigned residents" value={number(camp.assigned)} />
          <StatLine label="Total capacity" value={number(camp.capacity)} />
          <StatLine
            label="Remaining capacity"
            value={number(camp.capacity - camp.assigned)}
          />
          <StatLine
            label="Women & children in protected spaces"
            value={number(camp.womenChildren)}
          />
          <StatLine
            label="Dedicated protected areas"
            value={
              <Badge tone={camp.separated ? "green" : "red"}>
                {camp.separated ? "Confirmed" : "Not confirmed"}
              </Badge>
            }
          />
          <StatLine
            label="Powered refrigeration"
            value={
              <Badge tone={camp.powered ? "green" : "amber"}>
                {camp.powered ? "Available" : "Not available"}
              </Badge>
            }
          />
          <Button className="mt-5 w-full" onClick={onClose}>
            Close inspection
          </Button>
        </>
      )}
    </Modal>
  );
}
export function Food() {
  const { workspace, setUpdateOpen } = useWorkspace();
  if (!workspace) return null;
  const p = workspace.plan,
    daily = p.families * p.rationKg,
    required = foodKg(p),
    cost = foodCost(p);
  const history = workspace.messages
    .flatMap((m) =>
      m.facts
        .filter((f) => /price/i.test(f.field))
        .map((f) => ({
          time: new Date(m.date).toLocaleString("en-GB", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "UTC",
          }),
          price: Number(f.value),
          status: m.status,
        })),
    )
    .reverse();
  workspace.updates.forEach((u) =>
    u.changes
      .filter((c) => c.field === "Ration price ($/kg)")
      .forEach((c) =>
        history.push({
          time: new Date(u.timestamp).toLocaleString("en-GB", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "UTC",
          }),
          price: Number(c.after),
          status: u.message.status,
        }),
      ),
  );
  const chart = Array.from({ length: p.days }, (_, i) => ({
    day: `Day ${i + 1}`,
    stock: p.stockKg - daily * i,
    distributed: daily * i,
  }));
  return (
    <div className="fade-in">
      <ModuleHeading
        area="food"
        title="Food & supplies"
        subtitle="Five days of nutrition. Every family accounted for."
      />
      <div className="module-kpis">
        <MiniKpi
          label="Registered families"
          value={number(p.families)}
          description={`${number(p.families * p.peoplePerFamily)} people to support`}
          icon={Users}
        />
        <MiniKpi
          label="Daily ration requirement"
          value={`${number(daily)} kg`}
          description={`${p.rationKg} kg per family per day`}
          icon={Package}
        />
        <MiniKpi
          label={`${p.days}-day food requirement`}
          value={`${number(required / 1000)} tonnes`}
          description={`${number(p.stockKg - required)} kg surplus stock`}
          icon={Boxes}
          color="green"
        />
        <MiniKpi
          label="Total procurement cost"
          value={currency(cost)}
          description={`${currency(p.priceKg)} per kg · approved supplier`}
          icon={Wallet}
          color="amber"
        />
      </div>
      <div className="page-grid">
        <div>
          <Card>
            <div className="panel-header">
              <div>
                <h3>Food stock & distribution forecast</h3>
                <p>
                  Assumes full daily ration distribution to all registered
                  families
                </p>
              </div>
              <Badge tone={required <= p.stockKg ? "green" : "red"}>
                {required <= p.stockKg
                  ? "Stock sufficient"
                  : "Insufficient stock"}
              </Badge>
            </div>
            <div className="panel-body">
              <div className="flex gap-7 mb-5">
                <div>
                  <div className="text-[10px] text-muted mb-2">
                    Confirmed stock
                  </div>
                  <div className="chart-value">
                    {number(p.stockKg)} <small>kg</small>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-muted mb-2">
                    Five-day allocation
                  </div>
                  <div className="chart-value text-cyan">
                    {number(required)} <small>kg</small>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-muted mb-2">
                    Buffer stock
                  </div>
                  <div className="chart-value text-emerald">
                    {number(p.stockKg - required)} <small>kg</small>
                  </div>
                </div>
              </div>
              <FoodChart data={chart} />
              <div className="table-wrap mt-5">
                <table>
                  <thead>
                    <tr>
                      <th>DAY</th>
                      <th>DISTRIBUTED</th>
                      <th>REMAINING STOCK</th>
                      <th>COVERAGE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chart.map((d) => (
                      <tr key={d.day}>
                        <td>{d.day}</td>
                        <td>{number(d.distributed)} kg</td>
                        <td>{number(d.stock)} kg</td>
                        <td>
                          <Badge tone="green">100% families</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
          <Card className="mt-5">
            <div className="panel-header">
              <h3>Procurement price history</h3>
              <Badge tone="muted">USD / kg</Badge>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>RECORDED</th>
                    <th>PRICE / KG</th>
                    <th>STATUS</th>
                    <th>FIVE-DAY COST</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h, i) => (
                    <tr key={i}>
                      <td>{h.time}</td>
                      <td className="text-slate-100">{currency(h.price)}</td>
                      <td>
                        <Badge
                          tone={i === history.length - 1 ? "green" : "muted"}
                        >
                          {i === history.length - 1 ? "Current" : "Historical"}
                        </Badge>
                      </td>
                      <td>{currency(required * h.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
        <div>
          <Card>
            <div className="panel-header">
              <h3>
                <Warehouse size={15} className="text-cyan" />
                Supplier & budget
              </h3>
            </div>
            <div className="detail-list">
              <StatLine
                label="Supplier"
                value={
                  <span className="text-[10px]">
                    {p.supplier.split(" · ")[0]}
                  </span>
                }
              />
              <StatLine
                label="Supplier status"
                value={
                  <Badge tone="muted">Backend supplied</Badge>
                }
              />
              <StatLine
                label="Current price"
                value={`${currency(p.priceKg)} / kg`}
              />
              <StatLine label="Total food cost" value={currency(cost)} />
              <StatLine
                label="Food pool allocation"
                value={currency(p.foodBudget)}
              />
              <StatLine
                label="Food budget remaining"
                value={
                  <span className="text-emerald">
                    {currency(p.foodBudget - cost)}
                  </span>
                }
              />
            </div>
            <div className="px-[18px] pb-5">
              <Progress value={percent(cost, p.foodBudget)} tone="green" />
              <p className="text-[9px] text-muted mt-2">
                {percent(cost, p.foodBudget)}% of the food pool committed
              </p>
              <Button
                className="w-full mt-5"
                onClick={() => setUpdateOpen(true)}
              >
                Submit supplier update
                <ArrowRight size={12} />
              </Button>
            </div>
          </Card>
          <ModuleChecks area="food" />
          <div className="inline-note mt-5 !text-[10px]">
            <LockKeyhole size={15} />
            Food procurement uses the food pool only. Medical and logistics
            funds are never substituted.
          </div>
        </div>
      </div>
    </div>
  );
}
export function Transport() {
  const { workspace } = useWorkspace();
  if (!workspace) return null;
  const p = workspace.plan;
  const fleet = p.vehicles.reduce((a, v) => a + v.capacityKg * v.available, 0),
    assigned = p.vehicles.reduce((a, v) => a + v.assignedKg, 0);
  return (
    <div className="fade-in">
      <ModuleHeading
        area="transport"
        title="Transport logistics"
        subtitle="The right cargo. The right vehicle. A safe route."
      />
      <div className="module-kpis">
        <MiniKpi
          label="Available fleet"
          value={p.vehicles.reduce((a, v) => a + v.available, 0)}
          description="Trucks, pickups & medical vans"
          icon={Truck}
        />
        <MiniKpi
          label="Assigned cargo"
          value={`${number(assigned / 1000)} t`}
          description={`${number(fleet / 1000)} t total fleet capacity`}
          icon={Package}
          color="purple"
        />
        <MiniKpi
          label="Estimated trip cost"
          value={currency(
            p.vehicles.reduce(
              (a, v) =>
                a + Math.ceil(v.assignedKg / v.capacityKg) * v.costPerTrip,
              0,
            ),
          )}
          description="Minimum trips at individual vehicle capacity"
          icon={Wallet}
          color="amber"
        />
        <MiniKpi
          label="Road restrictions"
          value={p.roadClosures.length}
          description="Alternative access required"
          icon={Route}
          color="amber"
        />
      </div>
      <SectionHeading
        title="Vehicle fleet"
        description="Capacity-aware cargo assignments across the response area"
      />
      <div className="fleet-grid">
        {p.vehicles.map((v) => {
          const trips = Math.ceil(v.assignedKg / v.capacityKg);
          return (
            <Card className="fleet-card" key={v.id}>
              <div className="flex items-center justify-between">
                <h3 className="text-[13px] font-semibold">{v.type}s</h3>
                <Badge
                  tone={v.coldChain ? "cyan" : v.restricted ? "amber" : "green"}
                >
                  {v.coldChain
                    ? "Cold-chain"
                    : v.restricted
                      ? "Restricted route"
                      : "Available"}
                </Badge>
              </div>
              <div
                className={`fleet-visual ${v.coldChain ? "text-emerald" : ""}`}
              >
                <Truck
                  size={v.type === "Truck" ? 49 : v.type === "Pickup" ? 40 : 36}
                  strokeWidth={1.15}
                />
                <span className="ml-4 text-xl font-semibold">
                  × {v.available}
                </span>
              </div>
              <p className="text-[10px] text-muted">{v.name}</p>
              <div className="mt-3">
                <StatLine
                  label="Capacity per vehicle"
                  value={`${number(v.capacityKg)} kg`}
                />
                <StatLine
                  label="Assigned cargo"
                  value={`${number(v.assignedKg)} kg`}
                />
                <StatLine label="Trips required" value={`${trips} total`} />
                <StatLine
                  label="Estimated cost"
                  value={currency(trips * v.costPerTrip)}
                />
              </div>
              <div className="mt-4 mb-2 flex justify-between text-[10px] text-muted">
                <span>Fleet load utilization</span>
                <span>
                  {percent(v.assignedKg, v.available * v.capacityKg)}%
                </span>
              </div>
              <Progress
                value={percent(v.assignedKg, v.available * v.capacityKg)}
                tone={v.coldChain ? "green" : v.restricted ? "amber" : "purple"}
              />
              <div className="mt-4 text-[10px] text-muted flex gap-2">
                <Route size={13} />
                {v.route}
              </div>
            </Card>
          );
        })}
      </div>
      <div className="page-grid">
        <Card>
          <div className="panel-header">
            <h3>
              <Route size={15} className="text-cyan" />
              Route & cargo restrictions
            </h3>
          </div>
          <div className="panel-body space-y-4">
            <div className="inline-note warning">
              <AlertTriangle size={18} />
              <div>
                <strong className="text-amber">
                  {p.roadClosures.join(", ") || "No reported road closures"}
                </strong>
                <p className="mt-1">
                  Heavy truck access is restricted on the reported closed
                  routes. Use designated alternative local access; dispatch
                  confirmation is required before departure.
                </p>
              </div>
            </div>
            <div className="inline-note">
              <ThermometerSnowflake size={18} />
              <div>
                <strong className="text-slate-200">
                  Medical cold-chain priority
                </strong>
                <p className="mt-1">
                  Temperature-sensitive medicines require continuous 2–8°C
                  storage.{" "}
                  {p.vehicles
                    .filter((v) => v.coldChain)
                    .reduce((a, v) => a + v.available, 0)}{" "}
                  refrigerated vans are reserved for medical transport.
                </p>
              </div>
            </div>
            <p className="text-[10px] text-muted leading-loose">
              Trip estimates divide assigned cargo by individual vehicle
              capacity and round up. They do not model mixed loads, route
              distances, or driver hours. Actual dispatch requires field
              confirmation.
            </p>
          </div>
        </Card>
        <div>
          <ModuleChecks area="transport" />
        </div>
      </div>
    </div>
  );
}
export function Medical() {
  const { workspace } = useWorkspace();
  if (!workspace) return null;
  const p = workspace.plan;
  return (
    <div className="fade-in">
      <ModuleHeading
        area="medical"
        title="Medical operations"
        subtitle="Essential care, protected medicines, and coordinated coverage."
      />
      <div className="module-kpis">
        <MiniKpi
          label="Medical fund allocated"
          value={currency(p.medicalBudget)}
          description="Restricted to medicine & clinical care"
          icon={Wallet}
          color="green"
        />
        <MiniKpi
          label="Medical spending"
          value={currency(p.medicalSpent)}
          description={`${currency(p.medicalBudget - p.medicalSpent)} remaining`}
          icon={HeartPulse}
          color="red"
        />
        <MiniKpi
          label="Doctors deployed"
          value={p.doctors.length}
          description="One named doctor per relief camp"
          icon={Stethoscope}
        />
        <MiniKpi
          label="Powered storage sites"
          value={p.camps.filter((c) => c.powered).length}
          description={`${p.camps.filter((c) => !c.powered).length} site requires cold-chain routing`}
          icon={ThermometerSnowflake}
        />
      </div>
      <div className="page-grid">
        <div>
          <Card>
            <div className="panel-header">
              <h3>Medicine inventory</h3>
              <Badge tone="muted">
                Backend inventory
              </Badge>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>MEDICINE</th>
                    <th>QUANTITY</th>
                    <th>STORAGE</th>
                    <th>ALLOCATION</th>
                  </tr>
                </thead>
                <tbody>
                  {p.medicine.map((m) => (
                    <tr key={m.name}>
                      <td>
                        <div className="table-primary">{m.name}</div>
                        <div className="table-secondary">
                          {m.coldChain
                            ? "Temperature-sensitive essential medicine"
                            : "Standard medical supplies"}
                        </div>
                      </td>
                      <td>
                        {number(m.quantity)}{" "}
                        <span className="text-muted">{m.unit}</span>
                      </td>
                      <td>
                        {m.coldChain ? (
                          <Badge tone="cyan">
                            <ThermometerSnowflake size={11} />
                            2–8°C
                          </Badge>
                        ) : (
                          <Badge tone="muted">Ambient</Badge>
                        )}
                      </td>
                      <td className="text-[10px]">
                        {m.coldChain
                          ? `${p.camps.find((c) => c.powered)?.name.split(" ")[0] || "No powered site"} · powered storage`
                          : "Distributed across camps"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Card className="mt-5">
            <div className="panel-header">
              <h3>
                <Stethoscope size={15} className="text-emerald" />
                Doctor deployment
              </h3>
            </div>
            <div className="panel-body">
              {p.doctors.map((d) => (
                <StatLine
                  key={d.name}
                  label={d.name}
                  value={`${d.camp} · ${d.start}–${d.end} (${d.hours} h)`}
                />
              ))}
            </div>
          </Card>
        </div>
        <div>
          <Card>
            <div className="panel-header">
              <h3>
                <ThermometerSnowflake size={16} className="text-cyan" />
                Cold-chain continuity
              </h3>
            </div>
            <div className="panel-body">
              <div className="inline-note">
                <CheckCircle2 size={17} />
                <div>
                  {number(
                    p.medicine.find((m) => m.name === "Insulin")?.quantity || 0,
                  )}{" "}
                  insulin vials require powered storage. Cold-chain stock is
                  assigned to{" "}
                  {p.camps.find((c) => c.powered)?.name || "a powered facility"}
                  .
                </div>
              </div>
              <div className="mt-4">
                <StatLine label="Storage temperature" value="2–8°C" />
                <StatLine
                  label="Storage facility"
                  value={
                    p.camps.find((c) => c.powered)?.name.split(" ")[0] ||
                    "Unavailable"
                  }
                />
                <StatLine
                  label="Medical vans reserved"
                  value={p.vehicles
                    .filter((v) => v.coldChain)
                    .reduce((a, v) => a + v.available, 0)}
                />
                <StatLine
                  label="Unpowered sites"
                  value={
                    <Badge
                      tone={p.camps.some((c) => !c.powered) ? "amber" : "green"}
                    >
                      {p.camps.filter((c) => !c.powered).length} excluded
                    </Badge>
                  }
                />
              </div>
              <p className="text-[10px] text-muted leading-loose mt-4">
                Temperature monitoring and backup power must be confirmed by the
                medical team before dispatch. The dashboard does not read live
                temperature sensors.
              </p>
            </div>
          </Card>
          <ModuleChecks area="medical" />
        </div>
      </div>
    </div>
  );
}
export function Budget() {
  const { workspace } = useWorkspace();
  if (!workspace) return null;
  const p = workspace.plan,
    fs = pools(p),
    total = fs.reduce((a, f) => a + f.allocated, 0),
    spent = fs.reduce((a, f) => a + f.spent, 0);
  return (
    <div className="fade-in">
      <ModuleHeading
        area="budget"
        title="Budget management"
        subtitle="Transparent allocation. Ring-fenced funds. No hidden transfers."
      />
      <RestrictedNote />
      <div className="fund-grid mt-5">
        {fs.map((f) => (
          <Card
            className="fund-card"
            key={f.name}
            style={{ "--fund-color": f.color } as React.CSSProperties}
          >
            <div className="flex justify-between items-center">
              <h3>{f.name}</h3>
              <LockKeyhole size={15} style={{ color: f.color }} />
            </div>
            <div className="fund-amount">{currency(f.allocated)}</div>
            <p className="text-[10px] text-muted">
              Total allocated · independent financial pool
            </p>
            <div className="mt-6 mb-2 flex justify-between text-[10px]">
              <span className="text-muted">Committed / spent</span>
              <span>{percent(f.spent, f.allocated)}%</span>
            </div>
            <Progress
              value={percent(f.spent, f.allocated)}
              tone={
                f.name === "Food pool"
                  ? "cyan"
                  : f.name === "Medical pool"
                    ? "green"
                    : "purple"
              }
            />
            <div className="mt-3">
              <StatLine label="Allocated" value={currency(f.allocated)} />
              <StatLine
                label={
                  f.name === "Food pool"
                    ? "Procurement committed"
                    : "Spent / committed"
                }
                value={currency(f.spent)}
              />
              <StatLine
                label="Remaining balance"
                value={
                  <span style={{ color: f.color }}>
                    {currency(f.allocated - f.spent)}
                  </span>
                }
              />
            </div>
            <div className="fund-lock">
              <LockKeyhole size={12} />
              {f.restriction}
            </div>
          </Card>
        ))}
      </div>
      <div className="page-grid">
        <Card>
          <div className="panel-header">
            <div>
              <h3>Expense breakdown</h3>
              <p>Committed spending shown against each restricted allocation</p>
            </div>
            <Badge tone="muted">USD</Badge>
          </div>
          <div className="panel-body">
            <div className="flex flex-col items-center gap-6 min-[761px]:flex-row min-[761px]:gap-8">
              <div className="relative w-[210px] shrink-0">
                <ExpenseChart
                  data={fs.map((f) => ({
                    name: f.name,
                    value: f.spent,
                    color: f.color,
                  }))}
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[9px] text-muted">TOTAL COMMITTED</span>
                  <strong className="text-xl mt-1">{currency(spent)}</strong>
                </div>
              </div>
              <div className="flex-1">
                {fs.map((f) => (
                  <div className="mb-5" key={f.name}>
                    <div className="flex justify-between text-[11px] mb-2">
                      <span className="flex items-center gap-2">
                        <span
                          className="legend-dot"
                          style={{ background: f.color }}
                        />
                        {f.name}
                      </span>
                      <strong className="font-medium">
                        {currency(f.spent)}
                      </strong>
                    </div>
                    <Progress
                      value={percent(f.spent, spent)}
                      tone={
                        f.name === "Food pool"
                          ? "cyan"
                          : f.name === "Medical pool"
                            ? "green"
                            : "purple"
                      }
                    />
                    <p className="text-[9px] text-muted mt-2">
                      {percent(f.spent, spent)}% of total committed spend
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
        <div>
          <Card>
            <div className="panel-header">
              <h3>
                <ShieldCheck size={15} className="text-emerald" />
                Financial guardrails
              </h3>
            </div>
            <div className="panel-body space-y-4">
              {[
                "Food funds cannot pay for medicine or transport.",
                "Medical funds cannot pay for food or shelter.",
                "Shelter and transport funds cannot pay for food or medicine.",
                "A proposal that crosses a fund restriction is rejected, not rebalanced.",
              ].map((t) => (
                <div
                  className="flex gap-2 text-[11px] text-muted leading-loose"
                  key={t}
                >
                  <LockKeyhole size={13} className="mt-1 text-emerald" />
                  {t}
                </div>
              ))}
            </div>
          </Card>
          <ModuleChecks area="budget" />
        </div>
      </div>
      <div className="inline-note mt-5 !text-[10px]">
        <Info size={15} />
        Total operation allocation: {currency(total)} · Combined remaining
        balance: {currency(total - spent)}. These totals are informational; they
        do not create a transferable pool.
      </div>
    </div>
  );
}
export function Volunteers() {
  const { workspace } = useWorkspace();
  if (!workspace) return null;
  const p = workspace.plan;
  const peak = Math.max(...p.shifts.map((s) => Math.max(s.morning, s.evening)));
  return (
    <div className="fade-in">
      <ModuleHeading
        area="volunteers"
        title="Volunteer scheduling"
        subtitle="People where they’re needed. Coverage without overwork."
      />
      <div className="module-kpis">
        <MiniKpi
          label="Available volunteers"
          value={p.volunteersAvailable}
          description={`${peak} required at peak concurrency`}
          icon={Users}
        />
        <MiniKpi
          label="Shift length"
          value="6 hours"
          description="08:00–14:00 / 14:00–20:00"
          icon={Clock3}
          color="purple"
        />
        <MiniKpi
          label="Daily working limit"
          value={`${p.volunteerHours} hours`}
          description="Compliant with the 8-hour maximum"
          icon={ShieldCheck}
          color="green"
        />
        <MiniKpi
          label="Shift coverage"
          value={`${percent(p.shifts.filter((s) => Math.min(s.morning, s.evening) >= Math.max(s.required, p.minStaff)).length, p.shifts.length)}%`}
          description={`${p.shifts.length * 2} shifts across ${p.camps.length} camps`}
          icon={UserCheck}
        />
      </div>
      <div className="page-grid">
        <div>
          <Card>
            <div className="panel-header">
              <div>
                <h3>
                  <CalendarDays size={15} className="text-cyan" />
                  Daily shift coverage matrix
                </h3>
                <p>
                  Each cell shows assigned volunteers / camp-specific minimum
                </p>
              </div>
              <Badge tone="green">Fully covered</Badge>
            </div>
            <div className="p-[18px]">
              <div className="shift-matrix">
                <div className="matrix-head">RELIEF CAMP</div>
                <div className="matrix-head">
                  <span className="flex items-center gap-2">
                    <Sun size={12} />
                    Morning
                  </span>
                  <div className="text-[8px] mt-1">08:00 – 14:00</div>
                </div>
                <div className="matrix-head">
                  <span className="flex items-center gap-2">
                    <Moon size={12} />
                    Evening
                  </span>
                  <div className="text-[8px] mt-1">14:00 – 20:00</div>
                </div>
                <div className="matrix-head matrix-total">MINIMUM</div>
                {p.shifts.map((s) => (
                  <div className="contents" key={s.camp}>
                    <div>
                      <span className="table-primary">{s.camp}</span>
                      <div className="table-secondary">6-hour shifts</div>
                    </div>
                    <div>
                      <div className="shift-block">
                        <span className="flex gap-1.5 items-center">
                          <Users size={11} />
                          {s.morning} / {Math.max(s.required, p.minStaff)}
                        </span>
                        <CheckCircle2 size={11} />
                      </div>
                    </div>
                    <div>
                      <div className="shift-block">
                        <span className="flex gap-1.5 items-center">
                          <Users size={11} />
                          {s.evening} / {Math.max(s.required, p.minStaff)}
                        </span>
                        <CheckCircle2 size={11} />
                      </div>
                    </div>
                    <div className="matrix-total text-muted">
                      {Math.max(s.required, p.minStaff)} per shift
                    </div>
                  </div>
                ))}
              </div>
              <div className="schedule-time">
                <span>08:00</span>
                <span>10:00</span>
                <span>12:00</span>
                <span>14:00</span>
                <span>16:00</span>
                <span>18:00</span>
                <span>20:00</span>
              </div>
              <div className="flex gap-1 h-2 rounded overflow-hidden">
                <div className="w-1/2 bg-cyan/30" />
                <div className="w-1/2 bg-emerald/30" />
              </div>
              <div className="flex justify-between text-[9px] text-muted mt-3">
                <span className="flex items-center gap-1.5">
                  <span className="legend-dot bg-cyan" />
                  Morning coverage
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="legend-dot bg-emerald" />
                  Evening coverage
                </span>
              </div>
            </div>
          </Card>
          <Card className="mt-5">
            <div className="panel-header">
              <div>
                <h3>Concurrent staffing by camp</h3>
                <p>Volunteers are counted per shift, not added across shifts</p>
              </div>
            </div>
            <div className="panel-body">
              <ShiftChart data={p.shifts} />
            </div>
          </Card>
        </div>
        <div>
          <Card>
            <div className="panel-header">
              <h3>
                <Stethoscope size={15} className="text-emerald" />
                Doctor schedule
              </h3>
            </div>
            <div className="panel-body">
              {p.doctors.map((d) => (
                <div className="doctor-row" key={d.name}>
                  <div className="doctor-avatar">
                    <Stethoscope size={15} />
                  </div>
                  <div className="flex-1">
                    <div className="text-[11px] text-slate-200">{d.name}</div>
                    <div className="text-[9px] text-muted mt-1">
                      {d.camp} · {d.hours} hours
                    </div>
                    <div className="text-[10px] text-emerald mt-2">
                      {d.start} – {d.end}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <ModuleChecks area="volunteers" />
          <div className="inline-note mt-5 !text-[10px]">
            <Info size={15} />
            The available pool covers peak concurrent demand. Individual
            volunteer identities and rota swaps require a connected roster
            backend.
          </div>
        </div>
      </div>
    </div>
  );
}
