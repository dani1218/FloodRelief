import { useState, useEffect } from "react";
import {
  Plus,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Settings,
  Server,
  Database,
  Radio,
  Info,
  AlertTriangle,
  RotateCcw,
  Download,
  LockKeyhole,
  Cpu,
  GitBranch,
  ExternalLink,
  ChevronDown,
} from "lucide-react";
import { useWorkspace } from "../lib/store";
import { Modal, Button, Badge, Switch, Select, Progress, StatLine } from "./ui";
import { StatusBadge, StatusIcon } from "./Shared";
import { areaLabels, type UpdateResult } from "../lib/types";
import { downloadJson, time } from "../lib/utils";
export function UpdateDialog() {
  const {
    updateOpen,
    setUpdateOpen,
    submitMessage,
    busy,
    workspace,
    navigate,
  } = useWorkspace();
  const [text, setText] = useState(""),
    [result, setResult] = useState<UpdateResult | null>(null),
    [facts, setFacts] = useState(""),
    [showFacts, setShowFacts] = useState(false),
    [factError, setFactError] = useState("");
  useEffect(() => {
    if (updateOpen) {
      setResult(null);
      setFactError("");
    }
  }, [updateOpen]);
  const submit = async () => {
    let structured: Record<string, unknown> | undefined;
    if (facts.trim()) {
      try {
        structured = JSON.parse(facts);
        if (
          !structured ||
          Array.isArray(structured) ||
          typeof structured !== "object"
        )
          throw new Error();
      } catch {
        setFactError(
          'Enter a valid JSON object, for example {"priceKg": 1.35}.',
        );
        return;
      }
    }
    setFactError("");
    const r = await submitMessage(text, structured);
    if (r) setResult(r);
  };
  const close = () => {
    setUpdateOpen(false);
    setText("");
    setFacts("");
    setResult(null);
  };
  return (
    <Modal
      open={updateOpen}
      onClose={close}
      wide
      title={result ? "Incremental update summary" : "Add a field message"}
      description={
        result
          ? "Review the proposed changes, validation outcome, and execution record."
          : "Bring new field intelligence into the current operation without rebuilding everything."
      }
    >
      {!result ? (
        <>
          <div className="inline-note mb-5 !text-[11px]">
            <Info size={16} />
            <div>
              Field messages are sent to the live backend and checked against
              the active plan. The provider model extracts only explicit facts;
              the deterministic planner validates every proposed change.
            </div>
          </div>
          <label className="form-label" htmlFor="field-message">
            Original field message
          </label>
          <textarea
            id="field-message"
            className="form-input"
            rows={4}
            placeholder="Enter a new field report or planning instruction…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={5000}
          />
          <div className="flex justify-between form-hint">
            <span>Original text will be preserved in the audit trail.</span>
            <span>{text.length} / 5,000</span>
          </div>
          <div className="mt-4">
            <button
              className="text-[11px] text-cyan flex items-center gap-2"
              onClick={() => setShowFacts(!showFacts)}
            >
              <ChevronDown size={12} />
              Structured facts {showFacts ? "(hide)" : "(optional)"}
            </button>
            {showFacts && (
              <div className="mt-3">
                <textarea
                  className="form-input font-mono !text-[11px]"
                  rows={3}
                  aria-label="Structured facts JSON"
                  placeholder='{"families": 1320, "priceKg": 1.35}'
                  value={facts}
                  onChange={(e) => setFacts(e.target.value)}
                />
                <p className="form-hint">
                  Supported keys: families, priceKg, stockKg, campCapacities
                  (camp ID → capacity).
                </p>
              </div>
            )}
          </div>
          {factError && (
            <p className="text-red text-[11px] mt-3" role="alert">
              {factError}
            </p>
          )}
          <div className="flex justify-end gap-3 mt-6">
            <Button onClick={close}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!text.trim()}
              loading={busy}
              onClick={submit}
            >
              {!busy && <Sparkles size={14} />}Process message
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] text-muted">
              {result.message.id} · {time(result.timestamp)} UTC
            </span>
            <StatusBadge status={result.message.status} />
          </div>
          <div className="reasoning mb-4">
            <strong className="text-slate-200">Original message</strong>
            <p className="mt-1">{result.message.content}</p>
          </div>
          <div className="update-summary">
            <div className="update-summary-head">
              <h3 className="text-xs font-medium flex items-center gap-2">
                <GitBranch size={15} className="text-cyan" />
                Change summary
              </h3>
              <Badge
                tone={result.recalculatedModules.length ? "green" : "amber"}
              >
                {result.recalculatedModules.length
                  ? "Changes applied"
                  : "Plan unchanged"}
              </Badge>
            </div>
            <div className="p-4">
              <div className="text-[10px] text-muted mb-2">
                Affected planning areas
              </div>
              <div className="flex gap-2 flex-wrap">
                {result.affectedAreas.length ? (
                  result.affectedAreas.map((a) => (
                    <Badge key={a} tone="cyan">
                      {areaLabels[a]}
                    </Badge>
                  ))
                ) : (
                  <Badge tone="muted">No planning area affected</Badge>
                )}
              </div>
              {result.changes.length > 0 && (
                <div className="mt-4 border border-slate-700/60 rounded-md overflow-hidden">
                  <div className="change-row !text-[9px] text-muted bg-slate-900/30">
                    <span>FACT</span>
                    <span>BEFORE</span>
                    <span />
                    <span>PROPOSED</span>
                  </div>
                  {result.changes.map((c) => (
                    <div className="change-row" key={c.field}>
                      <span>{c.field}</span>
                      <span className="change-before">{String(c.before)}</span>
                      <ArrowRight size={12} className="text-muted" />
                      <span
                        className={
                          result.recalculatedModules.length
                            ? "change-after"
                            : "text-red line-through"
                        }
                      >
                        {String(c.after)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="text-[10px] text-muted mt-4 mb-2">
                Recalculated modules
              </div>
              <div className="flex flex-wrap gap-2">
                {result.recalculatedModules.length ? (
                  result.recalculatedModules.map((a) => (
                    <Badge key={a} tone="green">
                      <CheckCircle2 size={10} />
                      {areaLabels[a]}
                    </Badge>
                  ))
                ) : (
                  <span className="text-[11px] text-muted">
                    None — the active plan was preserved.
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="mt-4 reasoning">
            <strong className="text-slate-200">Decision reasoning</strong>
            <p className="mt-1">{result.message.reasoning}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-4">
            <div className="panel p-4">
              <div className="flex items-center gap-2 text-[11px]">
                <ShieldCheck size={15} className="text-emerald" />
                Validation
              </div>
              <p className="text-[10px] text-muted mt-2">
                {result.checks.filter((c) => c.severity === "passed").length}{" "}
                passed ·{" "}
                {result.checks.filter((c) => c.severity === "warning").length}{" "}
                warnings ·{" "}
                {result.checks.filter((c) => c.severity === "failed").length}{" "}
                failed
              </p>
              {result.checks
                .filter((c) => c.severity === "failed")
                .map((c) => (
                  <p key={c.id} className="text-[10px] text-red mt-2">
                    {c.name}: {c.observed} vs {c.expected}
                  </p>
                ))}
            </div>
            <div className="panel p-4">
              <div className="flex items-center gap-2 text-[11px]">
                <Cpu size={15} className="text-cyan" />
                Actual model calls: {result.modelCalls.length}
              </div>
              <p className="text-[10px] text-muted mt-2">
                {result.modelCalls.length
                  ? `${result.modelCalls.reduce((s, c) => s + (c.totalTokens || 0), 0)} reported tokens`
                  : "No language model used. Deterministic rules only."}
              </p>
              <p className="text-[9px] text-muted mt-2">
                {result.ruleDecisions.length} rule-engine decision
                {result.ruleDecisions.length !== 1 ? "s" : ""} recorded
              </p>
            </div>
          </div>
          <div className="flex justify-between mt-6 gap-2">
            <Button
              onClick={() => {
                downloadJson(result, `floodrelief-update-${result.id}.json`);
              }}
            >
              <Download size={12} />
              Export update
            </Button>
            <div className="flex gap-2">
              <Button onClick={() => setResult(null)}>Add another</Button>
              <Button
                variant="primary"
                onClick={() => {
                  close();
                  navigate("validation");
                }}
              >
                Review validation
                <ArrowRight size={12} />
              </Button>
            </div>
          </div>
        </>
      )}
    </Modal>
  );
}
export function SettingsDialog() {
  const {
    settingsOpen,
    setSettingsOpen,
    connect,
    apiUrl,
    loading,
    compact,
    setCompact,
    workspace,
    error,
    health,
  } = useWorkspace();
  const [url, setUrl] = useState(apiUrl);
  useEffect(() => {
    if (settingsOpen) {
      setUrl(apiUrl);
    }
  }, [settingsOpen, apiUrl]);
  return (
    <Modal
      open={settingsOpen}
      onClose={() => setSettingsOpen(false)}
      title="Workspace settings"
      description="Configure the live planning service and display preferences."
    >
      <div className="eyebrow !text-[9px]">
        <Database size={13} />
        LIVE BACKEND
      </div>
      {error && (
        <div className="inline-note danger mb-4 !text-[11px]" role="alert">
          <AlertTriangle size={15} />
          {error}
        </div>
      )}
      <label className="form-label" htmlFor="api-url">
        API base URL
      </label>
      <input
        id="api-url"
        className="form-input"
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        placeholder="/api"
      />
      <p className="form-hint">
        Use the same-origin /api proxy, or an HTTPS backend with CORS enabled.
        Provider keys must stay on the backend.
      </p>
      <Button
        className="mt-3"
        onClick={async () => {
          if (await connect(url)) setSettingsOpen(false);
        }}
        loading={loading}
      >
        <Radio size={13} />
        Apply and test connection
      </Button>
      <div className="settings-row mt-3">
        <div>
          <h4>Compact overview</h4>
          <p>Hide the recent activity timeline for a denser view.</p>
        </div>
        <Switch
          checked={compact}
          onChange={setCompact}
          label="Compact overview"
        />
      </div>
      <div className="settings-row">
        <div>
          <h4>Active operation</h4>
          <p>{workspace?.plan.name || "No operation loaded"}</p>
        </div>
        <Badge tone={workspace ? "green" : "amber"}>
          {workspace ? "LIVE" : "EMPTY"}
        </Badge>
      </div>
      <div className="settings-row">
        <div>
          <h4>Model configuration</h4>
          <p>
            {health?.modelConfigured
              ? `${health.provider || "Provider"} · ${health.model}. Usage is reported by the backend.`
              : "No model configured. Set provider credentials on the backend."}
          </p>
        </div>
        <Cpu size={17} className="text-muted" />
      </div>
      <p className="form-hint mt-4">
        No sample operation is loaded automatically. Upload a source report to
        create a new plan.
      </p>
    </Modal>
  );
}
export function Toast() {
  const { toast } = useWorkspace();
  return toast ? (
    <div className="toast" role="status">
      <CheckCircle2 size={17} className="text-emerald" />
      <span>{toast}</span>
    </div>
  ) : null;
}
export function PlanningOverlay() {
  const { running } = useWorkspace();
  if (!running) return null;
  return (
    <div className="planning-overlay" role="status" aria-live="polite">
      <div className="panel planning-box">
        <div className="empty-icon !mb-0 mx-auto">
          <ShieldCheck size={28} />
        </div>
        <h3>Coordinating your response</h3>
        <p>
          Requesting a fresh planning cycle from the backend. Waiting for
          validated results.
        </p>
        <div className="mt-6">
          <Progress value={100} />
        </div>
        <div className="step-dots">
          <span />
          <span className="opacity-60" />
          <span className="opacity-30" />
        </div>
        <p className="!text-[9px] mt-4">
          Capacity · restricted budgets · safe logistics · staffing
        </p>
      </div>
    </div>
  );
}
