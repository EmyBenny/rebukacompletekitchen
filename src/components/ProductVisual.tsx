import React, { useState } from 'react';
import { Flame, ShieldCheck, Zap, Cylinder } from 'lucide-react';
import { Product } from '../types';

interface ProductVisualProps {
  image?: string;
  visualType?: Product['visualType'];
  alt: string;
  className?: string;
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  image,
  visualType,
  alt,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  if (image && !imgError) {
    return (
      <img
        src={image}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  // Bespoke technical vector product cards for accessories/variants or image fallback
  if (visualType === 'regulator-kit') {
    return (
      <div className={`w-full h-full bg-[#F5EFE6] flex items-center justify-center p-6 ${className}`}>
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" aria-label={alt}>
          <circle cx="120" cy="90" r="68" fill="#FAF6F0" stroke="#E5DAC9" strokeWidth="2" />
          {/* Braided hose loop */}
          <path
            d="M58 118 C40 70, 95 40, 145 55 C190 68, 195 125, 145 135"
            fill="none"
            stroke="#64748B"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray="4 3"
          />
          {/* Brass regulator body */}
          <circle cx="105" cy="96" r="24" fill="#D97706" stroke="#92400E" strokeWidth="2.5" />
          <circle cx="105" cy="96" r="14" fill="#FAF6F0" />
          {/* Pressure gauge dial */}
          <circle cx="136" cy="70" r="16" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="3" />
          <path d="M136 70 L144 62" stroke="#EA580C" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="136" cy="70" r="2.5" fill="#1F1915" />
          {/* Brass nut */}
          <rect x="74" y="88" width="12" height="16" rx="2" fill="#B45309" />
          <text x="120" y="162" textAnchor="middle" fill="#63584E" fontSize="10" fontWeight="600">
            BRASS REGULATOR + BRAIDED HOSE
          </text>
        </svg>
      </div>
    );
  }

  if (visualType === 'kettle-micro') {
    return (
      <div className={`w-full h-full bg-[#F5EFE6] flex items-center justify-center p-6 ${className}`}>
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[210px]" aria-label={alt}>
          {/* Digital Microwave */}
          <rect x="28" y="48" width="126" height="84" rx="10" fill="#1F1915" />
          <rect x="38" y="60" width="76" height="58" rx="6" fill="#334155" />
          <rect x="122" y="60" width="24" height="58" rx="4" fill="#27272A" />
          <rect x="125" y="66" width="18" height="10" rx="2" fill="#9333EA" fillOpacity="0.85" />
          <circle cx="134" cy="98" r="6" fill="#EA580C" />
          {/* Steel Kettle */}
          <path d="M170 66 L208 66 L214 130 L164 130 Z" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
          <path d="M210 78 C224 78, 224 114, 212 114" fill="none" stroke="#1F1915" strokeWidth="5" strokeLinecap="round" />
          <rect x="160" y="130" width="58" height="6" rx="3" fill="#1F1915" />
          <text x="120" y="162" textAnchor="middle" fill="#63584E" fontSize="10" fontWeight="600">
            20L DIGITAL MICROWAVE & KETTLE
          </text>
        </svg>
      </div>
    );
  }

  if (visualType === 'cylinder-3kg') {
    return (
      <div className={`w-full h-full bg-[#F5EFE6] flex items-center justify-center p-6 ${className}`}>
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" aria-label={alt}>
          <rect x="86" y="48" width="68" height="92" rx="18" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="3" />
          <rect x="92" y="92" width="56" height="42" rx="10" fill="#9333EA" fillOpacity="0.22" />
          <path d="M98 48 V32 H142 V48" fill="none" stroke="#1D4ED8" strokeWidth="4" strokeLinejoin="round" />
          <rect x="114" y="28" width="12" height="14" rx="2" fill="#D97706" />
          <circle cx="120" cy="84" r="10" fill="#EA580C" fillOpacity="0.16" />
          <text x="120" y="162" textAnchor="middle" fill="#1D4ED8" fontSize="10" fontWeight="700">
            TRANSLUCENT COMPOSITE LPG
          </text>
        </svg>
      </div>
    );
  }

  // Fallback container if any image fails to load
  return (
    <div className={`w-full h-full bg-gradient-to-br from-[#F3ECE1] to-[#FAF6F0] flex flex-col items-center justify-center p-4 text-center ${className}`}>
      <div className="h-12 w-12 rounded-2xl bg-[#EA580C]/10 text-[#EA580C] flex items-center justify-center mb-2">
        {visualType ? <Zap className="h-6 w-6" /> : <Flame className="h-6 w-6" />}
      </div>
      <span className="text-xs font-medium text-[#63584E] line-clamp-2 max-w-[160px]">{alt}</span>
      <div className="mt-1 flex items-center gap-1 text-[10px] text-[#1D4ED8] font-medium">
        <ShieldCheck className="h-3 w-3" />
        <Cylinder className="h-3 w-3" />
      </div>
    </div>
  );
};
