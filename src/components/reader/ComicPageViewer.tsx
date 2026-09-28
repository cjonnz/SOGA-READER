import React, { useEffect, useRef, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ComicPageViewerProps {
  src: string;
  pageNumber?: number;
  className?: string;
  onLoaded?: () => void;
  onClick?: () => void;
}

export const ComicPageViewer: React.FC<ComicPageViewerProps> = ({
  src,
  pageNumber,
  className = '',
  onLoaded,
  onClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);

  useEffect(() => {
    let isCancelled = false;
    setLoading(true);
    setError(false);

    async function loadAndDraw() {
      try {
        let finalUrl = src;

        // If from Supabase Storage path, request short-lived Signed URL (60s)
        if (src.includes('supabase.co/storage/v1') || src.startsWith('chapters/')) {
          try {
            const path = src.includes('/object/public/') 
              ? src.split('/object/public/')[1]?.split('/').slice(1).join('/')
              : src;
            const bucket = src.includes('/chapters/') ? 'chapters' : 'pages';

            const { data } = await supabase.storage
              .from(bucket)
              .createSignedUrl(path, 60);

            if (data?.signedUrl) {
              finalUrl = data.signedUrl;
            }
          } catch {
            // Fallback to original url
          }
        }

        const img = new Image();
        img.crossOrigin = 'anonymous';

        img.onload = () => {
          if (isCancelled) return;
          const canvas = canvasRef.current;
          if (!canvas) return;

          const ratio = img.naturalWidth / img.naturalHeight;
          setAspectRatio(ratio);

          // Configure canvas dimensions with high-DPI awareness
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = img.naturalWidth * dpr;
          canvas.height = img.naturalHeight * dpr;

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.scale(dpr, dpr);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight);
          }

          setLoading(false);
          onLoaded?.();
        };

        img.onerror = () => {
          if (isCancelled) return;
          // Retry without crossOrigin if CORS issues
          const fallbackImg = new Image();
          fallbackImg.onload = () => {
            if (isCancelled) return;
            const canvas = canvasRef.current;
            if (!canvas) return;

            const ratio = fallbackImg.naturalWidth / fallbackImg.naturalHeight;
            setAspectRatio(ratio);
            canvas.width = fallbackImg.naturalWidth;
            canvas.height = fallbackImg.naturalHeight;

            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(fallbackImg, 0, 0);
            }
            setLoading(false);
            onLoaded?.();
          };
          fallbackImg.onerror = () => {
            if (isCancelled) return;
            setLoading(false);
            setError(true);
          };
          fallbackImg.src = finalUrl;
        };

        img.src = finalUrl;
      } catch {
        if (!isCancelled) {
          setLoading(false);
          setError(true);
        }
      }
    }

    loadAndDraw();

    return () => {
      isCancelled = true;
    };
  }, [src, onLoaded]);

  return (
    <div 
      ref={containerRef}
      className={`relative select-none overflow-hidden mx-auto bg-neutral-900 ${className}`}
      style={{
        width: '100%',
        maxWidth: '1000px',
        aspectRatio: aspectRatio ? `${aspectRatio}` : undefined,
        minHeight: loading ? '600px' : undefined,
      }}
      onClick={onClick}
    >
      {/* HTML5 Canvas Element rendering the comic page directly in memory */}
      <canvas
        ref={canvasRef}
        className="w-full h-auto block select-none pointer-events-none"
        style={{
          userSelect: 'none',
          WebkitUserSelect: 'none',
        }}
      />

      {/* Transparent Protection Overlay: Blocks right-clicks, dragging and inspecting */}
      <div 
        className="absolute inset-0 z-50 bg-transparent pointer-events-auto cursor-default"
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        aria-hidden="true"
      />

      {/* Loading Placeholder */}
      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-950/90 text-neutral-400 gap-3 z-20">
          <Loader2 size={32} className="animate-spin text-[#FF5500]" />
          <span className="text-xs font-mono tracking-wider">
            {pageNumber ? `Carregando Página ${pageNumber}...` : 'Carregando Página...'}
          </span>
        </div>
      )}

      {/* Error Fallback */}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-950 text-neutral-400 gap-2 p-4 text-center z-20">
          <AlertCircle size={28} className="text-red-500" />
          <p className="text-xs font-sans text-neutral-300">Não foi possível renderizar esta página.</p>
        </div>
      )}
    </div>
  );
};
