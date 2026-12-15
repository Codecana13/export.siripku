'use client';

import { useState } from 'react';
import { Upload, X } from 'lucide-react';

export default function UploadZone() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setError(null);
    setSelectedFile(file);
  };

  const handleRemove = () => {
    setSelectedFile(null);
    setError(null);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || 'Upload failed');
      }

      setSelectedFile(null);
      // Reload page to reflect new media in the server-rendered list
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <form onSubmit={handleUpload} className="space-y-3">
        <div
          className={`admin-card p-8 text-center transition-all cursor-pointer border-2 border-dashed rounded-xl ${selectedFile ? 'border-cyan-400 bg-cyan-500/5' : 'border-transparent hover:border-cyan-400/50'}`}
        >
          <input
            type="file"
            name="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />
          <label
            htmlFor="file-upload-input"
            className="cursor-pointer"
            onClick={(e) => {
              e.preventDefault();
              const input = document.getElementById('file-upload-input') as HTMLInputElement | null;
              input?.click();
            }}
          >
            {selectedFile ? (
              <>
                <X className="w-5 h-5 text-cyan-400 mb-2" onClick={(e) => { e.stopPropagation(); handleRemove(); }} />
                <p className="text-sm font-medium" style={{ color: 'var(--admin-text)' }}>
                  {selectedFile.name}
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--admin-text-muted)' }}>
                  Klik untuk ganti file
                </p>
              </>
            ) : (
              <>
                <Upload className="w-8 h-8 mx-auto mb-3 text-cyan-400" />
                <p className="text-sm font-medium" style={{ color: 'var(--admin-text)' }}>
                  Drag & drop files here, or click to browse
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--admin-text-muted)' }}>
                  PNG, JPG, WebP up to 10MB
                </p>
              </>
            )}
          </label>
          <input id="file-upload-input" type="file" name="file" accept="image/*" className="hidden" onChange={handleFileChange} />
        </div>

        {selectedFile && (
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={uploading}
              className="admin-btn admin-btn-primary flex-1 disabled:opacity-50"
            >
              {uploading ? 'Mengunggah...' : 'Upload Sekarang'}
            </button>
            <button type="button" onClick={handleRemove} className="admin-btn admin-btn-secondary">
              Batal
            </button>
          </div>
        )}

        {error && (
          <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}
      </form>

      {!selectedFile && error && (
        <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error}
        </div>
      )}
    </div>
  );
}
