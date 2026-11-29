"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useSession } from "@/lib/auth";

const pill =
  "rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300";

export default function AccountBar() {
  const { session, ready } = useSession();
  const router = useRouter();

  async function logOut() {
    await supabase.auth.signOut();
    router.push("/");
  }

  if (!ready) return <div className="h-8" aria-hidden="true" />;

  if (!session)
    return (
      <Link href="/login" className={pill}>
        Log in
      </Link>
    );

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <span className="hidden max-w-48 truncate text-sm text-slate-300 sm:inline" title={session.user.email}>
        {session.user.email}
      </span>
      <Link href="/labs" className={pill}>
        My labs
      </Link>
      <button onClick={logOut} className={pill}>
        Log out
      </button>
    </div>
  );
}