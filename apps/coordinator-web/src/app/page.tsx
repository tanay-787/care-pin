"use client";

import { trpc } from "@/trpc/client";

export default function Home() {
  const { data: health, isLoading } = trpc.health.useQuery();
  const { data: greeting } = trpc.greet.useQuery({ name: "Sister Sunita" });

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-slate-50">
      <div className="max-w-md w-full p-6 bg-white rounded-2xl shadow-sm border border-slate-200 text-center">
        <div className="w-12 h-12 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center mx-auto mb-4 font-bold text-xl">
          CP
        </div>
        <h1 className="text-2xl font-bold text-slate-800 mb-2">CarePin Monorepo</h1>
        <p className="text-sm text-slate-500 mb-6">
          tRPC v11 End-to-End Starter Pipeline
        </p>

        <div className="bg-slate-50 p-4 rounded-xl text-left border border-slate-100 space-y-2">
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-500">tRPC Status:</span>
            <span className="font-semibold text-teal-600">
              {isLoading ? "Checking..." : health?.status?.toUpperCase()}
            </span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-500">Server Message:</span>
            <span className="text-slate-700 text-xs font-mono">
              {health?.message}
            </span>
          </div>
          {greeting && (
            <div className="pt-2 border-t border-slate-200 text-xs text-slate-600">
              {greeting.greeting}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
