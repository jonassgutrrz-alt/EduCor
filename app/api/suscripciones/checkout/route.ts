import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "No autorizado. Inicie sesión." },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: "El checkout todavía no está disponible." },
      { status: 503 }
    );
  } catch {
    return NextResponse.json({ error: "Error de servidor." }, { status: 500 });
  }
}
