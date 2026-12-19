import Link from "next/link";
import { Suspense } from "react";
import { Account } from "./account";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col bg-zinc-950 px-4 py-6 text-zinc-50">
      {/* Reads the session at request time; the rest of the page is static and loads instantly. */}
      <Suspense fallback={<div className="h-11" />}>
        <Account />
      </Suspense>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <p className="text-sm font-medium uppercase tracking-widest text-emerald-400">
          Milestone 1
        </p>
        <h1 className="text-4xl font-bold tracking-tight">Fitness</h1>
        <p className="max-w-xs text-lg text-zinc-400">
          It&apos;s live. Next up: logging your first workout.
        </p>
        <button
          type="button"
          disabled
          className="h-14 w-full max-w-xs rounded-2xl bg-emerald-500 text-lg font-semibold text-zinc-950 opacity-60"
        >
          Start workout (coming soon)
        </button>
        <Link
          href="/exercises"
          className="flex h-14 w-full max-w-xs items-center justify-center rounded-2xl border border-zinc-700 text-lg font-semibold hover:bg-zinc-900"
        >
          Browse exercises
        </Link>
      </div>
    </main>
  );
}
