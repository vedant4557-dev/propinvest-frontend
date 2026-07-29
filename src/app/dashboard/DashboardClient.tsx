"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatINR, formatPercent } from "@/lib/format";
import { deleteDealFromDB, updateDealName, type DBDeal } from "@/lib/deals";
import { createClient } from "@/lib/supabase";

interface DashboardClientProps {
  deals: DBDeal[];
  profile: {
    plan: string;
    analyses_used_this_month: number;
    full_name: string | null;
  } | null;
  userEmail: string;
}

export function DashboardClient({
  deals: initialDeals,
  profile,
  userEmail,
}: DashboardClientProps) {
  const [deals, setDeals] = useState<DBDeal[]>(initialDeals);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const router = useRouter();

  const sorted = [...deals].sort((a, b) => b.irr - a.irr);

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setDeleting(id);
    const ok = await deleteDealFromDB(id);
    if (ok) {
      setDeals((prev) => prev.filter((d) => d.id !== id));
    }
    setDeleting(null);
  }

  async function handleRename(id: string) {
    const trimmed = editName.trim();
    if (!trimmed) return;
    await updateDealName(id, trimmed);
    setDeals((prev) =>
      prev.map((d) => (d.id === id ? { ...d, name: trimmed } : d))
    );
    setEditingId(null);
  }

  function handleLoad(deal: DBDeal) {
    // Pass via sessionStorage so the main page can pick it up
    sessionStorage.setItem(
      "propinvest_load_deal",
      JSON.stringify({ input: deal.input_json, result: deal.result_json })
    );
    router.push("/");
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    // refresh() before push() so the server-side auth state is cleared first
    router.refresh();
    router.push("/");
  }

  const planLabel = profile?.plan ?? "free";
  const displayName = profile?.full_name || userEmail;
  const totalPortfolioValue = deals.reduce((s, d) => s + d.property_price, 0);
  const bestIrr = sorted[0]?.irr;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur px-4 py-3 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 text-white text-sm font-bold">
              P
            </div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              PropInvest <span className="text-primary-500">AI</span>
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-sm text-slate-500 truncate max-w-[160px]">
              {displayName}
            </span>
            <span className="rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-primary-700 dark:bg-primary-900/40 dark:text-primary-300">
              {planLabel}
            </span>
            <button
              onClick={() => router.push("/")}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 transition"
            >
              ← Analyzer
            </button>
            <button
              onClick={handleSignOut}
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
        {/* Stats */}
        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: "Saved Deals", value: String(deals.length) },
            {
              label: "Analyses This Month",
              value: `${profile?.analyses_used_this_month ?? 0}/5`,
            },
            {
              label: "Best IRR",
              value: bestIrr !== undefined ? formatPercent(bestIrr) : "—",
            },
            {
              label: "Portfolio Value",
              value: deals.length ? formatINR(totalPortfolioValue) : "—",
            },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">
                {s.label}
              </p>
              <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {s.value}
              </p>
            </div>
          ))}
        </div>

        {/* Deals grid */}
        {deals.length === 0 ? (
          <div className="flex items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-white py-24 dark:border-slate-700 dark:bg-slate-800">
            <div className="text-center">
              <div className="text-5xl mb-4">🏠</div>
              <h3 className="font-semibold text-slate-700 dark:text-slate-300">
                No saved deals yet
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Analyze a property and click &ldquo;Save Deal&rdquo;
              </p>
              <button
                onClick={() => router.push("/")}
                className="mt-4 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 transition"
              >
                Start Analyzing
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                My Deals{" "}
                <span className="text-sm font-normal text-slate-500">
                  ({deals.length})
                </span>
              </h2>
              {deals.length > 1 && (
                <p className="text-xs text-slate-400">
                  Sorted by IRR — best deal first
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sorted.map((deal, idx) => {
                const isBest = idx === 0 && deals.length > 1;
                const isEditing = editingId === deal.id;
                const isDeleting = deleting === deal.id;

                return (
                  <div
                    key={deal.id}
                    className={`rounded-xl border bg-white p-4 shadow-sm dark:bg-slate-800 transition ${
                      isBest
                        ? "border-emerald-300 ring-1 ring-emerald-300 dark:border-emerald-600 dark:ring-emerald-600"
                        : "border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    {isBest && (
                      <div className="mb-2 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                        ⭐ Best IRR
                      </div>
                    )}

                    {/* Name / Edit */}
                    {isEditing ? (
                      <div className="flex gap-2 mb-2">
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) =>
                            e.key === "Enter" && handleRename(deal.id)
                          }
                          className="flex-1 rounded border border-slate-200 px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
                          autoFocus
                        />
                        <button
                          onClick={() => handleRename(deal.id)}
                          className="rounded bg-primary-600 px-2 py-1 text-xs font-medium text-white hover:bg-primary-700"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="rounded border border-slate-200 px-2 py-1 text-xs dark:border-slate-600 dark:text-slate-300"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2 mb-0.5">
                        <h3 className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {deal.name}
                        </h3>
                        <button
                          onClick={() => {
                            setEditingId(deal.id);
                            setEditName(deal.name);
                          }}
                          className="shrink-0 text-slate-300 hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-400 transition"
                          title="Rename"
                        >
                          ✏️
                        </button>
                      </div>
                    )}

                    {deal.city && (
                      <p className="text-xs text-slate-500 mb-0.5">{deal.city}</p>
                    )}
                    <p className="text-xs text-slate-400 mb-3">
                      {new Date(deal.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>

                    {/* Metrics grid */}
                    <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm mb-4">
                      <Metric label="Price" value={formatINR(deal.property_price)} />
                      <Metric
                        label="IRR"
                        value={formatPercent(deal.irr)}
                        positive={deal.irr >= 7}
                      />
                      <Metric
                        label="Net Yield"
                        value={formatPercent(deal.net_yield)}
                        positive={deal.net_yield >= 3}
                      />
                      <Metric
                        label="DSCR"
                        value={`${deal.dscr.toFixed(2)}x`}
                        positive={deal.dscr >= 1}
                      />
                      <Metric
                        label="Cash Flow"
                        value={formatINR(deal.annual_cash_flow)}
                        positive={deal.annual_cash_flow >= 0}
                      />
                      {deal.deal_score != null && (
                        <Metric
                          label="Deal Score"
                          value={`${deal.deal_score.toFixed(0)}/100`}
                        />
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleLoad(deal)}
                        className="flex-1 rounded-lg bg-primary-600 py-1.5 text-xs font-medium text-white hover:bg-primary-700 transition"
                      >
                        Load
                      </button>
                      <button
                        onClick={() => handleDelete(deal.id, deal.name)}
                        disabled={isDeleting}
                        className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-40 dark:border-rose-800/60 dark:text-rose-400 dark:hover:bg-rose-900/20 transition"
                      >
                        {isDeleting ? "…" : "Delete"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function Metric({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive?: boolean;
}) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p
        className={`font-medium ${
          positive === true
            ? "text-emerald-600 dark:text-emerald-400"
            : positive === false
            ? "text-rose-600 dark:text-rose-400"
            : "text-slate-700 dark:text-slate-300"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
