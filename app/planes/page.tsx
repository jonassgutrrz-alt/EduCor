"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  obtenerEstadoSuscripcionAction,
  prepararCheckoutAction,
  EstadoSuscripcion,
} from "@/app/actions/suscripciones";
import { useToast } from "@/components/Toast";

export default function PlanesPage() {
  const [estadoSub, setEstadoSub] = useState<EstadoSuscripcion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [procesandoPago, setProcesandoPago] = useState(false);
  const router = useRouter();
  const { showToast } = useToast();

  useEffect(() => {
    async function cargar() {
      const res = await obtenerEstadoSuscripcionAction();
      if (res.data) {
        setEstadoSub(res.data);
      }
      setCargando(false);
    }
    cargar();
  }, []);

  const handleMejorarPro = async () => {
    setProcesandoPago(true);
    try {
      const res = await prepararCheckoutAction("pro");
      if (res.error) {
        showToast(res.error, "error");
        setProcesandoPago(false);
        return;
      }

      showToast("¡Plan Pro activado con éxito!", "success");
      const updated = await obtenerEstadoSuscripcionAction();
      if (updated.data) setEstadoSub(updated.data);
      setProcesandoPago(false);
      router.push("/dashboard?upgrade=success");
    } catch {
      showToast("Error procesando la solicitud.", "error");
      setProcesandoPago(false);
    }
  };

  if (cargando) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent mb-3" />
        <p className="text-xs sm:text-sm text-slate-500 font-medium">Cargando planes de AulaLink...</p>
      </div>
    );
  }

  const esPro = estadoSub?.planId === "pro";

  return (
    <div className="min-h-dvh w-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-10">
        <header className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
          <Link href="/dashboard" className="flex items-center gap-3">
            <Image src="/AulaLink.png" alt="AulaLink" width={40} height={40} />
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Aula<span className="text-indigo-600 dark:text-indigo-400">Link</span> Planes
            </h1>
          </Link>
          <Link
            href="/dashboard"
            className="text-xs sm:text-sm font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 transition-colors"
          >
            ← Volver al Dashboard
          </Link>
        </header>

        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Planes y Cupos de AulaLink
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Tu plan actual es:{" "}
            <span className="font-bold text-indigo-600 dark:text-indigo-400 uppercase">
              {estadoSub?.planNombre || "Gratuito"}
            </span>{" "}
            ({estadoSub?.aulasCreadas ?? 0} aula(s) creadas)
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Plan Gratuito */}
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Plan Inicial
                </span>
                {!esPro && (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Tu Plan Actual
                  </span>
                )}
              </div>

              <h3 className="text-2xl font-bold mt-2">Gratuito</h3>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-extrabold">$0</span>
                <span className="text-xs text-slate-500">/ mes para siempre</span>
              </div>
              <p className="mt-3 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Ideal para docentes independientes o comisiones pequeñas.
              </p>

              <ul className="mt-6 space-y-3 text-xs sm:text-sm">
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500 font-bold">✓</span> Hasta{" "}
                  <strong>{estadoSub?.planId === "free" ? estadoSub.maxAulasCreadas : 2} aulas creadas</strong>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500 font-bold">✓</span> Hasta{" "}
                  <strong>25 alumnos por aula</strong>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500 font-bold">✓</span> Muro de avisos, materiales y tareas
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500 font-bold">✓</span> Calificaciones y foro en tiempo real
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                disabled={!esPro}
                className="w-full min-h-11 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-default"
              >
                {!esPro ? "Plan Activo" : "Plan Básico"}
              </button>
            </div>
          </div>

          {/* Plan Pro */}
          <div className="relative bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border-2 border-indigo-600 shadow-xl shadow-indigo-600/10 flex flex-col justify-between">
            <span className="absolute -top-3.5 right-6 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-indigo-600 text-white shadow-sm">
              Recomendado
            </span>

            <div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Profesional
                </span>
                {esPro && (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Plan Activo
                  </span>
                )}
              </div>

              <h3 className="text-2xl font-bold mt-2">Plan Pro</h3>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-extrabold">$4.990</span>
                <span className="text-xs text-slate-500">ARS / mes</span>
              </div>
              <p className="mt-3 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Todo lo que necesitas para impartir clases a gran escala.
              </p>

              <ul className="mt-6 space-y-3 text-xs sm:text-sm">
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500 font-bold">✓</span> <strong>Aulas ilimitadas</strong>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500 font-bold">✓</span> Hasta <strong>150 alumnos por aula</strong>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500 font-bold">✓</span> Múltiples Docentes y Ayudantes
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500 font-bold">✓</span> Almacenamiento prioritario
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500 font-bold">✓</span> Soporte prioritario
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={handleMejorarPro}
                disabled={esPro || procesandoPago}
                className="w-full min-h-11 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-emerald-600 rounded-xl transition-all shadow-md active:scale-95 cursor-pointer flex items-center justify-center gap-2"
              >
                {procesandoPago ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Activando suscripción...</span>
                  </>
                ) : esPro ? (
                  <span>✓ Tu Plan Actual</span>
                ) : (
                  <span>Actualizar a Plan Pro</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
