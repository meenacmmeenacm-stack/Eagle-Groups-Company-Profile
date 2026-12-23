/**
 * Bespoke architectural/geometric SVG frames for sample project references
 * so no misleading stock photographs pretend to be completed client work.
 */
export function SampleVisual({ type }) {
  if (type === 'enterprises') {
    return (
      <svg
        viewBox="0 0 400 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
        aria-hidden="true"
      >
        <rect width="400" height="220" fill="#0F2442" />
        {/* Isometric stacked supply & procurement blocks */}
        <path d="M135 125L185 98L235 125L185 152L135 125Z" stroke="#DFBF6D" strokeWidth="1.5" />
        <path d="M135 125V162L185 189V152" stroke="#DFBF6D" strokeOpacity="0.68" strokeWidth="1.2" />
        <path d="M235 125V162L185 189" stroke="#DFBF6D" strokeOpacity="0.48" strokeWidth="1.2" />

        <path d="M185 88L235 61L285 88L235 115L185 88Z" stroke="#FFFFFF" strokeOpacity="0.75" strokeWidth="1.5" />
        <path d="M285 88V125L235 152V115" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="1.2" />

        <path d="M115 80L155 58L195 80L155 102L115 80Z" stroke="#C8A24A" strokeOpacity="0.75" strokeWidth="1.2" />
        {/* Logistics route lines */}
        <path d="M35 168H105M295 168H365" stroke="#C8A24A" strokeOpacity="0.5" strokeDasharray="5 4" />
        <circle cx="105" cy="168" r="4" fill="#C8A24A" />
        <circle cx="295" cy="168" r="4" fill="#C8A24A" />
      </svg>
    );
  }

  if (type === 'facility') {
    return (
      <svg
        viewBox="0 0 400 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
        aria-hidden="true"
      >
        <rect width="400" height="220" fill="#0B1A30" />
        <path d="M0 175H400" stroke="#C8A24A" strokeOpacity="0.35" strokeWidth="1" />
        <path d="M0 140H400" stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="1" />
        <path d="M0 105H400" stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="1" />
        {/* Managed building complex silhouette */}
        <rect x="78" y="72" width="84" height="103" stroke="#DFBF6D" strokeWidth="1.5" strokeOpacity="0.85" />
        <rect x="162" y="44" width="104" height="131" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.72" />
        <rect x="266" y="96" width="58" height="79" stroke="#C8A24A" strokeWidth="1.2" strokeOpacity="0.65" />
        {/* Shield emblem representing security & care */}
        <path
          d="M214 78L236 86V104C236 119 226 128 214 133C202 128 192 119 192 104V86L214 78Z"
          fill="#0B1A30"
          stroke="#DFBF6D"
          strokeWidth="1.5"
        />
        <path d="M206 105L212 111L223 99" stroke="#DFBF6D" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        {[96, 118, 140].map((x) => (
          <line key={x} x1={x} y1="88" x2={x} y2="158" stroke="#C8A24A" strokeOpacity="0.3" />
        ))}
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 400 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
    >
      <rect width="400" height="220" fill="#0B1A30" />
      {/* Network nodes & CCTV coverage arcs */}
      <path d="M68 148L142 96L218 134L296 72L346 108" stroke="#C8A24A" strokeWidth="1.5" strokeOpacity="0.82" />
      <path d="M68 148L154 166L218 134L284 162L346 108" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.3" />
      <rect x="116" y="54" width="168" height="110" rx="8" stroke="#FFFFFF" strokeOpacity="0.16" />
      <circle cx="296" cy="72" r="26" stroke="#DFBF6D" strokeOpacity="0.22" strokeDasharray="3 4" />
      <circle cx="142" cy="96" r="18" stroke="#C8A24A" strokeOpacity="0.2" strokeDasharray="3 4" />
      {[
        [68, 148, '#C8A24A'],
        [142, 96, '#DFBF6D'],
        [218, 134, '#FFFFFF'],
        [296, 72, '#DFBF6D'],
        [346, 108, '#C8A24A'],
        [154, 166, '#FFFFFF'],
        [284, 162, '#FFFFFF'],
      ].map(([cx, cy, fill], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="9" fill="#0B1A30" stroke={fill} strokeOpacity="0.55" strokeWidth="1.2" />
          <circle cx={cx} cy={cy} r="3.2" fill={fill} />
        </g>
      ))}
    </svg>
  );
}
