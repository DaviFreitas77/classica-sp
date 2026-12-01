/**
 * middleware.ts
 *
 * Two responsibilities:
 *  1. next-intl: locale detection and prefix routing (e.g. / → /pt)
 *  2. Supabase SSR: refresh the user session token on every request so
 *     Server Components always receive a valid, non-expired session.
 *
 * Order matters: Supabase session refresh runs first, then next-intl routing.
 */

import { type NextRequest, NextResponse } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { createServerClient } from "@supabase/ssr";
import { routing } from "./i18n/routing";

// next-intl middleware handles locale prefix and redirects
const handleI18n = createIntlMiddleware(routing);

export async function middleware(request: NextRequest) {
  // ── 1. Supabase session refresh ──────────────────────────────────────────
  // We create a response object here so cookies can be mutated by the
  // Supabase SSR helper before we hand off to the next handler.
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // Write cookies onto the request (for downstream reads)
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          // Write cookies onto the response (for the browser)
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getUser() triggers the token refresh if the session is about to expire
  await supabase.auth.getUser();

  // ── 2. next-intl locale routing ──────────────────────────────────────────
  const i18nResponse = handleI18n(request);

  // If next-intl wants to redirect/rewrite, honour that; otherwise keep
  // the response we built above (which carries refreshed auth cookies).
  if (
    i18nResponse.status !== 200 ||
    i18nResponse.headers.get("location")
  ) {
    // Copy refreshed auth cookies onto the i18n redirect response
    response.cookies.getAll().forEach((cookie) => {
      i18nResponse.cookies.set(cookie.name, cookie.value);
    });
    return i18nResponse;
  }

  return response;
}

export const config = {
  // Run on all routes except static files, _next internals and favicon
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
