import React from 'react';

interface PemdaLogoProps {
  src?: string;
  alt?: string;
  className?: string;
}

export const PemdaLogo: React.FC<PemdaLogoProps> = ({
  src,
  alt = 'Logo Pemerintah Daerah',
  className = 'w-12 h-12',
}) => {
  if (src && (src.startsWith('data:image/') || src.startsWith('https://') || src.startsWith('/'))) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className={`${className} object-contain shrink-0`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 64 72"
      className={`${className} shrink-0`}
      aria-label={alt}
      role="img"
    >
      <path
        d="M32 4 L56 12 L56 34 C56 50 45 61 32 68 C19 61 8 50 8 34 L8 12 Z"
        fill="#163653"
        stroke="#C59B27"
        strokeWidth="3"
      />
      <path
        d="M32 9 L51 15.5 L51 34 C51 47 42 56.5 32 62.5 C22 56.5 13 47 13 34 L13 15.5 Z"
        fill="#1F6D45"
      />
      <polygon
        points="32,14 34.4,21.4 42.2,21.4 35.9,26 38.3,33.4 32,28.8 25.7,33.4 28.1,26 21.8,21.4 29.6,21.4"
        fill="#F2C94C"
      />
      <path
        d="M17 44 Q32 36 47 44 L44 50 Q32 43 20 50 Z"
        fill="#FFFFFF"
      />
      <rect x="24" y="51" width="16" height="4" rx="1" fill="#C59B27" />
    </svg>
  );
};
