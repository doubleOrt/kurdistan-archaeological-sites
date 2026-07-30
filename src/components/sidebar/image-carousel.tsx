"use client";

import { useEffect, useState, useCallback } from "react";

type ImageItem = { id: number; filename: string; caption: string };

type Props = {
  images: ImageItem[];
  siteId: number;
  startIndex: number;
  open: boolean;
  onClose: () => void;
};

export default function ImageCarousel({ images, siteId, startIndex, open, onClose }: Props) {
  const [index, setIndex] = useState(startIndex);

  useEffect(() => {
    if (open) setIndex(startIndex);
  }, [open, startIndex]);

  const goNext = useCallback(() => {
    setIndex((i) => (i + 1) % images.length);
  }, [images.length]);

  const goPrev = useCallback(() => {
    setIndex((i) => (i - 1 + images.length) % images.length);
  }, [images.length]);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose, goNext, goPrev]);

  if (!open) return null;

  const current = images[index];

  return (
    <div
      className="fixed inset-0 z-[2000] bg-deep-ink/95 flex items-center justify-center"
      onClick={onClose}
    >
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute top-5 right-6 font-mono text-paper text-2xl leading-none hover:text-sienna z-10"
      >
        ×
      </button>

      <span className="absolute top-6 left-6 font-mono text-xs text-paper/60">
        {index + 1} / {images.length}
      </span>

      {images.length > 1 && (
        <>
          <button
            aria-label="Previous image"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 font-mono text-paper text-3xl px-2 hover:text-sienna z-10"
          >
            ‹
          </button>
          <button
            aria-label="Next image"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 font-mono text-paper text-3xl px-2 hover:text-sienna z-10"
          >
            ›
          </button>
        </>
      )}

      <div
        className="max-w-[90vw] max-h-[85vh] flex flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/uploads/sites/${siteId}/${current.filename}`}
          alt={current.caption || "Site photo"}
          className="max-w-full max-h-[75vh] object-contain"
        />
        {current.caption && (
          <p className="font-body text-sm text-paper/80 text-center max-w-xl">
            {current.caption}
          </p>
        )}
      </div>
    </div>
  );
}
