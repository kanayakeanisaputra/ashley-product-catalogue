import { useState } from 'react';
import { Armchair } from 'lucide-react';

interface CatalogImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function CatalogImage({ src, alt, className = '' }: CatalogImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-beige text-taupe select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <Armchair className="w-8 h-8 mb-2 opacity-60" strokeWidth={1.5} />
        <span className="text-xs font-medium px-4 text-center text-brown-600/80 line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
