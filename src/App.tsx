import { Component, type ReactNode } from "react";
import { AlertTriangle, RefreshCw, Server, Waves, Upload } from "lucide-react";
import { WorkspaceProvider, useWorkspace } from "./lib/store";
import { Sidebar, Topbar, Footer } from "./components/Layout";
import { Overview } from "./pages/Overview";
import {
  Shelter,
  Food,
  Transport,
  Medical,
  Budget,
  Volunteers,
} from "./pages/Modules";
import {
  MessageIntelligence,
  DecisionTrace,
  Validation,
} from "./pages/Intelligence";
import {
  UpdateDialog,
  SettingsDialog,
  Toast,
  PlanningOverlay,
} from "./components/Dialogs";
import { ReportUploadDialog } from "./components/ReportUploadDialog";
import { Button, Card, EmptyState } from "./components/ui";
class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error)
      return (
        <div className="min-h-screen grid place-items-center p-8">
          <Card className="p-8 max-w-lg">
            <AlertTriangle className="text-amber mb-5" size={30} />
            <h1 className="text-xl font-semibold mb-3">
              Something interrupted the workspace
            </h1>
            <p className="text-muted text-sm leading-loose mb-5">
              Your operation data has not been deleted. Reload to restore the
              workspace.
            </p>
            <Button variant="primary" onClick={() => location.reload()}>
              <RefreshCw size={14} />
              Reload workspace
            </Button>
          </Card>
        </div>
      );
    return this.props.children;
  }
}
function Workspace() {
  const {
    page,
    workspace,
    loading,
    error,
    refresh,
    setReportOpen,
    collapsed,
  } = useWorkspace();
  const screens = {
    overview: Overview,
    shelter: Shelter,
    food: Food,
    transport: Transport,
    medical: Medical,
    budget: Budget,
    volunteers: Volunteers,
    messages: MessageIntelligence,
    trace: DecisionTrace,
    validation: Validation,
  };
  const Screen = screens[page];
  return (
    <div className="app">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-cyan focus:text-slate-950 focus:p-3"
      >
        Skip to main content
      </a>
      <Sidebar />
      <div className={`main-shell ${collapsed ? "expanded" : ""}`}>
        <Topbar />
        <main id="main-content" className="page-content">
          {loading && !workspace ? (
            <div className="loading-screen">
              <Waves size={36} className="text-cyan animate-pulse" />
              <p>Connecting to your relief operation…</p>
            </div>
          ) : error && !workspace ? (
            <Card>
              <EmptyState
                icon={Server}
                title="Backend not connected"
                description={`${error} No sample operation is loaded automatically. Start the FastAPI service, then retry.`}
                action={
                  <Button
                    variant="primary"
                    loading={loading}
                    onClick={refresh}
                  >
                    <RefreshCw size={13} />
                    Retry connection
                  </Button>
                }
              />
            </Card>
          ) : !workspace ? (
            <Card>
              <EmptyState
                icon={Server}
                title="Upload an operation report"
                description="The live backend is ready and no operation data has been loaded. Upload a field report to extract stated facts, review missing information, and create a five-day plan."
                action={
                  <Button variant="primary" onClick={() => setReportOpen(true)}>
                    <Upload size={13} />
                    Upload TXT report
                  </Button>
                }
              />
            </Card>
          ) : (
            <>
              {error && (
                <div className="inline-note danger mb-5">
                  <AlertTriangle size={16} />
                  {error} Showing the last loaded data; refresh before dispatch.
                </div>
              )}
              <Screen />
            </>
          )}
          <Footer />
        </main>
      </div>
      <UpdateDialog />
      <ReportUploadDialog />
      <SettingsDialog />
      <Toast />
      <PlanningOverlay />
    </div>
  );
}
export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <Workspace />
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}
