import { useState } from 'react';
import { Wrench } from 'lucide-react';
import type { Product, SvgVariant } from '../types/store';

interface PartVisualProps {
  product: Pick<Product, 'nameBn' | 'sku' | 'imageUrl' | 'svgVariant'>;
  className?: string;
}

function TechnicalPartSvg({ variant, label }: { variant: SvgVariant; label: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className="w-full h-full bg-[#F1F3F5] flex items-center justify-center p-6 relative overflow-hidden"
    >
      <div
        className="absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'radial-gradient(#94A3B8 0.75px, transparent 0.75px)',
          backgroundSize: '18px 18px',
        }}
      />
      {variant === 'spark_plug' && (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 relative z-10" fill="none">
          <rect x="96" y="18" width="48" height="14" rx="4" fill="#334155" />
          <rect x="104" y="32" width="32" height="50" rx="3" fill="#FFFFFF" stroke="#475569" strokeWidth="2.5" />
          <line x1="104" y1="44" x2="136" y2="44" stroke="#CBD5E1" strokeWidth="3" />
          <line x1="104" y1="54" x2="136" y2="54" stroke="#CBD5E1" strokeWidth="3" />
          <line x1="104" y1="64" x2="136" y2="64" stroke="#CBD5E1" strokeWidth="3" />
          <rect x="88" y="82" width="64" height="24" rx="3" fill="#1E293B" />
          <rect x="98" y="86" width="12" height="16" rx="1" fill="#475569" />
          <rect x="130" y="86" width="12" height="16" rx="1" fill="#475569" />
          <rect x="96" y="106" width="48" height="38" fill="#64748B" />
          <line x1="96" y1="114" x2="144" y2="114" stroke="#1E293B" strokeWidth="2.5" />
          <line x1="96" y1="122" x2="144" y2="122" stroke="#1E293B" strokeWidth="2.5" />
          <line x1="96" y1="130" x2="144" y2="130" stroke="#1E293B" strokeWidth="2.5" />
          <line x1="96" y1="138" x2="144" y2="138" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="115" y="144" width="10" height="12" fill="#C81E1E" />
          <path d="M104 144 V162 H126" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
        </svg>
      )}
      {variant === 'clutch_kit' && (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 relative z-10" fill="none">
          <circle cx="105" cy="92" r="56" fill="#334155" stroke="#0F172A" strokeWidth="3" />
          <circle cx="105" cy="92" r="46" fill="#64748B" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="10 6" />
          <circle cx="105" cy="92" r="26" fill="#F1F3F5" stroke="#1E293B" strokeWidth="3" />
          <circle cx="148" cy="86" r="46" fill="#1E293B" fillOpacity="0.92" stroke="#0F172A" strokeWidth="2.5" />
          <circle cx="148" cy="86" r="36" stroke="#C81E1E" strokeWidth="6" strokeDasharray="12 6" />
          <circle cx="148" cy="86" r="20" fill="#F1F3F5" stroke="#475569" strokeWidth="2.5" />
          <rect x="182" y="114" width="14" height="36" rx="4" fill="#94A3B8" stroke="#1E293B" strokeWidth="2" />
          <line x1="182" y1="123" x2="196" y2="123" stroke="#1E293B" strokeWidth="2" />
          <line x1="182" y1="132" x2="196" y2="132" stroke="#1E293B" strokeWidth="2" />
          <line x1="182" y1="141" x2="196" y2="141" stroke="#1E293B" strokeWidth="2" />
        </svg>
      )}
      {variant === 'radial_tire' && (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 relative z-10" fill="none">
          <circle cx="120" cy="90" r="68" fill="#18181B" stroke="#09090B" strokeWidth="3" />
          <circle cx="120" cy="90" r="58" stroke="#3F3F46" strokeWidth="4" strokeDasharray="14 8" />
          <circle cx="120" cy="90" r="44" fill="#27272A" stroke="#C81E1E" strokeWidth="2.5" />
          <circle cx="120" cy="90" r="34" fill="#E4E4E7" stroke="#52525B" strokeWidth="2.5" />
          <circle cx="120" cy="90" r="10" fill="#18181B" />
          <line x1="120" y1="56" x2="120" y2="124" stroke="#3F3F46" strokeWidth="4" />
          <line x1="86" y1="90" x2="154" y2="90" stroke="#3F3F46" strokeWidth="4" />
          <line x1="96" y1="66" x2="144" y2="114" stroke="#3F3F46" strokeWidth="3.5" />
          <line x1="144" y1="66" x2="96" y2="114" stroke="#3F3F46" strokeWidth="3.5" />
        </svg>
      )}
      {variant === 'digital_meter' && (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 relative z-10" fill="none">
          <rect x="34" y="34" width="172" height="112" rx="18" fill="#18181B" stroke="#09090B" strokeWidth="4" />
          <rect x="48" y="48" width="144" height="84" rx="10" fill="#0F172A" stroke="#334155" strokeWidth="2" />
          <path d="M64 102 A44 44 0 0 1 152 102" stroke="#334155" strokeWidth="7" strokeLinecap="round" />
          <path d="M64 102 A44 44 0 0 1 134 65" stroke="#C81E1E" strokeWidth="7" strokeLinecap="round" />
          <text x="108" y="106" textAnchor="middle" fill="#F8FAFC" fontSize="24" fontFamily="monospace" fontWeight="700">118</text>
          <text x="108" y="120" textAnchor="middle" fill="#94A3B8" fontSize="8" fontFamily="monospace">KM/H</text>
          <rect x="156" y="64" width="24" height="28" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
          <text x="168" y="84" textAnchor="middle" fill="#F8FAFC" fontSize="14" fontFamily="monospace" fontWeight="700">5</text>
          <rect x="156" y="100" width="24" height="16" rx="3" fill="#15803D" fillOpacity="0.25" stroke="#22C55E" strokeWidth="1" />
          <text x="168" y="111" textAnchor="middle" fill="#4ADE80" fontSize="8" fontFamily="monospace">EFI</text>
        </svg>
      )}
    </div>
  );
}

export function PartVisual({ product, className = '' }: PartVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (product.imageUrl && !imgError) {
    return (
      <div className={`bg-[#F1F3F5] overflow-hidden ${className}`}>
        <img
          src={product.imageUrl}
          alt={product.nameBn}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  if (product.svgVariant) {
    return (
      <div className={`bg-[#F1F3F5] overflow-hidden ${className}`}>
        <TechnicalPartSvg variant={product.svgVariant} label={product.nameBn} />
      </div>
    );
  }

  return (
    <div
      className={`bg-[#F1F3F5] flex flex-col items-center justify-center p-6 text-neutral-500 ${className}`}
    >
      <Wrench className="w-9 h-9 mb-2 text-neutral-400" aria-hidden="true" />
      <span className="font-mono text-xs text-neutral-500">{product.sku}</span>
    </div>
  );
}
