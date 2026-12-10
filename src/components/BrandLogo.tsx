import React from 'react';

export const BRAND_LOGO_SRC =
  '/assets/aistudio/WhatsApp_Image_2026-12-10_at_12.57.02_AM_d6757c10.jpeg';

interface BrandLogoProps {
  compact?: boolean;
  variant?: 'onOrange' | 'onLight';
  onClick?: () => void;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  variant = 'onOrange',
  onClick,
}) => {
  const isOrangeBg = variant === 'onOrange';

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-3 text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF6F0] rounded-2xl"
    >
      {/* Circular Brand Emblem Image */}
      <div className="relative h-11 w-11 rounded-full overflow-hidden ring-2 ring-[#FAF6F0]/85 shadow-md transition-transform duration-200 group-hover:scale-105 shrink-0 bg-[#1D4ED8]">
        <img
          src={BRAND_LOGO_SRC}
          alt="R. Ebuka Complete Kitchen Logo"
          className="h-full w-full object-cover scale-[1.18]"
        />
      </div>

      {/* Wordmark */}
      <div className="flex flex-col leading-tight">
        <span
          className={`font-display text-[16px] sm:text-[18px] font-extrabold tracking-tight ${
            isOrangeBg ? 'text-[#FAF6F0]' : 'text-[#1D4ED8]'
          }`}
        >
          R. Ebuka
        </span>
        {!compact && (
          <span
            className={`text-[11px] font-bold tracking-wider uppercase ${
              isOrangeBg ? 'text-[#FEF3C7]' : 'text-[#9333EA]'
            }`}
          >
            Complete Kitchen
          </span>
        )}
      </div>
    </button>
  );
};
