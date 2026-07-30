"use client";

import { useEffect, useState } from "react";

type Admin = { id: number; username: string; createdAt: string };

export default function AdminAdminsPage() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  function load() {
    setLoading(true);
    fetch("/api/admin/admins")
      .then((r) => r.json())
      .then((d) => setAdmins(d.admins ?? []))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);

    const res = await fetch("/api/admin/admins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (res.ok) {
      setUsername("");
      setPassword("");
      load();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed to create admin");
    }
    setCreating(false);
  }

  async function handleDelete(id: number, username: string) {
    if (!confirm(`Remove admin "${username}"?`)) return;
    const res = await fetch(`/api/admin/admins/${id}`, { method: "DELETE" });
    if (res.ok) {
      load();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error ?? "Failed to delete admin");
    }
  }

  return (
    <div className="p-8 max-w-2xl">
      <h1 className="font-display text-2xl mb-6">Admins</h1>

      {loading ? (
        <p className="font-mono text-sm text-paper/50">Loading…</p>
      ) : (
        <div className="border border-paper/10 rounded-sm overflow-hidden mb-8">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-deep-ink-panel font-mono text-xs uppercase tracking-wider text-paper/50">
                <th className="text-left px-4 py-2.5">Username</th>
                <th className="text-left px-4 py-2.5">Created</th>
                <th className="px-4 py-2.5"></th>
              </tr>
            </thead>
            <tbody>
              {admins.map((a) => (
                <tr key={a.id} className="border-t border-paper/10">
                  <td className="px-4 py-2.5 font-body">{a.username}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-paper/50">
                    {new Date(a.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => handleDelete(a.id, a.username)}
                      className="font-mono text-xs uppercase text-paper/40 hover:text-sienna"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="font-display text-lg mb-3">Add a new admin</h2>
      <form onSubmit={handleCreate} className="flex flex-col gap-3 max-w-sm">
        <div>
          <label className="block font-mono text-xs uppercase tracking-wider text-paper/60 mb-1.5">
            Username
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            minLength={3}
            className="w-full bg-deep-ink-panel border border-paper/20 rounded-sm px-3 py-2 text-paper font-body text-sm focus:outline-none focus:border-sienna"
          />
        </div>
        <div>
          <label className="block font-mono text-xs uppercase tracking-wider text-paper/60 mb-1.5">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            className="w-full bg-deep-ink-panel border border-paper/20 rounded-sm px-3 py-2 text-paper font-body text-sm focus:outline-none focus:border-sienna"
          />
          <p className="font-mono text-[10px] text-paper/40 mt-1">At least 8 characters.</p>
        </div>
        {error && <p className="font-mono text-xs text-sienna">{error}</p>}
        <button
          type="submit"
          disabled={creating}
          className="self-start bg-sienna text-paper font-mono text-sm uppercase tracking-wider px-4 py-2 rounded-sm hover:bg-sienna/90 disabled:opacity-50 transition-colors"
        >
          {creating ? "Creating…" : "Add admin"}
        </button>
      </form>
    </div>
  );
}
