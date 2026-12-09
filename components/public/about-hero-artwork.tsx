import { LocalizedText } from "@/components/i18n/language-provider";

/**
 * About: a civic records hub. The actual product wordmark and official seal
 * sit in separate upright plaques; neither is redrawn or recoloured.
 * Inline SVG keeps both images precisely registered to their frames at
 * every responsive width. The scene is decorative apart from the identities.
 */
export function AboutHeroArtwork() {
  return (
    <div className="w-full">
      <span className="sr-only">
        BaraAction — Community Complaint Management.{" "}
        <LocalizedText>Official Municipal Seal</LocalizedText>
        {" — Municipality of Lidlidda, Ilocos Sur."}
      </span>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 640 410"
        fill="none"
        aria-hidden="true"
        focusable="false"
        className="block h-auto w-full"
      >
        {/* Shared Civic Ledger ground plane */}
        <g stroke="var(--tint-300)" strokeWidth="1" strokeLinejoin="round">
          <path d="M52 239 322 83 588 237 318 393Z" fill="var(--tint-100)" />
          <path d="M52 239 318 393 318 400 52 246Z" fill="var(--tint-200)" />
          <path d="M318 393 588 237 588 244 318 400Z" fill="var(--accent-200)" />
          <path d="m119 201 267 154m-199-193 267 154m-199-193 267 154M119 278l270-156m-202 195 270-156m-202 195 270-156" opacity=".65" />
        </g>

        {/* Continuous architectural base; separate identity displays */}
        <g stroke="var(--accent-600)" strokeWidth="1.5" strokeLinejoin="round">
          <path d="M74 235 201 309 349 223 222 149Z" fill="var(--surface)" />
          <path d="M74 235v13l127 74v-13Z" fill="var(--accent-100)" />
          <path d="M201 309v13l148-86v-13Z" fill="var(--accent-200)" />
          <path d="M335 221 450 287 566 220 451 154Z" fill="var(--surface)" />
          <path d="M335 221v12l115 66v-12Z" fill="var(--accent-100)" />
          <path d="M450 287v12l116-67v-12Z" fill="var(--accent-200)" />

          {/* BaraAction plaque: front-facing for correct wordmark proportions */}
          <path d="M99 123 111 116H313L301 123Z" fill="var(--accent-100)" />
          <path d="M301 123 313 116v111l-12 7Z" fill="var(--accent-200)" />
          <rect x="99" y="123" width="202" height="111" fill="var(--surface)" />
          <rect x="108" y="132" width="184" height="93" stroke="var(--tint-300)" />
          <path d="M188 146h24" stroke="var(--gold-500)" strokeWidth="2.4" strokeLinecap="round" />
          <image href="/images/baraaction-horizontal.png" x="117" y="157" width="166" height="44" preserveAspectRatio="xMidYMid meet" />
          <path d="M171 214h58" stroke="var(--tint-300)" />

          {/* Official seal plaque: unaltered circular seal on a white field */}
          <path d="M374 86 386 79h143l-12 7Z" fill="var(--accent-100)" />
          <path d="M517 86 529 79v142l-12 7Z" fill="var(--accent-200)" />
          <rect x="374" y="86" width="143" height="142" fill="var(--surface)" />
          <rect x="383" y="95" width="125" height="124" stroke="var(--tint-300)" />
          <circle cx="445.5" cy="153.5" r="53" stroke="var(--tint-300)" />
          <image href="/images/lidlidda-seal.png" x="400" y="108" width="91" height="91" preserveAspectRatio="xMidYMid meet" />
          <path d="M434 210h23" stroke="var(--gold-500)" strokeWidth="2.4" strokeLinecap="round" />
        </g>

        {/* Two connected paths lead to a single shared case ledger. */}
        <g stroke="var(--accent-600)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M208 263 251 288 294 263M447 250 402 276 369 257" strokeDasharray="4 5" />
          <circle cx="208" cy="263" r="3.5" fill="var(--gold-500)" stroke="none" />
          <circle cx="447" cy="250" r="3.5" fill="var(--gold-500)" stroke="none" />

          {/* Forward shared record platform and bound ledger. */}
          <path d="M225 307 320 362 421 304 326 249Z" fill="var(--surface)" />
          <path d="M225 307v12l95 55v-12Z" fill="var(--accent-100)" />
          <path d="M320 362v12l101-58v-12Z" fill="var(--accent-200)" />
          <path d="M251 288 320 328 393 286 324 246Z" fill="var(--accent-200)" />
          <path d="M251 288v12l69 40v-12Z" fill="var(--accent-100)" />
          <path d="M320 328v12l73-42v-12Z" fill="var(--accent-200)" />
          <path d="M251 282 320 322 393 280 324 240Z" fill="var(--surface)" />
          <path d="M251 282v6l69 40v-6M320 322v6l73-42v-6" />
          <path d="M261 278 330 318" stroke="var(--accent-400)" />
          <path d="m286 268 39 22m-28-28 29 17m-18-24 40 23" stroke="var(--accent-400)" strokeWidth="1.2" />
          <path d="m350 291 8 5 16-10" stroke="var(--gold-700)" strokeWidth="3" />
          <circle cx="394" cy="315" r="6" fill="var(--gold-500)" stroke="none" />
        </g>
      </svg>
    </div>
  );
}
