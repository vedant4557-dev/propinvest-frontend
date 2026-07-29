/**
 * @deprecated Use useDealsDB from "@/hooks/useDealsDB" instead.
 * This hook stored deals in localStorage (max 20, lost on browser wipe).
 * useDealsDB persists deals to Supabase with full user auth.
 *
 * Kept for reference only — not imported anywhere in the current codebase.
 */
export { useDealsDB as useDeals } from "./useDealsDB";
