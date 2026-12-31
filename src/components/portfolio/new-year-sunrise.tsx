/** New Year: the observatory has surfaced. CSS/inline SVG only; no network assets or GPU scene. */
export function NewYearSunrise({ paused = false }: { paused?: boolean }) {
  return (
    <div
      className="new-year-sunrise pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
      data-background-paused={paused ? "" : undefined}
    >
      <div className="new-year-sky" />
      <div className="new-year-sun" />
      <svg
        className="new-year-sea"
        viewBox="0 0 1200 480"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="new-year-water-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#30465d" />
            <stop offset="0.3" stopColor="#182e43" />
            <stop offset="1" stopColor="#07101c" />
          </linearGradient>
        </defs>
        <rect width="1200" height="480" fill="url(#new-year-water-gradient)" />
        <g stroke="#92a9bc" strokeWidth="1" opacity=".28">
          <path d="M0 8Q180 6 300 9T600 8T900 9T1200 7" />
          <path d="M0 17Q105 14 220 18T490 16T800 19T1200 16" />
          <path d="M0 30Q160 25 300 31T660 29T1000 32T1200 29" />
          <path d="M0 48Q150 41 315 51T660 46T980 50T1200 45" />
          <path d="M0 76Q100 67 250 78T510 74T830 79T1200 72" />
          <path d="M0 122Q130 108 310 124T615 115T960 124T1200 113" />
        </g>
        <g stroke="#7093ad" strokeWidth="2" strokeLinecap="round" opacity=".19">
          <path d="M-100 182Q70 156 236 185T580 178T930 187T1300 174" />
          <path d="M-100 250Q50 220 230 251T570 242T915 255T1300 239" />
          <path d="M-100 343Q50 312 245 350T590 332T920 349T1300 330" />
        </g>
        <path
          d="M0 412Q120 368 275 418T590 401T905 412T1200 397V480H0Z"
          fill="#081522"
          opacity=".72"
        />
      </svg>
      <svg
        className="new-year-reflection"
        viewBox="0 0 440 300"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        strokeLinecap="round"
      >
        <g stroke="#ffe3a3">
          <path d="M202 4h33M191 9q30-1 59 0M185 15h24m9 0h41" strokeWidth="2" opacity=".94" />
          <path
            d="M179 21q35-2 73 0m-14 7h36m-100 0h48M166 35h93m12 1h15"
            strokeWidth="3"
            opacity=".87"
          />
          <path
            d="M153 44q60-3 120 0m-101 9h96m-123 9q34-1 67 0m14 0h79"
            strokeWidth="3"
            opacity=".8"
          />
          <path
            d="M132 73h121m12 0h35m-142 12h139m-180 9h70m14 0h120"
            strokeWidth="3.5"
            opacity=".7"
          />
          <path
            d="M133 107q58-3 119 0m20 0h69m-210 13h93m18 0h78m-222 15q48-2 98 0m28 0h133"
            strokeWidth="4"
            opacity=".62"
          />
        </g>
        <g stroke="#eebc78">
          <path
            d="M115 149h112m22 0h86m-252 18q72-3 142 0m22 1h141m-284 18h102m19 0h88"
            strokeWidth="4"
            opacity=".5"
          />
          <path
            d="M62 205h119m36 0h94m18 0h51m-282 20q80-3 154 0m13 0h117"
            strokeWidth="5"
            opacity=".42"
          />
          <path
            d="M45 248h134m24 0h118m-248 21h87m27 0h180m-327 23h113m29 0h148"
            strokeWidth="5"
            opacity=".3"
          />
        </g>
      </svg>
      <div className="new-year-horizon" />
      <div className="new-year-scrim" />
    </div>
  );
}
