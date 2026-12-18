export type RolAula = "owner" | "teacher" | "assistant" | "student";
export type EstadoInscripcion = "activo" | "suspendido";

export interface PermisosAula {
  puedeEditarAula: boolean;
  puedeArchivarAula: boolean;
  puedeEliminarAula: boolean;
  puedeGestionarCodigo: boolean;
  puedeCambiarRoles: boolean;
  puedeExpulsarMiembro: (targetRol: RolAula) => boolean;
  puedeSuspenderAlumno: boolean;
  puedeEditarEtiqueta: boolean;
  puedeInvitar: (rolAInvitar: RolAula) => boolean;
  puedePublicarContenido: boolean; // avisos, materiales, tareas
  puedeCalificar: boolean;
  puedeModerarForo: boolean;
  puedeEnviarEntrega: boolean;
  puedeParticiparForo: boolean;
}

export const ROLES_AULA_LABELS: Record<RolAula, string> = {
  owner: "Creador",
  teacher: "Docente",
  assistant: "Ayudante",
  student: "Alumno",
};

export const ROLES_AULA_BADGE_CLASSES: Record<RolAula, string> = {
  owner: "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-300 dark:border-amber-800",
  teacher: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800",
  assistant: "bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300 border-sky-300 dark:border-sky-800",
  student: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
};

export function getPermisos(
  rolAula: RolAula | null | undefined,
  estado: EstadoInscripcion = "activo"
): PermisosAula {
  const estaSuspendido = estado === "suspendido";

  switch (rolAula) {
    case "owner":
      return {
        puedeEditarAula: true,
        puedeArchivarAula: true,
        puedeEliminarAula: true,
        puedeGestionarCodigo: true,
        puedeCambiarRoles: true,
        puedeExpulsarMiembro: (targetRol) => targetRol !== "owner",
        puedeSuspenderAlumno: true,
        puedeEditarEtiqueta: true,
        puedeInvitar: () => true, // Puede invitar student, teacher, assistant
        puedePublicarContenido: true,
        puedeCalificar: true,
        puedeModerarForo: true,
        puedeEnviarEntrega: false,
        puedeParticiparForo: true,
      };

    case "teacher":
      return {
        puedeEditarAula: false,
        puedeArchivarAula: false,
        puedeEliminarAula: false,
        puedeGestionarCodigo: false,
        puedeCambiarRoles: false,
        puedeExpulsarMiembro: (targetRol) => targetRol === "student",
        puedeSuspenderAlumno: true,
        puedeEditarEtiqueta: true,
        puedeInvitar: (rolAInvitar) => rolAInvitar === "student",
        puedePublicarContenido: true,
        puedeCalificar: true,
        puedeModerarForo: true,
        puedeEnviarEntrega: false,
        puedeParticiparForo: true,
      };

    case "assistant":
      return {
        puedeEditarAula: false,
        puedeArchivarAula: false,
        puedeEliminarAula: false,
        puedeGestionarCodigo: false,
        puedeCambiarRoles: false,
        puedeExpulsarMiembro: () => false,
        puedeSuspenderAlumno: false,
        puedeEditarEtiqueta: false,
        puedeInvitar: () => false,
        puedePublicarContenido: true,
        puedeCalificar: true,
        puedeModerarForo: false,
        puedeEnviarEntrega: false,
        puedeParticiparForo: true,
      };

    case "student":
    default:
      return {
        puedeEditarAula: false,
        puedeArchivarAula: false,
        puedeEliminarAula: false,
        puedeGestionarCodigo: false,
        puedeCambiarRoles: false,
        puedeExpulsarMiembro: () => false,
        puedeSuspenderAlumno: false,
        puedeEditarEtiqueta: false,
        puedeInvitar: () => false,
        puedePublicarContenido: false,
        puedeCalificar: false,
        puedeModerarForo: false,
        puedeEnviarEntrega: !estaSuspendido,
        puedeParticiparForo: !estaSuspendido,
      };
  }
}
