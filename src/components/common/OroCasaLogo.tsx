import React from 'react';

interface OroCasaLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<OroCasaLogoProps['size']>, string> = {
  sm: 'w-[76px] h-[42px]',
  md: 'w-[100px] h-[54px]',
  lg: 'w-[126px] h-[68px]',
  xl: 'w-[152px] h-[82px]',
};

export const OroCasaLogo: React.FC<OroCasaLogoProps> = ({
  variant = 'dark',
  size = 'md',
  className = '',
}) => {
  const blendClass =
    variant === 'light'
      ? 'invert mix-blend-screen brightness-110'
      : 'mix-blend-multiply';

  return (
    <span
      className={`relative inline-block overflow-hidden shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
      aria-label="ORO casa"
    >
      <img
        src="/assets/aistudio/share_75bc07df.png"
        alt="ORO casa"
        draggable={false}
        className={`absolute left-1/2 top-1/2 max-w-none w-[162%] h-auto -translate-x-1/2 -translate-y-[51.56%] pointer-events-none ${blendClass}`}
      />
    </span>
  );
};
