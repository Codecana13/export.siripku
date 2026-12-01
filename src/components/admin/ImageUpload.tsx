'use client';

import { useState, useRef, useEffect } from 'react';
import { Upload, X, Image as ImageIcon, Loader } from 'lucide-react';
import { uploadToCloudinary } from '@/lib/cloudinary';

interface ImageUploadProps {
  value?: string;
  onSuccess: (url: string) => void;
  onError?: (error: string) => void;
  label?: string;
  accept?: string;
}

export default function ImageUpload({
  value,
  onSuccess,
  onError,
  label = 'Upload Image',
  accept = 'image/*',
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(value || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync preview with incoming value if changed externally
  useEffect(() => {
    if (value) {
      setPreview(value);
    }
  }, [value]);

  const handleFileSelect = async (file: File) => {
    // Show local preview immediately
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Upload to Cloudinary
    setUploading(true);
    try {
      const result = await uploadToCloudinary(file);
      const uploadedUrl = result.secure_url || result.url;
      setPreview(uploadedUrl);
      onSuccess(uploadedUrl);
    } catch (error) {
      onError?.(error instanceof Error ? error.message : 'Upload failed');
      // Revert to original value on failure
      setPreview(value || null);
    } finally {
      setUploading(false);
      // Reset input value so re-selecting same file triggers onChange
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreview(null);
    onSuccess('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-medium" style={{ color: 'var(--admin-text-secondary)' }}>
          {label}
        </label>
        {preview && !uploading && (
          <button
            type="button"
            onClick={handleRemove}
            className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1 transition-colors"
          >
            <X className="w-3 h-3" /> Remove
          </button>
        )}
      </div>
      
      <div
        className="relative border-2 border-dashed rounded-lg p-2 cursor-pointer transition-all hover:border-cyan-500/50 group"
        style={{ borderColor: 'var(--admin-border)', backgroundColor: 'var(--admin-input-bg)' }}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileSelect(file);
          }}
          className="hidden"
          disabled={uploading}
        />

        {preview ? (
          <div className="relative w-full h-36 bg-black/40 rounded overflow-hidden flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Preview" className="w-full h-full object-cover" />
            {uploading ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 gap-2">
                <Loader className="w-6 h-6 animate-spin text-cyan-400" />
                <span className="text-xs text-cyan-300">Uploading...</span>
              </div>
            ) : (
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <span className="text-xs text-white font-medium bg-black/60 px-2 py-1 rounded">
                  Click to replace
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-6 gap-2">
            <Upload className="w-5 h-5" style={{ color: 'var(--admin-text-muted)' }} />
            <div className="text-center">
              <p className="text-xs font-medium" style={{ color: 'var(--admin-text)' }}>Click to upload</p>
              <p className="text-[10px]" style={{ color: 'var(--admin-text-muted)' }}>or drag and drop</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
