"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase";

export type Plan = "free" | "pro" | "advisor";

export interface Profile {
  plan: Plan;
  analyses_used_this_month: number;
  analyses_reset_at: string;
  full_name: string | null;
  email: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  canAnalyze: boolean;
  analysesRemaining: number;
  analysesLimit: number;
}

const PLAN_LIMITS: Record<Plan, number> = {
  free: 5,
  pro: Infinity,
  advisor: Infinity,
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // H-6 FIX: Store supabase client in a ref so it never changes identity.
  // This prevents it from being a stale/changing dependency in callbacks.
  const supabaseRef = useRef(createClient());
  const supabase = supabaseRef.current;

  const fetchProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from("profiles")
      .select("plan, analyses_used_this_month, analyses_reset_at, full_name, email")
      .eq("id", userId)
      .single();

    if (!error && data) {
      setProfile(data as Profile);
    }
  // supabase ref is stable — safe to omit from deps
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) await fetchProfile(user.id);
  }, [user, fetchProfile]);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) fetchProfile(session.user.id);
      setIsLoading(false);
    });

    // Subscribe to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          await fetchProfile(session.user.id);
        } else {
          setProfile(null);
        }
        setIsLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  // fetchProfile is stable (no deps). supabase is a stable ref.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const plan: Plan = profile?.plan ?? "free";
  const limit = PLAN_LIMITS[plan];
  const used = profile?.analyses_used_this_month ?? 0;
  const canAnalyze = !user || used < limit;
  const analysesRemaining = limit === Infinity ? Infinity : Math.max(0, limit - used);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        isLoading,
        signOut,
        refreshProfile,
        canAnalyze,
        analysesRemaining,
        analysesLimit: limit,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
