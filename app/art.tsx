export function Wave() {
  return (
    <svg className="wave" viewBox="0 0 640 188" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="tint">
          <stop stopColor="var(--a)" stopOpacity="0" />
          <stop offset=".26" stopColor="var(--a)" stopOpacity=".4" />
          <stop offset=".6" stopColor="var(--a)" stopOpacity=".97" />
          <stop offset=".8" stopColor="var(--b)" stopOpacity=".76" />
          <stop offset="1" stopColor="var(--b)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {Array.from({ length: 39 }, (_, i) => {
        const t = i / 38;
        return (
          <path
            key={i}
            stroke="url(#tint)"
            strokeWidth=".88"
            opacity={0.96 - t * 0.49}
            d={`M0 ${118 - t * 40} C 94 ${125 - t * 61}, 133 ${5 + t * 159}, 228 ${100 + t * 24} S 355 ${134 - 201 * t}, 430 ${68 + 38 * t} S 548 ${174 - 168 * t},650 ${37 + 83 * t}`}
          />
        );
      })}
    </svg>
  );
}
export function Papers() {
  return (
    <svg className="papers" viewBox="0 0 214 154" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="sheet" x1="0" x2=".8" y1="0" y2="1">
          <stop stopColor="var(--sheet1)" />
          <stop offset="1" stopColor="var(--sheet2)" />
        </linearGradient>
        <linearGradient id="edge" x2="1" y2="1">
          <stop stopColor="var(--a)" stopOpacity=".82" />
          <stop offset=".65" stopColor="var(--a)" stopOpacity=".23" />
          <stop offset="1" stopColor="var(--b)" stopOpacity=".54" />
        </linearGradient>
        <pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="6" cy="6" r=".92" fill="var(--a)" opacity=".34" />
        </pattern>
        <radialGradient id="fade">
          <stop stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="cloud">
          <ellipse fill="url(#fade)" cx="107" cy="80" rx="107" ry="76" />
        </mask>
      </defs>
      <rect width="214" height="154" fill="url(#dots)" mask="url(#cloud)" />
      <g transform="translate(107,73)">
        <g transform="rotate(-16) translate(-19,4)">
          <rect
            x="-32"
            y="-39"
            width="64"
            height="84"
            rx="9"
            stroke="url(#edge)"
            fill="var(--sheet2)"
          />
        </g>
        <g transform="rotate(13) translate(15,-2)">
          <rect
            x="-34"
            y="-44"
            width="68"
            height="88"
            rx="9"
            stroke="url(#edge)"
            fill="url(#sheet)"
          />
        </g>
        <g transform="translate(-2,3) rotate(-5)">
          <rect
            x="-35"
            y="-45"
            width="70"
            height="90"
            rx="10"
            stroke="url(#edge)"
            strokeWidth="1.5"
            fill="url(#sheet)"
          />
          <path d="M-19 -25H-4" stroke="var(--a)" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M-19 -10H19M-19 1H19M-19 12H5M-19 23H-4"
            stroke="var(--a)"
            strokeOpacity=".43"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </g>
      </g>
      <g stroke="var(--a)" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="143" cy="105" r="15" fill="var(--sheet2)" strokeWidth="1.6" />
        <path d="m136 105 5 5 9-10" strokeWidth="2.6" />
        <path
          d="M48 33h8m-4-4v8m108-14h7m-3.5-3.5v7m9 54h5m-2.5-2.5v5"
          opacity=".66"
          strokeWidth="1.6"
        />
      </g>
    </svg>
  );
}
