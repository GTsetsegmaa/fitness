"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

/** Tries to log in. Resolves with a message to show if it didn't work. */
export type SignIn = (email: string, password: string) => Promise<{ error: string | null }>;

const signInWithBetterAuth: SignIn = async (email, password) => {
  try {
    const { error } = await authClient.signIn.email({ email, password });
    if (!error) return { error: null };
    if (error.status === 429) return { error: "Too many attempts. Wait a minute and try again." };
    return { error: "Wrong email or password." };
  } catch {
    return { error: "Couldn't reach the server. Check your connection and try again." };
  }
};

/** Email + password form. `signIn` is swappable so tests don't need a server. */
export function LoginForm({ signIn = signInWithBetterAuth }: { signIn?: SignIn }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    const result = await signIn(String(form.get("email")), String(form.get("password")));
    if (result.error) {
      setError(result.error);
      setPending(false);
      return;
    }
    router.replace("/");
    router.refresh(); // re-render server components now that there's a session cookie
  }

  const input =
    "h-14 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-lg text-zinc-50 placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2 text-sm font-medium text-zinc-300">
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
          className={input}
        />
      </label>
      <label className="flex flex-col gap-2 text-sm font-medium text-zinc-300">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={input}
        />
      </label>
      {error && (
        <p role="alert" className="text-center text-red-400">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 h-14 w-full rounded-2xl bg-emerald-500 text-lg font-semibold text-zinc-950 disabled:opacity-60"
      >
        {pending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
