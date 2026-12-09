import React from 'react';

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
      {/* Fanciful Crest Emblem (Royal Blue + Lilac Purple + Cream + Sunlit Orange-Gold, zero black) */}
      <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#A855F7] ring-2 ring-[#FAF6F0]/75 shadow-md transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-2 shrink-0">
        <svg
          width="28"
          height="28"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          {/* Fanciful 4-point culinary sparkle star */}
          <path
            d="M24.5 4.5L25.4 6.6L27.5 7.5L25.4 8.4L24.5 10.5L23.6 8.4L21.5 7.5L23.6 6.6L24.5 4.5Z"
            fill="#FDE68A"
          />
          {/* Graceful rising aroma ribbons */}
          <path
            d="M12.5 8.5C11.5 7 12.8 5.5 12 4.2"
            stroke="#E9D5FF"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M16.5 7.8C15.6 6.2 17 4.8 16.1 3.5"
            stroke="#FAF6F0"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Sculpted chef cloche / kitchen dome */}
          <circle cx="16" cy="10.2" r="1.6" fill="#FBBF24" />
          <path
            d="M7.5 19.5C7.5 14.8 11.3 11.5 16 11.5C20.7 11.5 24.5 14.8 24.5 19.5H7.5Z"
            fill="#FAF6F0"
          />
          {/* Lilac ornamental dome band */}
          <path
            d="M9.6 17.2H22.4"
            stroke="#9333EA"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
          {/* Burner crown base */}
          <rect x="6" y="20.5" width="20" height="2.4" rx="1.2" fill="#FDE68A" />
          {/* Twin vibrant gas burner flames beneath */}
          <path
            d="M11.5 24.2C11.5 24.2 13.3 25.8 13.3 27.1C13.3 28.05 12.5 28.8 11.5 28.8C10.5 28.8 9.7 28.05 9.7 27.1C9.7 25.8 11.5 24.2 11.5 24.2Z"
            fill="#FB923C"
          />
          <path
            d="M16 23.8C16 23.8 18.1 25.7 18.1 27.2C18.1 28.3 17.15 29.2 16 29.2C14.85 29.2 13.9 28.3 13.9 27.2C13.9 25.7 16 23.8 16 23.8Z"
            fill="#FBBF24"
          />
          <path
            d="M20.5 24.2C20.5 24.2 22.3 25.8 22.3 27.1C22.3 28.05 21.5 28.8 20.5 28.8C19.5 28.8 18.7 28.05 18.7 27.1C18.7 25.8 20.5 24.2 20.5 24.2Z"
            fill="#FB923C"
          />
        </svg>
      </div>

      {/* Wordmark (Zero black) */}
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
