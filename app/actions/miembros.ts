"use server";

import { createClient } from "@/lib/supabase/server";
import { RolAula, EstadoInscripcion } from "@/lib/rbac";
import { revalidatePath } from "next/cache";

export interface MiembroAulaItem {
  id: number;
  usuario_id: string;
  rol_aula: RolAula;
  estado: EstadoInscripcion;
  etiqueta_interna: string | null;
  nombre_completo: string;
  email: string;
}

export interface InvitacionPendienteItem {
  id: number | string;
  materia_id: number;
  email: string;
  rol_aula: RolAula;
  estado: string;
  created_at: string;
}

export async function obtenerMiembrosAulaAction(materiaId: number) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "No autenticado." };

  // Verificar inscripción del usuario actual
  const { data: miInscripcion } = await supabase
    .from("inscripciones")
    .select("rol_aula, estado")
    .eq("materia_id", materiaId)
    .eq("usuario_id", user.id)
    .maybeSingle();

  if (!miInscripcion) {
    return { error: "No tenés acceso a esta materia." };
  }

  // Consultar miembros con join a usuarios
  const { data: inscripciones, error: errInsc } = await supabase
    .from("inscripciones")
    .select(
      `
      id,
      usuario_id,
      rol_aula,
      estado,
      etiqueta_interna,
      usuarios (
        id,
        nombre_completo,
        email
      )
    `
    )
    .eq("materia_id", materiaId);

  if (errInsc) {
    return { error: `Error obteniendo miembros: ${errInsc.message}` };
  }

  const miembros: MiembroAulaItem[] = (inscripciones || []).map((item) => {
    const u = item.usuarios as unknown as {
      id?: string;
      nombre_completo?: string;
      email?: string;
    } | null;

    return {
      id: item.id,
      usuario_id: item.usuario_id,
      rol_aula: (item.rol_aula as RolAula) || "student",
      estado: (item.estado as EstadoInscripcion) || "activo",
      etiqueta_interna: item.etiqueta_interna || null,
      nombre_completo: u?.nombre_completo || "Usuario AulaLink",
      email: u?.email || "",
    };
  });

  // Consultar invitaciones pendientes
  let invitaciones: InvitacionPendienteItem[] = [];
  if (miInscripcion.rol_aula === "owner" || miInscripcion.rol_aula === "teacher") {
    const { data: invData } = await supabase
      .from("invitaciones_materia")
      .select("id, materia_id, email, rol_aula, estado, created_at")
      .eq("materia_id", materiaId)
      .eq("estado", "pendiente")
      .order("created_at", { ascending: false });

    if (invData) {
      invitaciones = invData as InvitacionPendienteItem[];
    }
  }

  return {
    miRol: miInscripcion.rol_aula as RolAula,
    miEstado: miInscripcion.estado as EstadoInscripcion,
    miembros,
    invitaciones,
  };
}

export async function cambiarRolMiembroAction(
  materiaId: number,
  targetInscripcionId: number,
  nuevoRol: RolAula
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "No autenticado." };

  // Sólo el owner puede cambiar roles
  const { data: miInsc } = await supabase
    .from("inscripciones")
    .select("rol_aula")
    .eq("materia_id", materiaId)
    .eq("usuario_id", user.id)
    .maybeSingle();

  if (miInsc?.rol_aula !== "owner") {
    return { error: "Sólo el Creador (owner) está autorizado para cambiar roles de miembros." };
  }

  // Verificar el miembro destino
  const { data: targetInsc } = await supabase
    .from("inscripciones")
    .select("id, rol_aula, usuario_id")
    .eq("id", targetInscripcionId)
    .eq("materia_id", materiaId)
    .maybeSingle();

  if (!targetInsc) {
    return { error: "Inscripción no encontrada." };
  }

  if (targetInsc.rol_aula === "owner") {
    return { error: "El Creador (owner) no puede ser modificado ni degradado." };
  }

  if (nuevoRol === "owner") {
    return { error: "No se puede transferir el rol de Creador por esta vía." };
  }

  const { error } = await supabase
    .from("inscripciones")
    .update({ rol_aula: nuevoRol })
    .eq("id", targetInscripcionId);

  if (error) return { error: error.message };

  revalidatePath(`/dashboard/materia/${materiaId}`);
  return { success: true, nuevoRol };
}

export async function cambiarEstadoMiembroAction(
  materiaId: number,
  targetInscripcionId: number,
  nuevoEstado: EstadoInscripcion
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "No autenticado." };

  const { data: miInsc } = await supabase
    .from("inscripciones")
    .select("rol_aula")
    .eq("materia_id", materiaId)
    .eq("usuario_id", user.id)
    .maybeSingle();

  if (miInsc?.rol_aula !== "owner" && miInsc?.rol_aula !== "teacher") {
    return { error: "No tenés permisos para cambiar el estado de miembros." };
  }

  const { data: targetInsc } = await supabase
    .from("inscripciones")
    .select("id, rol_aula")
    .eq("id", targetInscripcionId)
    .eq("materia_id", materiaId)
    .maybeSingle();

  if (!targetInsc) return { error: "Miembro no encontrado." };

  if (targetInsc.rol_aula === "owner") {
    return { error: "No es posible suspender al Creador del aula." };
  }

  if (miInsc.rol_aula === "teacher" && targetInsc.rol_aula !== "student") {
    return { error: "Los docentes sólo pueden cambiar el estado de alumnos." };
  }

  const { error } = await supabase
    .from("inscripciones")
    .update({ estado: nuevoEstado })
    .eq("id", targetInscripcionId);

  if (error) return { error: error.message };

  revalidatePath(`/dashboard/materia/${materiaId}`);
  return { success: true, nuevoEstado };
}

export async function actualizarEtiquetaMiembroAction(
  materiaId: number,
  targetInscripcionId: number,
  etiqueta: string
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "No autenticado." };

  const { data: miInsc } = await supabase
    .from("inscripciones")
    .select("rol_aula")
    .eq("materia_id", materiaId)
    .eq("usuario_id", user.id)
    .maybeSingle();

  if (miInsc?.rol_aula !== "owner" && miInsc?.rol_aula !== "teacher") {
    return { error: "No tenés permisos para editar etiquetas internas." };
  }

  const { error } = await supabase
    .from("inscripciones")
    .update({ etiqueta_interna: etiqueta?.trim() || null })
    .eq("id", targetInscripcionId)
    .eq("materia_id", materiaId);

  if (error) return { error: error.message };

  revalidatePath(`/dashboard/materia/${materiaId}`);
  return { success: true };
}

export async function expulsarMiembroAction(
  materiaId: number,
  targetInscripcionId: number
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "No autenticado." };

  const { data: miInsc } = await supabase
    .from("inscripciones")
    .select("rol_aula")
    .eq("materia_id", materiaId)
    .eq("usuario_id", user.id)
    .maybeSingle();

  if (miInsc?.rol_aula !== "owner" && miInsc?.rol_aula !== "teacher") {
    return { error: "No tenés permisos para expulsar miembros." };
  }

  const { data: targetInsc } = await supabase
    .from("inscripciones")
    .select("id, rol_aula, usuario_id")
    .eq("id", targetInscripcionId)
    .eq("materia_id", materiaId)
    .maybeSingle();

  if (!targetInsc) return { error: "Miembro no encontrado." };

  if (targetInsc.rol_aula === "owner") {
    return { error: "El Creador (owner) no puede ser expulsado del aula." };
  }

  if (miInsc.rol_aula === "teacher" && targetInsc.rol_aula !== "student") {
    return { error: "Los docentes sólo pueden expulsar a miembros con rol de Alumno." };
  }

  const { error } = await supabase
    .from("inscripciones")
    .delete()
    .eq("id", targetInscripcionId)
    .eq("materia_id", materiaId);

  if (error) return { error: error.message };

  revalidatePath(`/dashboard/materia/${materiaId}`);
  return { success: true };
}

export async function invitarMiembrosAction(
  materiaId: number,
  emailsTexto: string,
  rolInicial: RolAula = "student"
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "No autenticado." };

  const { data: miInsc } = await supabase
    .from("inscripciones")
    .select("rol_aula")
    .eq("materia_id", materiaId)
    .eq("usuario_id", user.id)
    .maybeSingle();

  if (miInsc?.rol_aula !== "owner" && miInsc?.rol_aula !== "teacher") {
    return { error: "No tenés permisos para invitar miembros a esta materia." };
  }

  // Teacher sólo puede invitar student
  if (miInsc.rol_aula === "teacher" && rolInicial !== "student") {
    return { error: "Los docentes sólo pueden invitar alumnos." };
  }

  // Parsear correos separados por comas, espacios o saltos de línea
  const emails = [...new Set(emailsTexto
    .split(/[\n,; ]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.length > 3 && e.includes("@")))];

  if (emails.length === 0) {
    return { error: "Ingresá al menos un correo electrónico válido." };
  }

  let agregadosDirectos = 0;
  let invitacionesPendientes = 0;

  for (const email of emails) {
    // Do not expose a global user/email directory. The database trigger
    // resolves existing accounts and binds the invitation atomically.
    const { data: invitacion, error } = await supabase
      .from("invitaciones_materia")
      .upsert(
        {
          materia_id: materiaId,
          email,
          rol_aula: rolInicial,
          estado: "pendiente",
          invitado_por: user.id,
        },
        { onConflict: "materia_id,email" }
      )
      .select("estado")
      .single();

    if (error) {
      return { error: `No se pudo invitar a ${email}: ${error.message}` };
    }
    if (invitacion.estado === "aceptada") agregadosDirectos++;
    else invitacionesPendientes++;
  }

  revalidatePath(`/dashboard/materia/${materiaId}`);
  return {
    success: true,
    agregadosDirectos,
    invitacionesPendientes,
    total: emails.length,
  };
}

export async function revocarInvitacionAction(
  materiaId: number,
  invitacionId: number | string
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "No autenticado." };

  const { data: miInsc } = await supabase
    .from("inscripciones")
    .select("rol_aula")
    .eq("materia_id", materiaId)
    .eq("usuario_id", user.id)
    .maybeSingle();

  if (miInsc?.rol_aula !== "owner" && miInsc?.rol_aula !== "teacher") {
    return { error: "No tenés permisos para revocar invitaciones." };
  }

  const { error } = await supabase
    .from("invitaciones_materia")
    .delete()
    .eq("id", invitacionId)
    .eq("materia_id", materiaId);

  if (error) return { error: error.message };

  revalidatePath(`/dashboard/materia/${materiaId}`);
  return { success: true };
}
