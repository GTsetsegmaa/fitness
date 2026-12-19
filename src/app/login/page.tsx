import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Log in · Fitness" };

// Static: no session read here, so the page is instant. There's no sign-up link on purpose:
// the one account is created with `npm run user:create`.
export default function LoginPage() {
  return (
    <main className="flex flex-1 flex-col justify-center gap-8 bg-zinc-950 px-4 py-6 text-zinc-50">
      <h1 className="text-center text-4xl font-bold tracking-tight">Fitness</h1>
      <div className="mx-auto w-full max-w-xs">
        <LoginForm />
      </div>
    </main>
  );
}
