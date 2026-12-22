/**
 * Symbol divadelnej masky pre Zápisník symbolov (kapitola II). Jednoduchá
 * zástupná kresba v kóde (mosadzná maska), bez textu a čísel.
 */
export function TheatreMaskArt({ className = "" }: { className?: string }) {
  return (
    <svg data-symbol-art="theatreMask" viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="theatre-mask-brass" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#f3d98b" />
          <stop offset="1" stopColor="#a8772e" />
        </linearGradient>
      </defs>
      {/* Tvár masky */}
      <path
        d="M12 12 Q32 4 52 12 Q54 34 44 48 Q38 56 32 57 Q26 56 20 48 Q10 34 12 12 Z"
        fill="url(#theatre-mask-brass)"
        stroke="#6b4a1c"
        strokeWidth="1.5"
      />
      {/* Oči a obočie */}
      <path d="M19 25 Q24 20 29 25 Q24 29 19 25 Z" fill="#2a1d0c" />
      <path d="M35 25 Q40 20 45 25 Q40 29 35 25 Z" fill="#2a1d0c" />
      <path d="M18 20 Q24 15 30 19 M34 19 Q40 15 46 20" fill="none" stroke="#6b4a1c" strokeWidth="1.5" strokeLinecap="round" />
      {/* Úsmev */}
      <path d="M22 38 Q32 48 42 38 Q32 43 22 38 Z" fill="#2a1d0c" />
      {/* Stuha */}
      <path d="M12 14 Q6 18 5 26 M52 14 Q58 18 59 26" fill="none" stroke="#8a2f2a" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
