"use client";

import React, { useState, useEffect, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { unirseAulaAction } from "@/app/actions/aulas";
import { useToast } from "@/components/Toast";

function JoinContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const codeParam = searchParams.get("code") || "";

  const [codigo, setCodigo] = useState(codeParam.toUpperCase());
  const [cargando, setCargando] = useState(false);
  const [autoIntentado, setAutoIntentado] = useState(false);
  const { showToast } = useToast();

  const handleUnirse = async (codeToJoin?: string) => {
    const finalCode = (codeToJoin || codigo).trim().toUpperCase();
    if (!finalCode) {
      showToast("Ingresá un código de invitación.", "warning");
      return;
    }

    setCargando(true);
    try {
      const res = await unirseAulaAction(finalCode);
      if (res.error) {
        showToast(res.error, "error");
        setCargando(false);
        return;
      }

      if (res.alreadyJoined) {
        showToast("Ya sos miembro de esta aula virtual.", "info");
      } else {
        showToast(`¡Te uniste exitosamente a ${res.nombreMateria || "el aula"}!`, "success");
      }

      router.push(`/dashboard/materia/${res.materiaId}`);
    } catch {
      showToast("Error de conexión al unirse al aula.", "error");
      setCargando(false);
    }
  };

  useEffect(() => {
    if (codeParam && !autoIntentado) {
      setAutoIntentado(true);
      handleUnirse(codeParam);
    }
  }, [codeParam, autoIntentado]);

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-xl text-center space-y-6">
        <div className="flex justify-center">
          <Image
            src="/AulaLink.png"
            alt="AulaLink"
            width={72}
            height={72}
            priority
            className="drop-shadow"
          />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Unirse a un Aula Virtual
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Ingresá el código de 7 caracteres proporcionado por tu docente
          </p>
        </div>

        <div className="space-y-4">
          <input
            type="text"
            maxLength={7}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
            placeholder="Ej. ABC1234"
            className="w-full text-center tracking-widest text-xl font-mono uppercase font-bold py-3 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
          />

          <button
            onClick={() => handleUnirse()}
            disabled={cargando || !codigo.trim()}
            className="w-full min-h-12 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl transition-all shadow-md active:scale-95 cursor-pointer flex items-center justify-center gap-2"
          >
            {cargando ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Verificando aula...</span>
              </>
            ) : (
              <span>Unirme al Aula</span>
            )}
          </button>
        </div>

        <div className="pt-2">
          <Link
            href="/dashboard"
            className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          >
            ← Volver a mi Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-slate-50 dark:bg-slate-950">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
        </div>
      }
    >
      <JoinContent />
    </Suspense>
  );
}
