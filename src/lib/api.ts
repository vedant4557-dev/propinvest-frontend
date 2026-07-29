import type {
  InvestmentInput,
  AnalyzeInvestmentResponse,
  AnalyzePortfolioRequest,
  AnalyzePortfolioResponse,
} from "@/types/investment";
import { createClient } from "./supabase";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://propinvest-ai-production.up.railway.app";

// M-10: Reasonable timeout — Monte Carlo takes ~2s, AI call up to 15s
const REQUEST_TIMEOUT_MS = 30_000;

async function getAuthToken(): Promise<string | null> {
  try {
    const supabase = createClient();
    // Use getSession() for the token — it auto-refreshes if needed.
    // getUser() would make a network call on every analysis which is wasteful.
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  } catch {
    return null;
  }
}

async function apiFetch<T>(endpoint: string, body: unknown): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const token = await getAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // M-10: AbortController for request timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_URL}${endpoint}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      let message = `Server error (${res.status})`;
      try {
        const err = await res.json();
        if (err?.detail) {
          message = typeof err.detail === "string" ? err.detail : message;
        }
      } catch { /* keep status message */ }
      throw new Error(message);
    }

    return res.json() as Promise<T>;
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") {
      throw new Error("Request timed out. The analysis is taking too long — please try again.");
    }
    throw e;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function analyzeInvestment(
  data: InvestmentInput
): Promise<AnalyzeInvestmentResponse> {
  return apiFetch<AnalyzeInvestmentResponse>("/analyze-investment", data);
}

export function analyzePortfolio(
  data: AnalyzePortfolioRequest
): Promise<AnalyzePortfolioResponse> {
  return apiFetch<AnalyzePortfolioResponse>("/analyze-portfolio", data);
}
