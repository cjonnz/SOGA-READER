import React, { useState, useEffect } from 'react';
import { getCachedImageUrl, cacheAndGetImageUrl } from '../../services/imageCache';

interface CachedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  fallbackSrc?: string;
  enableCache?: boolean;
}

export const CachedImage: React.FC<CachedImageProps> = ({
  src,
  fallbackSrc,
  enableCache = true,
  alt = '',
  className = '',
  referrerPolicy = 'no-referrer',
  ...rest
}) => {
  const [displaySrc, setDisplaySrc] = useState<string>(src);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [hasError, setHasError] = useState<boolean>(false);

  useEffect(() => {
    if (!enableCache || !src || src.startsWith('data:')) {
      setDisplaySrc(src);
      return;
    }

    let isMounted = true;

    // Fast synchronous-like IndexedDB check
    getCachedImageUrl(src).then((cached) => {
      if (!isMounted) return;
      if (cached) {
        setDisplaySrc(cached);
      } else {
        // Not yet cached: download into IndexedDB in background
        cacheAndGetImageUrl(src).then((newCached) => {
          if (isMounted && newCached) {
            setDisplaySrc(newCached);
          }
        });
      }
    });

    return () => {
      isMounted = false;
    };
  }, [src, enableCache]);

  const handleError = () => {
    setHasError(true);
    if (fallbackSrc && displaySrc !== fallbackSrc) {
      setDisplaySrc(fallbackSrc);
    }
  };

  return (
    <img
      src={displaySrc}
      alt={alt}
      referrerPolicy={referrerPolicy}
      onError={handleError}
      onLoad={() => setIsLoaded(true)}
      className={`${className} ${!isLoaded ? 'opacity-90' : 'opacity-100'} transition-opacity duration-200`}
      loading="lazy"
      {...rest}
    />
  );
};
