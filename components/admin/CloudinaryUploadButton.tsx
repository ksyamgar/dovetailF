'use client';

import React, { useRef, useState } from 'react';
import { cmsStyles } from './AdminStyles';
import { notify } from '@/lib/ui/notify';

interface Props {
  label?: string;
  accept?: string;
  folder?: string;
  resourceType?: 'image' | 'video' | 'raw' | 'auto';
  onUploaded: (url: string) => void;
  compact?: boolean;
}

export default function CloudinaryUploadButton({
  label = 'UPLOAD',
  accept = 'image/*',
  folder = 'dovetail/uploads',
  resourceType = 'auto',
  onUploaded,
  compact = false,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);
      formData.append('resourceType', resourceType);

      const res = await fetch('/api/cloudinary/upload', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Upload failed');
      }
      notify.success(`Uploaded ${file.name} to studio media hosting.`);
      onUploaded(json.url);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload error';
      setError(msg);
      notify.error(`Upload failed: ${msg}`);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFile}
        style={{ display: 'none' }}
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        style={{
          ...cmsStyles.btnSecondary,
          ...(compact ? { padding: '4px 6px', fontSize: '8.5px', letterSpacing: '0.06em' } : {}),
          whiteSpace: 'nowrap',
          opacity: uploading ? 0.6 : 1,
        }}
      >
        {uploading ? 'UPLOADING...' : label}
      </button>
      {error && (
        <span style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', color: '#c62828' }}>
          {error}
        </span>
      )}
    </div>
  );
}
