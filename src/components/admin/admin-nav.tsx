"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const NAV_ITEMS = [
  { href: "/admin/sites", label: "Sites" },
  { href: "/admin/tags", label: "Tags" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/about", label: "About page" },
  { href: "/admin/admins", label: "Admins" },
];

export default function AdminNav({ username }: { username: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <nav className="w-56 shrink-0 bg-deep-ink-panel border-r border-paper/10 flex flex-col">
      <div className="px-5 py-5 border-b border-paper/10">
        <Link href="/" className="font-display text-lg leading-tight block hover:text-sienna transition-colors">
          Sites of Kurdistan
        </Link>
        <p className="font-mono text-[10px] uppercase tracking-widest text-paper/40 mt-1">
          Admin panel
        </p>
      </div>

      <div className="flex-1 py-3">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`block px-5 py-2 font-mono text-sm uppercase tracking-wide transition-colors ${
                isActive
                  ? "text-sienna bg-paper/5 border-l-2 border-sienna"
                  : "text-paper/70 hover:text-paper border-l-2 border-transparent"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className="px-5 py-4 border-t border-paper/10">
        <p className="font-mono text-xs text-paper/50 mb-2">{username}</p>
        <button
          onClick={handleLogout}
          className="font-mono text-xs uppercase tracking-wider text-paper/50 hover:text-sienna transition-colors"
        >
          Sign out
        </button>
      </div>
    </nav>
  );
}
