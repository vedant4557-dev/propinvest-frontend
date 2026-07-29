"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "₹0",
    period: "forever",
    color: "slate",
    highlight: false,
    features: [
      "5 property analyses / month",
      "10 saved deals",
      "Monte Carlo simulation",
      "India tax analysis (S24(b), LTCG)",
      "Deal scoring & risk assessment",
      "PDF export",
    ],
    missing: [
      "Unlimited analyses",
      "50 saved deals",
      "Priority support",
    ],
    cta: "Current plan",
    ctaDisabled: true,
  },
  {
    id: "pro",
    name: "Pro",
    price: "₹499",
    period: "/ month",
    color: "primary",
    highlight: true,
    features: [
      "Unlimited property analyses",
      "50 saved deals",
      "Monte Carlo simulation",
      "India tax analysis (S24(b), LTCG)",
      "Deal scoring & risk assessment",
      "PDF export",
      "Portfolio analysis (up to 10 properties)",
      "Priority email support",
    ],
    missing: [],
    cta: "Upgrade to Pro",
    ctaDisabled: false,
  },
  {
    id: "advisor",
    name: "Advisor",
    price: "₹2,499",
    period: "/ month",
    color: "indigo",
    highlight: false,
    features: [
      "Everything in Pro",
      "Unlimited saved deals",
      "White-label PDF with your branding",
      "Multi-client deal management",
      "Client tagging & filtering",
      "Dedicated support",
    ],
    missing: [],
    cta: "Contact us",
    ctaDisabled: false,
  },
];

export default function UpgradePage() {
  const router = useRouter();
  const { profile, user } = useAuth();
  const currentPlan = profile?.plan ?? "free";

  function handleCTA(planId: string) {
    if (planId === "free") return;
    if (!user) {
      router.push("/signup");
      return;
    }
    if (planId === "advisor") {
      window.location.href = "mailto:hello@propinvest.ai?subject=Advisor Plan Enquiry";
      return;
    }
    // Pro plan — Razorpay integration goes here
    // For now: mailto until Razorpay is wired
    window.location.href =
      "mailto:hello@propinvest.ai?subject=Pro Plan - " + (user?.email ?? "");
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur px-6 py-3 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <button
            onClick={() => router.push("/")}
            className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          >
            <span>←</span>
            <div className="flex items-center gap-1.5">
              <div className="h-6 w-6 rounded-md bg-primary-600 text-white text-xs font-bold flex items-center justify-center">
                P
              </div>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                PropInvest <span className="text-primary-500">AI</span>
              </span>
            </div>
          </button>
          {!user && (
            <Link
              href="/login"
              className="text-sm font-medium text-primary-600 hover:underline"
            >
              Sign in
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12 lg:px-6">
        {/* Hero */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-900/20 dark:border-rose-800 dark:text-rose-300 mb-4">
            🔒 Free plan limit reached
          </div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-3">
            Upgrade PropInvest AI
          </h1>
          <p className="text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Professional real estate investment analysis for Indian investors.
            Cancel anytime.
          </p>
        </div>

        {/* Plans */}
        <div className="grid gap-6 md:grid-cols-3 mb-10">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`relative rounded-2xl border bg-white p-6 dark:bg-slate-800 ${
                plan.highlight
                  ? "border-primary-400 ring-2 ring-primary-400 dark:border-primary-500 dark:ring-primary-500"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              {plan.highlight && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="rounded-full bg-primary-600 px-3 py-0.5 text-xs font-bold text-white shadow">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="mb-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">
                  {plan.name}
                </h2>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black text-slate-900 dark:text-slate-100">
                    {plan.price}
                  </span>
                  <span className="text-sm text-slate-500">{plan.period}</span>
                </div>
              </div>

              <ul className="space-y-2.5 mb-8">
                {plan.features.map((f) => (
                  <li
                    key={f}
                    className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300"
                  >
                    <span className="text-emerald-500 font-bold mt-0.5 flex-shrink-0">
                      ✓
                    </span>
                    {f}
                  </li>
                ))}
                {plan.missing.map((f) => (
                  <li
                    key={f}
                    className="flex items-start gap-2 text-sm text-slate-400 line-through"
                  >
                    <span className="flex-shrink-0">✗</span>
                    {f}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleCTA(plan.id)}
                disabled={
                  plan.ctaDisabled || plan.id === currentPlan
                }
                className={`w-full rounded-xl py-2.5 text-sm font-semibold transition ${
                  plan.id === currentPlan
                    ? "bg-slate-100 text-slate-400 cursor-default dark:bg-slate-700 dark:text-slate-500"
                    : plan.highlight
                    ? "bg-primary-600 text-white hover:bg-primary-700 shadow-md"
                    : "bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                }`}
              >
                {plan.id === currentPlan ? "Current plan" : plan.cta}
              </button>
            </div>
          ))}
        </div>

        {/* FAQ */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Common Questions
          </h3>
          <div className="space-y-4 text-sm text-slate-600 dark:text-slate-400">
            <div>
              <p className="font-medium text-slate-800 dark:text-slate-200 mb-1">
                When does my free plan reset?
              </p>
              <p>
                Free plan analysis count resets on the 1st of each month. Your
                saved deals never expire.
              </p>
            </div>
            <div>
              <p className="font-medium text-slate-800 dark:text-slate-200 mb-1">
                Can I cancel anytime?
              </p>
              <p>
                Yes. Cancel before your next billing date and you won&apos;t be
                charged again.
              </p>
            </div>
            <div>
              <p className="font-medium text-slate-800 dark:text-slate-200 mb-1">
                What payment methods are accepted?
              </p>
              <p>
                UPI, Credit/Debit cards, Net Banking via Razorpay. All payments
                are secured and INR-denominated.
              </p>
            </div>
            <div>
              <p className="font-medium text-slate-800 dark:text-slate-200 mb-1">
                Do I lose my saved deals if I downgrade?
              </p>
              <p>
                No. Deals are always preserved. You just won&apos;t be able to
                save new ones above the free plan limit.
              </p>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">
          Questions?{" "}
          <a
            href="mailto:hello@propinvest.ai"
            className="text-primary-600 hover:underline"
          >
            Email us
          </a>{" "}
          · We typically respond within 24 hours.
        </p>
      </main>
    </div>
  );
}
