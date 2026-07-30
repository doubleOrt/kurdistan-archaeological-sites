"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Login failed");
        setLoading(false);
        return;
      }

      router.push("/admin/sites");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-deep-ink text-paper flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="font-display text-2xl text-center mb-1">Sites of Kurdistan</h1>
        <p className="font-mono text-xs text-center text-paper/50 uppercase tracking-widest mb-8">
          Admin
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="username" className="block font-mono text-xs uppercase tracking-wider text-paper/60 mb-1.5">
              Username
            </label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-deep-ink-panel border border-paper/20 rounded-sm px-3 py-2 text-paper font-body focus:outline-none focus:border-sienna"
            />
          </div>

          <div>
            <label htmlFor="password" className="block font-mono text-xs uppercase tracking-wider text-paper/60 mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-deep-ink-panel border border-paper/20 rounded-sm px-3 py-2 text-paper font-body focus:outline-none focus:border-sienna"
            />
          </div>

          {error && <p className="font-mono text-xs text-sienna">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 bg-sienna text-paper font-mono text-sm uppercase tracking-wider py-2 rounded-sm hover:bg-sienna/90 disabled:opacity-50 transition-colors"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
