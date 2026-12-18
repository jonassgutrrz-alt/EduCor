"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  obtenerMiembrosAulaAction,
  cambiarRolMiembroAction,
  cambiarEstadoMiembroAction,
  actualizarEtiquetaMiembroAction,
  expulsarMiembroAction,
  invitarMiembrosAction,
  revocarInvitacionAction,
  MiembroAulaItem,
  InvitacionPendienteItem,
} from "@/app/actions/miembros";
import {
  regenerarCodigoAction,
  toggleCodigoActivoAction,
  archivarMateriaAction,
  eliminarMateriaAction,
} from "@/app/actions/aulas";
import {
  RolAula,
  EstadoInscripcion,
  ROLES_AULA_LABELS,
  ROLES_AULA_BADGE_CLASSES,
  getPermisos,
} from "@/lib/rbac";
import { useToast } from "@/components/Toast";
import { useRouter } from "next/navigation";

interface Props {
  materiaId: number;
  materiaNombre: string;
  codigoInvitacion: string;
  codigoActivo: boolean;
  archivada: boolean;
  onActualizarMateria?: () => void;
}

export default function SeccionPersonas({
  materiaId,
  materiaNombre,
  codigoInvitacion: codigoProp,
  codigoActivo: codigoActivoProp,
  archivada: archivadaProp,
  onActualizarMateria,
}: Props) {
  const [miRol, setMiRol] = useState<RolAula>("student");
  const [miEstado, setMiEstado] = useState<EstadoInscripcion>("activo");
  const [miembros, setMiembros] = useState<MiembroAulaItem[]>([]);
  const [invitaciones, setInvitaciones] = useState<InvitacionPendienteItem[]>([]);
  const [cargando, setCargando] = useState(true);

  // Estado del código y aula
  const [codigo, setCodigo] = useState(codigoProp);
  const [codigoActivo, setCodigoActivo] = useState(codigoActivoProp);
  const [archivada, setArchivada] = useState(archivadaProp);
  const [copiado, setCopiado] = useState(false);
  const [accionEnProgreso, setAccionEnProgreso] = useState(false);

  // Formulario de Invitación
  const [emailsInvitacion, setEmailsInvitacion] = useState("");
  const [rolAInvitar, setRolAInvitar] = useState<RolAula>("student");
  const [invitando, setInvitando] = useState(false);

  // Edición de etiqueta interna
  const [editandoEtiquetaId, setEditandoEtiquetaId] = useState<number | null>(null);
  const [etiquetaTexto, setEtiquetaTexto] = useState("");

  const { showToast, showConfirm } = useToast();
  const router = useRouter();

  const permisos = getPermisos(miRol, miEstado);

  const cargarMiembros = useCallback(async () => {
    setCargando(true);
    const res = await obtenerMiembrosAulaAction(materiaId);
    if (res.error) {
      showToast(res.error, "error");
    } else {
      if (res.miRol) setMiRol(res.miRol);
      if (res.miEstado) setMiEstado(res.miEstado);
      if (res.miembros) setMiembros(res.miembros);
      if (res.invitaciones) setInvitaciones(res.invitaciones);
    }
    setCargando(false);
  }, [materiaId, showToast]);

  useEffect(() => {
    cargarMiembros();
  }, [cargarMiembros]);

  useEffect(() => {
    setCodigo(codigoProp);
    setCodigoActivo(codigoActivoProp);
    setArchivada(archivadaProp);
  }, [codigoProp, codigoActivoProp, archivadaProp]);

  const handleCopiarCodigo = () => {
    if (!codigo) return;
    navigator.clipboard.writeText(codigo);
    setCopiado(true);
    showToast("¡Código copiado al portapapeles!", "success");
    setTimeout(() => setCopiado(false), 2500);
  };

  const handleCopiarEnlace = () => {
    if (!codigo) return;
    const link = `${window.location.origin}/join?code=${codigo}`;
    navigator.clipboard.writeText(link);
    showToast("¡Enlace directo de unión copiado!", "success");
  };

  const handleRegenerarCodigo = async () => {
    if (!permisos.puedeGestionarCodigo) return;
    showConfirm(
      "¿Regenerar código de invitación? El código anterior dejará de funcionar.",
      async () => {
        setAccionEnProgreso(true);
        const res = await regenerarCodigoAction(materiaId);
        setAccionEnProgreso(false);
        if (res.error) {
          showToast(res.error, "error");
        } else if (res.nuevoCodigo) {
          setCodigo(res.nuevoCodigo);
          showToast("Nuevo código generado con éxito.", "success");
          if (onActualizarMateria) onActualizarMateria();
        }
      }
    );
  };

  const handleToggleCodigoActivo = async () => {
    if (!permisos.puedeGestionarCodigo) return;
    setAccionEnProgreso(true);
    const nuevoEstado = !codigoActivo;
    const res = await toggleCodigoActivoAction(materiaId, nuevoEstado);
    setAccionEnProgreso(false);
    if (res.error) {
      showToast(res.error, "error");
    } else {
      setCodigoActivo(nuevoEstado);
      showToast(
        nuevoEstado ? "Código de invitación reactivado." : "Código de invitación pausado.",
        "info"
      );
      if (onActualizarMateria) onActualizarMateria();
    }
  };

  const handleArchivar = async () => {
    if (!permisos.puedeArchivarAula) return;
    showConfirm(
      archivada
        ? "¿Desarchivar esta aula para que vuelva a estar visible en el dashboard?"
        : "¿Archivar esta aula virtual?",
      async () => {
        setAccionEnProgreso(true);
        const res = await archivarMateriaAction(materiaId, !archivada);
        setAccionEnProgreso(false);
        if (res.error) {
          showToast(res.error, "error");
        } else {
          setArchivada(!archivada);
          showToast(archivada ? "Aula desarchivada." : "Aula archivada.", "info");
          if (onActualizarMateria) onActualizarMateria();
        }
      }
    );
  };

  const handleEliminarAula = async () => {
    if (!permisos.puedeEliminarAula) return;
    showConfirm(
      `¿Estás SEGURO de eliminar definitivamente "${materiaNombre}"? Esta acción no se puede deshacer.`,
      async () => {
        setAccionEnProgreso(true);
        const res = await eliminarMateriaAction(materiaId);
        setAccionEnProgreso(false);
        if (res.error) {
          showToast(res.error, "error");
        } else {
          showToast("Aula eliminada.", "info");
          router.push("/dashboard");
        }
      }
    );
  };

  const handleInvitar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailsInvitacion.trim()) return;

    setInvitando(true);
    const res = await invitarMiembrosAction(
      materiaId,
      emailsInvitacion,
      rolAInvitar
    );
    setInvitando(false);

    if (res.error) {
      showToast(res.error, "error");
      return;
    }

    showToast(
      `Invitaciones procesadas: ${res.agregadosDirectos} agregados inmediatamente, ${res.invitacionesPendientes} pendientes.`,
      "success"
    );
    setEmailsInvitacion("");
    await cargarMiembros();
  };

  const handleCambiarRol = async (inscripcionId: number, nuevoRol: RolAula) => {
    if (!permisos.puedeCambiarRoles) return;
    const res = await cambiarRolMiembroAction(materiaId, inscripcionId, nuevoRol);
    if (res.error) {
      showToast(res.error, "error");
    } else {
      showToast("Rol actualizado.", "success");
      await cargarMiembros();
    }
  };

  const handleCambiarEstado = async (
    inscripcionId: number,
    nuevoEstado: EstadoInscripcion
  ) => {
    const res = await cambiarEstadoMiembroAction(
      materiaId,
      inscripcionId,
      nuevoEstado
    );
    if (res.error) {
      showToast(res.error, "error");
    } else {
      showToast(
        nuevoEstado === "suspendido" ? "Alumno suspendido en esta materia." : "Alumno reactivado.",
        "info"
      );
      await cargarMiembros();
    }
  };

  const handleGuardarEtiqueta = async (inscripcionId: number) => {
    const res = await actualizarEtiquetaMiembroAction(
      materiaId,
      inscripcionId,
      etiquetaTexto
    );
    if (res.error) {
      showToast(res.error, "error");
    } else {
      showToast("Etiqueta interna guardada.", "success");
      setEditandoEtiquetaId(null);
      await cargarMiembros();
    }
  };

  const handleExpulsar = (m: MiembroAulaItem) => {
    showConfirm(`¿Expulsar a ${m.nombre_completo} de esta aula?`, async () => {
      const res = await expulsarMiembroAction(materiaId, m.id);
      if (res.error) {
        showToast(res.error, "error");
      } else {
        showToast(`${m.nombre_completo} fue eliminado del aula.`, "info");
        await cargarMiembros();
      }
    });
  };

  const handleRevocarInvitacion = async (invId: number | string) => {
    const res = await revocarInvitacionAction(materiaId, invId);
    if (res.error) {
      showToast(res.error, "error");
    } else {
      showToast("Invitación revocada.", "info");
      await cargarMiembros();
    }
  };

  if (cargando) {
    return (
      <div className="py-12 text-center text-slate-500">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent mx-auto mb-2" />
        <p className="text-xs">Cargando miembros del aula...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Panel de Código de Invitación y Configuración del Aula */}
      <section className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Código de Invitación del Aula
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Compartí este código o el enlace directo para que los alumnos ingresen al curso.
            </p>
          </div>

          {permisos.puedeEditarAula && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleArchivar}
                disabled={accionEnProgreso}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-900 transition-colors"
              >
                {archivada ? "Desarchivar Aula" : "Archivar Aula"}
              </button>
              <button
                onClick={handleEliminarAula}
                disabled={accionEnProgreso}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-900 transition-colors"
              >
                Eliminar Aula
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <span className="font-mono text-2xl font-black tracking-widest text-indigo-600 dark:text-indigo-400 px-3 py-1 bg-white dark:bg-slate-900 rounded-lg border border-indigo-200 dark:border-indigo-900 shadow-xs">
              {codigo || "-------"}
            </span>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                codigoActivo
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                  : "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300"
              }`}
            >
              {codigoActivo ? "Activo" : "Pausado"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              onClick={handleCopiarCodigo}
              className="flex-1 sm:flex-none min-h-10 px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {copiado ? "✓ ¡Copiado!" : "Copiar Código"}
            </button>
            <button
              onClick={handleCopiarEnlace}
              className="flex-1 sm:flex-none min-h-10 px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900 transition-colors"
            >
              Copiar Enlace Directo
            </button>

            {permisos.puedeGestionarCodigo && (
              <>
                <button
                  onClick={handleToggleCodigoActivo}
                  disabled={accionEnProgreso}
                  className="flex-1 sm:flex-none min-h-10 px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 transition-colors"
                >
                  {codigoActivo ? "Pausar Código" : "Activar Código"}
                </button>
                <button
                  onClick={handleRegenerarCodigo}
                  disabled={accionEnProgreso}
                  className="flex-1 sm:flex-none min-h-10 px-3.5 py-1.5 text-xs font-semibold rounded-xl text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900 transition-colors"
                >
                  Regenerar
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 2. Sección de Invitación Híbrida por Correo Electrónico (Owner y Teacher) */}
      {(miRol === "owner" || miRol === "teacher") && (
        <section className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Invitar por Correo Electrónico
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Si la persona ya tiene cuenta, se agregará inmediatamente. Si aún no está registrada,
              quedará como invitación pendiente y se vinculará automáticamente al registrarse.
            </p>
          </div>

          <form onSubmit={handleInvitar} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Correos electrónicos (separados por coma, espacio o salto de línea)
              </label>
              <textarea
                rows={2}
                required
                value={emailsInvitacion}
                onChange={(e) => setEmailsInvitacion(e.target.value)}
                placeholder="alumno1@gmail.com, alumno2@hotmail.com, colega@instituto.edu"
                className="w-full text-xs sm:text-sm px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Rol Inicial:
                </label>
                <select
                  value={rolAInvitar}
                  onChange={(e) => setRolAInvitar(e.target.value as RolAula)}
                  className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                >
                  <option value="student">Alumno</option>
                  {miRol === "owner" && (
                    <>
                      <option value="assistant">Ayudante</option>
                      <option value="teacher">Docente</option>
                    </>
                  )}
                </select>
                {miRol === "teacher" && (
                  <span className="text-[11px] text-slate-400 italic">
                    (Los docentes solo pueden invitar Alumnos)
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={invitando || !emailsInvitacion.trim()}
                className="min-h-10 px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-md active:scale-95 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                {invitando ? (
                  <>
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Enviando invitaciones...</span>
                  </>
                ) : (
                  <span>Enviar Invitaciones</span>
                )}
              </button>
            </div>
          </form>

          {/* Invitaciones Pendientes */}
          {invitaciones.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Invitaciones Pendientes ({invitaciones.length})
              </h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {invitaciones.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {inv.email}
                      </span>
                      <span className="ml-2 text-[10px] uppercase font-bold text-amber-700 dark:text-amber-400">
                        Rol: {ROLES_AULA_LABELS[inv.rol_aula] || inv.rol_aula}
                      </span>
                    </div>

                    <button
                      onClick={() => handleRevocarInvitacion(inv.id)}
                      className="text-xs text-rose-600 hover:text-rose-800 font-semibold px-2 py-1 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded transition-colors"
                    >
                      Revocar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3. Listado de Miembros del Aula */}
      <section className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Miembros del Aula ({miembros.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lista de participantes activos y asignaciones de rol en este curso.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-3">Nombre</th>
                <th className="py-3 px-3">Correo</th>
                <th className="py-3 px-3">Rol en Aula</th>
                <th className="py-3 px-3">Estado</th>
                <th className="py-3 px-3">Etiqueta Interna</th>
                <th className="py-3 px-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {miembros.map((m) => {
                const esOwner = m.rol_aula === "owner";
                const puedeModificarEstado =
                  (miRol === "owner" && !esOwner) ||
                  (miRol === "teacher" && m.rol_aula === "student");
                const puedeEditarEtiqueta =
                  miRol === "owner" || (miRol === "teacher" && m.rol_aula === "student");
                const puedeExpulsar =
                  (miRol === "owner" && !esOwner) ||
                  (miRol === "teacher" && m.rol_aula === "student");

                return (
                  <tr
                    key={m.id}
                    className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors ${
                      m.estado === "suspendido" ? "opacity-60 bg-rose-50/20" : ""
                    }`}
                  >
                    {/* Nombre */}
                    <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                      {m.nombre_completo}
                    </td>

                    {/* Email */}
                    <td className="py-3 px-3 text-slate-500 dark:text-slate-400">
                      {m.email}
                    </td>

                    {/* Rol */}
                    <td className="py-3 px-3">
                      {permisos.puedeCambiarRoles && !esOwner ? (
                        <select
                          value={m.rol_aula}
                          onChange={(e) =>
                            handleCambiarRol(m.id, e.target.value as RolAula)
                          }
                          className="text-xs px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                        >
                          <option value="student">Alumno</option>
                          <option value="assistant">Ayudante</option>
                          <option value="teacher">Docente</option>
                        </select>
                      ) : (
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                            ROLES_AULA_BADGE_CLASSES[m.rol_aula] ||
                            ROLES_AULA_BADGE_CLASSES.student
                          }`}
                        >
                          {ROLES_AULA_LABELS[m.rol_aula] || m.rol_aula}
                        </span>
                      )}
                    </td>

                    {/* Estado */}
                    <td className="py-3 px-3">
                      {puedeModificarEstado ? (
                        <button
                          onClick={() =>
                            handleCambiarEstado(
                              m.id,
                              m.estado === "activo" ? "suspendido" : "activo"
                            )
                          }
                          className={`text-xs font-semibold px-2 py-0.5 rounded cursor-pointer transition-colors ${
                            m.estado === "activo"
                              ? "bg-emerald-50 text-emerald-700 hover:bg-rose-50 hover:text-rose-700"
                              : "bg-rose-50 text-rose-700 hover:bg-emerald-50 hover:text-emerald-700"
                          }`}
                          title="Click para cambiar estado"
                        >
                          {m.estado === "activo" ? "Activo" : "Suspendido"}
                        </button>
                      ) : (
                        <span
                          className={`text-xs font-semibold ${
                            m.estado === "activo" ? "text-emerald-600" : "text-rose-500"
                          }`}
                        >
                          {m.estado === "activo" ? "Activo" : "Suspendido"}
                        </span>
                      )}
                    </td>

                    {/* Etiqueta Interna */}
                    <td className="py-3 px-3">
                      {editandoEtiquetaId === m.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={etiquetaTexto}
                            onChange={(e) => setEtiquetaTexto(e.target.value)}
                            placeholder="Ej. Comisión A"
                            className="text-xs px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 w-28"
                          />
                          <button
                            onClick={() => handleGuardarEtiqueta(m.id)}
                            className="text-emerald-600 font-bold p-1 text-xs"
                          >
                            ✓
                          </button>
                          <button
                            onClick={() => setEditandoEtiquetaId(null)}
                            className="text-slate-400 p-1 text-xs"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                          <span>{m.etiqueta_interna || "—"}</span>
                          {puedeEditarEtiqueta && (
                            <button
                              onClick={() => {
                                setEditandoEtiquetaId(m.id);
                                setEtiquetaTexto(m.etiqueta_interna || "");
                              }}
                              className="text-slate-400 hover:text-indigo-600 p-0.5 ml-1"
                              title="Editar etiqueta interna"
                            >
                              ✎
                            </button>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Acciones */}
                    <td className="py-3 px-3 text-right">
                      {puedeExpulsar ? (
                        <button
                          onClick={() => handleExpulsar(m)}
                          className="text-xs font-semibold text-rose-600 hover:text-rose-800 p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          Expulsar
                        </button>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
