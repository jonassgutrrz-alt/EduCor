"use server";

import { createClient } from "@/lib/supabase/server";

export interface EstadoSuscripcion {
  planId: string;
  planNombre: string;
  maxAulasCreadas: number;
  maxAlumnosPorAula: number;
  precio: number;
  aulasCreadas: number;
  puedeCrearAulas: boolean;
}

export async function obtenerEstadoSuscripcionAction(): Promise<{
  data?: EstadoSuscripcion;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "No autenticado." };
  }

  // 1. Consultar suscripciones del usuario join con planes
  const { data: subData } = await supabase
    .from("suscripciones")
    .select("plan_id, planes(id, nombre, max_aulas_creadas, max_alumnos_por_aula, precio)")
    .eq("usuario_id", user.id)
    .maybeSingle();

  let planId = "free";
  let planNombre = "Gratuito";
  let maxAulasCreadas = 2;
  let maxAlumnosPorAula = 25;
  let precio = 0;

  const planRel = subData?.planes as unknown as {
    id?: string;
    nombre?: string;
    max_aulas_creadas?: number;
    max_alumnos_por_aula?: number;
    precio?: number;
  } | null;

  if (planRel) {
    planId = planRel.id || subData?.plan_id || "free";
    planNombre = planRel.nombre || (planId === "pro" ? "Pro" : "Gratuito");
    maxAulasCreadas = planRel.max_aulas_creadas ?? 2;
    maxAlumnosPorAula = planRel.max_alumnos_por_aula ?? 25;
    precio = planRel.precio ?? 0;
  } else {
    // Fallback: consultar la tabla planes para el plan 'free'
    const { data: planFree } = await supabase
      .from("planes")
      .select("*")
      .eq("id", "free")
      .maybeSingle();

    if (planFree) {
      planId = planFree.id;
      planNombre = planFree.nombre;
      maxAulasCreadas = planFree.max_aulas_creadas;
      maxAlumnosPorAula = planFree.max_alumnos_por_aula;
      precio = planFree.precio;
    }
  }

  // 2. Contar cuántas aulas tiene creadas el usuario
  const { count: totalCreadas, error: countErr } = await supabase
    .from("materias")
    .select("id", { count: "exact", head: true })
    .eq("docente_id", user.id);

  const aulasCreadas = !countErr && typeof totalCreadas === "number" ? totalCreadas : 0;

  return {
    data: {
      planId,
      planNombre,
      maxAulasCreadas,
      maxAlumnosPorAula,
      precio,
      aulasCreadas,
      puedeCrearAulas: aulasCreadas < maxAulasCreadas,
    },
  };
}

export async function prepararCheckoutAction(planId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Debes iniciar sesión para suscribirte." };
  }

  if (planId !== "pro") {
    return { error: "Plan inválido para checkout." };
  }
  // A trusted payment provider/webhook must activate paid plans. Never let a
  // browser session mark its own subscription as paid.
  return { error: "El checkout todavía no está disponible." };
}
