"use client";

import { useRef, useState, type DragEvent, type ChangeEvent } from "react";
import { UploadCloud, X } from "lucide-react";
import { adminApi } from "@/lib/admin/api";

interface ImageDropzoneProps {
  token: string;
  folder: "hero" | "players" | "news" | "sponsors" | "backers" | "general";
  value: string;
  onChange: (url: string) => void;
  label?: string;
}

export function ImageDropzone({ token, folder, value, onChange, label = "Image" }: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setError(null);
    setUploading(true);
    try {
      const res = await adminApi.uploadImage(token, file, folder);
      onChange(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
  }

  return (
    <div className="space-y-1.5">
      <span className="block text-xs uppercase text-neutral-400">{label}</span>
      {value ? (
        <div className="relative inline-block rounded-lg border border-neutral-700 bg-neutral-950 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt={label} className="h-28 w-44 object-cover rounded" />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1 text-white hover:bg-red-500 cursor-pointer"
            title="Remove image"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors cursor-pointer ${
            dragging
              ? "border-red-500 bg-red-500/10 text-white"
              : "border-neutral-700 bg-neutral-950 text-neutral-400 hover:border-neutral-500"
          }`}
        >
          <UploadCloud className="h-6 w-6 mb-2 text-neutral-400" />
          <span className="text-xs font-medium">
            {uploading ? "Uploading..." : "Drag & drop an image here, or click to browse"}
          </span>
          <span className="text-[11px] text-neutral-500 mt-1">PNG, JPG, WEBP, SVG (max 4MB)</span>
        </div>
      )}
      <input ref={inputRef} type="file" accept="image/*" onChange={onFileChange} className="hidden" />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
