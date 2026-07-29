"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { InputForm } from "@/components/InputForm";
import { PortfolioForm } from "@/components/PortfolioForm";
import { SavedDealsPanel } from "@/components/SavedDealsPanel";
import { KPICards } from "@/components/KPICards";
import { RiskBadge } from "@/components/RiskBadge";
import { AISummary } from "@/components/AISummary";
import { CashFlowChart } from "@/components/CashFlowChart";
import { PropertyGrowthChart } from "@/components/PropertyGrowthChart";
import { MonteCarloCard } from "@/components/MonteCarloCard";
import { IRRDistributionChart } from "@/components/IRRDistributionChart";
import { ScenarioOutcomeChart } from "@/components/ScenarioOutcomeChart";
import { ProbabilityGauge } from "@/components/ProbabilityGauge";
import { SensitivityTable } from "@/components/SensitivityTable";
import { TaxAnalysisCard } from "@/components/TaxAnalysisCard";
import { DealScoreBadge } from "@/components/DealScoreBadge";
import { NegotiationCard } from "@/components/NegotiationCard";
import { RedFlagsList } from "@/components/RedFlagsList";
import { FairValueChart } from "@/components/FairValueChart";
import { StressTestCard } from "@/components/StressTestCard";
import { CashFlowTimeline } from "@/components/CashFlowTimeline";
import { PortfolioDashboard } from "@/components/PortfolioDashboard";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ExportPDF } from "@/components/ExportPDF";
import { UsageBanner } from "@/components/UsageBanner";
import { analyzeInvestment, analyzePortfolio } from "@/lib/api";
import { useDealsDB } from "@/hooks/useDealsDB";
import { useAuth } from "@/components/AuthProvider";
import type {
  InvestmentInput,
  AnalyzeInvestmentResponse,
  AnalyzePortfolioResponse,
} from "@/types/investment";

type Mode = "single" | "portfolio" | "saved";
type Tab = "overview" | "simulation" | "tax" | "deal" | "ai";

const TABS: { id: Tab; label: string; short: string }[] = [
  { id: "overview",   label: "Overview",      short: "📊" },
  { id: "simulation", label: "Simulation",    short: "🎲" },
  { id: "deal",       label: "Deal Analysis", short: "🏠" },
  { id: "tax",        label: "Tax & Returns", short: "📋" },
  { id: "ai",         label: "AI Insights",   short: "🤖" },
];

export default function Home() {
  const router = useRouter();
  const { user, signOut, canAnalyze, refreshProfile } = useAuth();
  const { deals, save, remove } = useDealsDB();

  const [mode, setMode]                       = useState<Mode>("single");
  const [activeTab, setActiveTab]             = useState<Tab>("overview");
  const [result, setResult]                   = useState<AnalyzeInvestmentResponse | null>(null);
  const [portfolioResult, setPortfolioResult] = useState<AnalyzePortfolioResponse | null>(null);
  const [loading, setLoading]                 = useState(false);
  const [error, setError]                     = useState<string | null>(null);
  const [inputs, setInputs]                   = useState<InvestmentInput | null>(null);
  const [saveSuccess, setSaveSuccess]         = useState(false);
  const [showLimitModal, setShowLimitModal]   = useState(false);
  const reportRef                             = useRef<HTMLDivElement | null>(null);

  // Pick up a deal loaded from the dashboard
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("propinvest_load_deal");
      if (stored) {
        const { input, result } = JSON.parse(stored);
        setInputs(input);
        setResult(result);
        setMode("single");
        setActiveTab("overview");
        sessionStorage.removeItem("propinvest_load_deal");
      }
    } catch {
      // ignore malformed data
    }
  }, []);

  const handleAnalyze = async (input: InvestmentInput) => {
    // Enforce free-plan limit on the frontend (backend enforces too)
    if (user && !canAnalyze) {
      setShowLimitModal(true);
      return;
    }

    setLoading(true);
    setError(null);
    setPortfolioResult(null);
    setInputs(input);
    setActiveTab("overview");

    try {
      const data = await analyzeInvestment(input);
      setResult(data);
      // Refresh usage count in the banner
      if (user) await refreshProfile();
    } catch (e) {
      if (e instanceof Error && e.message.includes("limit reached")) {
        setShowLimitModal(true);
      } else {
        setError(e instanceof Error ? e.message : "Analysis failed");
      }
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handlePortfolioAnalyze = async (investments: InvestmentInput[]) => {
    if (user && !canAnalyze) {
      setShowLimitModal(true);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await analyzePortfolio({ investments });
      setPortfolioResult(data);
      if (user) await refreshProfile();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Portfolio analysis failed");
      setPortfolioResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!result || !inputs) return;

    if (!user) {
      router.push("/signup");
      return;
    }

    await save(inputs, result);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleLoadDeal = (input: InvestmentInput, res: AnalyzeInvestmentResponse) => {
    setInputs(input);
    setResult(res);
    setMode("single");
    setActiveTab("overview");
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    if (m === "single") setPortfolioResult(null);
    else if (m === "portfolio") { setResult(null); setInputs(null); }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Limit modal */}
      {showLimitModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="limit-modal-title"
          onClick={(e) => { if (e.target === e.currentTarget) setShowLimitModal(false); }}
          onKeyDown={(e) => { if (e.key === "Escape") setShowLimitModal(false); }}
          tabIndex={-1}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-800">
            <div className="text-center mb-4">
              <div className="text-4xl mb-2">🔒</div>
              <h3 id="limit-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Free plan limit reached
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                You&apos;ve used all 5 free analyses this month.
                Upgrade to Pro for unlimited analyses.
              </p>
            </div>
            <div className="space-y-2">
              <button
                onClick={() => { setShowLimitModal(false); router.push("/upgrade"); }}
                className="w-full rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 transition"
              >
                Upgrade to Pro — ₹499/mo
              </button>
              <button
                onClick={() => setShowLimitModal(false)}
                className="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 transition"
              >
                Maybe later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur px-6 py-3 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 text-white text-sm font-bold">
              P
            </div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              PropInvest <span className="text-primary-500">AI</span>
              <span className="ml-2 rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-700 dark:bg-primary-900/40 dark:text-primary-300">
                V3
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {/* Mode switcher */}
            <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
              {(["single", "portfolio", "saved"] as Mode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => switchMode(m)}
                  className={`px-3 py-1.5 text-xs font-medium capitalize transition ${
                    mode === m
                      ? "bg-primary-600 text-white dark:bg-primary-500"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  }`}
                >
                  {m === "saved"
                    ? user
                      ? `Saved (${deals.length})`
                      : "Saved"
                    : m.charAt(0).toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>

            {result && mode === "single" && (
              <>
                <button
                  onClick={handleSave}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    saveSuccess
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {saveSuccess ? "✓ Saved" : user ? "Save Deal" : "Sign up to Save"}
                </button>
                <ExportPDF result={result} reportRef={reportRef} />
              </>
            )}

            {/* Auth buttons */}
            {user ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => router.push("/dashboard")}
                  className="hidden sm:block rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 transition"
                >
                  Dashboard
                </button>
                <button
                  onClick={signOut}
                  className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <button
                onClick={() => router.push("/login")}
                className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 transition"
              >
                Sign In
              </button>
            )}

            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 lg:px-6">
        {/* Usage banner — shown when relevant */}
        <div className="mb-4">
          <UsageBanner />
        </div>

        {mode === "saved" ? (
          <SavedDealsPanel deals={deals} onLoad={handleLoadDeal} onRemove={remove} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-5">
            {/* Input sidebar */}
            <div className="lg:col-span-2">
              <div className="sticky top-20 rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-700">
                  <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                    {mode === "single" ? "Investment Parameters" : "Portfolio Properties"}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    India market defaults applied
                  </p>
                </div>
                <div className="p-5">
                  {mode === "single" ? (
                    <InputForm
                      onAnalyze={handleAnalyze}
                      isLoading={loading}
                      initialValues={inputs ?? undefined}
                    />
                  ) : (
                    <PortfolioForm
                      onAnalyze={handlePortfolioAnalyze}
                      isLoading={loading}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Results panel */}
            <div className="lg:col-span-3">
              {error && (
                <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-900/20 dark:text-rose-200">
                  {error}
                </div>
              )}

              {loading && <LoadingState />}

              {!loading && mode === "single" && result && inputs && (
                <SingleResultView
                  result={result}
                  inputs={inputs}
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  reportRef={reportRef}
                />
              )}

              {!loading && mode === "portfolio" && portfolioResult && (
                <PortfolioResultView data={portfolioResult} />
              )}

              {!loading && !result && !portfolioResult && !error && (
                <EmptyState mode={mode} />
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// ─── Sub-views ────────────────────────────────────────────────────────────────

function SingleResultView({
  result, inputs, activeTab, onTabChange, reportRef,
}: {
  result: AnalyzeInvestmentResponse;
  inputs: InvestmentInput;
  activeTab: Tab;
  onTabChange: (t: Tab) => void;
  reportRef: React.RefObject<HTMLDivElement>;
}) {
  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800 overflow-x-auto no-scrollbar">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => onTabChange(t.id)}
            className={`flex-shrink-0 flex-1 min-w-[60px] rounded-lg py-2 px-1 text-xs font-medium transition ${
              activeTab === t.id
                ? "bg-primary-600 text-white shadow-sm dark:bg-primary-500"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700/50"
            }`}
          >
            <span className="hidden sm:inline">{t.label}</span>
            <span className="sm:hidden">{t.short}</span>
          </button>
        ))}
      </div>

      <div ref={reportRef} className="space-y-4">
        {activeTab === "overview"   && <OverviewTab result={result} inputs={inputs} />}
        {activeTab === "simulation" && <SimulationTab result={result} inputs={inputs} />}
        {activeTab === "deal"       && <DealTab result={result} inputs={inputs} />}
        {activeTab === "tax"        && <TaxTab result={result} />}
        {activeTab === "ai"         && <AITab result={result} />}
      </div>
    </div>
  );
}

function OverviewTab({ result, inputs }: { result: AnalyzeInvestmentResponse; inputs: InvestmentInput }) {
  return (
    <div className="space-y-4">
      <KPICards metrics={result.metrics} taxAnalysis={result.tax_analysis} />
      <RiskBadge risk={result.risk} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">Annual Cash Flow</h3>
          <CashFlowChart
            annualCashFlow={result.metrics.annual_cash_flow}
            emi={result.metrics.emi}
            annualRent={result.metrics.annual_rental_income}
            annualMaintenance={inputs.annual_maintenance_cost}
          />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">Property Growth</h3>
          <PropertyGrowthChart
            purchasePrice={inputs.property_purchase_price}
            futureValue={result.metrics.future_property_value}
            holdingPeriodYears={inputs.holding_period_years}
            appreciationRate={inputs.expected_annual_appreciation}
          />
        </div>
      </div>
      {result.cash_flow_timeline.length > 0 && (
        <CashFlowTimeline data={result.cash_flow_timeline} />
      )}
    </div>
  );
}

function SimulationTab({ result }: { result: AnalyzeInvestmentResponse; inputs: InvestmentInput }) {
  return (
    <div className="space-y-4">
      {result.monte_carlo && (
        <>
          <MonteCarloCard data={result.monte_carlo} />
          <div className="grid gap-4 sm:grid-cols-2">
            <IRRDistributionChart data={result.monte_carlo} />
            <ScenarioOutcomeChart data={result.monte_carlo} />
          </div>
          <div className="flex justify-around rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
            <ProbabilityGauge value={result.monte_carlo.probability_beating_fd} label="Beats 7% FD" subtitle="probability" />
            <ProbabilityGauge value={result.monte_carlo.probability_negative_cashflow} label="Negative CF" subtitle="probability" />
          </div>
        </>
      )}
      {result.sensitivity && <SensitivityTable data={result.sensitivity} />}
      {result.stress_test  && <StressTestCard data={result.stress_test} />}
    </div>
  );
}

function DealTab({ result, inputs }: { result: AnalyzeInvestmentResponse; inputs: InvestmentInput }) {
  return (
    <div className="space-y-4">
      {result.deal_analysis && (
        <>
          <DealScoreBadge deal={result.deal_analysis} />
          <FairValueChart deal={result.deal_analysis} askingPrice={inputs.property_purchase_price} />
          <NegotiationCard deal={result.deal_analysis} />
          <RedFlagsList flags={result.deal_analysis.red_flags} greenFlags={result.deal_analysis.green_flags} />
        </>
      )}
    </div>
  );
}

function TaxTab({ result }: { result: AnalyzeInvestmentResponse }) {
  return (
    <div className="space-y-4">
      {result.tax_analysis && <TaxAnalysisCard data={result.tax_analysis} />}
    </div>
  );
}

function AITab({ result }: { result: AnalyzeInvestmentResponse }) {
  return (
    <div className="space-y-4">
      <AISummary analysis={result.ai_analysis} />
    </div>
  );
}

function PortfolioResultView({ data }: { data: AnalyzePortfolioResponse }) {
  return <PortfolioDashboard data={data} />;
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-32 dark:border-slate-700 dark:bg-slate-800">
      <div className="text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600 dark:border-primary-800 dark:border-t-primary-400" />
        <p className="mt-4 font-medium text-slate-700 dark:text-slate-300">
          Analyzing investment…
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Running Monte Carlo &amp; AI analysis
        </p>
      </div>
    </div>
  );
}

function EmptyState({ mode }: { mode: Mode }) {
  return (
    <div className="flex items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-white py-24 dark:border-slate-700 dark:bg-slate-800">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 dark:bg-primary-900/30">
          <span className="text-3xl">🏠</span>
        </div>
        <h3 className="font-semibold text-slate-800 dark:text-slate-200">
          {mode === "single"
            ? "Enter property details to begin"
            : "Add properties to analyze portfolio"}
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Full analysis with AI insights, Monte Carlo &amp; India tax treatment
        </p>
      </div>
    </div>
  );
}
