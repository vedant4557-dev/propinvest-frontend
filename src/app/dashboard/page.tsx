import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { DashboardClient } from "./DashboardClient";

export default async function DashboardPage() {
  const supabase = createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [dealsRes, profileRes] = await Promise.all([
    supabase
      .from("deals")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("profiles")
      .select("plan, analyses_used_this_month, full_name")
      .eq("id", user.id)
      .single(),
  ]);

  return (
    <DashboardClient
      deals={dealsRes.data ?? []}
      profile={profileRes.data}
      userEmail={user.email ?? ""}
    />
  );
}
