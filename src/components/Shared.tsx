import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  ArrowRight,
  ShieldCheck,
  LockKeyhole,
} from "lucide-react";
import type { Area, Severity, MessageStatus } from "../lib/types";
import { useWorkspace } from "../lib/store";
import { Badge, Button, Card } from "./ui";
export const areaIcons: Record<string, string> = {
  shelter: "cyan",
  food: "green",
  transport: "purple",
  medical: "red",
  budget: "amber",
  volunteers: "cyan",
};
export function StatusIcon({
  status,
  size = 15,
}: {
  status: Severity | "info";
  size?: number;
}) {
  const Icon =
    status === "passed"
      ? CheckCircle2
      : status === "warning"
        ? AlertTriangle
        : status === "failed"
          ? XCircle
          : Info;
  return (
    <Icon
      size={size}
      className={`text-${status === "passed" ? "emerald" : status === "warning" ? "amber" : status === "failed" ? "red" : "cyan"}`}
    />
  );
}
export function StatusBadge({ status }: { status: MessageStatus }) {
  return (
    <Badge
      tone={
        status === "Accepted"
          ? "green"
          : status === "Updated"
            ? "cyan"
            : status === "Rejected"
              ? "red"
              : status === "Conflict Detected" || status === "Superseded"
                ? "amber"
                : "muted"
      }
    >
      {status === "Accepted" ? (
        <CheckCircle2 size={10} />
      ) : status === "Rejected" ? (
        <XCircle size={10} />
      ) : status === "Conflict Detected" ? (
        <AlertTriangle size={10} />
      ) : null}
      {status}
    </Badge>
  );
}
export function ValidationBadge({ area }: { area: Area }) {
  const { workspace } = useWorkspace();
  const checks = workspace?.checks.filter((c) => c.area === area) || [];
  const failed = checks.some((c) => c.severity === "failed"),
    warning = checks.some((c) => c.severity === "warning");
  const color = failed ? "red" : warning ? "amber" : checks.length ? "emerald" : "muted";
  return (
    <span
      className={`flex items-center gap-1 text-[9px] text-${color}`}
    >
      {failed ? (
        <XCircle size={10} />
      ) : warning || !checks.length ? (
        <AlertTriangle size={10} />
      ) : (
        <CheckCircle2 size={10} />
      )}
      {failed
        ? "Violation"
        : warning
          ? "Warning"
          : checks.length
            ? "Validated"
            : "Not checked"}
    </span>
  );
}
export function ModuleLink({
  area,
  label = "View details",
}: {
  area: Area;
  label?: string;
}) {
  const { navigate } = useWorkspace();
  return (
    <button className="btn btn-ghost btn-sm" onClick={() => navigate(area)}>
      {label}
      <ArrowRight size={12} />
    </button>
  );
}
export function RestrictedNote() {
  return (
    <div className="inline-note">
      <LockKeyhole size={17} />
      <div>
        <strong className="text-slate-200">
          Restricted funding. Independently validated.
        </strong>
        <br />
        Each financial pool is ring-fenced. Balances cannot be moved between
        food, medical, or shelter and transport.
      </div>
    </div>
  );
}
