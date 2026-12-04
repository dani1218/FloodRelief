import { useState } from "react";
import {
  MessagesSquare,
  Search,
  Plus,
  Sparkles,
  FileText,
  GitBranch,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock3,
  ArrowRight,
  Download,
  ChevronDown,
  ChevronRight,
  Cpu,
  Info,
  Filter,
  LockKeyhole,
  Activity,
  RefreshCw,
  Terminal,
  Layers,
  ArrowUpRight,
  History,
} from "lucide-react";
import { useWorkspace } from "../lib/store";
import { PageHeading } from "../components/Layout";
import {
  Card,
  Badge,
  Button,
  Progress,
  Modal,
  Select,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  EmptyState,
  StatLine,
} from "../components/ui";
import { StatusBadge, StatusIcon } from "../components/Shared";
import {
  number,
  areaLabels,
  type Message,
  type ModelCall,
  type RuleDecision,
} from "../lib/types";
import { tokenSummary } from "../lib/api";
import { downloadJson, time } from "../lib/utils";
export function MessageIntelligence() {
  const {
    workspace,
    selectedMessage,
    setSelectedMessage,
    setUpdateOpen,
  } = useWorkspace();
  const [search, setSearch] = useState(""),
    [status, setStatus] = useState("all"),
    [area, setArea] = useState("all");
  if (!workspace) return null;
  const messages = workspace.messages.filter(
    (m) =>
      (status === "all" || m.status === status) &&
      (area === "all" || m.area === area) &&
      `${m.content} ${m.sender} ${m.id}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const selected =
    messages.find((m) => m.id === selectedMessage) || messages[0];
  return (
    <div className="fade-in">
      <PageHeading
        eyebrow="FIELD INTELLIGENCE"
        title="Message intelligence"
        subtitle="Every field report, traced from original text to an explainable decision."
        actions={
          <Button variant="primary" onClick={() => setUpdateOpen(true)}>
            <Plus size={14} />
            Add field message
          </Button>
        }
      />
      <div className="filter-bar">
        <div className="search-input">
          <Search size={14} />
          <input
            aria-label="Search messages"
            placeholder="Search messages, senders, or IDs…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Select
            value={area}
            onChange={setArea}
            label="Filter planning area"
            options={[
              { value: "all", label: "All planning areas" },
              ...Object.entries(areaLabels).map(([value, label]) => ({
                value,
                label,
              })),
              { value: "general", label: "General" },
            ]}
          />
          <Select
            value={status}
            onChange={setStatus}
            label="Filter processing status"
            options={[
              { value: "all", label: "All statuses" },
              ...[
                "Accepted",
                "Updated",
                "Superseded",
                "Rejected",
                "Conflict Detected",
                "Irrelevant",
              ].map((s) => ({ value: s, label: s })),
            ]}
          />
        </div>
      </div>
      <div className="message-layout">
        <div>
          <div className="flex justify-between text-[10px] text-muted mb-3">
            <span>{messages.length} messages · newest first</span>
            <span className="flex items-center gap-1">
              <LockKeyhole size={10} />
              Originals preserved
            </span>
          </div>
          <div className="message-list">
            {messages.map((m) => (
              <button
                key={m.id}
                className={`panel message-card ${selected?.id === m.id ? "selected" : ""}`}
                onClick={() => setSelectedMessage(m.id)}
                aria-pressed={selected?.id === m.id}
              >
                <div className="message-meta">
                  <div className="sender-avatar">
                    {m.sender
                      .split(" ")
                      .map((s) => s[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                  <div className="flex-1">
                    <div className="text-[11px] font-medium text-slate-200">
                      {m.sender}
                    </div>
                    <div className="text-[9px] text-muted mt-1">{m.role}</div>
                  </div>
                  <span className="text-[9px] text-muted">{time(m.date)}</span>
                </div>
                <p className="message-content line-clamp-3">{m.content}</p>
                <div className="message-card-footer">
                  <StatusBadge status={m.status} />
                  <span className="flex items-center gap-2">
                    <span>{m.language}</span>
                    <span>·</span>
                    <span>{m.id}</span>
                  </span>
                </div>
              </button>
            ))}
            {!messages.length && (
              <Card>
                <EmptyState
                  icon={Search}
                  title="No matching messages"
                  description="Try another search term or clear the status and planning-area filters."
                  action={
                    <Button
                      onClick={() => {
                        setSearch("");
                        setStatus("all");
                        setArea("all");
                      }}
                    >
                      Clear filters
                    </Button>
                  }
                />
              </Card>
            )}
          </div>
        </div>
        {selected ? (
          <Card className="message-detail">
            <div className="panel-header !pb-4 border-b border-slate-700/50">
              <div>
                <h3>
                  <FileText size={15} className="text-cyan" />
                  Message inspection
                </h3>
                <p>
                  {selected.id} ·{" "}
                  {new Date(selected.date).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}{" "}
                  · {time(selected.date)} UTC
                </p>
              </div>
              <StatusBadge status={selected.status} />
            </div>
            <div className="panel-body">
              <div className="eyebrow !text-[8px] !mb-2">
                <FileText size={11} />
                ORIGINAL MESSAGE · VERBATIM
              </div>
              <div className="text-[11px] text-slate-300">
                {selected.sender}{" "}
                <span className="text-muted">· {selected.role}</span>
              </div>
              <blockquote className="original-quote" dir="auto">
                {selected.content}
              </blockquote>
              <div className="flex justify-between text-[9px] text-muted mb-6">
                <span>Language: {selected.language}</span>
                <span>
                  Area:{" "}
                  {selected.area === "general"
                    ? "General"
                    : areaLabels[selected.area]}
                </span>
              </div>
              <div className="interpretation">
                <div className="flex items-center gap-2 text-[11px] text-cyan font-medium mb-2">
                  <Sparkles size={14} />
                  BACKEND INTERPRETATION
                  <Badge tone="green">LIVE</Badge>
                </div>
                <p className="text-[9px] text-muted mb-2">
                  Structured facts are separate from the original report.
                </p>
                {selected.facts.length ? (
                  selected.facts.map((f, i) => (
                    <div className="fact-row" key={i}>
                      <span className="text-muted">{f.field}</span>
                      <div className="text-right text-slate-200">
                        {f.previous !== undefined && (
                          <span className="text-muted line-through mr-2">
                            {String(f.previous)}
                          </span>
                        )}
                        {typeof f.value === "number"
                          ? number(f.value)
                          : f.value}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-[11px] text-muted py-4">
                    No facts applied to the current plan.
                  </p>
                )}
              </div>
              <div className="mt-5">
                <div className="eyebrow !text-[8px]">
                  <GitBranch size={12} />
                  DECISION EXPLANATION
                </div>
                <div className="reasoning">{selected.reasoning}</div>
              </div>
              <div className="flex gap-2 items-center text-[9px] text-muted mt-4">
                <ShieldCheck size={12} />
                Original text retained for audit. Rejected facts never enter the
                active plan.
              </div>
            </div>
          </Card>
        ) : (
          <Card>
            <EmptyState
              icon={MessagesSquare}
              title="Select a message"
              description="Select a field report to inspect its original content, extracted facts, and processing rationale."
            />
          </Card>
        )}
      </div>
    </div>
  );
}
function TraceCard({ call }: { call: ModelCall }) {
  const [open, setOpen] = useState(false);
  return (
    <Card className="trace-card">
      <button
        className="trace-toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <Badge tone="cyan">#{String(call.callNumber).padStart(2, "0")}</Badge>
        <Cpu size={16} className="text-cyan" />
        <div className="flex-1">
          <div className="text-[12px] font-medium">{call.model}</div>
          <div className="text-[9px] text-muted mt-1">
            {call.phase} · {call.timestamp}
          </div>
        </div>
        <span className="area-tag">{call.area}</span>
        <span className="text-[10px] text-muted">
          {call.totalTokens === null
            ? "Usage unreported"
            : `${number(call.totalTokens)} tokens`}
        </span>
        {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
      </button>
      {open && (
        <div className="trace-payload">
          <div className="payload-box">
            <div className="text-[10px] text-cyan">INPUT</div>
            <pre>{JSON.stringify(call.input, null, 2)}</pre>
          </div>
          <div className="payload-box">
            <div className="text-[10px] text-emerald">OUTPUT</div>
            <pre>{JSON.stringify(call.output, null, 2)}</pre>
          </div>
          <div className="col-span-full flex flex-wrap gap-5 text-[10px] text-muted">
            <span>
              Input:{" "}
              <strong className="text-slate-200">
                {call.inputTokens ?? "Not reported"}
              </strong>
            </span>
            <span>
              Output:{" "}
              <strong className="text-slate-200">
                {call.outputTokens ?? "Not reported"}
              </strong>
            </span>
            <span>
              Total:{" "}
              <strong className="text-slate-200">
                {call.totalTokens ?? "Not reported"}
              </strong>
            </span>
            <span>
              Duration:{" "}
              <strong className="text-slate-200">
                {call.durationMs === null
                  ? "Not measured"
                  : `${number(call.durationMs)} ms`}
              </strong>
            </span>
          </div>
        </div>
      )}
    </Card>
  );
}
export function RuleLog({ decisions }: { decisions: RuleDecision[] }) {
  return (
    <Card>
      <div className="panel-header !pb-4">
        <div>
          <h3>
            <Terminal size={15} className="text-emerald" />
            Deterministic decision log
          </h3>
          <p>Rule-engine decisions · no language model involved</p>
        </div>
        <Badge tone="green">{decisions.length} decisions</Badge>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>TIME / RULE ID</th>
              <th>DECISION</th>
              <th>AREA</th>
              <th>OUTCOME</th>
            </tr>
          </thead>
          <tbody>
            {decisions.map((d) => (
              <tr key={d.id}>
                <td>
                  <div className="text-[10px]">{time(d.timestamp)} UTC</div>
                  <div className="table-secondary">{d.id}</div>
                </td>
                <td>
                  <div className="table-primary">{d.title}</div>
                  <div className="table-secondary max-w-[440px] whitespace-normal leading-relaxed">
                    {d.detail}
                  </div>
                  <div className="text-[8px] text-cyan/70 mt-2 font-mono">
                    {d.rule}
                  </div>
                </td>
                <td>
                  <span className="area-tag">{d.area}</span>
                </td>
                <td>
                  <Badge tone={d.outcome}>
                    <StatusIcon status={d.outcome} size={10} />
                    {d.outcome === "passed"
                      ? "Applied"
                      : d.outcome === "failed"
                        ? "Blocked"
                        : "Review"}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!decisions.length && (
          <EmptyState
            icon={Terminal}
            title="No rule decisions yet"
            description="Deterministic planning decisions will appear here after a planning run."
          />
        )}
      </div>
    </Card>
  );
}
export function DecisionTrace() {
  const { workspace, notify } = useWorkspace();
  if (!workspace) return null;
  const calls = workspace.modelCalls,
    t = tokenSummary(calls);
  return (
    <div className="fade-in">
      <PageHeading
        eyebrow="EXPLAINABLE OPERATIONS"
        title="AI decision trace"
        subtitle="Inspect the evidence, execution, and real cost of every decision."
        actions={
          <Button
            onClick={() => {
              downloadJson(
                {
                  source: "live",
                  modelCalls: calls,
                  tokenUsage: t,
                  ruleDecisions: workspace.decisions,
                },
                "floodrelief-live-full-trace.json",
              );
              notify(
                "Full model trace and deterministic decision log exported.",
              );
            }}
          >
            <Download size={13} />
            Export full trace
          </Button>
        }
      />
      <div className="trace-summary">
        {[
          { label: "Total model calls", value: calls.length, icon: Cpu },
          {
            label: "Input tokens",
            value: calls.length ? number(t.input) : "—",
            icon: ArrowRight,
          },
          {
            label: "Output tokens",
            value: calls.length ? number(t.output) : "—",
            icon: GitBranch,
          },
          {
            label: "Total tokens",
            value: calls.length ? number(t.total) : "—",
            icon: Layers,
          },
          {
            label: "Initial-run tokens",
            value: calls.length ? number(t.initial) : "—",
            icon: Activity,
          },
        ].map((s) => (
          <Card className="kpi-card" key={s.label}>
            <div className="kpi-top">
              <span>{s.label}</span>
              <s.icon size={14} className="text-cyan" />
            </div>
            <div className="kpi-value">{s.value}</div>
            <div className="kpi-foot">
              "Reported by model provider"
            </div>
          </Card>
        ))}
      </div>
      <Tabs defaultValue="models">
        <TabsList>
          <TabsTrigger value="models">
            <Cpu size={13} />
            Model executions<Badge tone="muted">{calls.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="rules">
            <Terminal size={13} />
            Deterministic rules
            <Badge tone="green">{workspace.decisions.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="updates">
            <History size={13} />
            Update history<Badge tone="muted">{workspace.updates.length}</Badge>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="models">
          {calls.length ? (
            <>
              <div className="inline-note mb-5">
                <Info size={16} />
                Only actual backend model executions are listed. Token values
                come from provider usage fields; missing values remain
                unreported. Per-update tokens: {number(t.updates)}.
              </div>
              {calls.map((c) => (
                <TraceCard key={c.id} call={c} />
              ))}
            </>
          ) : (
            <Card>
              <EmptyState
                icon={GitBranch}
                title={
                  "No model executions recorded"
                }
                description="The backend has not recorded any language-model calls. Rule-engine decisions are available in the deterministic rules tab."
                action={
                  <div className="flex flex-col items-center gap-3">
                    <Badge tone="green">
                      <Terminal size={12} />
                      {workspace.decisions.length} deterministic decisions
                      available
                    </Badge>
                    <p className="text-[10px] text-muted">
                      No model name, latency, or token usage has been
                      fabricated.
                    </p>
                  </div>
                }
              />
            </Card>
          )}
          <div className="mt-5">
            <RuleLog decisions={workspace.decisions.slice(0, 4)} />
          </div>
        </TabsContent>
        <TabsContent value="rules">
          <RuleLog decisions={workspace.decisions} />
        </TabsContent>
        <TabsContent value="updates">
          {workspace.updates.length ? (
            <div className="space-y-4">
              {workspace.updates.map((u) => (
                <Card className="p-5" key={u.id}>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-medium">{u.id}</h3>
                    <StatusBadge status={u.message.status} />
                  </div>
                  <p className="text-[11px] text-muted leading-loose">
                    {u.message.content}
                  </p>
                  <div className="flex gap-5 mt-4 text-[10px]">
                    <span className="text-cyan">
                      {u.modelCalls.length} model calls
                    </span>
                    <span className="text-emerald">
                      {u.ruleDecisions.length} rule decisions
                    </span>
                    <span className="text-muted">
                      {u.changes.length} proposed changes
                    </span>
                  </div>
                  <div className="mt-3">
                    {u.changes.map((c) => (
                      <div className="change-row" key={c.field}>
                        <span>{c.field}</span>
                        <span className="change-before">
                          {String(c.before)}
                        </span>
                        <ArrowRight size={12} className="text-muted" />
                        <span className="change-after">{String(c.after)}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState
                icon={History}
                title="No incremental updates yet"
                description="Add a field message to see affected modules, before-and-after values, validation, and actual model usage for each update."
              />
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
export function Validation() {
  const { workspace, navigate, runPlanning, running, notify } = useWorkspace();
  const [filter, setFilter] = useState("all");
  if (!workspace) return null;
  const checks = workspace.checks,
    passed = checks.filter((c) => c.severity === "passed").length,
    warn = checks.filter((c) => c.severity === "warning").length,
    failed = checks.filter((c) => c.severity === "failed").length;
  const valid = checks.length > 0 && failed === 0;
  const notValidated = checks.length === 0;
  const shown = checks.filter((c) => filter === "all" || c.severity === filter);
  const rejected = workspace.messages.filter((m) => m.status === "Rejected");
  return (
    <div className="fade-in">
      <PageHeading
        eyebrow="SAFETY & COMPLIANCE"
        title="Validation & constraints"
        subtitle="Mandatory safeguards are checked before a plan can be accepted."
        actions={
          <>
            <Button
              onClick={() => {
                downloadJson(
                  { valid, checks, rejectedMessages: rejected },
                  `floodrelief-validation-v${workspace.plan.version}.json`,
                );
                notify("Validation report exported.");
              }}
            >
              <Download size={13} />
              Export report
            </Button>
            <Button variant="primary" loading={running} onClick={runPlanning}>
              <RefreshCw size={12} />
              Revalidate plan
            </Button>
          </>
        }
      />
      <Card
        className="validation-summary"
        style={{
          borderColor: failed
            ? "#ef444440"
            : notValidated
              ? "#f59e0b40"
              : "#10b98135",
        }}
      >
        <div
          className="validation-ring"
          style={{
            color: failed ? "#ef4444" : notValidated ? "#f59e0b" : "#10b981",
            borderColor: failed
              ? "#ef444440"
              : notValidated
                ? "#f59e0b40"
                : "#10b98140",
            background: failed
              ? "#ef44440b"
              : notValidated
                ? "#f59e0b0b"
                : "#10b9810b",
          }}
        >
          {failed ? (
            <XCircle size={31} />
          ) : notValidated ? (
            <AlertTriangle size={31} />
          ) : (
            <ShieldCheck size={31} />
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold">
              {failed
                ? "Plan invalid — dispatch blocked"
                : notValidated
                  ? "Plan not validated"
                  : warn
                    ? "Plan valid with warnings"
                    : "All constraints passed"}
            </h2>
            <Badge
              tone={
                failed ? "red" : notValidated || warn ? "amber" : "green"
              }
            >
              {failed
                ? "ACTION REQUIRED"
                : notValidated
                  ? "NOT VALIDATED"
                  : warn
                    ? "REVIEW ADVISED"
                    : "VALIDATED"}
            </Badge>
          </div>
          <p className="text-[11px] text-muted mt-2 leading-relaxed">
            {failed
              ? "One or more mandatory constraints failed. This plan must not be used for dispatch."
              : notValidated
                ? "No constraint results were returned. Do not rely on or dispatch this plan until it has been validated."
                : `${passed} mandatory checks passed. ${warn} operational warnings require field review but do not violate mandatory constraints.`}
          </p>
        </div>
        <div className="flex gap-6">
          {[
            { label: "Passed", value: passed, color: "emerald" },
            { label: "Warnings", value: warn, color: "amber" },
            { label: "Failed", value: failed, color: "red" },
          ].map((s) => (
            <div className="text-center" key={s.label}>
              <div className={`text-2xl font-semibold text-${s.color}`}>
                {s.value}
              </div>
              <div className="text-[9px] text-muted mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </Card>
      {warn > 0 && (
        <div className="inline-note warning mb-5">
          <AlertTriangle size={17} />
          <div>
            <strong className="text-amber">
              Operational warnings need field review.
            </strong>{" "}
            Review each warning below and confirm mitigation before field
            operations.
          </div>
        </div>
      )}
      <div className="filter-bar">
        <div className="flex gap-2">
          {[
            { id: "all", label: `All checks (${checks.length})` },
            { id: "passed", label: `Passed (${passed})` },
            { id: "warning", label: `Warnings (${warn})` },
            { id: "failed", label: `Failed (${failed})` },
          ].map((f) => (
            <Button
              size="sm"
              variant={filter === f.id ? "primary" : "secondary"}
              key={f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </Button>
          ))}
        </div>
        <span className="text-[9px] text-muted flex items-center gap-1.5">
          <LockKeyhole size={11} />
          Mandatory rules cannot be overridden
        </span>
      </div>
      <div className="check-grid">
        {shown.map((c) => (
          <Card className="check-card" key={c.id}>
            <div
              className={`check-icon bg-${c.severity === "passed" ? "emerald" : c.severity === "warning" ? "amber" : "red"}/10`}
            >
              <StatusIcon status={c.severity} size={17} />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3>{c.name}</h3>
                <Badge tone={c.severity}>
                  {c.severity === "passed"
                    ? "Passed"
                    : c.severity === "warning"
                      ? "Warning"
                      : "Failed"}
                </Badge>
              </div>
              <p>{c.detail}</p>
              <div className="check-values">
                <span>{c.observed}</span>
                <span>Required: {c.expected}</span>
              </div>
              <div className="text-[8px] text-slate-500 mt-3 uppercase tracking-wide">
                {areaLabels[c.area]} · {c.id}
              </div>
            </div>
          </Card>
        ))}
      </div>
      {!shown.length && (
        <Card>
          <EmptyState
            icon={ShieldCheck}
            title={`No ${filter} constraints`}
            description="There are no checks in this category for the current plan."
          />
        </Card>
      )}
      <div className="mt-6">
        <SectionHeading
          title="Rejected messages & proposals"
          description="Blocked information is preserved for audit, never silently applied."
        />
      </div>
      {rejected.length ? (
        <div className="space-y-3">
          {rejected.map((m) => (
            <Card className="p-5" key={m.id}>
              <div className="flex justify-between gap-4 mb-3">
                <div className="flex items-center gap-2 text-[11px]">
                  <XCircle size={15} className="text-red" />
                  {m.sender} <span className="text-muted">· {m.id}</span>
                </div>
                <StatusBadge status={m.status} />
              </div>
              <p className="text-[11px] text-muted leading-loose">
                {m.content}
              </p>
              <div className="reasoning mt-3 !text-[10px]">
                <strong className="text-red font-medium">
                  Rejection reason:{" "}
                </strong>
                {m.reasoning}
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="mt-3 text-cyan"
                onClick={() => navigate("messages")}
              >
                Review in message intelligence
                <ArrowRight size={12} />
              </Button>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={CheckCircle2}
            title="No rejected messages"
            description="All processed messages passed source and constraint checks."
          />
        </Card>
      )}
    </div>
  );
}
function SectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  );
}
