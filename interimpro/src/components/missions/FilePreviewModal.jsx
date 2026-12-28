import React, { useState } from 'react';
import { X, Download, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

const isImage = (url = '', name = '') => {
  const ext = (name || url).split('.').pop().toLowerCase();
  return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext);
};

export default function FilePreviewModal({ open, onClose, url, name }) {
  const [zoom, setZoom] = React.useState(1);

  if (!open || !url) return null;

  const image = isImage(url, name);

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/90 flex flex-col"
      onClick={onClose}
    >
      {/* Toolbar */}
      <div
        className="flex items-center justify-between px-4 py-3 bg-black/60 backdrop-blur border-b border-white/10 flex-shrink-0"
        onClick={e => e.stopPropagation()}
      >
        <p className="text-sm text-white/80 truncate max-w-xs">{name || 'Fiche de paie'}</p>
        <div className="flex items-center gap-2">
          {image && (
            <>
              <Button size="sm" variant="ghost" className="text-white hover:text-white hover:bg-white/10" onClick={() => setZoom(z => Math.max(0.5, z - 0.25))}>
                <ZoomOut className="w-4 h-4" />
              </Button>
              <span className="text-xs text-white/60 w-12 text-center">{Math.round(zoom * 100)}%</span>
              <Button size="sm" variant="ghost" className="text-white hover:text-white hover:bg-white/10" onClick={() => setZoom(z => Math.min(3, z + 0.25))}>
                <ZoomIn className="w-4 h-4" />
              </Button>
            </>
          )}
          <a href={url} download={name} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>
            <Button size="sm" variant="ghost" className="text-white hover:text-white hover:bg-white/10">
              <Download className="w-4 h-4 mr-1.5" /> Télécharger
            </Button>
          </a>
          <Button size="sm" variant="ghost" className="text-white hover:text-white hover:bg-white/10" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Content */}
      <div
        className="flex-1 overflow-auto flex items-center justify-center p-4"
        onClick={e => e.stopPropagation()}
      >
        {image ? (
          <img
            src={url}
            alt={name}
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center', transition: 'transform 0.2s', maxWidth: '100%' }}
          />
        ) : (
          <iframe
            src={url}
            title={name}
            className="w-full h-full rounded-lg border-0"
            style={{ minHeight: '80vh' }}
          />
        )}
      </div>
    </div>
  );
}