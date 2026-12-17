'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';

interface ResilientImgProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string;
  fallbacks?: (string | undefined)[];
}

/**
 * Renders an <img> that silently falls back through candidate URLs if the primary
 * URL returns 404/ERR_BLOCKED_BY_ORB (including errors that occurred before React hydration).
 */
export const ResilientImg: React.FC<ResilientImgProps> = ({
  src,
  fallbacks = [],
  onError,
  alt,
  ...rest
}) => {
  const candidates = useMemo(() => {
    const raw = [src, ...fallbacks, '/logo.png']
      .map((u) => (typeof u === 'string' ? u.trim() : ''))
      .filter(Boolean);
    return Array.from(new Set(raw));
  }, [src, fallbacks]);

  const [idx, setIdx] = useState(0);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setIdx(0);
  }, [candidates]);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0 && idx + 1 < candidates.length) {
      setIdx((prev) => prev + 1);
    }
  }, [idx, candidates.length]);

  const activeSrc = candidates[idx] || '/logo.png';

  return (
    <img
      {...rest}
      ref={imgRef}
      src={activeSrc}
      alt={alt || ''}
      onError={(e) => {
        if (idx + 1 < candidates.length) {
          setIdx((prev) => prev + 1);
        }
        onError?.(e);
      }}
    />
  );
};
