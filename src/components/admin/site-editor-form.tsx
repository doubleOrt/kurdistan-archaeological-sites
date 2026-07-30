"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { SiteDetail } from "@/lib/server/sites-data";

type Props = {
  site?: SiteDetail; // undefined when creating a new site
};

type NameField = { name: string; isPrimary: boolean };

export default function SiteEditorForm({ site }: Props) {
  const router = useRouter();
  const isNew = !site;

  const [primaryName, setPrimaryName] = useState(site?.primaryName ?? "");
  const [latitude, setLatitude] = useState(site ? String(site.latitude) : "");
  const [longitude, setLongitude] = useState(site ? String(site.longitude) : "");
  const [description, setDescription] = useState(site?.description ?? "");
  const [ageEstYearStart, setAgeEstYearStart] = useState(
    site?.ageEstYearStart !== null && site?.ageEstYearStart !== undefined
      ? String(site.ageEstYearStart)
      : ""
  );
  const [ageEstYearEnd, setAgeEstYearEnd] = useState(
    site?.ageEstYearEnd !== null && site?.ageEstYearEnd !== undefined
      ? String(site.ageEstYearEnd)
      : ""
  );
  const [ageEstLabel, setAgeEstLabel] = useState(site?.ageEstLabel ?? "");
  const [names, setNames] = useState<NameField[]>(
    site?.names.map((n) => ({ name: n.name, isPrimary: n.isPrimary })) ?? [
      { name: "", isPrimary: true },
    ]
  );
  const [tagInput, setTagInput] = useState("");
  const [tagLabels, setTagLabels] = useState<string[]>(site?.tags.map((t) => t.label) ?? []);
  const [allTags, setAllTags] = useState<{ label: string; slug: string }[]>([]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/tags")
      .then((r) => r.json())
      .then((d) => setAllTags(d.tags ?? []));
  }, []);

  const tagSuggestions = allTags
    .filter(
      (t) =>
        t.label.toLowerCase().includes(tagInput.toLowerCase()) &&
        !tagLabels.includes(t.label) &&
        tagInput.trim().length > 0
    )
    .slice(0, 6);

  function addTag(label: string) {
    const clean = label.trim().toLowerCase();
    if (!clean || tagLabels.includes(clean)) return;
    setTagLabels((prev) => [...prev, clean]);
    setTagInput("");
  }

  function removeTag(label: string) {
    setTagLabels((prev) => prev.filter((t) => t !== label));
  }

  function updateName(index: number, field: Partial<NameField>) {
    setNames((prev) => prev.map((n, i) => (i === index ? { ...n, ...field } : n)));
  }

  function setPrimaryAt(index: number) {
    setNames((prev) => prev.map((n, i) => ({ ...n, isPrimary: i === index })));
  }

  function addNameField() {
    setNames((prev) => [...prev, { name: "", isPrimary: false }]);
  }

  function removeNameField(index: number) {
    setNames((prev) => {
      const next = prev.filter((_, i) => i !== index);
      // If we removed the primary, promote the first remaining as primary.
      if (!next.some((n) => n.isPrimary) && next.length > 0) next[0].isPrimary = true;
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedMessage(null);

    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);
    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      setError("Latitude and longitude must be valid numbers.");
      return;
    }

    const cleanNames = names.map((n) => ({ ...n, name: n.name.trim() })).filter((n) => n.name);
    if (cleanNames.length === 0) {
      setError("At least one name is required.");
      return;
    }
    if (!cleanNames.some((n) => n.isPrimary)) cleanNames[0].isPrimary = true;

    const primary = cleanNames.find((n) => n.isPrimary)!.name;

    const payload = {
      primaryName: primary,
      latitude: lat,
      longitude: lon,
      description,
      ageEstYearStart: ageEstYearStart.trim() ? parseInt(ageEstYearStart, 10) : null,
      ageEstYearEnd: ageEstYearEnd.trim() ? parseInt(ageEstYearEnd, 10) : null,
      ageEstLabel,
      names: cleanNames,
      tagLabels,
    };

    setSaving(true);
    try {
      const url = isNew ? "/api/admin/sites" : `/api/admin/sites/${site!.id}`;
      const method = isNew ? "POST" : "PUT";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to save");
        setSaving(false);
        return;
      }

      if (isNew) {
        const data = await res.json();
        router.push(`/admin/sites/${data.id}`);
      } else {
        setSavedMessage("Saved.");
        router.refresh();
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 max-w-2xl">
      {/* Names */}
      <fieldset className="flex flex-col gap-2">
        <label className="font-mono text-xs uppercase tracking-wider text-paper/60">Names</label>
        {names.map((n, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              type="text"
              value={n.name}
              onChange={(e) => updateName(i, { name: e.target.value })}
              placeholder="Site name"
              className="flex-1 bg-deep-ink-panel border border-paper/20 rounded-sm px-3 py-2 text-paper font-body text-sm focus:outline-none focus:border-sienna"
            />
            <label className="flex items-center gap-1.5 font-mono text-xs text-paper/60 whitespace-nowrap">
              <input
                type="radio"
                name="primaryName"
                checked={n.isPrimary}
                onChange={() => setPrimaryAt(i)}
              />
              primary
            </label>
            {names.length > 1 && (
              <button
                type="button"
                onClick={() => removeNameField(i)}
                className="font-mono text-xs text-paper/40 hover:text-sienna px-1"
              >
                ×
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={addNameField}
          className="self-start font-mono text-xs text-paper/50 hover:text-sienna mt-1"
        >
          + add alternate name
        </button>
      </fieldset>

      {/* Coordinates */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block font-mono text-xs uppercase tracking-wider text-paper/60 mb-1.5">
            Latitude
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
            required
            className="w-full bg-deep-ink-panel border border-paper/20 rounded-sm px-3 py-2 text-paper font-mono text-sm focus:outline-none focus:border-sienna"
          />
        </div>
        <div>
          <label className="block font-mono text-xs uppercase tracking-wider text-paper/60 mb-1.5">
            Longitude
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={longitude}
            onChange={(e) => setLongitude(e.target.value)}
            required
            className="w-full bg-deep-ink-panel border border-paper/20 rounded-sm px-3 py-2 text-paper font-mono text-sm focus:outline-none focus:border-sienna"
          />
        </div>
      </div>

      {/* Age estimate */}
      <fieldset className="flex flex-col gap-2">
        <label className="font-mono text-xs uppercase tracking-wider text-paper/60">
          Age estimate
        </label>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-mono text-[10px] text-paper/40 mb-1">
              Start year (BCE negative, CE positive)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={ageEstYearStart}
              onChange={(e) => setAgeEstYearStart(e.target.value)}
              placeholder="e.g. -6000"
              className="w-full bg-deep-ink-panel border border-paper/20 rounded-sm px-3 py-2 text-paper font-mono text-sm focus:outline-none focus:border-sienna"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] text-paper/40 mb-1">
              End year (blank = still in use / unknown)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={ageEstYearEnd}
              onChange={(e) => setAgeEstYearEnd(e.target.value)}
              placeholder="e.g. -2000"
              className="w-full bg-deep-ink-panel border border-paper/20 rounded-sm px-3 py-2 text-paper font-mono text-sm focus:outline-none focus:border-sienna"
            />
          </div>
        </div>
        <div>
          <label className="block font-mono text-[10px] text-paper/40 mb-1">
            Human-readable label (shown in sidebar instead of raw years, if set)
          </label>
          <input
            type="text"
            value={ageEstLabel}
            onChange={(e) => setAgeEstLabel(e.target.value)}
            placeholder="e.g. c. 6000 BCE – present"
            className="w-full bg-deep-ink-panel border border-paper/20 rounded-sm px-3 py-2 text-paper font-body text-sm focus:outline-none focus:border-sienna"
          />
        </div>
      </fieldset>

      {/* Description */}
      <div>
        <label className="block font-mono text-xs uppercase tracking-wider text-paper/60 mb-1.5">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={6}
          className="w-full bg-deep-ink-panel border border-paper/20 rounded-sm px-3 py-2 text-paper font-body text-sm focus:outline-none focus:border-sienna resize-y"
        />
      </div>

      {/* Tags */}
      <div>
        <label className="block font-mono text-xs uppercase tracking-wider text-paper/60 mb-1.5">
          Tags
        </label>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {tagLabels.map((label) => (
            <span
              key={label}
              className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border border-survey-green/50 text-survey-green"
            >
              {label}
              <button
                type="button"
                onClick={() => removeTag(label)}
                className="hover:text-sienna"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="relative">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTag(tagInput);
              }
            }}
            placeholder="Type a tag and press Enter…"
            className="w-full bg-deep-ink-panel border border-paper/20 rounded-sm px-3 py-2 text-paper font-body text-sm focus:outline-none focus:border-sienna"
          />
          {tagSuggestions.length > 0 && (
            <div className="absolute z-10 mt-1 w-full bg-deep-ink-panel border border-paper/20 rounded-sm overflow-hidden">
              {tagSuggestions.map((t) => (
                <button
                  key={t.slug}
                  type="button"
                  onClick={() => addTag(t.label)}
                  className="block w-full text-left px-3 py-1.5 text-sm hover:bg-paper/10"
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Images — only available once the site exists */}
      {site ? (
        <ImageManager siteId={site.id} initialImages={site.images} />
      ) : (
        <p className="font-mono text-xs text-paper/40">
          Save the site first to add images.
        </p>
      )}

      {error && <p className="font-mono text-sm text-sienna">{error}</p>}
      {savedMessage && <p className="font-mono text-sm text-survey-green">{savedMessage}</p>}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="bg-sienna text-paper font-mono text-sm uppercase tracking-wider px-5 py-2 rounded-sm hover:bg-sienna/90 disabled:opacity-50 transition-colors"
        >
          {saving ? "Saving…" : isNew ? "Create site" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Image manager — upload, reorder-by-sortOrder display, caption edit, delete
// ---------------------------------------------------------------------------
function ImageManager({
  siteId,
  initialImages,
}: {
  siteId: number;
  initialImages: SiteDetail["images"];
}) {
  const [images, setImages] = useState(initialImages);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadError(null);

    const formData = new FormData();
    Array.from(files).forEach((f) => formData.append("images", f));

    try {
      const res = await fetch(`/api/admin/sites/${siteId}/images`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setUploadError(data.error ?? "Upload failed");
        setUploading(false);
        return;
      }
      const data = await res.json();
      setImages((prev) => [
        ...prev,
        ...data.images.map((img: { id: number; filename: string; sortOrder: number }) => ({
          id: img.id,
          filename: img.filename,
          caption: "",
          sortOrder: img.sortOrder,
        })),
      ]);
    } catch {
      setUploadError("Something went wrong during upload.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDelete(imageId: number) {
    setImages((prev) => prev.filter((img) => img.id !== imageId));
    await fetch(`/api/admin/sites/${siteId}/images/${imageId}`, { method: "DELETE" });
  }

  async function handleCaptionChange(imageId: number, caption: string) {
    setImages((prev) => prev.map((img) => (img.id === imageId ? { ...img, caption } : img)));
  }

  async function handleCaptionBlur(imageId: number, caption: string) {
    await fetch(`/api/admin/sites/${siteId}/images/${imageId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caption }),
    });
  }

  return (
    <div>
      <label className="block font-mono text-xs uppercase tracking-wider text-paper/60 mb-1.5">
        Images
      </label>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mb-3">
        {images.map((img) => (
          <div key={img.id} className="flex flex-col gap-1">
            <div className="relative aspect-square rounded-sm overflow-hidden border border-paper/20">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/uploads/sites/${siteId}/${img.filename}`}
                alt={img.caption || ""}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => handleDelete(img.id)}
                className="absolute top-1 right-1 bg-deep-ink/80 text-paper rounded-full w-6 h-6 flex items-center justify-center text-sm hover:bg-sienna"
                aria-label="Delete image"
              >
                ×
              </button>
            </div>
            <input
              type="text"
              value={img.caption}
              onChange={(e) => handleCaptionChange(img.id, e.target.value)}
              onBlur={(e) => handleCaptionBlur(img.id, e.target.value)}
              placeholder="Caption…"
              className="bg-deep-ink-panel border border-paper/10 rounded-sm px-2 py-1 text-paper font-body text-xs focus:outline-none focus:border-sienna"
            />
          </div>
        ))}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => handleFiles(e.target.files)}
        disabled={uploading}
        className="font-mono text-xs text-paper/60"
      />
      {uploading && <p className="font-mono text-xs text-paper/40 mt-1">Uploading…</p>}
      {uploadError && <p className="font-mono text-xs text-sienna mt-1">{uploadError}</p>}
    </div>
  );
}
