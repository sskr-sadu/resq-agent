"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, LogIn, Shield, UserPlus } from "lucide-react";

export default function Auth() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <button
          onClick={() => router.push("/")}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-white/60 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-red-500 shadow-lg shadow-red-500/30">
            <Shield className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white">Assistance Portal</h1>
          <p className="mt-3 text-blue-200">
            Access your emergency profile or create one for disaster support.
          </p>
        </div>

        <div className="space-y-4">
          <button
            onClick={() => router.push("/login")}
            className="flex w-full items-center gap-4 rounded-2xl border border-blue-400/30 bg-blue-600 p-5 text-left text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-500 active:scale-95"
          >
            <span className="rounded-xl bg-blue-500 p-3">
              <LogIn className="h-7 w-7" />
            </span>
            <span>
              <span className="block text-xl font-bold">Login</span>
              <span className="text-sm text-blue-100">Open your emergency dashboard</span>
            </span>
          </button>

          <button
            onClick={() => router.push("/register")}
            className="flex w-full items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-5 text-left text-white shadow-lg transition hover:bg-white/15 active:scale-95"
          >
            <span className="rounded-xl bg-white/10 p-3">
              <UserPlus className="h-7 w-7" />
            </span>
            <span>
              <span className="block text-xl font-bold">Create Profile</span>
              <span className="text-sm text-white/60">Set up needs, devices, and emergency contacts</span>
            </span>
          </button>
        </div>
      </div>
    </main>
  );
}
