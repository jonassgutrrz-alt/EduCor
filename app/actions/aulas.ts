"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

function generarCodigo7Chars(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let codigo = "";
  for (let i = 0; i < 7; i++) {
    codigo += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return codigo;
}

export async function crearAulaAction(formData: {
  nombre: string;
  descripcion?: string;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "No autenticado. Por favor iniciá sesión." };
  }

  const nombre = formData.nombre?.trim();
  if (!nombre) {
    return { error: "El nombre del aula es obligatorio." };
  }

  // 1. Verificar plan actual del usuario y límite de aulas creadas
  const { data: subData } = await supabase
    .from("suscripciones")
    .select("plan_id, planes(max_aulas_creadas, nombre)")
    .eq("usuario_id", user.id)
    .maybeSingle();

  // Si no tiene registro explícito, fallback a plan 'free' con límite de 2 aulas
  let maxAulas = 2;
  const planesRel = subData?.planes as unknown as { max_aulas_creadas?: number } | null;
  if (planesRel?.max_aulas_creadas !== undefined) {
    maxAulas = planesRel.max_aulas_creadas;
  } else {
    const { data: planFree } = await supabase
      .from("planes")
      .select("max_aulas_creadas")
      .eq("id", "free")
      .maybeSingle();
    if (planFree?.max_aulas_creadas !== undefined) {
      maxAulas = planFree.max_aulas_creadas;
    }
  }

  // Contar aulas creadas actualmente por el usuario (docente_id === user.id)
  const { count: aulasCreadas, error: countErr } = await supabase
    .from("materias")
    .select("id", { count: "exact", head: true })
    .eq("docente_id", user.id);

  if (!countErr && typeof aulasCreadas === "number" && aulasCreadas >= maxAulas) {
    return {
      error: "LIMITE_PLAN_ALCANZADO",
      message: `Has alcanzado el límite de ${maxAulas} aula(s) de tu plan actual. Mejorá a Plan Pro para crear aulas ilimitadas.`,
    };
  }

  // 2. Insertar aula en materias
  const nuevoCodigo = generarCodigo7Chars();
  const { data: materia, error: insertError } = await supabase
    .from("materias")
    .insert([
      {
        nombre,
        descripcion: formData.descripcion?.trim() || null,
        docente_id: user.id,
        codigo_invitacion: nuevoCodigo,
        codigo_activo: true,
        archivada: false,
      },
    ])
    .select()
    .single();

  if (insertError) {
    if (
      insertError.message?.includes("LIMITE_PLAN_ALCANZADO") ||
      insertError.code === "P0001"
    ) {
      return {
        error: "LIMITE_PLAN_ALCANZADO",
        message: "Has alcanzado el límite de aulas permitidas por tu plan actual.",
      };
    }
    return { error: `Error creando el aula: ${insertError.message}` };
  }

  revalidatePath("/dashboard");
  return { success: true, materiaId: materia.id };
}

export async function unirseAulaAction(codigoInvitacion: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "No autenticado. Por favor iniciá sesión." };
  }

  const codigo = codigoInvitacion?.trim().toUpperCase();
  if (!codigo) {
    return { error: "Por favor ingresá un código de invitación válido." };
  }

  // Database function validates the invite code and inserts atomically; this
  // prevents clients from bypassing the code check with a direct table insert.
  const { data, error } = await supabase.rpc("join_materia_by_code", {
    p_code: codigo,
  });

  if (error || !data?.[0]) {
    const errorCode = error?.code;
    if (errorCode === "P0001" && error.message.includes("CLASS_CAPACITY_REACHED")) {
      return { error: "El aula alcanzó el límite de alumnos de su plan." };
    }
    return {
      error: "Código de invitación inválido, pausado o no disponible.",
    };
  }

  const aula = data[0] as {
    materia_id: number;
    nombre: string;
    already_joined: boolean;
  };

  revalidatePath("/dashboard");
  return {
    success: true,
    alreadyJoined: aula.already_joined,
    materiaId: aula.materia_id,
    nombreMateria: aula.nombre,
  };
}

export async function regenerarCodigoAction(materiaId: number) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "No autenticado." };

  // Verificar que sea owner
  const { data: insc } = await supabase
    .from("inscripciones")
    .select("rol_aula")
    .eq("materia_id", materiaId)
    .eq("usuario_id", user.id)
    .maybeSingle();

  if (insc?.rol_aula !== "owner") {
    return { error: "Sólo el Creador (owner) puede regenerar el código de invitación." };
  }

  const nuevoCodigo = generarCodigo7Chars();
  const { error } = await supabase
    .from("materias")
    .update({ codigo_invitacion: nuevoCodigo })
    .eq("id", materiaId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/materia/${materiaId}`);
  return { success: true, nuevoCodigo };
}

export async function toggleCodigoActivoAction(
  materiaId: number,
  activo: boolean
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "No autenticado." };

  const { data: insc } = await supabase
    .from("inscripciones")
    .select("rol_aula")
    .eq("materia_id", materiaId)
    .eq("usuario_id", user.id)
    .maybeSingle();

  if (insc?.rol_aula !== "owner") {
    return { error: "Sólo el Creador (owner) puede pausar o activar el código." };
  }

  const { error } = await supabase
    .from("materias")
    .update({ codigo_activo: activo })
    .eq("id", materiaId);

  if (error) return { error: error.message };

  revalidatePath(`/dashboard/materia/${materiaId}`);
  return { success: true, codigoActivo: activo };
}

export async function archivarMateriaAction(
  materiaId: number,
  archivada: boolean
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "No autenticado." };

  const { data: insc } = await supabase
    .from("inscripciones")
    .select("rol_aula")
    .eq("materia_id", materiaId)
    .eq("usuario_id", user.id)
    .maybeSingle();

  if (insc?.rol_aula !== "owner") {
    return { error: "Sólo el Creador (owner) puede archivar o desarchivar el aula." };
  }

  const { error } = await supabase
    .from("materias")
    .update({ archivada })
    .eq("id", materiaId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/materia/${materiaId}`);
  return { success: true, archivada };
}

export async function eliminarMateriaAction(materiaId: number) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "No autenticado." };

  const { data: insc } = await supabase
    .from("inscripciones")
    .select("rol_aula")
    .eq("materia_id", materiaId)
    .eq("usuario_id", user.id)
    .maybeSingle();

  if (insc?.rol_aula !== "owner") {
    return { error: "Sólo el Creador (owner) tiene permisos para eliminar el aula." };
  }

  const { error } = await supabase.from("materias").delete().eq("id", materiaId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  return { success: true };
}
