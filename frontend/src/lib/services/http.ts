import { API_BASE_URL } from "@/lib/env";
import { ApiError } from "./errors";

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
  signal?: AbortSignal;
}

interface ErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

const TIMEOUT_MS = 15_000;

function extractError(payload: unknown, status: number): ApiError {
  if (payload && typeof payload === "object" && "error" in payload) {
    const error = (payload as ErrorEnvelope).error;
    if (error && typeof error.message === "string") {
      return new ApiError(error.message, status, error.code ?? "api_error", error.details);
    }
  }
  if (status === 404) return new ApiError("We could not find what you were looking for.", 404, "not_found");
  if (status >= 500) {
    return new ApiError("The store service is having trouble right now. Please try again shortly.", status, "server_error");
  }
  return new ApiError("The request could not be completed. Please try again.", status, "api_error");
}

/**
 * Minimal typed fetch wrapper for the REST service layer.
 * Expects success envelopes shaped as `{ "data": ... }` and failures shaped as
 * `{ "error": { "code": "...", "message": "..." } }`. See API_CONTRACT.md.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, token, signal } = options;

  if (!API_BASE_URL) {
    throw new ApiError(
      "The store service is not configured. Set NEXT_PUBLIC_API_BASE_URL to use the live backend, or enable NEXT_PUBLIC_USE_MOCK.",
      503,
      "api_not_configured",
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener("abort", onExternalAbort, { once: true });

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      cache: "no-store",
    });

    const text = await response.text();
    let payload: unknown = null;
    if (text) {
      try {
        payload = JSON.parse(text) as unknown;
      } catch {
        if (response.ok) {
          throw new ApiError("The store service returned an unreadable response.", 502, "invalid_response");
        }
      }
    }

    if (!response.ok) {
      throw extractError(payload, response.status);
    }

    if (payload && typeof payload === "object" && "data" in payload) {
      return (payload as { data: T }).data;
    }
    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (signal?.aborted) {
      throw new ApiError("The request was cancelled.", 499, "request_cancelled");
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("The request took too long. Please try again.", 408, "timeout");
    }
    throw new ApiError(
      "We could not reach the store service. Check your connection and try again.",
      0,
      "network_error",
    );
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", onExternalAbort);
  }
}
