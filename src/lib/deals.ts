import type { InvestmentInput, AnalyzeInvestmentResponse } from "@/types/investment";
import { createClient } from "./supabase";

export interface DBDeal {
  id: string;
  user_id: string;
  name: string;
  city: string | null;
  property_price: number;
  irr: number;
  deal_score: number | null;
  net_yield: number;
  dscr: number;
  annual_cash_flow: number;
  input_json: InvestmentInput;
  result_json: AnalyzeInvestmentResponse;
  created_at: string;
  updated_at: string;
}

export async function saveDealtoDB(
  input: InvestmentInput,
  result: AnalyzeInvestmentResponse,
  name: string
): Promise<{ id: string } | null> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("deals")
    .insert({
      user_id: user.id,
      name: name.trim().slice(0, 200),
      city: input.city ? input.city.trim().slice(0, 100) : null,
      property_price: input.property_purchase_price,
      irr: result.metrics.irr,
      deal_score: result.deal_analysis?.deal_score ?? null,
      net_yield: result.metrics.net_rental_yield,
      dscr: result.metrics.dscr,
      annual_cash_flow: result.metrics.annual_cash_flow,
      input_json: input,
      result_json: result,
    })
    .select("id")
    .single();

  if (error) {
    console.error("[deals] save error:", error.message);
    return null;
  }

  return data as { id: string };
}

export async function fetchDealsFromDB(): Promise<DBDeal[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("deals")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("[deals] fetch error:", error.message);
    return [];
  }

  return (data ?? []) as DBDeal[];
}

export async function deleteDealFromDB(id: string): Promise<boolean> {
  const supabase = createClient();
  // H-12: RLS enforces ownership at DB, but also filter by user_id client-side
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { error } = await supabase
    .from("deals")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    console.error("[deals] delete error:", error.message);
    return false;
  }
  return true;
}

export async function updateDealName(id: string, name: string): Promise<boolean> {
  const supabase = createClient();
  // H-13: Include user_id filter for defense in depth
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { error } = await supabase
    .from("deals")
    .update({ name: name.trim().slice(0, 200), updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);

  return !error;
}
