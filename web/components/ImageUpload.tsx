"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";

interface Props {
  onImage: (base64: string, mimeType: string, preview: string) => void;
  disabled?: boolean;
}

export default function ImageUpload({ onImage, disabled }: Props) {
  const [preview, setPreview] = useState<string | null>(null);

  const processFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const [meta, base64] = dataUrl.split(",");
        const mimeType = meta.match(/:(.*?);/)?.[1] ?? "image/jpeg";
        setPreview(dataUrl);
        onImage(base64, mimeType, dataUrl);
      };
      reader.readAsDataURL(file);
    },
    [onImage]
  );

  const onDrop = useCallback(
    (files: File[]) => {
      if (files[0]) processFile(files[0]);
    },
    [processFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [] },
    maxFiles: 1,
    disabled,
  });

  return (
    <div className="w-full">
      <div
        {...getRootProps()}
        className={`relative flex flex-col items-center justify-center w-full rounded-2xl border-2 border-dashed transition-all cursor-pointer
          ${isDragActive ? "border-indigo-400 bg-indigo-50" : "border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50"}
          ${disabled ? "opacity-50 cursor-not-allowed" : ""}
          ${preview ? "p-2" : "p-12"}`}
      >
        <input {...getInputProps()} />

        {preview ? (
          <div className="relative w-full">
            <img
              src={preview}
              alt="Uploaded product"
              className="w-full max-h-64 object-contain rounded-xl"
            />
            {!disabled && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPreview(null);
                }}
                className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full w-7 h-7 flex items-center justify-center text-sm transition-colors"
              >
                ✕
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="text-5xl mb-4">📷</div>
            <p className="text-slate-600 font-medium text-center">
              {isDragActive ? "Drop it here" : "Drag & drop a product photo"}
            </p>
            <p className="text-slate-400 text-sm mt-1">or click to browse</p>
          </>
        )}
      </div>

      <label className="mt-3 flex items-center justify-center gap-2 w-full py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 text-sm font-medium cursor-pointer hover:bg-slate-50 transition-colors md:hidden">
        <span>📸</span> Take a photo
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) processFile(file);
          }}
          disabled={disabled}
        />
      </label>
    </div>
  );
}
