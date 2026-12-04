import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  RotateCcw,
  Upload,
} from "lucide-react";
import { useWorkspace } from "../lib/store";
import { createApi } from "../lib/api";
import type { ReportAnalysis } from "../lib/types";
import { currency, foodCost, foodKg, number } from "../lib/types";
import { Badge, Button, Modal } from "./ui";
import { StatusIcon } from "./Shared";

const MAX_FILE_BYTES = 50_000;

export function ReportUploadDialog() {
  const {
    reportOpen,
    setReportOpen,
    apiUrl,
    analyzeReport,
    confirmReport,
    loading,
  } = useWorkspace();
  const [filename, setFilename] = useState("");
  const [reportText, setReportText] = useState("");
  const [additionalDetails, setAdditionalDetails] = useState("");
  const [analysis, setAnalysis] = useState<ReportAnalysis | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const close = () => {
    if (busy) return;
    setReportOpen(false);
    setFilename("");
    setReportText("");
    setAdditionalDetails("");
    setAnalysis(null);
    setError("");
  };

  const selectFile = async (file?: File) => {
    if (!file) return;
    setAnalysis(null);
    setError("");
    if (!file.name.toLowerCase().endsWith(".txt")) {
      setError("Choose a plain-text .txt report.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("The report must be 50 KB or smaller.");
      return;
    }
    try {
      const contents = await file.text();
      if (!contents.trim()) {
        setError("This text file is empty.");
        return;
      }
      setFilename(file.name);
      setReportText(contents);
      setAdditionalDetails("");
    } catch (readError) {
      setError(
        readError instanceof Error
          ? `Could not read the text file: ${readError.message}`
          : "Could not read the text file.",
      );
    }
  };

  const analyze = async (contents = reportText) => {
    if (!contents.trim()) {
      setError("Select a .txt report before analysis.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await analyzeReport(contents, filename || "operation-report.txt");
      setAnalysis(result);
      setAdditionalDetails("");
    } catch (analysisError) {
      setError(
        analysisError instanceof Error
          ? analysisError.message
          : "Report analysis failed.",
      );
    } finally {
      setBusy(false);
    }
  };

  const addDetailsAndAnalyze = () => {
    if (!additionalDetails.trim()) {
      setError("Add the missing facts before analyzing again.");
      return;
    }
    void analyze(
      `${reportText}\n\nOPERATOR-SUPPLIED ADDITIONAL DETAILS:\n${additionalDetails.trim()}`,
    );
  };

  const activatePlan = async () => {
    if (!analysis) return;
    setBusy(true);
    setError("");
    try {
      await confirmReport(analysis.analysisId);
      close();
    } catch (confirmError) {
      setError(
        confirmError instanceof Error
          ? confirmError.message
          : "Could not activate this plan.",
      );
    } finally {
      setBusy(false);
    }
  };

  const failedChecks =
    analysis?.checks.filter((check) => check.severity === "failed") ?? [];
  const warnings =
    analysis?.checks.filter((check) => check.severity === "warning") ?? [];
  const missingChecks = !!analysis && analysis.checks.length === 0;

  return (
    <Modal
      open={reportOpen}
      onClose={close}
      wide
      title="Create a five-day plan from a report"
      description="Upload a plain-text operation report. The configured model extracts stated facts; deterministic rules calculate allocations and check constraints."
    >
      <div className="inline-note mb-5 !text-[11px]">
        <AlertTriangle size={16} />
        <div>
          Missing facts are listed instead of assumed. The plan stays inactive
          until you review and confirm it.
        </div>
      </div>

      <label className="form-label" htmlFor="operation-report">
        Operation report (.txt, up to 50 KB)
      </label>
      <input
        id="operation-report"
        className="form-input"
        type="file"
        accept=".txt,text/plain"
        aria-label="Upload operation report text file"
        onChange={(event) => void selectFile(event.currentTarget.files?.[0])}
        disabled={busy || loading}
      />
      {filename && (
        <p className="form-hint mt-2 flex items-center gap-2">
          <FileText size={13} />
          {filename} · {reportText.length.toLocaleString()} characters
        </p>
      )}

      {reportText && (
        <details className="mt-4">
          <summary className="text-[11px] text-cyan cursor-pointer">
            Review extracted source text
          </summary>
          <pre className="panel p-3 mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words text-[10px] text-muted">
            {reportText}
          </pre>
        </details>
      )}

      {!analysis && (
        <div className="flex justify-end mt-5">
          <Button
            variant="primary"
            loading={busy}
            disabled={!reportText || loading}
            onClick={() => void analyze()}
          >
            <Upload size={13} />
            Analyze report
          </Button>
        </div>
      )}

      {error && (
        <div className="inline-note danger mt-4" role="alert">
          <AlertTriangle size={15} />
          {error}
        </div>
      )}

      {analysis?.missingFields.length ? (
        <section className="mt-5" aria-labelledby="missing-report-facts">
          <div className="panel-header !px-0">
            <h3 id="missing-report-facts">More operational facts needed</h3>
            <Badge tone="amber">{analysis.missingFields.length} missing</Badge>
          </div>
          <ul className="space-y-2 text-[11px] text-slate-300">
            {analysis.missingFields.map((field) => (
              <li className="flex items-start gap-2" key={field}>
                <AlertTriangle
                  size={13}
                  className="text-amber mt-0.5 shrink-0"
                />
                {field}
              </li>
            ))}
          </ul>
          <label className="form-label mt-5" htmlFor="additional-report-details">
            Add the missing details
          </label>
          <textarea
            id="additional-report-details"
            className="form-input"
            rows={4}
            maxLength={50000}
            value={additionalDetails}
            onChange={(event) => setAdditionalDetails(event.target.value)}
            placeholder="Enter verified information from the operation report or field team."
          />
          <div className="flex justify-end mt-4">
            <Button loading={busy} onClick={addDetailsAndAnalyze}>
              <RotateCcw size={13} />
              Re-analyze with added facts
            </Button>
          </div>
        </section>
      ) : null}

      {analysis && !analysis.missingFields.length && analysis.plan && (
        <section className="mt-5" aria-labelledby="report-plan-review">
          <div className="panel-header !px-0">
            <div>
              <h3 id="report-plan-review">Review extracted operation plan</h3>
              <p>{analysis.plan.name} · {analysis.plan.region}</p>
            </div>
            <Badge
              tone={
                failedChecks.length
                  ? "red"
                  : warnings.length || missingChecks
                    ? "amber"
                    : "green"
              }
            >
              {failedChecks.length
                ? "Blocked by constraints"
                : missingChecks
                  ? "Not validated"
                  : warnings.length
                    ? "Review warnings"
                    : "Mandatory checks passed"}
            </Badge>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="panel p-3">
              <div className="text-[9px] text-muted">Families</div>
              <strong className="text-sm">{number(analysis.plan.families)}</strong>
            </div>
            <div className="panel p-3">
              <div className="text-[9px] text-muted">Planning horizon</div>
              <strong className="text-sm">5 days</strong>
            </div>
            <div className="panel p-3">
              <div className="text-[9px] text-muted">Food required</div>
              <strong className="text-sm">
                {number(foodKg(analysis.plan))} kg
              </strong>
            </div>
            <div className="panel p-3">
              <div className="text-[9px] text-muted">Food cost</div>
              <strong className="text-sm">{currency(foodCost(analysis.plan))}</strong>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
            {[
              ["Food budget", analysis.plan.foodBudget],
              ["Medical budget", analysis.plan.medicalBudget],
              ["Shelter & transport", analysis.plan.logisticsBudget],
            ].map(([label, amount]) => (
              <div className="panel p-3" key={label}>
                <div className="text-[9px] text-muted">{label}</div>
                <strong className="text-sm">{currency(Number(amount))}</strong>
                <div className="text-[9px] text-muted">
                  Restricted pool · no transfers
                </div>
              </div>
            ))}
          </div>
          <details className="panel p-3 mt-3">
            <summary className="text-[10px] text-cyan cursor-pointer">
              Inspect all extracted facts
            </summary>
            <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap break-words text-[10px] text-muted">
              {JSON.stringify(analysis.facts, null, 2)}
            </pre>
          </details>
          <div className="mt-4 space-y-2">
            {analysis.checks.map((check) => (
              <div className="flex items-start gap-2 text-[10px]" key={check.id}>
                <StatusIcon status={check.severity} size={13} />
                <div>
                  <strong className="text-slate-300">{check.name}</strong>
                  <p className="text-muted">{check.detail}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="inline-note mt-4 !text-[10px]">
            <CheckCircle2 size={14} />
            Extracted by {analysis.modelCall.model}; reported token usage is
            shown in AI Decision Trace. Review source facts and warnings before
            activating. Analysis ID: {analysis.analysisId}
          </div>
          {failedChecks.length > 0 && (
            <div className="inline-note danger mt-3" role="alert">
              <AlertTriangle size={14} />
              Mandatory constraints failed. Add verified corrections and
              analyze again; this draft cannot be activated.
            </div>
          )}
          {missingChecks && (
            <div className="inline-note danger mt-3" role="alert">
              <AlertTriangle size={14} />
              No validation results were returned. This plan cannot be
              activated until it has been checked.
            </div>
          )}
          {warnings.length > 0 && (
            <div className="inline-note mt-3 !text-[10px]">
              Warnings need field review. Activating confirms that you have
              reviewed them.
            </div>
          )}
          <div className="flex justify-between gap-3 mt-5">
            <Button
              onClick={() => {
                setAnalysis(null);
                setAdditionalDetails("");
                setError("");
              }}
            >
              Change report
            </Button>
            <Button
              variant="primary"
              loading={busy}
              disabled={failedChecks.length > 0 || missingChecks}
              onClick={() => void activatePlan()}
            >
              Confirm and activate five-day plan
            </Button>
          </div>
        </section>
      )}

      <p className="form-hint mt-5">
        Uploads are processed by the configured backend model. Do not upload
        personal data unless your organization permits sending it to that
        provider.
      </p>
    </Modal>
  );
}
