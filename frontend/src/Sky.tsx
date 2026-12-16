export function Sky({ staticSky = false }: { staticSky?: boolean }) {
  return (
    <div className="sky" aria-hidden>
      {!staticSky && (
        <svg viewBox="0 0 1600 940" preserveAspectRatio="xMidYMid slice">
          <defs>
            <filter
              id="vapor"
              x="-35%"
              y="-70%"
              width="170%"
              height="240%"
              colorInterpolationFilters="sRGB"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency=".009 .015"
                numOctaves="5"
                seed="41"
                result="cloud"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="cloud"
                scale="205"
                xChannelSelector="R"
                yChannelSelector="G"
              />
              <feGaussianBlur stdDeviation="9" />
            </filter>
            <linearGradient id="mist" x2="0" y2="1">
              <stop stopColor="currentColor" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".06" />
            </linearGradient>
            <path
              id="cloud"
              d="M-100 220 Q-50 120 90 140 Q160 40 270 95 C380 -65 570 30 570 110 Q700 60 800 180 Q950 120 1030 230L1000 340H-100Z"
              filter="url(#vapor)"
              fill="url(#mist)"
            />
          </defs>
          <use href="#cloud" x="-300" y="-62" />
          <use href="#cloud" transform="translate(960 -75) scale(.91 .83)" />
          <use href="#cloud" transform="translate(-200 436) scale(1.7 1.4)" />
          <use href="#cloud" transform="translate(896 570)" />
        </svg>
      )}
    </div>
  );
}
