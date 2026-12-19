import React from 'react';

interface BrandLogoProps {
  className?: string;
  inverted?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'w-8 h-8', inverted = false }) => {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Shield outline */}
      <path
        d="M18 2.5L5.5 7.5V16.8C5.5 24.7 10.8 31.6 18 33.5C25.2 31.6 30.5 24.7 30.5 16.8V7.5L18 2.5Z"
        fill={inverted ? '#F8E9ED' : '#800020'}
      />
      {/* Document inside shield */}
      <path
        d="M12.5 10.5H20.2L23.5 13.8V24.5C23.5 25.05 23.05 25.5 22.5 25.5H12.5C11.95 25.5 11.5 25.05 11.5 24.5V11.5C11.5 10.95 11.95 10.5 12.5 10.5Z"
        fill={inverted ? '#5C1028' : '#FFFFFF'}
      />
      {/* Folded corner */}
      <path
        d="M20 10.5V14H23.5L20 10.5Z"
        fill={inverted ? '#A33A5B' : '#EAC5D0'}
      />
      {/* Verification lines + check */}
      <rect
        x="14"
        y="16"
        width="7"
        height="1.6"
        rx="0.8"
        fill={inverted ? '#EAC5D0' : '#D4C2C7'}
      />
      <rect
        x="14"
        y="19.2"
        width="4.5"
        height="1.6"
        rx="0.8"
        fill={inverted ? '#EAC5D0' : '#D4C2C7'}
      />
      <path
        d="M14.2 22.6L15.8 24.1L19.8 20.3"
        stroke={inverted ? '#F8E9ED' : '#800020'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
