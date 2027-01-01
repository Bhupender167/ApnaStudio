import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { cleanBatchTitle, getCategoryGradient } from '../lib/data';

interface BatchThumbnailProps {
  src: string | null;
  title: string;
  category: string;
  className?: string;
}

export function BatchThumbnail({ src, title, category, className = '' }: BatchThumbnailProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative flex items-center justify-center bg-gradient-to-br ${getCategoryGradient(
          category
        )} ${className}`}
      >
        <div className="flex flex-col items-center gap-2 px-4 text-center text-white/95">
          <BookOpen className="h-8 w-8 opacity-80" />
          <span className="line-clamp-2 text-sm font-bold tracking-tight">
            {cleanBatchTitle(title)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {!loaded && <div className="shimmer absolute inset-0" />}
      <img
        src={src}
        alt={cleanBatchTitle(title)}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
