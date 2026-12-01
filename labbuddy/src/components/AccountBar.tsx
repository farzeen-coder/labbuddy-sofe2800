"use client";
// Top-right account area (Fadeel): "Log in", or the student's email with "My labs" and "Log out".
// v2.0: sits inside the blue .app-header, so it uses white text on a translucent outline.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useSession } from "@/lib/auth";

const pill =
  "rounded-control border border-white/40 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-white/15";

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
      <span className="hidden max-w-48 truncate text-sm text-white/80 sm:inline" title={session.user.email}>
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
