"use client";

import { useState } from "react";

export default function ContactForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError(null);

    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, message }),
    });

    if (res.ok) {
      setStatus("sent");
      setEmail("");
      setMessage("");
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Something went wrong. Please try again.");
      setStatus("error");
    }
  }

  if (status === "sent") {
    return <p className="font-body text-sm text-survey-green">Thanks — your message was recorded.</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 max-w-md">
      <div>
        <label htmlFor="contact-email" className="block font-mono text-xs uppercase tracking-wider mb-1.5">
          Your email
        </label>
        <input
          id="contact-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full bg-white border border-black/40 rounded-sm px-3 py-2 text-ink font-body text-sm focus:outline-none focus:border-sienna"
        />
      </div>
      <div>
        <label htmlFor="contact-message" className="block font-mono text-xs uppercase tracking-wider mb-1.5">
          Message
        </label>
        <textarea
          id="contact-message"
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full bg-white border border-black/40 rounded-sm px-3 py-2 text-ink font-body text-sm focus:outline-none focus:border-sienna resize-y"
        />
      </div>
      {error && <p className="font-mono text-xs text-sienna">{error}</p>}
      <button
        type="submit"
        disabled={status === "sending"}
        className="self-start bg-black text-paper font-mono text-sm uppercase tracking-wider px-4 py-2 rounded-sm hover:bg-black/70 active:bg-black/50 disabled:opacity-50 transition-colors cursor-pointer"
      >
        {status === "sending" ? "Sending…" : "Send"}
      </button>
    </form>
  );
}
