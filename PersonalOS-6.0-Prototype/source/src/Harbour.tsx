// A small hand-drawn harbour. The shapes are inline vectors, independent of network assets.
export function Harbour() {
  const buildings = [
    [120, 48, 6],
    [129, 44, 4],
    [137, 46, 5],
    [144, 41, 9],
    [155, 55, 4],
    [162, 47, 8],
    [173, 44, 5],
    [182, 50, 11],
    [196, 60, 6],
    [204, 47, 7],
    [213, 38, 4],
    [220, 61, 7],
    [229, 54, 10],
    [242, 73, 6],
    [251, 64, 8],
    [262, 70, 4],
    [270, 66, 10],
    [282, 56, 5],
    [300, 54, 8],
    [310, 75, 9],
    [323, 43, 6],
    [331, 40, 4],
    [337, 72, 10],
  ]
  return (
    <svg
      class="harbour"
      aria-hidden="true"
      viewBox="0 0 350 192"
      fill="none"
      preserveAspectRatio="xMaxYMax meet"
    >
      <defs>
        <linearGradient id="mist" x1="0" x2="1">
          <stop stop-color="white" stop-opacity="0" />
          <stop offset=".46" stop-color="white" />
        </linearGradient>
        <linearGradient id="ocean" x2="0" y2="1">
          <stop stop-color="#8ba89b" stop-opacity=".46" />
          <stop offset="1" stop-color="#a6b9ad" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="solar" x2="0" y2="1">
          <stop stop-color="#e78257" />
          <stop offset="1" stop-color="#f6d0a4" />
        </linearGradient>
        <mask id="fog">
          <path fill="url(#mist)" d="M0 0h350v192H0z" />
        </mask>
      </defs>
      <g mask="url(#fog)">
        <circle cx="233" cy="60" r="35" fill="url(#solar)" />
        <path
          d="M2 122 69 92 94 82 113 84 126 80 139 81 154 72 164 70 175 74 189 68 201 70 214 76 222 81 236 79 249 71 263 74 270 70 277 69 284 61 294 59 305 53 311 56 336 47 350 49V140H2"
          fill="#ced7c7"
        />
        <path
          d="M0 133 60 121 97 106 133 101 160 90 180 86 195 91 219 94 242 90 255 84 270 82 275 74 285 73 300 65 312 66 329 60 350 57V140H0"
          fill="#a5b9aa"
        />
        <g fill="#7e9f93">
          {buildings.map(([x, h, w], i) => (
            <path key={i} d={'M' + x + ' 139v-' + h * 0.72 + 'h' + w + 'v' + h * 0.72 + 'Z'} />
          ))}
        </g>
        <g fill="#547c70">
          <path d="M91 138v-15h5v-9h4v24m6 0v-20h9v20m9 0V95l4-9 5 9v43m7 0v-30h8v30m4 0V91h9v47m9 0v-18h11v18m27 0v-25h12v25m11 0v-26h4v26m55 0V71l5-9h4l5 9v67m11 0v-27h8v27m7 0V98h7v40m8 0V85h8v53" />
          <path d="M261 137V78l8 8v8l7 6v37Z" />
          <path d="M263 80V66m4 17V69m29-6V52" stroke="#547c70" stroke-width="1.2" />
        </g>
        <g stroke="#f8f3db" stroke-width=".85" opacity=".74">
          <path d="M295 70v55m4-55v55m-37-43 14 24-14 23m0-23 14 23m-14-23 7-13m-143 6v34m4-34v34" />
          {buildings.slice(2).map(([x, h]) => (
            <path key={x} stroke-dasharray="1.2 3.4" d={'M' + (x + 2) + ' 134v-' + h * 0.59} />
          ))}
        </g>
        <path
          d="M14 141c60-13 81-8 111-13l19 1 13-6 38 6 15-6 15 5 20-2 8 2 41-7 31-4 25 3v22H14Z"
          fill="#345e54"
        />
        <path d="M5 141H350V192H5Z" fill="url(#ocean)" />
        <path
          d="M37 145h82m19 4h44m96-2h76m-58 11h87m-316-2h30m39 8h60m60 5h67m-26 8h15m-173-7h57m-77 8h36m205-13h30"
          stroke="#7b9b90"
          stroke-width="1.4"
          stroke-linecap="round"
        />
        <path
          stroke="#e7a074"
          stroke-width="2.3"
          stroke-linecap="round"
          d="M215 149h53m-60 6h43m-26 6h37m-51 6h23m-5 7h14m-33 6h18"
        />
        <g transform="translate(14 -1)">
          <path stroke="#393f31" stroke-width="1.7" d="M174 156V61m-30 92V92m67 63V87" />
          <path fill="#b45136" d="M170 67q-22 8-24 20t8 49l16-3ZM177 66q18 8 20 28t-9 41l-11-2Z" />
          <path
            fill="#d57549"
            d="M146 96q-15 5-18 16t9 26l9-2Zm63-5q-19 7-16 45l16-2Zm5 0q14 8 11 23t-5 21h-7Z"
          />
          <g stroke="#71382e" stroke-width="1.5">
            <path d="M170 68l-18 12m18 1-23 9m23 4-22 7m22 5-19 6m19 6-16 6m23-45 15 5m-15 8 20 5m-20 8 18 4m-18 8 14 5m-46-13-15 5m15 5-12 5m76-19-12 3m12 6-15 6m15 5-15 5m20-22 11 4m-11 8 9 5" />
          </g>
          <path fill="#263d34" d="M125 143q51 15 111-1l-13 14-8 2h-72l-10-6ZM154 139h43l8 10h-58Z" />
          <path stroke="#edba75" stroke-width="2" d="M139 151q31 6 83-1m-65-8h36" />
          <path fill="#aa5338" d="m174 61 13 2-13 4Z" />
        </g>
        <path
          d="M95 54q7-2 12 5 3-6 10-7m8-14q6 0 10 5 3-5 8-5m143-9q6-1 10 4 4-6 9-6"
          stroke="#57746a"
          stroke-width="1.8"
          stroke-linecap="round"
        />
      </g>
    </svg>
  )
}
