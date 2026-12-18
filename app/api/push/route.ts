import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 16_384) {
      return NextResponse.json({ error: "La suscripción excede el tamaño permitido." }, { status: 413 });
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "No autorizado." }, { status: 401 });
    }

    const body: unknown = await request.json();
    const subscription = (body as { subscription?: unknown } | null)?.subscription;

    if (
      !subscription ||
      typeof subscription !== "object" ||
      Array.isArray(subscription) ||
      typeof (subscription as { endpoint?: unknown }).endpoint !== "string" ||
      !(subscription as { endpoint: string }).endpoint.startsWith("https://") ||
      (subscription as { endpoint: string }).endpoint.length > 2048 ||
      typeof (subscription as { keys?: { p256dh?: unknown; auth?: unknown } }).keys?.p256dh !== "string" ||
      typeof (subscription as { keys?: { p256dh?: unknown; auth?: unknown } }).keys?.auth !== "string" ||
      (subscription as { keys: { p256dh: string; auth: string } }).keys.p256dh.length > 256 ||
      (subscription as { keys: { p256dh: string; auth: string } }).keys.auth.length > 256
    ) {
      return NextResponse.json({ error: "La suscripción de notificaciones no es válida." }, { status: 400 });
    }

    const { error } = await supabase.from("suscripciones_push").upsert(
      {
        usuario_id: user.id,
        suscripcion: subscription,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "usuario_id" }
    );

    if (error) {
      return NextResponse.json({ error: "No se pudo guardar la suscripción." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Error procesando suscripción." }, { status: 500 });
  }
}
