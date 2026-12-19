/** Who's logged in, and a way out. `signOutAction` is the server action that ends the session. */
export function AccountBar({
  email,
  signOutAction,
}: {
  email: string;
  signOutAction: () => Promise<void>;
}) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm text-zinc-400">
      <span className="truncate">Signed in as {email}</span>
      <form action={signOutAction}>
        <button
          type="submit"
          className="h-11 shrink-0 rounded-xl border border-zinc-700 px-4 font-medium text-zinc-200 hover:bg-zinc-900"
        >
          Log out
        </button>
      </form>
    </div>
  );
}
