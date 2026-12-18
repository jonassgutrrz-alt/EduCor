import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Si el usuario ya está autenticado, redirigir automáticamente al dashboard
  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="relative min-h-dvh w-full bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 overflow-x-hidden selection:bg-indigo-500 selection:text-white">
      {/* Glow ambiental de fondo */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[450px] bg-gradient-to-b from-indigo-500/15 via-indigo-500/5 to-transparent rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Navegación superior */}
      <header className="sticky top-0 z-50 w-full backdrop-blur-md bg-white/80 dark:bg-slate-950/80 border-b border-slate-200/80 dark:border-slate-800 transition-colors">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <Image
              src="/AulaLink.png"
              alt="Logo AulaLink"
              width={38}
              height={38}
              priority
              className="h-9 w-9 object-contain  transition-transform"
            />
            <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Aula<span className="text-indigo-600 dark:text-indigo-400">Link</span>
            </span>
          </Link>

          {/* CTAs Principales de Cabecera */}
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-xs sm:text-sm font-semibold text-slate-700 hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-400 px-3 py-2 transition-colors"
            >
              Iniciar sesión
            </Link>
            <Link
              href="/registro"
              className="min-h-10 px-4 py-2 text-xs sm:text-sm font-bold text-white rounded-full bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center cursor-pointer"
            >
              Registrarse Gratis
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-12 sm:pt-20 pb-16">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15]">
            Aulas virtuales modernas,{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 bg-clip-text text-transparent">
              simples y accesibles
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
            ¡Creá tus cursos, asigná roles colaborativos (Docente, Ayudante, Alumno),
            compartí materiales y gestioná entregas sin complicaciones!
          </p>

          {/* Dos Call-To-Action Principales Destacados */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <Link
              href="/registro"
              className="w-full sm:w-auto min-h-12 px-7 py-3 text-sm sm:text-base font-bold text-white rounded-full bg-gradient-to-r from-indigo-500 via-indigo-600 to-indigo-700 hover:from-indigo-600 hover:to-indigo-800 shadow-lg shadow-indigo-500/25 active:scale-95 transition-all text-center"
            >
              Comenzar Ahora
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto min-h-12 px-7 py-3 text-sm sm:text-base font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full shadow-sm active:scale-95 transition-all text-center"
            >
              Ya tengo cuenta
            </Link>
          </div>
        </div>

        {/* Pilares Clave */}
        <section className="mt-16 sm:mt-24 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          <div className="p-6 bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
            <div className="h-10 w-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
              Creá tu aula
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Creá tu aula y sé docente o ayudante en la de tus colegas, o alumno en otro curso.
            </p>
          </div>

          <div className="p-6 bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
            </div>
            <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
              Invitación
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Compartí un código alfanumérico instantáneo o invitá por lista de emails. Si aún no tienen cuenta, se vinculan al registrarse.
            </p>
          </div>

          <div className="p-6 bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
            <div className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
              Optimizado y Veloz
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Diseñado para baja latencia y consumo reducido de datos. Tareas, entregas, calificaciones y foro interactivo en tiempo real.
            </p>
          </div>
        </section>

        {/* Sección Resumida de Planes (Gratuito vs Pro) */}
        <section id="planes" className="mt-20 sm:mt-28">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Planes transparentes para cada necesidad
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Comenzá gratis hoy y escalá a Pro cuando lo necesites.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Plan Gratuito */}
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Plan Inicial
                </span>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                  Gratuito
                </h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-slate-900 dark:text-white">$0</span>
                  <span className="text-xs text-slate-500">/ mes de por vida</span>
                </div>
                <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Ideal para docentes particulares o cursos pequeños.
                </p>

                <ul className="mt-6 space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-500 font-bold">✓</span> Hasta <strong>2 aulas creadas</strong>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-500 font-bold">✓</span> Hasta <strong>25 alumnos por aula</strong>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-500 font-bold">✓</span> Tareas, entregas y foro en tiempo real
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-500 font-bold">✓</span> Invitaciones por código y por email
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800">
                <Link
                  href="/registro"
                  className="w-full min-h-11 px-4 py-2.5 text-xs sm:text-sm font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 rounded-xl transition-all flex items-center justify-center"
                >
                  Registrarse Gratis
                </Link>
              </div>
            </div>

            {/* Plan Pro */}
            <div className="relative bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border-2 border-indigo-600 shadow-xl shadow-indigo-500/10 flex flex-col justify-between">
              <span className="absolute -top-3.5 right-6 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-indigo-600 text-white shadow-sm">
                Recomendado
              </span>

              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Para Profesionales
                </span>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                  Plan Pro
                </h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-slate-900 dark:text-white">$4.990</span>
                  <span className="text-xs text-slate-500">ARS / mes</span>
                </div>
                <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Potencia total para profesores e instituciones formativas.
                </p>

                <ul className="mt-6 space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-500 font-bold">✓</span> <strong>Aulas ilimitadas</strong>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-500 font-bold">✓</span> Hasta <strong>150 alumnos por aula</strong>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-500 font-bold">✓</span> Almacenamiento prioritario en la nube
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-500 font-bold">✓</span> Múltiples Docentes y Ayudantes por aula
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-500 font-bold">✓</span> Soporte prioritario 24/7
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800">
                <Link
                  href="/registro"
                  className="w-full min-h-11 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all flex items-center justify-center shadow-md active:scale-95"
                >
                  Empezar con Pro
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-20 border-t border-slate-200 dark:border-slate-800 py-8 bg-white/50 dark:bg-slate-900/50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <Image src="/AulaLink.png" alt="AulaLink" width={24} height={24} />
            <span>AulaLink © 2026 — Plataforma Educativa SaaS</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-indigo-600 transition-colors">
              Iniciar Sesión
            </Link>
            <Link href="/registro" className="hover:text-indigo-600 transition-colors">
              Registrarse
            </Link>
            <Link href="#planes" className="hover:text-indigo-600 transition-colors">
              Planes
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
