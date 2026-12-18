import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const { supabaseResponse, user } = await updateSession(request);
  const pathname = request.nextUrl.pathname;

  const esRutaProtegida =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/planes") ||
    pathname.startsWith("/join");

  const esRutaAuth =
    pathname === "/" ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/registro");

  if (!user && esRutaProtegida) {
    const redirectUrl = new URL("/", request.url);
    const search = request.nextUrl.search;
    redirectUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(redirectUrl);
  }

  if (user && esRutaAuth) {
    const nextParam = request.nextUrl.searchParams.get("next");
    if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
      const target = new URL(nextParam, request.url);
      if (target.origin === request.nextUrl.origin) {
        return NextResponse.redirect(target);
      }
    }
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - sw.js / manifest.json
     * - Images / svg / icons
     */
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
