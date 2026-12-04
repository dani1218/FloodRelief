import type {
  Workspace,
  Plan,
  UpdateResult,
  Area,
  ReportAnalysis,
} from "./types";
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export interface BackendHealth {
  status: string;
  modelConfigured: boolean;
  model: string | null;
  provider?: string | null;
  storage: string;
}
export interface ReliefApi {
  getHealth(): Promise<BackendHealth>;
  getWorkspace(): Promise<Workspace | null>;
  getPlan(): Promise<Plan>;
  getTokens(): Promise<import("./types").TokenUsage>;
  getModule(area: Area): Promise<unknown>;
  getMessages(): Promise<Workspace["messages"]>;
  getTrace(): Promise<Pick<Workspace, "modelCalls" | "decisions">>;
  getValidation(): Promise<Workspace["checks"]>;
  runPlan(): Promise<Workspace>;
  processMessage(
    content: string,
    structuredFacts?: Record<string, unknown>,
  ): Promise<UpdateResult>;
  analyzeReport(reportText: string, filename: string): Promise<ReportAnalysis>;
  confirmReport(analysisId: string): Promise<Workspace>;
}
export function createApi(baseUrl: string): ReliefApi {
  const request = async <T>(
    path: string,
    options?: RequestInit,
  ): Promise<T> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
        ...options,
        signal: controller.signal,
        headers: { "Content-Type": "application/json", ...options?.headers },
      });
      if (response.status === 204) return null as T;
      const body = await response.json().catch(() => {
        throw new ApiError(
          "The server returned an invalid JSON response.",
          response.status,
        );
      });
      if (!response.ok) {
        const detail =
          typeof body?.detail === "string"
            ? body.detail
            : body?.detail?.message ||
              JSON.stringify(body?.detail) ||
              `Request failed (${response.status})`;
        throw new ApiError(detail, response.status);
      }
      return body as T;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        error instanceof Error && error.name === "AbortError"
          ? "The backend timed out. Please retry."
          : "Unable to reach the planning backend. Check the connection in Settings.",
        0,
      );
    } finally {
      clearTimeout(timer);
    }
  };
  return {
    getWorkspace: () => request("/workspace"),
    getHealth: () => request("/health"),
    getTokens: () => request("/tokens"),
    getPlan: () => request("/plan"),
    getModule: (area) => request(`/modules/${area}`),
    getMessages: () => request("/messages"),
    getTrace: () => request("/traces"),
    getValidation: () => request("/validation"),
    runPlan: () => request("/plan/run", { method: "POST" }),
    processMessage: (content, structuredFacts) =>
      request("/updates", {
        method: "POST",
        body: JSON.stringify({ content, structured_facts: structuredFacts }),
      }),
    analyzeReport: (reportText, filename) =>
      request("/reports/analyze", {
        method: "POST",
        body: JSON.stringify({ reportText, filename }),
      }),
    confirmReport: (analysisId) =>
      request("/reports/confirm", {
        method: "POST",
        body: JSON.stringify({ analysisId }),
      }),
  };
}
export const api = createApi(import.meta.env.VITE_API_URL || "/api");
export function tokenSummary(calls: Workspace["modelCalls"]) {
  const known = calls.filter((c) => c.totalTokens !== null);
  return {
    input: known.reduce((s, c) => s + (c.inputTokens || 0), 0),
    output: known.reduce((s, c) => s + (c.outputTokens || 0), 0),
    total: known.reduce((s, c) => s + (c.totalTokens || 0), 0),
    initial: known
      .filter((c) => c.phase === "initial")
      .reduce((s, c) => s + (c.totalTokens || 0), 0),
    updates: known
      .filter((c) => c.phase !== "initial")
      .reduce((s, c) => s + (c.totalTokens || 0), 0),
    unreportedCalls: calls.length - known.length,
  };
}
