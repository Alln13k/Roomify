// Courbes fixes. Seul le calque parent est animé.
export function Art() {
  return (
    <svg
      aria-hidden
      className="art"
      viewBox="0 0 1000 340"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="wave" x1="0" x2="1" y1="0" y2=".25">
          <stop stopColor="#636363" stopOpacity="0" />
          <stop offset=".36" stopColor="#8e8e8e" />
          <stop offset=".56" stopColor="#ffffff" />
          <stop offset=".76" stopColor="#a4a4a4" />
          <stop offset=".94" stopColor="#fafafa" />
          <stop offset="1" stopColor="#999999" />
        </linearGradient>
        <filter id="liquid">
          <feTurbulence
            baseFrequency=".014"
            numOctaves="2"
            seed="3"
            result="noise"
          />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="16" />
        </filter>
      </defs>
      {[0, 1, 2].map((n) => (
        <g
          key={n}
          opacity={[0.5, 1, 0.65][n]}
          transform={
            ["translate(10 75)", "translate(0 0)", "translate(-50 90)"][n]
          }
        >
          {Array.from({ length: 58 }, (_, i) => (
            <path
              key={i}
              fill="none"
              stroke="url(#wave)"
              strokeWidth={i === 0 ? 2 : 1.15}
              opacity={0.75 - i * 0.012}
              d={`M155 ${290 + i * 2} C 420 ${350 - i * 3} 470 ${32 + i * 4} 665 ${145 + i * 1.35} S 860 ${226 - i * 3.1} 1100 ${-40 + i * 3}`}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
