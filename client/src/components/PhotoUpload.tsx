import React, { useRef, useState } from 'react';
import { Camera, X, Upload, Loader2 } from 'lucide-react';
import { apiUpload } from '../hooks/useApi';
import type { Photo } from '../types';

interface Props {
  workOrderId: string;
  uploadedBy: 'tenant' | 'manager';
  onUploaded: (photos: Photo[]) => void;
}

export default function PhotoUpload({ workOrderId, uploadedBy, onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<{ file: File; url: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const newPreviews = Array.from(files).map(file => ({
      file,
      url: URL.createObjectURL(file)
    }));
    setPreviews(prev => [...prev, ...newPreviews]);
  };

  const removePreview = (index: number) => {
    setPreviews(prev => {
      URL.revokeObjectURL(prev[index].url);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleUpload = async () => {
    if (previews.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      previews.forEach(p => formData.append('photos', p.file));
      formData.append('uploaded_by', uploadedBy);
      const photos = await apiUpload<Photo[]>(`/uploads/work-orders/${workOrderId}/photos`, formData);
      onUploaded(photos);
      previews.forEach(p => URL.revokeObjectURL(p.url));
      setPreviews([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={e => handleFiles(e.target.files)}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="btn-secondary text-sm w-full justify-center"
      >
        <Camera className="w-4 h-4" />
        Add Photos
      </button>

      {previews.length > 0 && (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            {previews.map((p, i) => (
              <div key={i} className="relative group">
                <img
                  src={p.url}
                  alt={p.file.name}
                  className="w-full h-20 object-cover rounded-lg border border-gray-200"
                />
                <button
                  type="button"
                  onClick={() => removePreview(i)}
                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
          {error && <p className="text-red-600 text-xs">{error}</p>}
          <button
            type="button"
            onClick={handleUpload}
            disabled={uploading}
            className="btn-primary text-sm w-full justify-center"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {uploading ? 'Uploading...' : `Upload ${previews.length} Photo${previews.length > 1 ? 's' : ''}`}
          </button>
        </div>
      )}
    </div>
  );
}
