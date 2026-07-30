"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteSiteButton({
  siteId,
  siteName,
}: {
  siteId: number;
  siteName: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    const res = await fetch(`/api/admin/sites/${siteId}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/admin/sites");
      router.refresh();
    } else {
      setDeleting(false);
      setConfirming(false);
    }
  }

  if (confirming) {
    return (
      <div className="flex items-center gap-2 font-mono text-xs">
        <span className="text-paper/60">Delete &quot;{siteName}&quot; permanently?</span>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="text-sienna hover:underline disabled:opacity-50"
        >
          {deleting ? "Deleting…" : "Yes, delete"}
        </button>
        <button onClick={() => setConfirming(false)} className="text-paper/40 hover:text-paper">
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setConfirming(true)}
      className="font-mono text-xs uppercase tracking-wider text-paper/40 hover:text-sienna"
    >
      Delete site
    </button>
  );
}
