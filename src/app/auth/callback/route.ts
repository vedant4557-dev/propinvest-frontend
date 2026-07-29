import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Validate redirect target to prevent open redirect attacks.
 * Only allow relative paths starting with /.
 */
function safeRedirectPath(next: string | null): string {
  if (!next) return "/";
  // Must be a relative path: starts with / but not // (protocol-relative)
  if (next.startsWith("/") && !next.startsWith("//")) {
    // Block javascript: and data: URIs encoded as path
    const lower = next.toLowerCase();
    if (lower.includes("javascript:") || lower.includes("data:")) {
      return "/";
    }
    return next;
  }
  return "/";
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = safeRedirectPath(requestUrl.searchParams.get("next"));

  if (code) {
    const cookieStore = cookies();

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          set(name: string, value: string, options: any) {
            cookieStore.set({ name, value, ...options });
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          remove(name: string, options: any) {
            cookieStore.set({ name, value: "", ...options });
          },
        },
      }
    );

    try {
      await supabase.auth.exchangeCodeForSession(code);
    } catch (err) {
      // If code exchange fails, redirect to login with error indicator
      console.error("[auth/callback] code exchange failed:", err);
      return NextResponse.redirect(new URL("/login?error=auth", request.url));
    }
  }

  return NextResponse.redirect(new URL(next, request.url));
}
