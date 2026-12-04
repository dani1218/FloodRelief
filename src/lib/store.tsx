import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Workspace, Page, UpdateResult, ReportAnalysis } from "./types";
import { createApi, type BackendHealth } from "./api";

const pages = [
  "overview",
  "shelter",
  "food",
  "transport",
  "medical",
  "budget",
  "volunteers",
  "messages",
  "trace",
  "validation",
];

interface Store {
  workspace: Workspace | null;
  page: Page;
  navigate: (p: Page) => void;
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  connect: (url?: string) => Promise<boolean>;
  apiUrl: string;
  health: BackendHealth | null;
  toast: string | null;
  notify: (s: string) => void;
  running: boolean;
  runPlanning: () => Promise<void>;
  updateOpen: boolean;
  setUpdateOpen: (v: boolean) => void;
  reportOpen: boolean;
  setReportOpen: (v: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (v: boolean) => void;
  analyzeReport: (text: string, filename: string) => Promise<ReportAnalysis>;
  confirmReport: (analysisId: string) => Promise<void>;
  submitMessage: (
    content: string,
    facts?: Record<string, unknown>,
  ) => Promise<UpdateResult | null>;
  busy: boolean;
  lastUpdate: UpdateResult | null;
  setLastUpdate: (v: UpdateResult | null) => void;
  compact: boolean;
  setCompact: (v: boolean) => void;
  selectedMessage: string;
  setSelectedMessage: (v: string) => void;
}

const Context = createContext<Store | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [page, setPage] = useState<Page>(() => {
    const hash = location.hash.slice(1);
    return pages.includes(hash) ? (hash as Page) : "overview";
  });
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [apiUrl, setApiUrl] = useState(import.meta.env.VITE_API_URL || "/api");
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<UpdateResult | null>(null);
  const [selectedMessage, setSelectedMessage] = useState("MSG-001");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = (text: string) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  };

  const navigate = (nextPage: Page) => {
    setPage(nextPage);
    location.hash = nextPage;
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const refresh = async () => {
    setLoading(true);
    try {
      const client = createApi(apiUrl);
      const [data, metadata] = await Promise.all([
        client.getWorkspace(),
        client.getHealth(),
      ]);
      setWorkspace(data);
      setHealth(metadata);
      setError(null);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to connect to the planning backend.",
      );
      setWorkspace(null);
    } finally {
      setLoading(false);
    }
  };

  const connect = async (url = apiUrl) => {
    setLoading(true);
    try {
      const client = createApi(url);
      const [data, metadata] = await Promise.all([
        client.getWorkspace(),
        client.getHealth(),
      ]);
      setApiUrl(url);
      setWorkspace(data);
      setHealth(metadata);
      setError(null);
      notify("Connected to the live planning backend.");
      return true;
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to connect to the planning backend.",
      );
      setWorkspace(null);
      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
    const handler = () => {
      const hash = location.hash.slice(1);
      if (pages.includes(hash)) setPage(hash as Page);
    };
    window.addEventListener("hashchange", handler);
    return () => {
      window.removeEventListener("hashchange", handler);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const runPlanning = async () => {
    if (!workspace || running) return;
    setRunning(true);
    try {
      const data = await createApi(apiUrl).runPlan();
      setWorkspace(data);
      notify("Planning cycle complete. Validation results are ready.");
    } catch (requestError) {
      notify(
        requestError instanceof Error
          ? requestError.message
          : "The planning cycle failed.",
      );
    } finally {
      setRunning(false);
    }
  };

  const analyzeReport = async (text: string, filename: string) =>
    await createApi(apiUrl).analyzeReport(text, filename);

  const confirmReport = async (analysisId: string) => {
    const data = await createApi(apiUrl).confirmReport(analysisId);
    setWorkspace(data);
    setLastUpdate(null);
    setReportOpen(false);
    navigate("overview");
    notify("Five-day operation plan confirmed and activated.");
  };

  const submitMessage = async (
    content: string,
    facts?: Record<string, unknown>,
  ) => {
    if (busy) return null;
    setBusy(true);
    try {
      const result = await createApi(apiUrl).processMessage(content, facts);
      setLastUpdate(result);
      setSelectedMessage(result.message.id);
      await refresh();
      return result;
    } catch (requestError) {
      notify(
        requestError instanceof Error
          ? requestError.message
          : "The field message could not be processed.",
      );
      return null;
    } finally {
      setBusy(false);
    }
  };

  return (
    <Context.Provider
      value={{
        workspace,
        page,
        navigate,
        collapsed,
        setCollapsed,
        mobileOpen,
        setMobileOpen,
        loading,
        error,
        refresh,
        connect,
        apiUrl,
        health,
        toast,
        notify,
        running,
        runPlanning,
        updateOpen,
        setUpdateOpen,
        reportOpen,
        setReportOpen,
        settingsOpen,
        setSettingsOpen,
        analyzeReport,
        confirmReport,
        submitMessage,
        busy,
        lastUpdate,
        setLastUpdate,
        compact,
        setCompact,
        selectedMessage,
        setSelectedMessage,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(Context);
  if (!context) throw new Error("WorkspaceProvider is required");
  return context;
}
