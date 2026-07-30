"use client";

import { useEffect, useState } from "react";

type Message = {
  id: number;
  email: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    fetch("/api/admin/messages")
      .then((r) => r.json())
      .then((d) => setMessages(d.messages ?? []))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function toggleRead(id: number, isRead: boolean) {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, isRead } : m)));
    await fetch(`/api/admin/messages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isRead }),
    });
  }

  async function handleDelete(id: number) {
    setMessages((prev) => prev.filter((m) => m.id !== id));
    await fetch(`/api/admin/messages/${id}`, { method: "DELETE" });
  }

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="font-display text-2xl mb-6">Messages</h1>

      {loading ? (
        <p className="font-mono text-sm text-paper/50">Loading…</p>
      ) : messages.length === 0 ? (
        <p className="font-mono text-sm text-paper/40">No messages yet.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`border rounded-sm p-4 ${
                m.isRead ? "border-paper/10 opacity-60" : "border-sienna/40"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-sm">{m.email}</span>
                <span className="font-mono text-xs text-paper/40">
                  {new Date(m.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="font-body text-sm whitespace-pre-wrap mb-3">{m.message}</p>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => toggleRead(m.id, !m.isRead)}
                  className="font-mono text-xs uppercase text-survey-green hover:underline"
                >
                  Mark as {m.isRead ? "unread" : "read"}
                </button>
                <button
                  onClick={() => handleDelete(m.id)}
                  className="font-mono text-xs uppercase text-paper/40 hover:text-sienna"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
