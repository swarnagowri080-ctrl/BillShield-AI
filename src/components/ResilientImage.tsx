import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle = 'BillShield AI Visual',
}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F8E9ED] via-[#FAF7F2] to-[#F1E9DF] p-6 text-center dark:from-[#3A1723] dark:via-[#221118] dark:to-[#160C10] ${className}`}
      >
        <ShieldCheck className="h-10 w-10 text-[#800020] dark:text-[#F4A7BB]" aria-hidden="true" />
        <span className="mt-2 text-xs font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
          {fallbackTitle}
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
};
