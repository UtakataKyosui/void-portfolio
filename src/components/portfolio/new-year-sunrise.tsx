import { useId } from "react";

/** New Year: the observatory has surfaced. CSS/inline SVG only; no network assets or GPU scene.
 *
 * The sunrise plays once from the CSS in new-year.css. Layer order is part of the effect: the night
 * sky and the dawn glow sit behind the sun, and the opaque sea sits in front of it, so the sun
 * emerges from the horizon without a clip or mask. */
export function NewYearSunrise({ paused = false }: { paused?: boolean }) {
  const id = useId();
  const waterId = `new-year-water-gradient-${id}`;
  const patternId = `new-year-seigaiha-${id}`;
  return (
    <div
      className="new-year-sunrise pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
      data-background-paused={paused ? "" : undefined}
    >
      <div className="new-year-sky" />
      <div className="new-year-night" />
      <div className="new-year-dawn" />
      <div className="new-year-sun" />
      {/* A distant snow-capped Fuji and auspicious gold clouds anchor the sunrise
          in a Japanese New Year print, not a generic dawn landscape. */}
      <svg
        className="new-year-fuji"
        viewBox="0 0 640 280"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g stroke="#f4d79c" strokeWidth="1.5" strokeLinecap="round" opacity=".85">
          <path d="M12 57h105q12 0 12-9t-12-9H89q-12 0-12-8t12-8h111" />
          <path d="M403 49h100q13 0 13 9t-13 9h-35q-12 0-12 8t12 8h147" />
          <path d="M37 91h126m-105 8h80M497 112h89m-66 8h99" />
        </g>
        <path d="M0 280 69 250 121 221 173 182 212 135 250 70 278 61 299 66 323 61 353 123 394 178 446 225 508 257 570 280Z" fill="#172d46" />
        <path d="M173 182 212 135 250 70 278 61 299 66 323 61 353 123 394 178 358 158 342 176 322 140 309 160 289 127 272 156 252 140 228 174 217 158Z" fill="#fff4d8" />
        <path d="m278 66-26 74-24 34-11-16 11-27L250 70Z" fill="#e1be9a" opacity=".8" />
        <path d="m299 66 23 74 20 36 16-18-15-20-20-77Z" fill="#fffaf0" opacity=".72" />
        <g stroke="#a8bdc5" strokeWidth="1.5" opacity=".45">
          <path d="M246 168Q213 226 142 267M319 175q21 51 95 92M287 183l-20 74" />
        </g>
        <path d="M0 280q54-24 95-16t80 16H0Zm369 0q58-27 93-19t112-5q31 1 66 24Z" fill="#102338" />
      </svg>
      <svg
        className="new-year-sea"
        viewBox="0 0 1200 480"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={waterId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#506078" />
            <stop offset="0.39" stopColor="#192f48" />
            <stop offset="1" stopColor="#07101c" />
          </linearGradient>
          <pattern id={patternId} width="96" height="48" patternUnits="userSpaceOnUse">
            <g stroke="#cfb078" strokeWidth="1.1" fill="none">
              <path d="M-48 48a48 48 0 0 1 96 0M-36 48a36 36 0 0 1 72 0M-24 48a24 24 0 0 1 48 0M-12 48a12 12 0 0 1 24 0M48 48a48 48 0 0 1 96 0M60 48a36 36 0 0 1 72 0M72 48a24 24 0 0 1 48 0M84 48a12 12 0 0 1 24 0" />
              <path d="M0 24a48 48 0 0 1 96 0M12 24a36 36 0 0 1 72 0M24 24a24 24 0 0 1 48 0M36 24a12 12 0 0 1 24 0" />
            </g>
          </pattern>
        </defs>
        <rect width="1200" height="480" fill={`url(#${waterId})`} />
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
        <rect y="365" width="1200" height="115" fill={`url(#${patternId})`} opacity=".23" />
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
      <div className="new-year-dusk" />
      <div className="new-year-scrim" />
    </div>
  );
}
