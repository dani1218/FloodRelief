import { useState } from "react";
import {
  Waves,
  LayoutDashboard,
  Tent,
  Package,
  Truck,
  HeartPulse,
  Wallet,
  Users,
  MessagesSquare,
  GitBranch,
  ShieldCheck,
  Settings,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
  PanelLeft,
  Bell,
  Download,
  Play,
  MapPin,
  Radio,
  Cpu,
  CircleHelp,
  ArrowUpRight,
  CheckCircle2,
  X,
  Activity,
  AlertTriangle,
  LockKeyhole,
  MessageSquarePlus,
  Upload,
} from "lucide-react";
import { useWorkspace } from "../lib/store";
import { Button, Badge, Tooltip } from "./ui";
import type { Page } from "../lib/types";
import { downloadJson } from "../lib/utils";
const nav: { id: Page; label: string; icon: typeof Waves; count?: string }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "shelter", label: "Shelter Planning", icon: Tent },
  { id: "food", label: "Food & Supplies", icon: Package },
  { id: "transport", label: "Transport Logistics", icon: Truck },
  { id: "medical", label: "Medical Operations", icon: HeartPulse },
  { id: "budget", label: "Budget Management", icon: Wallet },
  { id: "volunteers", label: "Volunteer Scheduling", icon: Users },
  {
    id: "messages",
    label: "Message Intelligence",
    icon: MessagesSquare,
    count: "10",
  },
  { id: "trace", label: "AI Decision Trace", icon: GitBranch },
  { id: "validation", label: "Validation & Constraints", icon: ShieldCheck },
];
export function Sidebar() {
  const {
    page,
    navigate,
    collapsed,
    setCollapsed,
    mobileOpen,
    setMobileOpen,
    workspace,
    setSettingsOpen,
    health,
  } = useWorkspace();
  return (
    <>
      <div
        className={`sidebar-backdrop ${mobileOpen ? "" : "hidden"}`}
        onClick={() => setMobileOpen(false)}
      />
      <aside
        className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}
        aria-label="Main navigation"
      >
        <a
          href="#overview"
          className="brand"
          aria-label="FloodRelief AI overview"
        >
          <div className="brand-symbol">
            <Waves size={25} />
          </div>
          <div className="hide-collapsed">
            <div className="brand-name">
              FloodRelief<span> AI</span>
            </div>
            <div className="brand-caption">EVERY DECISION. EVERY LIFE.</div>
          </div>
        </a>
        <button
          className="workspace-switch text-left"
          onClick={() => setSettingsOpen(true)}
          aria-label="Workspace settings"
        >
          <div className="w-6 h-6 rounded bg-cyan/10 text-cyan flex items-center justify-center">
            <Radio size={13} />
          </div>
          <div className="hide-collapsed flex-1">
            <div className="text-[10px] font-medium text-slate-200">
              {workspace?.plan.name || "No operation loaded"}
            </div>
            <div className="text-[8px] text-muted mt-1">
              Live planning workspace
            </div>
          </div>
          <Settings size={12} className="text-muted hide-collapsed" />
        </button>
        <div className="nav-label hide-collapsed">COMMAND CENTER</div>
        <nav className="nav-list">
          {nav.map((n, i) => (
            <div key={n.id}>
              {i === 7 && (
                <div
                  className="nav-label hide-collapsed"
                  style={{ padding: "20px 12px 6px" }}
                >
                  INTELLIGENCE & AUDIT
                </div>
              )}
              <Tooltip label={n.label}>
                <button
                  className={`nav-item ${page === n.id ? "active" : ""}`}
                  onClick={() => navigate(n.id)}
                  aria-label={n.label}
                  aria-current={page === n.id ? "page" : undefined}
                >
                  <n.icon size={16} strokeWidth={1.65} />
                  <span className="hide-collapsed">{n.label}</span>
                  {n.count && (
                    <span className="nav-count hide-collapsed">
                      {workspace?.messages.length || 0}
                    </span>
                  )}
                </button>
              </Tooltip>
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="system-card">
            <div className="flex items-center gap-2 text-[10px] text-emerald">
              <span className="live-dot pulse" />
              {health?.status === "ok"
                ? "Live backend connected"
                : "Backend disconnected"}
            </div>
            <div className="flex justify-between mt-3 text-muted">
              <span>Planning engine</span>
              <span className="text-slate-300">Deterministic</span>
            </div>
            <div className="flex justify-between mt-2 text-muted">
              <span>Model</span>
              <span className="text-slate-300">
                {health?.model || "Not configured"}
              </span>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-700/60 text-[8px] text-slate-500">
              HACKSHPERE 2026 <span className="float-right">v1.0.0</span>
            </div>
          </div>
          <button
            className="nav-item mt-3"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings size={16} />
            <span className="hide-collapsed">Settings</span>
          </button>
          <button
            className="nav-item mt-1"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronsRight size={16} />
            ) : (
              <ChevronsLeft size={16} />
            )}
            <span className="hide-collapsed">Collapse sidebar</span>
          </button>
        </div>
      </aside>
    </>
  );
}
export function Topbar() {
  const {
    workspace,
    setCollapsed,
    collapsed,
    mobileOpen,
    setMobileOpen,
    runPlanning,
    running,
    notify,
    setUpdateOpen,
    setReportOpen,
    health,
  } = useWorkspace();
  const [notifications, setNotifications] = useState(false);
  return (
    <header className="topbar">
      <div className="top-left">
        <button
          className="icon-button mobile-menu"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation"
        >
          <PanelLeft size={18} />
        </button>
        <button
          className="icon-button desktop-sidebar-toggle"
          onClick={() => setCollapsed(!collapsed)}
          aria-label="Toggle sidebar"
        >
          <PanelLeft size={16} />
        </button>
        <div className="top-divider" />
        <div className="top-operation">
          <span
            className={`live-dot ${health?.status === "ok" ? "pulse" : "bg-red"}`}
            title={
              health?.status === "ok"
                ? "Backend connected"
                : "Backend disconnected"
            }
          />
          {workspace?.plan.name || "No operation loaded"}
        </div>
      </div>
      <div className="top-actions">
        <div className="top-stat">
          <MessagesSquare size={12} />
          <span>
            <span className="text-slate-300">
              {workspace?.messages.length || 0}
            </span>{" "}
            messages processed
          </span>
        </div>
        <div className="top-stat model-top">
          <Cpu size={12} />
          <span>
            {health?.model || "No model configured"}
          </span>
        </div>
        <div className="top-divider" />
        <div className="relative">
          <button
            className="icon-button"
            onClick={() => setNotifications(!notifications)}
            aria-label="Notifications"
            aria-expanded={notifications}
          >
            <Bell size={16} />
            {workspace?.activity.length ? (
              <span className="notification-dot" />
            ) : null}
          </button>
          {notifications && (
            <div className="panel notification-panel">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-xs">
                  Operation notifications
                </h3>
                <button
                  className="icon-button"
                  onClick={() => setNotifications(false)}
                  aria-label="Close notifications"
                >
                  <X size={14} />
                </button>
              </div>
              {workspace?.activity.slice(0, 4).map((a) => (
                <div className="notification-item" key={a.id}>
                  <span className="text-slate-200">{a.title}</span>
                  <p className="text-muted text-[10px] mt-1">{a.detail}</p>
                  <span className="text-[9px] text-slate-500">
                    {a.time} UTC · Live event
                  </span>
                </div>
              ))}
              {!workspace && (
                <p className="text-muted mt-4">No notifications yet.</p>
              )}
            </div>
          )}
        </div>
        <Button
          variant="primary"
          className="desktop-only"
          onClick={() => setReportOpen(true)}
        >
          <Upload size={13} />
          Upload TXT report
        </Button>
        <Button
          className="desktop-only"
          onClick={() => setUpdateOpen(true)}
          disabled={!workspace}
        >
          <MessageSquarePlus size={13} />
          Add field message
        </Button>
        <Button
          className="export-top"
          onClick={() => {
            if (workspace) {
              downloadJson(
                workspace,
                `floodrelief-live-plan-v${workspace.plan.version}.json`,
              );
              notify("Complete operation plan exported as JSON.");
            }
          }}
          disabled={!workspace}
        >
          <Download size={13} />
          Export Plan
        </Button>
        <Button
          variant="primary"
          loading={running}
          onClick={runPlanning}
          disabled={!workspace}
        >
          {!running && <Play size={12} fill="currentColor" />}
          {running ? "Planning…" : "Run Planning"}
        </Button>
      </div>
    </header>
  );
}
export function PageHeading({
  eyebrow = "OPERATION CONTROL",
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">
          <span className="w-1 h-1 rounded-full bg-cyan" />
          {eyebrow}
        </div>
        <h1>{title}</h1>
        <div className="page-subtitle">
          <MapPin size={11} />
          {subtitle}
        </div>
      </div>
      {actions && <div className="heading-actions">{actions}</div>}
    </div>
  );
}
export function Footer() {
  return (
    <footer className="footer">
      <span>
        <Waves size={12} />
        FloodRelief AI <span className="text-slate-700 mx-1">/</span> Built for
        better decisions. Designed for people.
      </span>
      <span>
        <LockKeyhole size={10} />
        Live backend data · no sample facts
        <span className="mx-1">·</span>HackShpere 2026
      </span>
    </footer>
  );
}
