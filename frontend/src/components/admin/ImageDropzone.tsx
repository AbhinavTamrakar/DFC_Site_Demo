"use client";

import { useRef, useState, type DragEvent, type ChangeEvent, type MouseEvent } from "react";
import { Loader2, UploadCloud, X } from "lucide-react";
import { adminApi } from "@/lib/admin/api";

type UploadFolder = "hero" | "players" | "news" | "sponsors" | "backers" | "products" | "general";

interface ImageDropzoneProps {
  /** Legacy shared-upload mode: uploads to /admin/upload under this folder. */
  token?: string;
  folder?: UploadFolder;
  /** Custom upload mode, e.g. the dedicated logo/favicon endpoint. */
  uploadFile?: (file: File) => Promise<string>;
  value: string;
  onChange: (url: string) => void;
  label?: string;
  /** How the preview image is fitted inside its frame. */
  fit?: "cover" | "contain";
  accept?: string;
  maxSizeMb?: number;
  /** Optional helper text; defaults to the accepted file types and size limit. */
  hint?: string;
  /** Tailwind sizing classes for the preview frame. */
  previewClassName?: string;
  /** Optional async remove handler. When omitted, removing clears the URL locally. */
  onRemove?: () => void | Promise<void>;
}

export function ImageDropzone({
  token,
  folder,
  uploadFile,
  value,
  onChange,
  label = "Image",
  fit = "cover",
  accept = "image/*",
  maxSizeMb = 4,
  hint,
  previewClassName = "h-28 w-44",
  onRemove,
}: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolvedHint = hint ?? `PNG, JPG, WEBP, SVG (max ${maxSizeMb} MB)`;
  const busy = uploading || removing;

  async function handleFile(file: File) {
    setError(null);

    if (file.size > maxSizeMb * 1024 * 1024) {
      setError(`Image must be ${maxSizeMb} MB or smaller.`);
      return;
    }

    setUploading(true);
    try {
      let url: string;
      if (uploadFile) {
        url = await uploadFile(file);
      } else if (token && folder) {
        const res = await adminApi.uploadImage(token, file, folder);
        url = res.url;
      } else {
        setError("Upload is not configured.");
        return;
      }
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (busy) return;
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) void handleFile(file);
  }

  async function handleRemove(e: MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    setError(null);
    if (!onRemove) {
      onChange("");
      return;
    }
    setRemoving(true);
    try {
      await onRemove();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove image");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <span className="block text-xs uppercase text-neutral-400">{label}</span>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`rounded-lg border-2 border-dashed p-2 transition-colors ${
          dragging
            ? "border-red-500 bg-red-500/10"
            : "border-neutral-700 bg-neutral-950 hover:border-neutral-500"
        }`}
      >
        {value ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div
              className={`relative shrink-0 overflow-hidden rounded border border-neutral-700 bg-neutral-900 ${previewClassName}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={value}
                alt={label}
                className={`h-full w-full ${fit === "contain" ? "object-contain" : "object-cover"}`}
              />
            </div>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="min-w-0 flex-1 rounded-md px-2 py-3 text-left text-xs text-neutral-400 cursor-pointer hover:bg-neutral-900 hover:text-neutral-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="flex items-center gap-2 font-medium text-neutral-200">
                {uploading ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <UploadCloud className="h-4 w-4 shrink-0" />
                )}
                {uploading
                  ? "Uploading..."
                  : removing
                    ? "Removing..."
                    : "Drop a new image here or click to replace"}
              </span>
              <span className="mt-1 block text-[11px] text-neutral-500">{resolvedHint}</span>
            </button>
            <button
              type="button"
              onClick={handleRemove}
              disabled={busy}
              title="Remove image"
              aria-label="Remove image"
              className="self-start rounded-md p-1.5 text-neutral-400 cursor-pointer hover:bg-red-500/15 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
            >
              {removing ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="flex w-full flex-col items-center justify-center px-4 py-6 text-center text-neutral-400 cursor-pointer hover:text-neutral-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="mb-2 h-6 w-6 animate-spin text-neutral-400" />
            ) : (
              <UploadCloud className="mb-2 h-6 w-6 text-neutral-400" />
            )}
            <span className="text-xs font-medium">
              {uploading ? "Uploading..." : "Drag & drop an image here, or click to browse"}
            </span>
            <span className="mt-1 text-[11px] text-neutral-500">{resolvedHint}</span>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={onFileChange}
        className="hidden"
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
