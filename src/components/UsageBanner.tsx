"use client";

import { useAuth } from "./AuthProvider";
import { useRouter } from "next/navigation";

export function UsageBanner() {
  const { user, profile, analysesRemaining, analysesLimit, canAnalyze } = useAuth();
  const router = useRouter();

  // ── Anonymous user: nudge to sign up ──────────────────────────────────────
  if (!user) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 dark:border-amber-800/60 dark:bg-amber-900/20">
        <p className="text-sm text-amber-800 dark:text-amber-200">
          🔓 Analyses aren&apos;t saved.{" "}
          <button
            onClick={() => router.push("/signup")}
            className="font-semibold underline underline-offset-2 hover:no-underline"
          >
            Sign up free
          </button>{" "}
          to save deals and track your portfolio — no credit card needed.
        </p>
      </div>
    );
  }

  // ── Free plan with some usage ──────────────────────────────────────────────
  if (profile?.plan === "free") {
    const used = profile.analyses_used_this_month;
    if (used === 0) return null; // nothing to show yet

    const pct = Math.min(100, (used / analysesLimit) * 100);
    const exhausted = !canAnalyze;

    return (
      <div
        className={`rounded-lg border px-4 py-3 ${
          exhausted
            ? "border-rose-200 bg-rose-50 dark:border-rose-800/60 dark:bg-rose-900/20"
            : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800"
        }`}
      >
        <div className="flex items-center gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1.5">
              <span
                className={`text-sm font-medium ${
                  exhausted
                    ? "text-rose-700 dark:text-rose-300"
                    : "text-slate-700 dark:text-slate-300"
                }`}
              >
                {exhausted
                  ? "Free plan limit reached"
                  : `${isFinite(analysesRemaining) ? analysesRemaining : "∞"} of ${isFinite(analysesLimit) ? analysesLimit : "∞"} free analyses remaining`}
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                {used}/{isFinite(analysesLimit) ? analysesLimit : "∞"}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  pct >= 100
                    ? "bg-rose-500"
                    : pct >= 80
                    ? "bg-amber-500"
                    : "bg-emerald-500"
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {exhausted && (
            <button
              onClick={() => router.push("/upgrade")}
              className="shrink-0 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 transition"
            >
              Upgrade — ₹499/mo
            </button>
          )}
        </div>
      </div>
    );
  }

  // ── Paid plan: show nothing ────────────────────────────────────────────────
  return null;
}
