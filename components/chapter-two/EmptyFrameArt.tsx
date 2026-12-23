/**
 * Symbol „prázdny rám“ pre Zápisník symbolov (kapitola II, Rybné námestie):
 * tenký prerušovaný mosadzný obrys jednoduchej budovy (obdĺžnik so stupňovitým
 * štítom), vnútri prázdno, pod ním čiara zeme. Bez kupoly, oblúkov, okien,
 * dverí a náboženských znakov, bez textu a čísel. Zástupná kresba v kóde.
 */
export function EmptyFrameArt({ className = "" }: { className?: string }) {
  return (
    <svg data-symbol-art="emptyFrame" viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Obrys budovy, ktorá chýba */}
      <path
        d="M14 52 V26 H22 V20 H28 V15 H36 V20 H42 V26 H50 V52"
        fill="none"
        stroke="#d9b45f"
        strokeWidth="2.2"
        strokeDasharray="4 3"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Zem */}
      <path d="M8 53 H56" stroke="#a8772e" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
