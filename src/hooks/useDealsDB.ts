"use client";

import { useState, useEffect, useCallback } from "react";
import type { InvestmentInput, AnalyzeInvestmentResponse } from "@/types/investment";
import {
  DBDeal,
  saveDealtoDB,
  fetchDealsFromDB,
  deleteDealFromDB,
  updateDealName,
} from "@/lib/deals";
import { useAuth } from "@/components/AuthProvider";

export function useDealsDB() {
  const { user } = useAuth();
  // M-7 FIX: depend on user?.id string, not the user object reference.
  // Supabase token refresh creates a new user object every hour, which would
  // otherwise cause needless DB fetches.
  const userId = user?.id ?? null;

  const [deals, setDeals] = useState<DBDeal[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDeals = useCallback(async () => {
    if (!userId) {
      setDeals([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchDealsFromDB();
      setDeals(data);
    } catch (e) {
      setError("Failed to load deals");
      console.error("[useDealsDB] load error:", e);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadDeals();
  }, [loadDeals]);

  const save = useCallback(
    async (
      input: InvestmentInput,
      result: AnalyzeInvestmentResponse,
      name?: string
    ): Promise<string | null> => {
      const dealName =
        name ||
        input.property_name?.trim() ||
        `Deal – ${new Date().toLocaleDateString("en-IN")}`;

      try {
        const saved = await saveDealtoDB(input, result, dealName);
        if (saved) await loadDeals();
        return saved?.id ?? null;
      } catch (e) {
        console.error("[useDealsDB] save error:", e);
        return null;
      }
    },
    [loadDeals]
  );

  const remove = useCallback(async (id: string) => {
    try {
      const ok = await deleteDealFromDB(id);
      if (ok) setDeals((prev) => prev.filter((d) => d.id !== id));
    } catch (e) {
      console.error("[useDealsDB] remove error:", e);
    }
  }, []);

  const rename = useCallback(async (id: string, name: string) => {
    try {
      const ok = await updateDealName(id, name);
      if (ok) {
        setDeals((prev) => prev.map((d) => (d.id === id ? { ...d, name } : d)));
      }
    } catch (e) {
      console.error("[useDealsDB] rename error:", e);
    }
  }, []);

  return { deals, isLoading, error, save, remove, rename, reload: loadDeals };
}
