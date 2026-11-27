import Link from "next/link";
import { getSession } from "@/lib/auth";
import { UserMenu } from "@/components/user-menu";

export function SessionUserMenuFallback() {
  return <div className="h-8 w-8 rounded-sm bg-surface-subtle" aria-hidden />;
}

/** Session chrome only — kept out of the root layout so page navigations are not blocked on auth(). */
export async function SessionUserMenu() {
  const session = await getSession();
  const user = session?.user ?? null;

  if (user) {
    return <UserMenu user={user} />;
  }

  return (
    <Link
      href="/auth/signin"
      className="pressable btn-ink inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-sm px-3 text-xs font-medium"
    >
      Sign in
    </Link>
  );
}
