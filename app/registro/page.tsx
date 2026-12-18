"use client";

import React, { useState, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useToast } from "@/components/Toast";
import { getSafeInternalRedirect } from "@/lib/safe-redirect";

function RegistroForm() {
  const [nombreCompleto, setNombreCompleto] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cargando, setCargando] = useState(false);
  const [registroExitoso, setRegistroExitoso] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = getSafeInternalRedirect(searchParams.get("next"));
  const { showToast } = useToast();

  const handleRegistro = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!nombreCompleto.trim() || !email.trim() || !password) {
      showToast("Por favor completa todos los campos requeridos.", "warning");
      return;
    }

    if (password.length < 6) {
      showToast("La contraseña debe tener al menos 6 caracteres.", "warning");
      return;
    }

    setCargando(true);
    const emailLimpio = email.trim().toLowerCase();

    try {
      // Enviamos nombre_completo en options.data.
      // El trigger de base de datos on_auth_user_created se encarga de crear
      // el perfil en public.usuarios, asignar el plan 'free' en suscripciones
      // y activar invitaciones pendientes.
      const { data, error: authError } = await supabase.auth.signUp({
        email: emailLimpio,
        password: password,
        options: {
          data: {
            nombre_completo: nombreCompleto.trim(),
          },
        },
      });

      if (authError) {
        showToast(`Error al crear la cuenta: ${authError.message}`, "error");
        setCargando(false);
        return;
      }

      // Si Supabase tiene confirmación de email apagada y ya devolvió sesión:
      if (data?.session) {
        showToast("¡Cuenta creada exitosamente! Bienvenido a AulaLink.", "success");
        router.push(nextUrl);
        router.refresh();
        return;
      }

      // Si requiere confirmación por email
      showToast("¡Cuenta registrada! Revisa tu correo de confirmación.", "success");
      setRegistroExitoso(true);
      setCargando(false);
    } catch {
      showToast("Error de conexión. Intente nuevamente.", "error");
      setCargando(false);
    }
  };

  return (
    <div className="relative min-h-dvh w-full flex flex-col justify-center items-center px-4 py-8 bg-slate-50 overflow-x-hidden dark:bg-slate-950">
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl h-72 sm:h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <main className="relative w-full max-w-md sm:max-w-lg lg:max-w-xl transition-all duration-300">
        <div className="w-full bg-white/95 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xl shadow-slate-900/5 p-5 sm:p-8 md:p-10">
          <header className="text-center mb-6 sm:mb-8">
            <div className="flex justify-center mb-3 sm:mb-4">
              <Link href="/">
                <Image
                  src="/AulaLink.png"
                  alt="Logo AulaLink"
                  width={80}
                  height={80}
                  priority
                  className="h-16 w-16 sm:h-20 sm:w-20 object-contain drop-shadow-md transition-transform duration-300 hover:scale-105"
                />
              </Link>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-2">
              Crear cuenta en <span className="text-indigo-600 dark:text-indigo-400">AulaLink</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium">
              Comenzá a crear o unirte a aulas virtuales en segundos
            </p>
          </header>

          {!registroExitoso ? (
            <form onSubmit={handleRegistro} className="space-y-4">
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nombre Completo
                </label>
                <input
                  type="text"
                  required
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                  placeholder="Ej. Ana Pérez"
                  className="w-full min-h-12 px-4 py-2.5 text-slate-900 bg-white dark:bg-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Correo Electrónico
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu.correo@ejemplo.com"
                  className="w-full min-h-12 px-4 py-2.5 text-slate-900 bg-white dark:bg-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Contraseña (mínimo 6 caracteres)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-12 px-4 py-2.5 text-slate-900 bg-white dark:bg-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all placeholder:text-slate-400"
                />
              </div>

              <button
                type="submit"
                disabled={cargando}
                className="w-full min-h-12 px-4 py-3 text-white font-bold rounded-full bg-linear-to-r from-indigo-500 via-indigo-600 to-indigo-700 shadow-md hover:shadow-lg active:scale-95 disabled:opacity-50 transition-all mt-2 cursor-pointer flex items-center justify-center gap-2"
              >
                {cargando ? (
                  <>
                    <svg
                      className="h-4 w-4 animate-spin text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                      />
                    </svg>
                    <span>Creando cuenta...</span>
                  </>
                ) : (
                  <span>Registrarme Gratis</span>
                )}
              </button>

              <div className="text-center pt-2">
                <Link
                  href={`/login${nextUrl !== "/dashboard" ? `?next=${encodeURIComponent(nextUrl)}` : ""}`}
                  className="text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
                >
                  ¿Ya tenés una cuenta?{" "}
                  <span className="underline decoration-indigo-300 underline-offset-4">
                    Iniciá sesión
                  </span>
                </Link>
              </div>
            </form>
          ) : (
            <div className="text-center space-y-4 py-4">
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 mb-2">
                <svg
                  className="w-8 h-8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                ¡Revisá tu bandeja de entrada!
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Te hemos enviado un enlace de confirmación a{" "}
                <strong>{email}</strong>. Verificá tu correo para comenzar a usar tus aulas virtuales.
              </p>
              <div className="pt-4 flex flex-col gap-2">
                <Link
                  href={`/login${nextUrl !== "/dashboard" ? `?next=${encodeURIComponent(nextUrl)}` : ""}`}
                  className="w-full min-h-12 px-4 py-3 text-center text-white font-bold bg-indigo-600 hover:bg-indigo-700 rounded-full transition-all cursor-pointer shadow"
                >
                  Ir al Inicio de Sesión
                </Link>
                <Link
                  href="/"
                  className="text-xs font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 mt-2"
                >
                  Volver a la portada
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function RegistroPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-slate-50 dark:bg-slate-950">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
        </div>
      }
    >
      <RegistroForm />
    </Suspense>
  );
}
