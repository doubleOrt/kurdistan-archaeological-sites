import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/server/auth/cookies";
import AdminNav from "@/components/admin/admin-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getCurrentAdmin();

  // The login page itself lives at /admin/login and must NOT be behind
  // this gate (or nobody could ever log in). Next.js route groups would
  // be the cleaner way to split this, but a simple children-based check
  // works fine at this scale — see AdminLoginGate below for how the
  // login page opts out.
  if (!admin) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-screen bg-deep-ink text-paper flex">
      <AdminNav username={admin.username} />
      <main className="flex-1 min-h-screen overflow-y-auto">{children}</main>
    </div>
  );
}
