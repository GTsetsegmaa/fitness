import { AccountBar } from "@/components/account-bar";
import { requireUser } from "@/lib/current-user";
import { signOut } from "./actions";

/** Reads the session, so render it inside <Suspense>. The markup lives in <AccountBar>. */
export async function Account() {
  const user = await requireUser();
  return <AccountBar email={user.email} signOutAction={signOut} />;
}
