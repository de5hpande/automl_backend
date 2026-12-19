import { env } from "../config/env";
import { AppError } from "../utils/AppError";

// ---------- Shapes the AI server sends back ----------

export type AiSessionStatus = "new" | "idle" | "waiting_approval";

export interface AiMessage {
  role: string; // "human" or "ai"
  content: unknown; // usually text
}

// GET /sessions/{id}: everything the UI needs to redraw a project
export interface AiSessionView {
  session_id: string;
  status: AiSessionStatus;
  dataset_name: string | null;
  dataset: Record<string, unknown> | null; // current dataset version
  history: Record<string, unknown>[]; // approved versions, oldest first
  profile: Record<string, unknown> | null; // profile card data
  pending: Record<string, unknown> | null; // proposal waiting for approval
  messages: AiMessage[];
}

// GET /sessions/{id}/dataset: a preview of the current data
export interface AiDatasetPreview {
  version: number;
  row_count: number;
  columns: string[];
  rows: unknown[][]; // one inner array per row
}

// ---------- Errors ----------

const AI_TIMEOUT_MS = 30_000; // normal JSON calls
const AI_STREAM_TIMEOUT_MS = 10 * 60_000; // streams: sandbox code can run for minutes

// Reads the message out of an AI error body: {code, message} from our AI code,
// or {detail} from FastAPI itself (bad token, invalid body)
const readErrorMessage = (body: unknown): string | null => {
  if (typeof body !== "object" || body === null) return null;
  if ("message" in body && typeof body.message === "string") return body.message;
  if ("detail" in body && typeof body.detail === "string") return body.detail;
  return null;
};

// Turns an AI error response into an AppError with the right status for OUR users
const toAppError = (status: number, body: unknown): AppError => {
  const message = readErrorMessage(body) ?? "The AI service returned an error";

  if (status === 400 || status === 404 || status === 409) {
    return new AppError(message, status); // the user's fault or state: pass it on
  }
  if (status === 422) {
    return new AppError(message, 400); // invalid request body
  }
  if (status === 401 || status === 403) {
    console.error("AI server rejected our token: check AI_BACKEND_API_KEY");
    return new AppError("The AI service is not available right now", 503);
  }
  console.error(`AI server error ${status}:`, body);
  return new AppError("The AI service had a problem. Please try again", 502);
};

// ---------- Talking to the AI server ----------

const aiHeaders = (): Record<string, string> => ({
  "Content-Type": "application/json",
  "X-Internal-Token": env.AI_BACKEND_API_KEY,
});

// Calls the AI server and returns its JSON as type T.
// Network problems and AI errors become AppErrors, so callers only handle the happy path.
const aiRequest = async <T>(
  path: string,
  init: RequestInit = {},
  timeoutMs: number = AI_TIMEOUT_MS
): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(env.AI_BACKEND_URL + path, {
      ...init,
      headers: { ...aiHeaders(), ...init.headers },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    // The server is down, the URL is wrong, or it took too long
    console.error("AI server unreachable:", err instanceof Error ? err.message : err);
    throw new AppError("The AI service is not available right now", 503);
  }

  if (response.status === 204) {
    return undefined as T; // "No Content" (e.g. after DELETE)
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw toAppError(response.status, body);
  }
  return body as T;
};

// Starts a streaming AI call (chat / approve) and returns the open SSE stream.
// Errors BEFORE streaming (e.g. 409 "approval pending") are thrown as AppErrors, like aiRequest.
const openAiStream = async (path: string, body: object): Promise<ReadableStream<Uint8Array>> => {
  let response: Response;
  try {
    response = await fetch(env.AI_BACKEND_URL + path, {
      method: "POST",
      headers: aiHeaders(),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(AI_STREAM_TIMEOUT_MS),
    });
  } catch (err) {
    console.error("AI server unreachable:", err instanceof Error ? err.message : err);
    throw new AppError("The AI service is not available right now", 503);
  }

  if (!response.ok) {
    const errorBody: unknown = await response.json().catch(() => null);
    throw toAppError(response.status, errorBody);
  }
  if (!response.body) {
    throw new AppError("The AI service sent an empty response", 502);
  }
  return response.body;
};

// ---------- What the rest of the app uses ----------

export const isAiServerUp = async (): Promise<boolean> => {
  try {
    await aiRequest<{ status: string }>("/health", {}, 3_000); // short: /health must answer fast
    return true;
  } catch {
    return false;
  }
};

// Returns null for a project that has no AI session yet (nothing uploaded)
export const getSessionView = async (sessionId: string): Promise<AiSessionView | null> => {
  try {
    return await aiRequest<AiSessionView>(`/sessions/${sessionId}`);
  } catch (err) {
    if (err instanceof AppError && err.statusCode === 404) {
      return null;
    }
    throw err;
  }
};

export const getDatasetPreview = async (
  sessionId: string,
  limit: number
): Promise<AiDatasetPreview> => {
  try {
    return await aiRequest<AiDatasetPreview>(`/sessions/${sessionId}/dataset?limit=${limit}`);
  } catch (err) {
    if (err instanceof AppError && err.statusCode === 404) {
      throw new AppError("Upload a CSV file first", 409); // no AI session yet
    }
    throw err;
  }
};

// The body of POST /sessions/{id}/approve (the AI server's ReviewDecision)
export interface AiReviewDecision {
  action: "approve" | "reject" | "edit";
  steps?: Record<string, unknown>[]; // edit a cleaning plan: the new steps
  code?: string; // edit sandbox code
  feedback?: string;
}

export const streamChat = async (
  sessionId: string,
  message: string
): Promise<ReadableStream<Uint8Array>> => {
  return openAiStream(`/sessions/${sessionId}/chat`, { message });
};

export const streamApprove = async (
  sessionId: string,
  decision: AiReviewDecision
): Promise<ReadableStream<Uint8Array>> => {
  return openAiStream(`/sessions/${sessionId}/approve`, decision);
};

// Deletes the AI session (chat history, dataset versions). A missing session is fine.
export const deleteSession = async (sessionId: string): Promise<void> => {
  try {
    await aiRequest<void>(`/sessions/${sessionId}`, { method: "DELETE" });
  } catch (err) {
    if (err instanceof AppError && err.statusCode === 404) {
      return; // nothing was ever uploaded: nothing to delete
    }
    throw err;
  }
};
