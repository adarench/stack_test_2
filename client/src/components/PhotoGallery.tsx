import React, { useState } from 'react';
import { X, ChevronLeft, ChevronRight, Image } from 'lucide-react';
import type { Photo } from '../types';

interface Props {
  photos: Photo[];
}

export default function PhotoGallery({ photos }: Props) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (photos.length === 0) {
    return (
      <div className="flex items-center gap-2 text-gray-400 text-sm py-4">
        <Image className="w-4 h-4" />
        No photos attached
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {photos.map((photo, i) => (
          <button
            key={photo.id}
            onClick={() => setLightboxIndex(i)}
            className="relative group overflow-hidden rounded-lg border border-gray-200 aspect-square hover:ring-2 hover:ring-brand-500 transition-all"
          >
            <img
              src={`/uploads/${photo.filename}`}
              alt={photo.original_name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
            <span className="absolute bottom-1 left-1 right-1 text-xs text-white bg-black/50 px-1 py-0.5 rounded truncate opacity-0 group-hover:opacity-100 transition-opacity">
              {photo.uploaded_by === 'tenant' ? 'Tenant' : 'Manager'}
            </span>
          </button>
        ))}
      </div>

      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            className="absolute top-4 right-4 text-white hover:text-gray-300"
            onClick={() => setLightboxIndex(null)}
          >
            <X className="w-8 h-8" />
          </button>

          {lightboxIndex > 0 && (
            <button
              className="absolute left-4 text-white hover:text-gray-300"
              onClick={(e) => { e.stopPropagation(); setLightboxIndex(i => i! - 1); }}
            >
              <ChevronLeft className="w-10 h-10" />
            </button>
          )}
          {lightboxIndex < photos.length - 1 && (
            <button
              className="absolute right-4 text-white hover:text-gray-300"
              onClick={(e) => { e.stopPropagation(); setLightboxIndex(i => i! + 1); }}
            >
              <ChevronRight className="w-10 h-10" />
            </button>
          )}

          <img
            src={`/uploads/${photos[lightboxIndex].filename}`}
            alt={photos[lightboxIndex].original_name}
            className="max-h-full max-w-full object-contain rounded-lg"
            onClick={e => e.stopPropagation()}
          />
          <p className="absolute bottom-4 text-white text-sm opacity-75">
            {lightboxIndex + 1} / {photos.length} — {photos[lightboxIndex].original_name}
          </p>
        </div>
      )}
    </>
  );
}
