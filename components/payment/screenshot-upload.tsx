"use client";

import { useState, useRef } from "react";
import Image from "next/image";

type ScreenshotUploadProps = {
  onUpload: (publicUrl: string) => void;
};

export function ScreenshotUpload({ onUpload }: ScreenshotUploadProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploading(true);

    try {
      // Get presigned URL
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type,
          size: file.size,
          folder: "payments",
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to get upload URL");
      }

      const { uploadUrl, publicUrl } = await res.json();

      // Upload to R2
      const uploadRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });

      if (!uploadRes.ok) {
        throw new Error("Failed to upload file");
      }

      setPreview(URL.createObjectURL(file));
      onUpload(publicUrl);
    } catch (err: any) {
      setError(err.message ?? "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="text-sm font-medium text-foreground">
        Upload GCash Screenshot
      </label>

      {preview && (
        <div className="relative w-full h-48 rounded-xl overflow-hidden border border-border">
          <Image src={preview} alt="Payment screenshot" fill className="object-contain" />
        </div>
      )}

      <label
        className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary/50 hover:bg-surface-hover transition-all"
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={handleFileChange}
          disabled={uploading}
        />
        {uploading ? (
          <div className="flex flex-col items-center gap-2">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <span className="text-sm text-muted">Uploading...</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <span className="text-2xl">📎</span>
            <span className="text-sm text-muted">
              {preview ? "Replace screenshot" : "Click to upload screenshot"}
            </span>
            <span className="text-xs text-muted">PNG, JPG up to 10MB</span>
          </div>
        )}
      </label>

      {error && <p className="text-sm text-error">{error}</p>}
    </div>
  );
}
