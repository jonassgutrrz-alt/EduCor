"use client";

import React, { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { crearAulaAction, unirseAulaAction } from "@/app/actions/aulas";
import {
  obtenerEstadoSuscripcionAction,
  EstadoSuscripcion,
} from "@/app/actions/suscripciones";
import {
  RolAula,
  ROLES_AULA_LABELS,
  ROLES_AULA_BADGE_CLASSES,
} from "@/lib/rbac";
import { useToast } from "@/components/Toast";

interface AulaItem {
  inscripcionId: number;
  materiaId: number;
  nombre: string;
  descripcion: string | null;
  rolAula: RolAula;
  estadoInscripcion: string;
  archivada: boolean;
  codigoInvitacion: string;
  codigoActivo: boolean;
  docenteNombre?: string;
}

export default function DashboardPage() {
  const [usuarioNombre, setUsuarioNombre] = useState("");
  const [aulas, setAulas] = useState<AulaItem[]>([]);
  const [estadoSub, setEstadoSub] = useState<EstadoSuscripcion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [filtroArchivadas, setFiltroArchivadas] = useState(false);

  // Modales
  const [modalCrearAbierto, setModalCrearAbierto] = useState(false);
  const [nombreNuevaAula, setNombreNuevaAula] = useState("");
  const [descNuevaAula, setDescNuevaAula] = useState("");
  const [creandoAula, setCreandoAula] = useState(false);

  const [modalUnirseAbierto, setModalUnirseAbierto] = useState(false);
  const [codigoUnirse, setCodigoUnirse] = useState("");
  const [uniendose, setUniendose] = useState(false);

  const [modalLimiteAbierto, setModalLimiteAbierto] = useState(false);
  const [mensajeLimite, setMensajeLimite] = useState("");

  const router = useRouter();
  const { showToast } = useToast();

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      setUsuarioNombre(
        user.user_metadata?.nombre_completo ||
          user.email?.split("@")[0] ||
          "Docente"
      );

      // 1. Obtener estado de suscripción y límites
      const subRes = await obtenerEstadoSuscripcionAction();
      if (subRes.data) {
        setEstadoSub(subRes.data);
      }

      // 2. Consultar inscripciones join materias
      const { data: inscripcionesData, error: inscError } = await supabase
        .from("inscripciones")
        .select(
          `
          id,
          rol_aula,
          estado,
          materias (
            id,
            nombre,
            descripcion,
            codigo_invitacion,
            codigo_activo,
            archivada,
            usuarios:docente_id (
              nombre_completo
            )
          )
        `
        )
        .eq("usuario_id", user.id);

      if (inscError) {
        console.error("Error al cargar aulas:", inscError.message);
      } else if (inscripcionesData) {
        const formateadas: AulaItem[] = [];

        for (const item of inscripcionesData) {
          const mat = item.materias as unknown as {
            id: number;
            nombre: string;
            descripcion: string | null;
            codigo_invitacion: string;
            codigo_activo: boolean;
            archivada: boolean;
            usuarios?: { nombre_completo: string } | null;
          } | null;

          if (mat) {
            formateadas.push({
              inscripcionId: item.id,
              materiaId: mat.id,
              nombre: mat.nombre,
              descripcion: mat.descripcion,
              rolAula: (item.rol_aula as RolAula) || "student",
              estadoInscripcion: item.estado || "activo",
              archivada: !!mat.archivada,
              codigoInvitacion: mat.codigo_invitacion || "",
              codigoActivo: mat.codigo_activo !== false,
              docenteNombre: mat.usuarios?.nombre_completo || "Docente",
            });
          }
        }

        setAulas(formateadas);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  }, [router]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const handleCerrarSesion = async () => {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const handleCrearAula = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombreNuevaAula.trim()) return;

    setCreandoAula(true);
    const res = await crearAulaAction({
      nombre: nombreNuevaAula,
      descripcion: descNuevaAula,
    });

    setCreandoAula(false);

    if (res.error) {
      if (res.error === "LIMITE_PLAN_ALCANZADO") {
        setMensajeLimite(
          res.message ||
            "Has alcanzado el límite de aulas permitidas por tu plan actual."
        );
        setModalCrearAbierto(false);
        setModalLimiteAbierto(true);
      } else {
        showToast(res.error, "error");
      }
      return;
    }

    showToast("¡Aula virtual creada con éxito!", "success");
    setNombreNuevaAula("");
    setDescNuevaAula("");
    setModalCrearAbierto(false);
    await cargarDatos();
    if (res.materiaId) {
      router.push(`/dashboard/materia/${res.materiaId}`);
    }
  };

  const handleUnirseAula = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codigoUnirse.trim()) return;

    setUniendose(true);
    const res = await unirseAulaAction(codigoUnirse);
    setUniendose(false);

    if (res.error) {
      showToast(res.error, "error");
      return;
    }

    if (res.alreadyJoined) {
      showToast("Ya sos miembro de esta aula virtual.", "info");
    } else {
      showToast(
        `¡Te uniste con éxito a ${res.nombreMateria || "el aula"}!`,
        "success"
      );
    }

    setCodigoUnirse("");
    setModalUnirseAbierto(false);
    await cargarDatos();
    if (res.materiaId) {
      router.push(`/dashboard/materia/${res.materiaId}`);
    }
  };

  // Filtrado de aulas: no archivadas por defecto, o archivadas si el usuario es owner y activa el filtro
  const aulasFiltradas = aulas.filter((a) =>
    filtroArchivadas ? a.archivada && a.rolAula === "owner" : !a.archivada
  );

  const hayArchivadas = aulas.some(
    (a) => a.archivada && a.rolAula === "owner"
  );

  if (cargando) {
    return (
      <div className="min-h-dvh w-full flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 px-4">
        <Image
          src="/AulaLink.png"
          alt="AulaLink Logo"
          width={64}
          height={64}
          priority
          className="mb-4 drop-shadow"
        />
        <div className="h-7 w-7 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent mb-3" />
        <p className="text-sm font-medium">Cargando tus aulas virtuales...</p>
      </div>
    );
  }

  return (
    <div className="min-h-dvh w-full bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 py-6 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        {/* Cabecera Principal */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between sm:justify-start gap-4">
            <Link href="/dashboard" className="flex items-center gap-3 group">
              <Image
                src="/AulaLink.png"
                alt="AulaLink Logo"
                width={42}
                height={42}
                priority
                className="transition-transform group-hover:scale-105"
              />
              <div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                  Aula<span className="text-indigo-600 dark:text-indigo-400">Link</span>
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Hola, <span className="font-semibold text-slate-700 dark:text-slate-200">{usuarioNombre}</span>
                </p>
              </div>
            </Link>

            <button
              onClick={handleCerrarSesion}
              className="sm:hidden p-2 text-rose-600 bg-rose-50 dark:bg-rose-950/40 rounded-xl"
              title="Cerrar sesión"
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M16 13v-2H7V8l-5 4 5 4v-3zM20 3H10c-1.1 0-2 .9-2 2v4h2V5h10v14H10v-4H8v4c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z" />
              </svg>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
            {/* Indicador de Plan y Cupo */}
            <div className="flex items-center gap-2">
              <div className="text-right">
                <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {estadoSub?.aulasCreadas ?? 0} /{" "}
                  {estadoSub?.planId === "pro" ? "∞" : estadoSub?.maxAulasCreadas ?? 2} aulas creadas
                </span>
                <span className="inline-block text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  Plan {estadoSub?.planNombre || "Gratuito"}
                </span>
              </div>
              <Link
                href="/planes"
                className="px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 rounded-lg transition-colors border border-indigo-200 dark:border-indigo-900"
              >
                {estadoSub?.planId === "pro" ? "Ver Plan" : "Mejorar"}
              </Link>
            </div>

            <button
              onClick={handleCerrarSesion}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 rounded-xl transition-all"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M16 13v-2H7V8l-5 4 5 4v-3zM20 3H10c-1.1 0-2 .9-2 2v4h2V5h10v14H10v-4H8v4c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z" />
              </svg>
              <span>Salir</span>
            </button>
          </div>
        </header>

        {/* Barra de Acciones Principales */}
        <section className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Mis Aulas Virtuales
            </h2>
            {hayArchivadas && (
              <button
                onClick={() => setFiltroArchivadas(!filtroArchivadas)}
                className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  filtroArchivadas
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {filtroArchivadas ? "Ver Activas" : "Ver Archivadas"}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Botón Unirse a un aula */}
            <button
              onClick={() => setModalUnirseAbierto(true)}
              className="flex-1 sm:flex-none min-h-11 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
              </svg>
              <span>Unirse a un aula</span>
            </button>

            {/* Botón Crear aula */}
            <button
              onClick={() => {
                if (estadoSub && !estadoSub.puedeCrearAulas) {
                  setMensajeLimite(
                    `Alcanzaste el límite de ${estadoSub.maxAulasCreadas} aulas creadas de tu Plan ${estadoSub.planNombre}. Mejorá tu plan para seguir creando.`
                  );
                  setModalLimiteAbierto(true);
                } else {
                  setModalCrearAbierto(true);
                }
              }}
              className="flex-1 sm:flex-none min-h-11 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              <span>Crear aula</span>
            </button>
          </div>
        </section>

        {/* Grilla de Aulas */}
        <main>
          {aulasFiltradas.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 p-12 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-center space-y-4">
              <div className="h-16 w-16 mx-auto rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {filtroArchivadas
                  ? "No tenés aulas archivadas."
                  : "Aún no formás parte de ningún aula virtual."}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {filtroArchivadas
                  ? "Las aulas archivadas por vos como creador aparecerán en esta sección."
                  : "Podés crear un aula para tus alumnos o unirte a una existente con el código de 7 caracteres."}
              </p>
              {!filtroArchivadas && (
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={() => setModalCrearAbierto(true)}
                    className="min-h-11 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-md active:scale-95 cursor-pointer"
                  >
                    Crear mi primera aula
                  </button>
                  <button
                    onClick={() => setModalUnirseAbierto(true)}
                    className="min-h-11 px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 rounded-xl transition-all cursor-pointer"
                  >
                    Unirme con código
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {aulasFiltradas.map((aula) => (
                <div
                  key={aula.inscripcionId}
                  className={`group flex flex-col justify-between p-5 rounded-2xl border transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${
                    aula.archivada
                      ? "bg-slate-100/80 dark:bg-slate-800/40 border-slate-300 dark:border-slate-700 opacity-80"
                      : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                          ROLES_AULA_BADGE_CLASSES[aula.rolAula] ||
                          ROLES_AULA_BADGE_CLASSES.student
                        }`}
                      >
                        {ROLES_AULA_LABELS[aula.rolAula] || "Alumno"}
                      </span>

                      {aula.archivada && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          Archivada
                        </span>
                      )}
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1">
                        {aula.nombre}
                      </h4>
                      {aula.descripcion && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                          {aula.descripcion}
                        </p>
                      )}
                    </div>

                    {aula.rolAula !== "owner" && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 pt-1">
                        <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span>Prof: {aula.docenteNombre}</span>
                      </p>
                    )}

                    {aula.rolAula === "owner" && (
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
                        <span className="font-mono font-bold tracking-wider">
                          Código: {aula.codigoInvitacion}
                        </span>
                        <span
                          className={`text-[10px] font-semibold ${
                            aula.codigoActivo ? "text-emerald-600" : "text-rose-500"
                          }`}
                        >
                          {aula.codigoActivo ? "Activo" : "Pausado"}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-end">
                    <button
                      onClick={() =>
                        router.push(`/dashboard/materia/${aula.materiaId}`)
                      }
                      className="w-full sm:w-auto min-h-10 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-600 dark:hover:text-white transition-all duration-150 active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>Ingresar al aula</span>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Modal Crear Aula */}
      {modalCrearAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Crear Nueva Aula Virtual
              </h3>
              <button
                onClick={() => setModalCrearAbierto(false)}
                className="text-slate-400 hover:text-slate-600 text-lg p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCrearAula} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nombre del Aula / Materia *
                </label>
                <input
                  type="text"
                  required
                  value={nombreNuevaAula}
                  onChange={(e) => setNombreNuevaAula(e.target.value)}
                  placeholder="Ej. Matemática 5to Año"
                  className="w-full min-h-11 px-3.5 py-2 text-sm text-slate-900 bg-slate-50 dark:bg-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Descripción (opcional)
                </label>
                <textarea
                  rows={2}
                  value={descNuevaAula}
                  onChange={(e) => setDescNuevaAula(e.target.value)}
                  placeholder="Ej. Aula virtual para comisiones matutinas..."
                  className="w-full px-3.5 py-2 text-sm text-slate-900 bg-slate-50 dark:bg-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 text-xs text-indigo-900 dark:text-indigo-300">
                Al crear el aula serás asignado como <strong>Creador (owner)</strong> y se generará automáticamente tu código de invitación.
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalCrearAbierto(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creandoAula || !nombreNuevaAula.trim()}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-md active:scale-95 disabled:opacity-50 cursor-pointer flex items-center gap-2"
                >
                  {creandoAula ? (
                    <>
                      <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>Creando...</span>
                    </>
                  ) : (
                    <span>Crear Aula</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Unirse a un Aula */}
      {modalUnirseAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Unirse a un Aula Virtual
              </h3>
              <button
                onClick={() => setModalUnirseAbierto(false)}
                className="text-slate-400 hover:text-slate-600 text-lg p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUnirseAula} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Código de Invitación (7 caracteres)
                </label>
                <input
                  type="text"
                  required
                  maxLength={7}
                  value={codigoUnirse}
                  onChange={(e) => setCodigoUnirse(e.target.value.toUpperCase())}
                  placeholder="Ej. ABC1234"
                  className="w-full min-h-12 text-center tracking-widest text-lg font-mono font-bold px-3.5 py-2 text-slate-900 bg-slate-50 dark:bg-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalUnirseAbierto(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={uniendose || !codigoUnirse.trim()}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-md active:scale-95 disabled:opacity-50 cursor-pointer flex items-center gap-2"
                >
                  {uniendose ? (
                    <>
                      <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>Verificando...</span>
                    </>
                  ) : (
                    <span>Unirme</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Límite Alcanzado */}
      {modalLimiteAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-2xl text-center space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="h-14 w-14 mx-auto rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 flex items-center justify-center">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>

            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              Límite del Plan Alcanzado
            </h3>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {mensajeLimite}
            </p>

            <div className="pt-3 flex flex-col sm:flex-row gap-2">
              <Link
                href="/planes"
                className="w-full py-2.5 px-4 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md transition-all text-center"
              >
                Ver Planes y Mejorar
              </Link>
              <button
                onClick={() => setModalLimiteAbierto(false)}
                className="w-full py-2.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
