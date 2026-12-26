import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseUrl, supabaseAnonKey } from "./config";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getClaims() verifies the JWT locally via the Web Crypto API + a cached JWKS
  // when the project uses asymmetric signing keys (the default for new Supabase
  // projects), so the auth gate no longer pays a network round-trip to the auth
  // server on every request — that round-trip ran before any byte could stream,
  // so it was pure latency on every page load. It still refreshes the session and
  // writes refreshed cookies via the setAll callback above, exactly like
  // getUser() did. With symmetric (legacy) keys it transparently falls back to a
  // getUser() call, so this is never slower than before. `sub` is the user id.
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub ?? null;

  if (
    !userId &&
    !request.nextUrl.pathname.startsWith("/login") &&
    !request.nextUrl.pathname.startsWith("/auth") &&
    // The family-status feed is intentionally public (no login) so the family
    // assistant can read it on a schedule — see src/app/family-status/route.ts.
    !request.nextUrl.pathname.startsWith("/family-status") &&
    // The family history archive is shared with relatives who have no login
    // here. The page is encrypted and asks for its own password. See the
    // /history rewrite in next.config.ts.
    request.nextUrl.pathname !== "/history" &&
    // The cron sync endpoint authenticates itself with a bearer secret (it's
    // called by pg_cron, which has no session) — see
    // src/app/api/cron/calendar-sync/route.ts.
    !request.nextUrl.pathname.startsWith("/api/cron") &&
    // The todo ingest endpoint authenticates with a personal API token (it's
    // called by the Apple Reminders Shortcut and Raycast, which have no
    // session) — see src/app/api/todo/ingest/route.ts.
    !request.nextUrl.pathname.startsWith("/api/todo/ingest") &&
    // The agent API authenticates with a bearer secret (it's called by the
    // family assistant, which has no session) — see src/lib/agent/auth.ts.
    !request.nextUrl.pathname.startsWith("/api/agent")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (userId && request.nextUrl.pathname.startsWith("/login")) {
    const url = request.nextUrl.clone();
    url.pathname = "/home";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
