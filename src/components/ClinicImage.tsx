import { useState } from 'react';
import { Building2 } from 'lucide-react';

interface ClinicImageProps {
  src: string;
  alt: string;
  className?: string;
  aspectClassName?: string;
  loading?: 'eager' | 'lazy';
}

export function ClinicImage({
  src,
  alt,
  className = '',
  aspectClassName = '',
  loading = 'lazy',
}: ClinicImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EAF3F8] text-[#1B5E8C] ${aspectClassName} ${className}`}
        role="img"
        aria-label={alt || 'Dental clinic interior'}
      >
        <Building2 className="h-8 w-8 opacity-60" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#EAF3F8] ${aspectClassName} ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
