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
  const loadedImageRef = useRef<HTMLImageElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  // IntersectionObserver Virtualization: Only render heavy canvas when within 800px of viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsVisible(entry.isIntersecting);
        });
      },
      {
        rootMargin: '800px 0px 800px 0px',
        threshold: 0.01,
      }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);

  // Image Loading & Canvas Drawing with GPU memory lifecycle
  useEffect(() => {
    // If not visible and not loaded yet, wait until near viewport to download
    if (!isVisible && !loadedImageRef.current) return;

    let isCancelled = false;

    // Helper to draw loaded image onto HTML5 canvas
    const drawToCanvas = (img: HTMLImageElement) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ratio = img.naturalWidth / img.naturalHeight;
      setAspectRatio(ratio);

      // High-DPI screen support (capped at 2x to avoid GPU memory explosion)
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

    // If image is already cached in memory, draw immediately
    if (loadedImageRef.current) {
      if (isVisible) {
        requestAnimationFrame(() => {
          if (!isCancelled && loadedImageRef.current) {
            drawToCanvas(loadedImageRef.current);
          }
        });
      }
      return;
    }

    setLoading(true);
    setError(false);

    async function loadAndDraw() {
      try {
        let finalUrl = src;

        // If from Supabase Storage path, request short-lived Signed URL if needed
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
          loadedImageRef.current = img;
          drawToCanvas(img);
        };

        img.onerror = () => {
          if (isCancelled) return;
          // Retry without crossOrigin if CORS issues
          const fallbackImg = new Image();
          fallbackImg.onload = () => {
            if (isCancelled) return;
            loadedImageRef.current = fallbackImg;
            drawToCanvas(fallbackImg);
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
  }, [src, isVisible, onLoaded]);

  return (
    <div 
      ref={containerRef}
      className={`relative select-none overflow-hidden mx-auto bg-neutral-900 ${className}`}
      style={{
        width: '100%',
        maxWidth: '1000px',
        aspectRatio: aspectRatio ? `${aspectRatio}` : undefined,
        minHeight: !aspectRatio ? '600px' : undefined,
      }}
      onClick={onClick}
    >
      {/* Virtualized Canvas: Only mounts and allocates bitmap memory when in/near viewport */}
      {isVisible ? (
        <canvas
          ref={canvasRef}
          className="w-full h-auto block select-none pointer-events-none"
          style={{
            userSelect: 'none',
            WebkitUserSelect: 'none',
          }}
        />
      ) : (
        <div 
          className="w-full bg-neutral-900/60 flex items-center justify-center"
          style={{ aspectRatio: aspectRatio ? `${aspectRatio}` : '2/3', minHeight: '600px' }}
        />
      )}

      {/* Transparent Protection Overlay: Blocks right-clicks, dragging and inspecting */}
      <div 
        className="absolute inset-0 z-50 bg-transparent pointer-events-auto cursor-default"
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        aria-hidden="true"
      />

      {/* Loading Placeholder */}
      {loading && isVisible && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-950/80 text-neutral-400 gap-3 z-20">
          <Loader2 size={30} className="animate-spin text-[#FF5500]" />
          <span className="text-xs font-mono tracking-wider">
            {pageNumber ? `Página ${pageNumber}...` : 'Carregando...'}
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
