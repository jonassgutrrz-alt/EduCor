import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";
  let safeTarget = new URL("/dashboard", origin);
  if (next.startsWith("/") && !next.startsWith("//")) {
    try {
      const target = new URL(next, origin);
      if (target.origin === origin) safeTarget = target;
    } catch {
      // Keep the default local destination for malformed redirect values.
    }
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(safeTarget);
    }
  }

  // Return the user to an error page with some instructions
  return NextResponse.redirect(`${origin}/?error=auth_callback_failed`);
}
