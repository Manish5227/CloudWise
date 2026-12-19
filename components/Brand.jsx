export function Brand() {
  return (
    <span className="brand">
      <svg width="39" height="39" viewBox="0 0 44 40" aria-hidden="true">
        <defs>
          <linearGradient id="brand" x1="0" y1="0" x2=".85" y2="1">
            <stop stopColor="#528bff" />
            <stop offset="1" stopColor="#123fee" />
          </linearGradient>
        </defs>
        <path
          fill="url(#brand)"
          d="M10 35a10 10 0 0 1-2-19.8 13.7 13.7 0 0 1 26.7-1.9A11 11 0 0 1 33 35Z"
        />
        <path
          fill="none"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m10.5 27 7.7-8 5.3 5 8.5-10m-7.2 0H32v7.4"
        />
      </svg>
      CloudWise
    </span>
  )
}
// A small, scalable isometric illustration. Repeated planes share gradient definitions.
export function CloudArt() {
  return (
    <svg className="cloud-art" viewBox="0 0 380 220" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="rim">
          <stop stopColor="#8ab6ff" />
          <stop offset=".45" stopColor="#aff5ff" />
          <stop offset=".51" stopColor="#60a3ff" />
          <stop offset="1" stopColor="#6181f8" />
        </linearGradient>
        <linearGradient id="plane" x1="0" y1="0" x2=".8" y2="1">
          <stop stopColor="#4e7fff" />
          <stop offset=".57" stopColor="#98ddff" />
          <stop offset="1" stopColor="#82a6ff" />
        </linearGradient>
        <linearGradient id="side">
          <stop stopColor="#62a4ff" />
          <stop offset=".45" stopColor="#336cf6" />
          <stop offset=".53" stopColor="#254fdc" />
          <stop offset="1" stopColor="#6eb4ff" />
        </linearGradient>
        <linearGradient id="cloud-shade" x1="0" y1="0" x2=".6" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".55" stopColor="#e7f8ff" />
          <stop offset="1" stopColor="#8ccbff" />
        </linearGradient>
        <linearGradient id="cloud-edge" x1=".25" y1="0" x2=".6" y2="1">
          <stop stopColor="white" />
          <stop offset=".52" stopColor="#bfe9ff" />
          <stop offset="1" stopColor="#669dfe" />
        </linearGradient>
        <radialGradient id="shine">
          <stop stopColor="#cffcff" stopOpacity=".93" />
          <stop offset="1" stopColor="#85bdff" stopOpacity="0" />
        </radialGradient>
        <pattern id="grid" width="68" height="34" patternUnits="userSpaceOnUse">
          <path d="M34 0 68 17 34 34 0 17Z" stroke="#a4d6ff" strokeWidth=".75" opacity=".34" />
        </pattern>
        <g id="block">
          <path
            d="M-81 0v11q0 4 6 7l66 32q9 4 18 0l66-32q6-3 6-7V0Z"
            fill="url(#side)"
            stroke="url(#rim)"
            strokeWidth="1.5"
          />
          <path
            d="M-75-6l66-32q9-4 18 0L75-6q12 6 0 12L9 38q-9 4-18 0L-75 6q-12-6 0-12Z"
            fill="url(#plane)"
            stroke="#d8faff"
            strokeWidth="1.4"
          />
          <path
            d="m-68 15 16 8m4 2 5 2.5"
            stroke="#befeff"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="m48 25 2-1m5-2.5 2-1m5-2.5 2-1"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
        <path
          id="cloud-shape"
          d="M-50-9c-25-6-26-46-4-52 5-33 32-47 52-29 13 9 18 20 20 35 17-6 28 6 30 21 15 2 24 12 24 28 0 14-10 25-25 21Z"
        />
      </defs>
      <path d="M0 0h380v220H0z" fill="url(#grid)" />
      <g stroke="#b3e6ff" strokeWidth="1.4" opacity=".82">
        <path d="m190 150-68 34-57-28-48 24m182-55-89-44-58 29-53-26m236 84 46 23 69-34 44 22M315 12l-28 14v33l-52 26m36 31 44-23 40 20 58-29M86 29l66 33" />
        <path d="m329 203 58-29M160 199l-64 32m199-92 43-22" strokeDasharray="3 4" />
      </g>
      {[
        [52, 110],
        [66, 156],
        [110, 81],
        [281, 191],
        [350, 157],
        [315, 93],
        [287, 26],
        [86, 29],
        [338, 117],
      ].map(([x, y]) => (
        <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
          <circle r="9" fill="url(#shine)" />
          <circle r="3.4" fill="#d7ffff" />
          <circle r="1.8" fill="white" />
        </g>
      ))}
      <ellipse cx="197" cy="173" rx="114" ry="47" fill="url(#shine)" opacity=".5" />
      <use href="#block" x="197" y="155" opacity=".75" />
      <use href="#block" x="197" y="137" opacity=".92" />
      <use href="#block" x="197" y="119" />
      <ellipse cx="197" cy="118" rx="77" ry="33" fill="url(#shine)" />
      <g transform="translate(190 103) rotate(-5) scale(.91)">
        <use
          href="#cloud-shape"
          x="15"
          y="-6"
          fill="url(#cloud-edge)"
          stroke="#edffff"
          strokeWidth="1.4"
        />
        <path d="M-28-91l17-7 31 43 29 13 25 18 4 22-9 8-13 7Z" fill="url(#cloud-edge)" />
        <use href="#cloud-shape" fill="url(#cloud-shade)" stroke="white" strokeWidth="1.8" />
        <path d="M-43-63q7-27 26-24" stroke="white" strokeLinecap="round" strokeWidth="4" />
      </g>
      <g fill="#fff">
        <path d="M103 37q0 10-10 10 10 0 10 10 0-10 10-10-10 0-10-10M295 68q0 8-8 8 8 0 8 8 0-8 8-8-8 0-8-8M88 117q0 6-6 6 6 0 6 6 0-6 6-6-6 0-6-6" />
      </g>
    </svg>
  )
}
