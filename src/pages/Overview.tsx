import {
  Users,
  House,
  CalendarDays,
  Package,
  Wallet,
  ShieldCheck,
  Tent,
  Truck,
  HeartPulse,
  ArrowUpRight,
  ArrowRight,
  Sparkles,
  GitBranch,
  ChevronRight,
  Activity,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  Radio,
  MapPin,
  Layers,
  LockKeyhole,
} from "lucide-react";
import { useWorkspace } from "../lib/store";
import {
  Card,
  Badge,
  Progress,
  Button,
  SectionHeading,
  Tooltip,
} from "../components/ui";
import { PageHeading } from "../components/Layout";
import { ValidationBadge, StatusIcon } from "../components/Shared";
import { FoodChart } from "../components/Charts";
import {
  foodKg,
  foodCost,
  pools,
  number,
  currency,
  percent,
  type Area,
} from "../lib/types";
export function Overview() {
  const { workspace, navigate, setUpdateOpen, compact } = useWorkspace();
  if (!workspace) return null;
  const { plan: p, checks, messages, decisions, activity } = workspace;
  const failed = checks.filter((c) => c.severity === "failed").length,
    warnings = checks.filter((c) => c.severity === "warning").length,
    passed = checks.filter((c) => c.severity === "passed").length;
  const cap = p.camps.reduce((a, c) => a + c.capacity, 0),
    assigned = p.camps.reduce((a, c) => a + c.assigned, 0),
    budget = p.foodBudget + p.medicalBudget + p.logisticsBudget,
    spent = foodCost(p) + p.medicalSpent + p.logisticsSpent;
  const fleet = p.vehicles.reduce((a, v) => a + v.capacityKg * v.available, 0),
    cargo = p.vehicles.reduce((a, v) => a + v.assignedKg, 0);
  const peak = Math.max(...p.shifts.map((s) => Math.max(s.morning, s.evening)));
  const kpis = [
    {
      label: "Displaced families",
      value: number(p.families),
      unit: "",
      icon: House,
      color: "cyan",
      foot: "Recorded in the current operation plan",
      trend: <Users size={10} />,
    },
    {
      label: "Displaced people",
      value: number(p.families * p.peoplePerFamily),
      unit: "",
      icon: Users,
      color: "purple",
      foot: `Across ${p.camps.length} relief camps`,
      trend: <MapPin size={10} />,
    },
    {
      label: "Operation duration",
      value: p.days,
      unit: "days",
      icon: CalendarDays,
      color: "cyan",
      foot: "Initial relief planning horizon",
      trend: <Clock3 size={10} />,
    },
    {
      label: "Total food required",
      value: number(foodKg(p) / 1000),
      unit: "tonnes",
      icon: Package,
      color: "green",
      foot: `${number(p.rationKg)} kg / family / day`,
      trend: <CheckCircle2 size={10} />,
    },
    {
      label: "Allocated budget",
      value: currency(budget),
      unit: "",
      icon: Wallet,
      color: "amber",
      foot: "3 independently restricted pools",
      trend: <LockKeyhole size={10} />,
    },
    {
      label: "Overall plan validity",
      value: failed
        ? "Invalid"
        : !checks.length
          ? "Not checked"
          : warnings
            ? "Valid*"
            : "Valid",
      unit: "",
      icon: ShieldCheck,
      color: failed ? "red" : !checks.length ? "amber" : "green",
      foot: failed
        ? `${failed} mandatory violations`
        : !checks.length
          ? "Constraint results are unavailable"
          : `${passed} checks passed · ${warnings} warnings`,
      trend:
        failed || !checks.length ? (
          <AlertTriangle size={10} />
        ) : (
          <CheckCircle2 size={10} />
        ),
    },
  ];
  const resources: {
    area: Area;
    name: string;
    icon: typeof Tent;
    color: string;
    status: string;
    value: string;
    unit: string;
    progress: number;
    foot: string;
  }[] = [
    {
      area: "shelter",
      name: "Shelter",
      icon: Tent,
      color: "cyan",
      status: "Allocated",
      value: number(assigned),
      unit: `of ${number(cap)} available places`,
      progress: percent(assigned, cap),
      foot: `${p.camps.length} active camps`,
    },
    {
      area: "food",
      name: "Food & supplies",
      icon: Package,
      color: "green",
      status: "Stock ready",
      value: `${number(foodKg(p) / 1000)} t`,
      unit: `required for ${p.days} days`,
      progress: percent(foodKg(p), p.stockKg),
      foot: `${number(p.stockKg - foodKg(p))} kg buffer`,
    },
    {
      area: "transport",
      name: "Transport",
      icon: Truck,
      color: "purple",
      status: "Routes assigned",
      value: String(p.vehicles.reduce((a, v) => a + v.available, 0)),
      unit: "vehicles available",
      progress: percent(cargo, fleet),
      foot: `${((cargo / fleet) * 100) | 0}% fleet utilization`,
    },
    {
      area: "medical",
      name: "Medical",
      icon: HeartPulse,
      color: "red",
      status: "Care coordinated",
      value: String(p.doctors.length),
      unit: "doctors deployed",
      progress: percent(
        p.camps.filter((c) =>
          p.doctors.some((d) => c.name.startsWith(d.camp) || d.camp === c.id),
        ).length,
        p.camps.length,
      ),
      foot: checks.some((c) => c.area === "medical" && c.severity === "failed")
        ? "Care coverage gap"
        : "Cold-chain requirements checked",
    },
    {
      area: "budget",
      name: "Budget",
      icon: Wallet,
      color: "amber",
      status: "Within allocation",
      value: currency(spent),
      unit: `of ${currency(budget)} allocated`,
      progress: percent(spent, budget),
      foot: `${currency(budget - spent)} remaining`,
    },
    {
      area: "volunteers",
      name: "Volunteer shifts",
      icon: Users,
      color: "cyan",
      status: "Shifts covered",
      value: String(p.volunteersAvailable),
      unit: "volunteers available",
      progress: percent(peak, p.volunteersAvailable),
      foot: p.shifts.every(
        (s) =>
          Math.min(s.morning, s.evening) >= Math.max(s.required, p.minStaff),
      )
        ? "All shifts covered"
        : "Staffing gap",
    },
  ];
  const chartData = Array.from({ length: p.days }, (_, i) => ({
    day: `Day ${i + 1}`,
    stock: p.stockKg - p.families * p.rationKg * i,
    distributed: p.families * p.rationKg * i,
  }));
  return (
    <div className="fade-in">
      <PageHeading
        title="Operations overview"
        subtitle={`${p.region}  ·  Flood response operation  ·  Plan v${p.version}`}
        actions={
          <>
            <span className="date-label text-[10px] text-muted flex items-center gap-1.5">
              <Clock3 size={12} />
              {new Date(p.updatedAt).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              })}
            </span>
            <Badge tone="green">
              <Radio size={10} />
              Live operation
            </Badge>
          </>
        }
      />
      <div className="mission-strip">
        <div className="flex items-center gap-3">
          <div className="mission-icon">
            <Sparkles size={16} />
          </div>
          <p>
            <strong>
              One coordinated response. Every constraint considered.
            </strong>
            <br />
            AI-ready intelligence connects field messages to validated relief
            decisions.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[9px] text-emerald flex items-center gap-1.5">
            <span className="live-dot" />
            {failed ? "Plan needs attention" : "Planning engine ready"}
          </span>
          <Button variant="ghost" size="sm" onClick={() => setUpdateOpen(true)}>
            Add field update
            <ArrowUpRight size={12} />
          </Button>
        </div>
      </div>
      <div className={`kpi-grid ${compact ? "compact-view" : ""}`}>
        {kpis.map((k) => (
          <Card className="kpi-card" key={k.label}>
            <div className="kpi-top">
              <span>{k.label}</span>
              <div className={`kpi-icon bg-${k.color}/10 text-${k.color}`}>
                <k.icon size={14} />
              </div>
            </div>
            <div
              className={`kpi-value ${k.label === "Overall plan validity" ? (failed ? "text-red" : checks.length ? "text-emerald" : "text-amber") : ""}`}
            >
              {k.label === "Overall plan validity" && failed ? (
                <span className="text-red">{k.value}</span>
              ) : (
                k.value
              )}{" "}
              {k.unit && <small>{k.unit}</small>}
            </div>
            <div
              className={`kpi-foot ${k.label === "Overall plan validity" ? (failed ? "text-red" : checks.length ? "text-emerald" : "text-amber") : ""}`}
            >
              {k.trend}
              {k.foot}
            </div>
          </Card>
        ))}
      </div>
      <SectionHeading
        title="Resource allocation"
        description="Every essential resource. One connected plan."
        action={
          <span className="section-meta">
            <span className="live-dot" />
            Updated with plan v{p.version}
          </span>
        }
      />
      <div className="resource-grid">
        {resources.map((r) => (
          <Card
            className="resource-card"
            key={r.area}
            role="button"
            tabIndex={0}
            aria-label={`View ${r.name} details`}
            onClick={() => navigate(r.area)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                navigate(r.area);
              }
            }}
          >
            <div className="resource-title">
              <div className={`resource-icon bg-${r.color}/10 text-${r.color}`}>
                <r.icon size={15} />
              </div>
              {r.name}
            </div>
            <div className="resource-number">{r.value}</div>
            <div className="resource-unit">{r.unit}</div>
            <div className="resource-bar">
              <Progress value={r.progress} tone={r.color} />
            </div>
            <div className="resource-foot">
              <span>{r.foot}</span>
              <span>{r.progress}%</span>
            </div>
            <div className="resource-action">
              <ValidationBadge area={r.area} />
              <span className="flex items-center gap-1">
                View details
                <ArrowRight size={10} />
              </span>
            </div>
          </Card>
        ))}
      </div>
      <div className="overview-columns">
        <div>
          <Card>
            <div className="panel-header">
              <div>
                <h3>
                  <Activity size={14} className="text-cyan" />
                  Operational overview
                </h3>
                <p>Live capacity, supply, and resource readiness</p>
              </div>
              <Badge tone="muted">{p.camps.length} camps</Badge>
            </div>
            <div className="operational-grid">
              <div className="operational-cell">
                <div className="chart-heading">
                  <strong>Camp capacity utilization</strong>
                  <span className="text-cyan">{percent(assigned, cap)}%</span>
                </div>
                {p.camps.map((c, i) => (
                  <div className="camp-row" key={c.id}>
                    <div className="camp-label">
                      <span>{c.name.split(" ").slice(0, 2).join(" ")}</span>
                      <span>
                        {number(c.assigned)}{" "}
                        <span className="text-slate-600">
                          / {number(c.capacity)}
                        </span>
                      </span>
                    </div>
                    <Progress
                      value={percent(c.assigned, c.capacity)}
                      tone={i === 3 ? "purple" : "cyan"}
                    />
                  </div>
                ))}
                <div className="chart-caption">
                  <span>{number(cap - assigned)} places available</span>
                  <button
                    className="text-cyan flex items-center gap-1"
                    onClick={() => navigate("shelter")}
                  >
                    View camps
                    <ChevronRight size={10} />
                  </button>
                </div>
              </div>
              <div className="operational-cell">
                <div className="chart-heading">
                  <strong>Food stock & distribution</strong>
                  <Badge tone={foodKg(p) <= p.stockKg ? "green" : "red"}>
                    {foodKg(p) <= p.stockKg ? "Covered" : "Shortfall"}
                  </Badge>
                </div>
                <div className="chart-value">
                  {number(p.stockKg / 1000)} <small>tonnes in stock</small>
                </div>
                <FoodChart data={chartData} />
                <div className="chart-caption">
                  <span className="flex items-center gap-1">
                    <span className="legend-dot bg-cyan" />
                    Remaining stock
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="legend-dot bg-emerald" />
                    Distributed
                  </span>
                </div>
              </div>
              <div className="operational-cell">
                <div className="chart-heading">
                  <strong>Budget utilization</strong>
                  <span className="text-emerald">
                    {percent(spent, budget)}% used
                  </span>
                </div>
                <div className="chart-value">
                  {currency(spent)} <small>/ {currency(budget)}</small>
                </div>
                <div className="budget-segments">
                  {pools(p).map((f) => (
                    <Tooltip
                      key={f.name}
                      label={`${f.name}: ${currency(f.spent)} committed`}
                    >
                      <div
                        style={{
                          width: `${(f.spent / budget) * 100}%`,
                          background: f.color,
                        }}
                      />
                    </Tooltip>
                  ))}
                  <div className="flex-1 bg-slate-700/40" />
                </div>
                {pools(p).map((f) => (
                  <div className="legend-row" key={f.name}>
                    <span className="legend-label">
                      <span
                        className="legend-dot"
                        style={{ background: f.color }}
                      />
                      {f.name}
                    </span>
                    <span className="text-slate-300">{currency(f.spent)}</span>
                  </div>
                ))}
              </div>
              <div className="operational-cell">
                <div className="chart-heading">
                  <strong>Transport capacity</strong>
                  <span className="text-purple">{percent(cargo, fleet)}%</span>
                </div>
                <div className="chart-value">
                  {number(cargo / 1000)}{" "}
                  <small>/ {number(fleet / 1000)} tonnes assigned</small>
                </div>
                <div className="mt-4 space-y-3">
                  {p.vehicles.map((v) => (
                    <div key={v.id}>
                      <div className="camp-label">
                        <span className="flex items-center gap-1.5">
                          <Truck size={11} />
                          {v.type}s{" "}
                          <span className="text-slate-600">
                            × {v.available}
                          </span>
                        </span>
                        <span>{number(v.assignedKg)} kg</span>
                      </div>
                      <Progress
                        value={percent(
                          v.assignedKg,
                          v.capacityKg * v.available,
                        )}
                        tone={v.type === "Pickup" ? "amber" : "purple"}
                      />
                    </div>
                  ))}
                </div>
                <div className="chart-caption">
                  <span className="flex items-center gap-1 text-amber">
                    <AlertTriangle size={10} />
                    {p.roadClosures.length} route restriction
                  </span>
                  <button
                    className="text-cyan"
                    onClick={() => navigate("transport")}
                  >
                    View routes →
                  </button>
                </div>
              </div>
              <div className="operational-cell col-span-2 !border-r-0">
                <div className="chart-heading !mb-3">
                  <strong className="flex items-center gap-2">
                    <Users size={13} className="text-cyan" />
                    Volunteer coverage
                  </strong>
                  <Badge
                    tone={
                      p.shifts.every(
                        (s) =>
                          Math.min(s.morning, s.evening) >=
                          Math.max(s.required, p.minStaff),
                      )
                        ? "green"
                        : "red"
                    }
                  >
                    <CheckCircle2 size={10} />
                    {p.shifts.every(
                      (s) =>
                        Math.min(s.morning, s.evening) >=
                        Math.max(s.required, p.minStaff),
                    )
                      ? "All shifts covered"
                      : "Staffing gap"}
                  </Badge>
                </div>
                <div className="flex items-center gap-4">
                  <Progress
                    value={percent(peak, p.volunteersAvailable)}
                    tone="green"
                    className="flex-1"
                  />
                  <span className="text-[10px] text-muted">
                    <strong className="text-slate-200">{peak}</strong> /{" "}
                    {p.volunteersAvailable} peak coverage
                  </span>
                </div>
                <p className="chart-caption">
                  Morning & evening shifts · 6 hours per shift · 8-hour daily
                  limit
                </p>
              </div>
            </div>
          </Card>
        </div>
        <div>
          <Card className="intelligence-panel">
            <div className="panel-header intelligence-header">
              <div>
                <h3>
                  <Sparkles size={15} className="text-cyan" />
                  AI intelligence
                </h3>
                <p>From field reports to actionable intelligence</p>
              </div>
              <Badge tone="green">LIVE</Badge>
            </div>
            <div className="ai-grid">
              {[
                {
                  label: "Messages analyzed",
                  value: messages.length,
                  color: "",
                },
                {
                  label: "Facts extracted",
                  value: messages.reduce((a, m) => a + m.facts.length, 0),
                  color: "",
                },
                {
                  label: "Conflicts detected",
                  value: messages.filter(
                    (m) => m.status === "Conflict Detected",
                  ).length,
                  color: "text-amber",
                },
                {
                  label: "Messages rejected",
                  value: messages.filter((m) => m.status === "Rejected").length,
                  color: "text-red",
                },
                {
                  label: "Constraints checked",
                  value: checks.length,
                  color: "",
                },
                {
                  label: "Model calls",
                  value: workspace.modelCalls.length,
                  color: "text-cyan",
                },
              ].map((s) => (
                <div className="ai-stat" key={s.label}>
                  <strong className={s.color}>{s.value}</strong>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
            <div className="px-[18px] pt-4 text-[9px] text-muted flex items-center gap-1.5">
              <GitBranch size={11} />
              LATEST SYSTEM DECISIONS
            </div>
            <div className="intelligence-decisions">
              {decisions.slice(0, 3).map((d) => (
                <div className="decision-mini" key={d.id}>
                  <StatusIcon status={d.outcome} size={13} />
                  <div>
                    <h4>{d.title}</h4>
                    <p>{d.detail}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-3 border-t border-slate-700/50">
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-cyan"
                onClick={() => navigate("trace")}
              >
                Explore decision trace
                <ArrowRight size={12} />
              </Button>
            </div>
          </Card>
          <div className="inline-note mt-4 !text-[10px]">
            <ShieldCheck size={17} className="text-emerald" />
            <div>
              <strong className="text-slate-200">
                Human oversight, built in.
              </strong>
              <br />
              Mandatory constraints cannot be overridden by AI.{" "}
              <button
                className="text-cyan"
                onClick={() => navigate("validation")}
              >
                Review validation →
              </button>
            </div>
          </div>
        </div>
      </div>
      {!compact && (
        <Card className="activity-panel">
          <div className="panel-header">
            <div>
              <h3>
                <Clock3 size={14} className="text-muted" />
                Recent activity
              </h3>
              <p>A clear record of every operational change</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("messages")}
            >
              View all activity
              <ArrowRight size={12} />
            </Button>
          </div>
          <div className="timeline">
            {activity.slice(0, 5).map((a) => (
              <div className="timeline-event" key={a.id}>
                <div className="timeline-dot">
                  <StatusIcon status={a.status} size={13} />
                </div>
                <div className="timeline-time">{a.time} UTC</div>
                <div className="timeline-title">{a.title}</div>
                <div className="timeline-description">{a.detail}</div>
              </div>
            ))}
          </div>
        </Card>
      )}
      {(failed > 0 || warnings > 0 || checks.length === 0) && (
        <div
          className={`mt-4 text-[9px] flex items-center gap-1.5 ${failed ? "text-red" : "text-amber"}`}
          role={failed ? "alert" : "status"}
        >
          <AlertTriangle size={10} />
          {failed
            ? "Mandatory constraints failed. Do not dispatch this plan."
            : checks.length === 0
              ? "Constraint results are unavailable. Validate this plan before use."
              : `${warnings} operational warning${warnings === 1 ? "" : "s"} require field review.`}
        </div>
      )}
    </div>
  );
}
