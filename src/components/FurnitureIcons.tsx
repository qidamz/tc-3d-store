import type { CommodityCode } from '../types/sales';

export function TableCabinetLogoIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Architectural Cabinet Body (Left/Back) */}
      <rect
        x="15"
        y="4"
        width="13"
        height="22"
        rx="1.5"
        fill="#B9FF66"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <line x1="21.5" y1="4" x2="21.5" y2="26" stroke="currentColor" strokeWidth="2" />
      <line x1="18.5" y1="13" x2="18.5" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <line x1="24.5" y1="13" x2="24.5" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <line x1="17" y1="26" x2="17" y2="29" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="26" y1="26" x2="26" y2="29" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />

      {/* Table Silhouette (Front/Left) */}
      <rect
        x="3"
        y="16"
        width="16"
        height="4"
        rx="1"
        fill="#FFFFFF"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <line x1="6" y1="20" x2="6" y2="29" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="16" y1="20" x2="16" y2="29" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function CommodityFurnitureIcon({
  code,
  className = 'w-5 h-5',
}: {
  code: CommodityCode;
  className?: string;
}) {
  switch (code) {
    case 'BB01': // TV & Media Storage (Low wide console)
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
          <rect x="6" y="3" width="12" height="7" rx="1" />
          <line x1="12" y1="10" x2="12" y2="13" />
          <rect x="2" y="13" width="20" height="6" rx="1" />
          <line x1="9" y1="13" x2="9" y2="19" />
          <line x1="15" y1="13" x2="15" y2="19" />
          <line x1="5" y1="19" x2="5" y2="21.5" strokeLinecap="round" />
          <line x1="19" y1="19" x2="19" y2="21.5" strokeLinecap="round" />
        </svg>
      );
    case 'BB02': // Occasional Tables (Coffee / Side Table)
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
          <rect x="3" y="8" width="18" height="3.5" rx="1" />
          <line x1="6" y1="11.5" x2="5" y2="20" strokeLinecap="round" />
          <line x1="18" y1="11.5" x2="19" y2="20" strokeLinecap="round" />
          <line x1="6" y1="16" x2="18" y2="16" />
        </svg>
      );
    case 'BB03': // Dining & Accent Tables
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
          <rect x="2" y="7" width="20" height="3" rx="1" />
          <line x1="5" y1="10" x2="5" y2="20" strokeLinecap="round" />
          <line x1="19" y1="10" x2="19" y2="20" strokeLinecap="round" />
          <line x1="12" y1="10" x2="12" y2="17" strokeLinecap="round" />
        </svg>
      );
    case 'BB04': // Open Shelving
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
          <rect x="4" y="3" width="16" height="18" rx="1" />
          <line x1="4" y1="9" x2="20" y2="9" />
          <line x1="4" y1="15" x2="20" y2="15" />
          <line x1="11" y1="3" x2="11" y2="9" />
          <line x1="14" y1="9" x2="14" y2="15" />
        </svg>
      );
    case 'BB05': // Storage Cabinet
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
          <rect x="4" y="3" width="16" height="16" rx="1" />
          <line x1="12" y1="3" x2="12" y2="19" />
          <line x1="9.5" y1="10" x2="9.5" y2="13" strokeLinecap="round" />
          <line x1="14.5" y1="10" x2="14.5" y2="13" strokeLinecap="round" />
          <line x1="6.5" y1="19" x2="6.5" y2="21.5" strokeLinecap="round" />
          <line x1="17.5" y1="19" x2="17.5" y2="21.5" strokeLinecap="round" />
        </svg>
      );
  }
}
