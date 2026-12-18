"use client";

import React, { useState, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useToast } from "@/components/Toast";
import { getSafeInternalRedirect } from "@/lib/safe-redirect";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cargando, setCargando] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = getSafeInternalRedirect(searchParams.get("next"));
  const { showToast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      showToast("Por favor completa todos los campos.", "warning");
      return;
    }

    setCargando(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password: password,
        });

      if (authError || !authData.user) {
        showToast(
          "Credenciales incorrectas. Verifica tu correo y contraseña.",
          "error"
        );
        setCargando(false);
        return;
      }

      // Con Supabase Auth conectado, el trigger on_auth_user_created maneja la creación de perfiles.
      showToast("¡Sesión iniciada con éxito!", "success");
      router.push(nextUrl);
      router.refresh();
    } catch {
      showToast("Error de conexión. Intente nuevamente.", "error");
      setCargando(false);
    }
  };

  return (
    <div className="relative min-h-dvh w-full flex flex-col justify-center items-center px-4 py-8 sm:px-6 md:px-8 lg:px-12 bg-slate-50 overflow-x-hidden dark:bg-slate-950">
      {/* Ambient background glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl h-72 sm:h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <main className="relative w-full max-w-md sm:max-w-lg lg:max-w-xl transition-all duration-300">
        <div className="w-full bg-white/95 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xl shadow-slate-900/5 p-5 sm:p-8 md:p-10">
          <header className="text-center mb-6 sm:mb-8">
            <Link href="/" className="inline-block transition-transform hover:scale-105 mb-3 sm:mb-4">
              <Image
                src="/AulaLink.png"
                alt="Logo AulaLink"
                width={80}
                height={80}
                priority
              />
            </Link>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Ingresar a Aula<span className="text-indigo-600 dark:text-indigo-400">Link</span>
            </h1>
            <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium leading-relaxed max-w-sm mx-auto">
              Accedé a tus aulas virtuales, materiales de estudio y tareas
            </p>
          </header>

          <form onSubmit={handleLogin} className="space-y-4 sm:space-y-5">
            <div>
              <label
                htmlFor="email-input"
                className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Correo Electrónico
              </label>
              <input
                id="email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu.correo@ejemplo.com"
                className="w-full min-h-12 px-3.5 sm:px-4 py-2.5 text-base sm:text-sm text-slate-900 bg-white dark:bg-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition-all placeholder:text-slate-400 shadow-sm"
              />
            </div>

            <div>
              <label
                htmlFor="password-input"
                className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Contraseña
              </label>
              <input
                id="password-input"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-12 px-3.5 sm:px-4 py-2.5 text-base sm:text-sm text-slate-900 bg-white dark:bg-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition-all placeholder:text-slate-400 shadow-sm"
              />
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="w-full min-h-12 px-4 py-3 text-sm sm:text-base font-bold text-white rounded-full bg-linear-to-r from-indigo-500 via-indigo-600 to-indigo-700 shadow-md shadow-indigo-500/25 hover:from-indigo-600 hover:to-indigo-800 hover:shadow-lg hover:shadow-indigo-500/35 active:scale-95 disabled:opacity-50 disabled:pointer-events-none transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer mt-2"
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
                  <span>Iniciando sesión...</span>
                </>
              ) : (
                <span>Ingresar</span>
              )}
            </button>

            <div className="text-center pt-2">
              <Link
                href={`/registro${nextUrl !== "/dashboard" ? `?next=${encodeURIComponent(nextUrl)}` : ""}`}
                className="text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
              >
                ¿No tenés una cuenta?{" "}
                <span className="underline decoration-indigo-300 underline-offset-4">
                  Registrate ahora
                </span>
              </Link>
            </div>
          </form>

          <footer className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80 text-center">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Aula Virtual AulaLink © 2026
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-slate-50 dark:bg-slate-950">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
