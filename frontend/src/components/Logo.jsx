import React from 'react';
import { Link } from 'react-router-dom';

export const LogoSymbol = ({ size = 'md', className = '' }) => {
  const sizeMap = {
    sm: 'w-7 h-7 rounded-lg',
    md: 'w-9 h-9 rounded-xl',
    lg: 'w-11 h-11 rounded-2xl',
  };

  const currentSize = sizeMap[size] || sizeMap.md;

  return (
    <div className={`${currentSize} flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105 ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-sm"
      >
        <rect width="40" height="40" rx="10" fill="#0F8A5F" />
        <path d="M20 10V30M10 20H30" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M12 20H16L18 16L22 24L24 20H28" stroke="#E8F6EF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
};

const Logo = ({ size = 'md', showText = true, to = '/', className = '' }) => {
  const textSizeMap = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl sm:text-3xl',
  };

  const textSize = textSizeMap[size] || textSizeMap.md;

  const content = (
    <div className={`flex items-center gap-2.5 group flex-shrink-0 select-none ${className}`}>
      <LogoSymbol size={size} />
      {showText && (
        <span className={`${textSize} font-extrabold text-[#102A43] tracking-tight leading-none`}>
          Health<span className="text-[#0F8A5F]">Connect</span>
        </span>
      )}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="inline-block focus:outline-none focus:ring-2 focus:ring-[#0F8A5F] focus:ring-offset-2 rounded-xl" aria-label="HealthConnect Home">
        {content}
      </Link>
    );
  }

  return content;
};

export default Logo;
